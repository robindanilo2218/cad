"""Catálogos de precios por tienda: la lista de productos y precios de cada tienda en un mismo formato (JSON, CSV o Excel), la carpeta
«catalogos» del sitio, la búsqueda y el precio con tienda en un herraje del despiece. Solo lo nuevo."""
import sys, json, os, re, io, zipfile, subprocess, socket, time, shutil, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


TMP = tempfile.mkdtemp(prefix='cat_')


def reload(pg):
    pg.reload()
    pg.wait_for_function("window.__booted===true", timeout=10000)
    pg.wait_for_timeout(250)


def wfile(name, data, enc='utf-8'):
    path = os.path.join(TMP, name)
    if isinstance(data, bytes):
        open(path, 'wb').write(data)
    else:
        open(path, 'w', encoding=enc, newline='').write(data)
    return path


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def col(i):
    s = ''
    i += 1
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


def make_xlsx(rows, deflate=True):
    """Un .xlsx de verdad: la primera hoja está oculta (trae otra cosa) y la lista va en la segunda.
    Texto con '~' al inicio = texto en línea, con '=' = texto de fórmula; si no, texto compartido; los números, como números."""
    ss, ssi, out = [], {}, []

    def sidx(s):
        if s not in ssi:
            ssi[s] = len(ss)
            ss.append(s)
        return ssi[s]
    for r, row in enumerate(rows, 1):
        cells = []
        for c, v in enumerate(row):
            if v is None:
                continue
            ref = col(c) + str(r)
            if isinstance(v, (int, float)):
                cells.append('<c r="%s"><v>%s</v></c>' % (ref, repr(v)))
            elif v.startswith('~'):
                cells.append('<c r="%s" t="inlineStr"><is><t>%s</t></is></c>' % (ref, esc(v[1:])))
            elif v.startswith('='):
                cells.append('<c r="%s" t="str"><f>A1</f><v>%s</v></c>' % (ref, esc(v[1:])))
            else:
                cells.append('<c r="%s" t="s"><v>%d</v></c>' % (ref, sidx(v)))
        out.append('<row r="%d">%s</row>' % (r, ''.join(cells)))
    X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
    T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/'
    files = {
        '[Content_Types].xml': X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>',
        '_rels/.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="%sofficeDocument" Target="xl/workbook.xml"/></Relationships>' % T,
        'xl/workbook.xml': X + '<workbook %s xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Oculta" sheetId="1" state="hidden" r:id="rId1"/><sheet name="Precios" sheetId="2" r:id="rId2"/></sheets></workbook>' % NS,
        'xl/_rels/workbook.xml.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="%sworksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="%sworksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="%ssharedStrings" Target="sharedStrings.xml"/></Relationships>' % (T, T, T),
        'xl/worksheets/sheet1.xml': X + '<worksheet %s><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Secreto</t></is></c><c r="B1"><v>123</v></c></row></sheetData></worksheet>' % NS,
        'xl/worksheets/sheet2.xml': X + '<worksheet %s><sheetData>%s</sheetData></worksheet>' % (NS, ''.join(out)),
        'xl/sharedStrings.xml': X + '<sst %s count="%d" uniqueCount="%d">%s</sst>' % (NS, len(ss), len(ss), ''.join('<si><t xml:space="preserve">%s</t></si>' % esc(s) for s in ss)),
    }
    bio = io.BytesIO()
    with zipfile.ZipFile(bio, 'w', zipfile.ZIP_DEFLATED if deflate else zipfile.ZIP_STORED) as z:
        for k, v in files.items():
            z.writestr(k, v)
    return bio.getvalue()


CSV_NOVEX = ("Lista Novex\n\nnombre;precio;unidad;cantidad;categoria\n"
             "Tornillo confirmat 7 × 50 (caja de 100);45;caja;100;tornillos\n"
             "Bisagra cazoleta 35 mm;12,5;pza;;bisagras\n"
             "\"Jaladera barra, 128 mm\";18;;;jaladeras\nEJEMPLO borra;1;;;\nSin precio;;;;\n")

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    P = lambda js, arg=None: pg.evaluate("(a)=>{var P=window.__plano,C=P.catApi;" + js + "}", arg)
    over = lambda: pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
    P("P.blank();P.matResetAll()"); pg.wait_for_timeout(150)

    # ---------- 1) leer números, CSV y JSON ----------
    nums = P("return ['Q1,250.50','1.250,50','12,5','$45','45.','1,250','Q 0.45 c/u','abc','1.250.000','12','1,5'].map(C.num)")
    ok('C1 los números se leen como los escribe la gente (Q1,250.50 · 1.250,50 · 12,5 · $45 · 1,250 · 1.250.000)', nums[:7] == [1250.5, 1250.5, 12.5, 45, 45, 1250, .45] and nums[7] != nums[7] and nums[8:] == [1250000, 12, 1.5], nums)

    r = P("return C.parse(a,'novex-diciembre.csv')", CSV_NOVEX)
    c = r.get('cat') or {}
    it = c.get('items') or []
    ok('C2 CSV con «;», una fila de título antes, coma decimal y comillas: 3 productos, sin las filas de ejemplo ni la que no tiene precio',
       len(it) == 3 and r.get('ej') == 1 and r.get('omit') == 1 and it[1]['p'] == 12.5 and it[2]['n'] == 'Jaladera barra, 128 mm' and it[0]['q'] == 100 and it[0]['u'] == 'caja' and it[0]['c'] == 'tornillos', r)
    ok('C2b la tienda sale del nombre del archivo (novex-diciembre.csv → Novex), la moneda es la del plano y el id es el nombre sin signos',
       c.get('tienda') == 'Novex' and c.get('moneda') == 'Q' and c.get('id') == 'novex' and r.get('fmt') == 'csv', {k: c.get(k) for k in ('tienda', 'moneda', 'id')})

    r = P("return C.parse(a,'x.csv')", '\ufeffProducto,Precio,Cant\nPlywood 15 mm,"Q1,250.00",1\nTornillo 6 × 40 caja de 200,95,\n')
    it = (r.get('cat') or {}).get('items') or []
    ok('C3 CSV con «,», con BOM y títulos con otro nombre (Producto, Precio, Cant): Q1,250.00 entre comillas = 1250 y la cantidad por caja sale del nombre',
       len(it) == 2 and it[0]['p'] == 1250 and it[0]['q'] == 1 and it[1]['q'] == 200 and it[1]['a'] == 1 and r.get('auto') == 1, r)
    r = P("return C.parse(a,'')", 'nombre\tprecio\nBisagra\t15\nJaladera\t20')
    ok('C4 pegado desde Excel (tabulador): 2 productos y, sin nombre de archivo, la tienda queda «Sin nombre» para que la escribas',
       len((r.get('cat') or {}).get('items', [])) == 2 and r['cat']['tienda'] == 'Sin nombre', r)
    r = P("return C.parse(a,'epa.txt')", 'Tornillo confirmat 7x50\t45\nBisagra cazoleta 35 mm\t12.5\nJaladera 128\t18\n')
    ok('C5 sin fila de títulos: la primera columna de texto es el nombre y la de números el precio', len((r.get('cat') or {}).get('items', [])) == 3 and r['cat']['tienda'] == 'EPA', r)
    e1 = P("return C.parse(a,'x.csv')", 'hola\nmundo\n')
    e2 = P("return C.parse(a,'x.csv')", 'nombre,precio\nA,\nB,0\n')
    e3 = P("return C.parse(a,'x.json')", '{"items":[')
    e4 = P("return C.parse(a,'x.json')", '{"foo":1}')
    ok('C6 lo que no se entiende da un aviso en palabras (columnas · ningún producto · JSON mal escrito · falta «items»)',
       'columnas' in e1.get('err', '') and 'ningún' in e2.get('err', '') and 'JSON' in e3.get('err', '') and 'items' in e4.get('err', ''), (e1, e2, e3, e4))

    j1 = {"catalogo": 1, "tienda": "epa", "moneda": "Q", "fecha": "2026-12-20", "items": [{"nombre": "Tornillo 8 x 100", "precio": 38, "unidad": "caja", "cantidad": 50}, {"nombre": "Pata", "precio": "Q 12.50"}]}
    r = P("return C.parse(a,'')", json.dumps(j1))
    c = r.get('cat') or {}
    ok('J1 JSON estándar: tienda «epa» → EPA, moneda, fecha, cantidad y el precio «Q 12.50» como número',
       c.get('tienda') == 'EPA' and c.get('moneda') == 'Q' and c.get('fecha') == '2026-12-20' and len(c.get('items', [])) == 2 and c['items'][0]['q'] == 50 and c['items'][1]['p'] == 12.5 and r.get('fmt') == 'json', r)
    r = P("return C.parse(a,'')", '[{"n":"A","p":5},{"n":"B","p":0},{"n":"C","p":"abc"},{"n":"D","p":100000000}]')
    ok('J2 una lista suelta con letras cortas (n, p): el precio cero, el que no es número y el de cien millones se dejan fuera', len((r.get('cat') or {}).get('items', [])) == 1 and r.get('omit') == 3, r)
    ok('J3 también se lee si la lista se llama productos, articulos o inventario',
       all(len((P("return C.parse(a,'')", '{"%s":[{"nombre":"X","precio":1}]}' % k).get('cat') or {}).get('items', [])) == 1 for k in ('productos', 'articulos', 'inventario')))
    r = P("return C.parse(a,'')", json.dumps({"tienda": "cemaco", "items": [{"nombre": "Z", "precio": 1}]}))
    r2 = P("return C.parse(a,'')", json.dumps({"tienda": "san miguel", "items": [{"nombre": "Z", "precio": 1}]}))
    r3 = P("return C.parse(a,'')", json.dumps({"tienda": "Ferretería   La   Bendición de Dios, zona 1 de Morales", "items": [{"nombre": "Z", "precio": 1}]}))
    ok('J4 la tienda se escribe como la que ya existe (cemaco → Cemaco, san miguel → Maderas San Miguel) y una nueva queda de 30 letras con un espacio entre palabras',
       r['cat']['tienda'] == 'Cemaco' and r2['cat']['tienda'] == 'Maderas San Miguel' and r3['cat']['tienda'] == 'Ferretería La Bendición de Dio', (r['cat']['tienda'], r2['cat']['tienda'], r3['cat']['tienda']))
    pk = P("return [C.pack('Tornillo (caja de 100)'),C.pack('Bolsa con 50 pzas'),C.pack('Tornillo confirmat 7 × 50'),C.pack('100 piezas'),C.pack('caja de 1'),C.pack('Paquete x 25 tornillos')]")
    ok('C7 la cantidad por paquete sale del nombre solo cuando lo dice (caja de 100, bolsa con 50 pzas, 100 piezas) y no de una medida (7 × 50)', pk == [100, 50, 0, 100, 0, 25], pk)
    big = 'nombre,precio\n' + ''.join('Producto %d,%d\n' % (i, i + 1) for i in range(6500))
    r = P("return C.parse(a,'grande.csv')", big)
    ok('C8 una lista de 6500 filas se corta en 6000 y lo avisa', len(r['cat']['items']) == 6000 and r.get('cut') is True, (len(r['cat']['items']), r.get('cut')))
    txt = P("return [C.priceTxt({n:'x',p:45,u:'caja',q:100},{moneda:'Q'}),C.priceTxt({n:'x',p:12.5,u:'pza',q:1},{moneda:'Q'}),C.priceTxt({n:'x',p:30,u:'m',q:1},{moneda:'Q'}),C.unit({p:45,q:100}),C.unit({p:9,q:1})]")
    ok('C9 el precio se dice por paquete y por pieza (Q45 por caja de 100 → Q0.45 c/u)', txt == ['Q45 por caja de 100 → Q0.45 c/u', 'Q12.50 c/u', 'Q30 por m', .45, 9], txt)

    # ---------- 2) Excel (.xlsx) ----------
    rows = [['Producto', 'Precio', 'Cantidad', None, 'Categoria'],
            ['Tornillo confirmat 7 × 50', 45, 100, None, 'tornillos'],
            ['~Bisagra cazoleta 35 mm', 12.5, None, None, 'bisagras'],
            ['Jaladera barra 128 mm', '=Q18', None, None, 'jaladeras'],
            ['Sin precio', None, None, None, 'x']]
    for nm, defl in (('novex-lista.xlsx', True), ('novex-almacenado.xlsx', False)):
        wfile(nm, make_xlsx(rows, defl))
    # la hoja de verdad es la segunda; la primera está oculta
    t_x = {}
    for nm in ('novex-lista.xlsx', 'novex-almacenado.xlsx'):
        raw = open(os.path.join(TMP, nm), 'rb').read()
        t_x[nm] = P("""return new Promise(function(res){var u=new Uint8Array(a),b=new ArrayBuffer(u.length);new Uint8Array(b).set(u);C.xlsx(b,function(err,rows){res({err:err,rows:rows})})})""", list(raw))
    for nm, rr in t_x.items():
        ok('X1 %s: se lee la primera hoja visible (no la oculta), con la columna vacía y las letras de columna bien puestas' % nm,
           not rr['err'] and rr['rows'][0][:5] == ['Producto', 'Precio', 'Cantidad', '', 'Categoria'] and rr['rows'][1][4] == 'tornillos' and rr['rows'][2][0] == 'Bisagra cazoleta 35 mm' and rr['rows'][3][1] == 'Q18', rr)
    bad = P("""return new Promise(function(res){var b=new ArrayBuffer(40);C.xlsx(b,function(err,rows){res({err:err})})})""")
    ok('X2 un archivo que no es Excel da un aviso y no se cae', 'Excel' in (bad.get('err') or ''), bad)

    # ---------- 3) buscar ----------
    nv = {"tienda": "Novex", "moneda": "Q", "fecha": "2026-12-20", "items": [
        {"nombre": "Tornillo confirmat 7 × 50 (caja de 100)", "precio": 45, "unidad": "caja", "cantidad": 100, "categoria": "tornillos"},
        {"nombre": "Tornillo confirmat 7 × 50 (caja de 200)", "precio": 80, "unidad": "caja", "cantidad": 200, "categoria": "tornillos"},
        {"nombre": "Tornillo para madera 4 × 40", "precio": 30, "unidad": "caja", "cantidad": 100, "categoria": "tornillos"},
        {"nombre": "Bisagra cazoleta 35 mm cierre suave", "precio": 12.5, "categoria": "bisagras"},
        {"nombre": "Bisagras recta 3″", "precio": 9, "categoria": "bisagras"},
        {"nombre": "Jaladera barra 128 mm", "precio": 18, "categoria": "jaladeras"}]}
    r = P("var r=C.parse(a,'novex.json');return C.put(r.cat)", json.dumps(nv))
    ok('S0 se guarda el catálogo de Novex en este aparato', r == '', r)
    L = P("return C.list()")
    ok('S0b la lista trae Novex (tuyo) y Maderas San Miguel (incluido), sin repetir tienda', sorted((x['tienda'], x['o']) for x in L) == [('Maderas San Miguel', 'incluido'), ('Novex', 'propio')], L)
    s1 = P("return C.search('tornillo confirmat 7 x 50',{noParen:true})")
    ok('S1 «tornillo confirmat 7 x 50» encuentra las dos cajas de Novex con «7 × 50» y pone primero la de menor precio por pieza (Q0.40 antes que Q0.45)',
       len(s1) >= 2 and s1[0]['s'] == 1 and s1[0]['up'] == .4 and s1[1]['up'] == .45 and s1[0]['t'] == 'Novex', s1[:3])
    s2 = P("return C.search('bisagras',{all:true})")
    ok('S2 «bisagras» (plural) encuentra «Bisagra…» de Novex y las de San Miguel, de todas las tiendas', {x['t'] for x in s2} == {'Novex', 'Maderas San Miguel'} and any(x['n'].startswith('Bisagras recta') for x in s2), [(x['t'], x['n']) for x in s2][:6])
    s3 = P("return C.search('jaladéra',{all:true})")
    ok('S3 sin tildes y con otra escritura se encuentra igual (jaladéra, mayúsculas)', len(s3) >= 1 and s3[0]['n'].startswith('Jaladera barra') and P("return C.search('JALADERA',{all:true}).length") >= 1, s3[:2])
    ok('S4 «bisagra 35mm» encuentra la de «35 mm» (medida pegada o separada)', any('35 mm' in x['n'] for x in P("return C.search('bisagra 35mm',{all:true})")))
    ok('S5 si una palabra no está en ningún producto, al escribir no sale nada (tornillo xyz)', P("return C.search('tornillo xyz',{all:true}).length") == 0)
    s6 = P("return C.search('novex tornillo',{all:true})")
    ok('S6 el nombre de la tienda también cuenta (novex tornillo → solo tornillos de Novex)', len(s6) == 3 and all(x['t'] == 'Novex' for x in s6), [(x['t'], x['n']) for x in s6])
    s7 = P("return C.search('Tornillo confirmat 7 × 50 (para zócalo)',{noParen:true})")
    ok('S7 al sugerir para un herraje se ignora lo que va entre paréntesis (… (para zócalo))', len(s7) >= 2 and s7[0]['s'] == 1, s7[:2])
    s8 = P("return C.search('tornillo',{limit:2,all:true})")
    ok('S8 el límite de resultados se respeta', len(s8) == 2, len(s8))

    # ---------- 4) guardar, reemplazar, quitar, límites ----------
    reload(pg)
    ok('G1 el catálogo queda guardado y sigue al recargar', any(x['tienda'] == 'Novex' and x['o'] == 'propio' and x['n'] == 6 for x in P("return C.list()")), P("return C.list()"))
    P("var r=C.parse(a,'novex.csv');return C.put(r.cat)", 'nombre,precio\nTornillo único,5\n')
    L = P("return C.list()")
    ok('G2 subir otra vez la misma tienda la reemplaza (queda uno solo, con 1 producto)', [x for x in L if x['tienda'] == 'Novex'] and len([x for x in L if x['tienda'] == 'Novex']) == 1 and [x for x in L if x['tienda'] == 'Novex'][0]['n'] == 1, L)
    ok('G3 «Bajar JSON» (en el formato estándar) se puede volver a leer sin perder nada',
       P("var j=JSON.parse(C.json('novex'));var r=C.parse(JSON.stringify(j),'x.json');return j.catalogo===1&&j.tienda==='Novex'&&j.items.length===1&&j.items[0].nombre==='Tornillo único'&&j.items[0].precio===5&&r.cat.items.length===1") is True)
    tp, tj = P("return [C.tplCsv(),C.tplJson()]")
    ok('G4 la plantilla CSV empieza con BOM (Excel la abre con tildes) y tiene los títulos; subirla sin llenar da el aviso de que no hay productos',
       tp.startswith('\ufeffnombre,precio,unidad,cantidad') and 'ningún' in P("return C.parse(a,'plantilla.csv').err", tp) and 'ningún' in P("return C.parse(a,'plantilla.json').err", tj))
    ai = P("return C.ai()")
    ok('G5 las instrucciones para la IA dicen el formato, que no invente precios y dónde va la tienda', 'NOMBRE_DE_LA_TIENDA' in ai and '"items"' in ai and 'No inventes' in ai and 'cantidad' in ai, ai[:80])
    for i in range(11):
        P("var r=C.parse(a[0],'t'+a[1]+'.csv');r.cat.tienda='Tienda '+a[1];r.cat.id='tienda-'+a[1];return C.put(r.cat)", ['nombre,precio\nA,1\n', i])
    msg = P("var r=C.parse(a,'t.csv');r.cat.tienda='Una más';r.cat.id='una-mas';return C.put(r.cat)", 'nombre,precio\nA,1\n')
    ok('G6 pasando de 12 catálogos tuyos no deja guardar otro y dice por qué', 'Ya hay 12' in msg and len([x for x in P("return C.list()") if x['o'] == 'propio']) == 12, msg)
    for i in range(11):
        P("return C.remove('tienda-'+a)", i)
    ok('G7 se pueden quitar (quedan los de antes: Novex)', [x['tienda'] for x in P("return C.list()") if x['o'] == 'propio'] == ['Novex'], P("return C.list()"))
    # demasiado grande para este aparato
    r1 = P("""var it=[],i,n='x'.repeat(110);for(i=0;i<3000;i++)it.push({n:n+i,p:1.5,u:'pza',q:1,c:'c'.repeat(24),m:'m'.repeat(24),k:'k'.repeat(24),d:'d'.repeat(80),a:0});var c=C.build({tienda:'Grande uno'},it);return C.put(c)""")
    r2 = P("""var it=[],i,n='y'.repeat(110);for(i=0;i<3000;i++)it.push({n:n+i,p:1.5,u:'pza',q:1,c:'c'.repeat(24),m:'m'.repeat(24),k:'k'.repeat(24),d:'d'.repeat(80),a:0});var c=C.build({tienda:'Grande dos'},it);return C.put(c)""")
    ok('G8 uno grande cabe y el segundo, que pasaría de 1.5 MB, no se guarda y lo dice (sin tocar el primero)', r1 == '' and 'no cabe' in r2.lower() and 'Grande dos' not in [x['tienda'] for x in P("return C.list()")] and 'Grande uno' in [x['tienda'] for x in P("return C.list()")], (r1, r2))
    P("C.remove('grande-uno')")

    # ---------- 5) la pantalla en el celular ----------
    pg.click('#bMenu'); pg.click('#menu button:has-text("Materiales y precios")'); pg.wait_for_timeout(450)
    btn = pg.locator('#sdg button:has-text("Catálogos de tiendas")')
    ok('U1 «Materiales y precios» trae el botón «Catálogos de tiendas»', btn.count() == 1)
    btn.click(); pg.wait_for_timeout(400)
    sdg = lambda: pg.inner_text('#sdg')
    ok('U2 la pantalla de catálogos abre, muestra el de Maderas San Miguel como «incluido» y no ensancha el celular', 'Catálogos de tiendas' in sdg() and 'incluido' in sdg() and 'Maderas San Miguel' in sdg() and over(), sdg()[:200])
    ok('U3 trae Subir catálogo, Pegar texto, las dos plantillas y las instrucciones para la IA',
       all(pg.locator('#sdg :is(button,label):has-text("%s")' % t).count() >= 1 for t in ('Subir catálogo', 'Pegar texto', 'Plantilla CSV', 'Plantilla JSON', 'Instrucciones para la IA')))
    e.shot('cat_pantalla')
    # subir un CSV
    pg.locator('#sdg label.filebtn input[type=file]').first.set_input_files(wfile('novex-diciembre.csv', CSV_NOVEX)); pg.wait_for_timeout(600)
    sh = lambda: pg.inner_text('#sdg .sdsh') if pg.locator('#sdg .sdsh').count() else ''
    ok('U4 al subirlo sale «Catálogo leído» con lo que se entendió (3 productos, 1 sin precio fuera, 1 ejemplo ignorado) y la tienda ya puesta (Novex)',
       'Catálogo leído' in sh() and 'Se leyeron 3 productos' in sh() and '1 fila sin precio se dejó fuera' in sh() and '1 fila de ejemplo se ignoró' in sh() and pg.locator('#sdg .sdsh input[aria-label="Tienda"]').input_value() == 'Novex', sh()[:300])
    ok('U4b la moneda es la del plano, la fecha trae la de hoy y las primeras filas se ven con su precio por pieza',
       pg.locator('#sdg .sdsh input[aria-label="Moneda"]').input_value() == 'Q' and re.fullmatch(r'\d{4}-\d{2}-\d{2}', pg.locator('#sdg .sdsh input[aria-label^="Fecha"]').input_value()) is not None and 'Q45 por caja de 100 → Q0.45 c/u' in sh(), sh()[:400])
    ok('U4c la hoja cabe en el celular', over() and pg.evaluate("(()=>{var b=document.querySelector('#sdg .sdbox').getBoundingClientRect();return b.right<=innerWidth+1&&b.left>=-1})()"))
    e.shot('cat_vista_previa')
    pg.locator('#sdg .sdsh input[aria-label="Tienda"]').fill('novex'); pg.locator('#sdg .sdsh button:has-text("Guardar catálogo")').click(); pg.wait_for_timeout(500)
    ok('U5 «Guardar catálogo» lo guarda (Novex, 3 productos), cierra la hoja y avisa', pg.locator('#sdg .sdsh').count() == 0 and 'Guardé el catálogo de Novex (3 productos)' in sdg(), sdg()[-300:])
    ok('U6 aparece su tarjeta con «tuyo», sus productos y «Quitar»', 'tuyo' in sdg() and '3 productos' in sdg() and pg.locator('#sdg button:has-text("Quitar")').count() == 1 and over(), sdg()[:300])
    q = pg.locator('#sdg input[aria-label="Buscar en los catálogos"]')
    q.fill('tornillo'); pg.wait_for_timeout(250)
    ok('U7 al buscar «tornillo» salen los de Novex con su tienda y su precio por pieza', 'Novex · Q45 por caja de 100 → Q0.45 c/u' in sdg(), sdg()[-400:])
    q.fill('zzzz'); pg.wait_for_timeout(200)
    ok('U8 si no hay nada lo dice', 'No encontré eso en ningún catálogo' in sdg())
    q.fill('')
    pg.locator('#sdg .catc:has(b:text-is("Novex")) button:has-text("Ver productos")').click(); pg.wait_for_timeout(250)
    ok('U9 «Ver productos» de una tarjeta busca esa tienda y muestra sus productos', 'Bisagra cazoleta 35 mm' in sdg() and 'Jaladera barra, 128 mm' in sdg())
    # (el guardado va por el aparato de descargas de la prueba: window.__saved)
    P("window.__saved.length=0")
    pg.locator('#sdg .catc:has(b:text-is("Novex")) button:has-text("Bajar JSON")').click(); pg.wait_for_timeout(400)
    sv = P("return window.__saved.slice()")
    jj = json.loads(sv[0]['bytes']) if sv and isinstance(sv[0]['bytes'], str) else {}
    ok('U10 «Bajar JSON» guarda el catálogo en el formato estándar con el nombre «Catalogo Novex.json»', sv and sv[0]['filename'] == 'Catalogo Novex.json' and jj.get('catalogo') == 1 and jj.get('tienda') == 'Novex' and len(jj.get('items', [])) == 3, (sv[0]['filename'] if sv else None, list(jj)[:5]))
    P("window.__saved.length=0")
    pg.locator('#sdg button:has-text("Plantilla CSV")').click(); pg.wait_for_timeout(300)
    sv = P("return window.__saved.slice()")
    ok('U11 «Plantilla CSV» baja «Plantilla de catalogo.csv»', sv and sv[0]['filename'] == 'Plantilla de catalogo.csv' and str(sv[0]['bytes']).startswith('\ufeffnombre,precio'), sv[0]['filename'] if sv else None)
    # pegar texto
    pg.locator('#sdg button:has-text("Pegar texto")').click(); pg.wait_for_timeout(250)
    pg.locator('#sdg .sdsh textarea').fill('nombre\tprecio\nPata niveladora 100 mm\t8\nTornillo madera 4 × 40 (bolsa de 50)\t20\n')
    pg.locator('#sdg .sdsh button:has-text("Leer lo pegado")').click(); pg.wait_for_timeout(350)
    ok('U12 «Pegar texto» lee lo que se copia de Excel; la cantidad por bolsa sale del nombre y lo avisa', 'Se leyeron 2 productos' in sh() and 'la cantidad por paquete se tomó del nombre' in sh() and pg.locator('#sdg .sdsh input[aria-label="Tienda"]').input_value() == 'Sin nombre', sh()[:300])
    pg.locator('#sdg .sdsh input[aria-label="Tienda"]').fill('EPA'); pg.locator('#sdg .sdsh button:has-text("Guardar catálogo")').click(); pg.wait_for_timeout(400)
    ok('U13 guardado como EPA: ya hay dos catálogos tuyos', 'Guardé el catálogo de EPA (2 productos)' in sdg() and [x['tienda'] for x in P("return C.list()") if x['o'] == 'propio'] == ['Novex', 'EPA'], P("return C.list()"))
    # Excel por la pantalla
    pg.locator('#sdg label.filebtn input[type=file]').first.set_input_files(os.path.join(TMP, 'novex-lista.xlsx')); pg.wait_for_timeout(900)
    ok('U14 un .xlsx se abre: 3 productos de la primera hoja visible (la oculta no cuenta), Novex como tienda y la cantidad por caja de su columna',
       'Se leyeron 3 productos de la primera hoja' in sh() and pg.locator('#sdg .sdsh input[aria-label="Tienda"]').input_value() == 'Novex' and 'Q45 por paquete de 100 → Q0.45 c/u' in sh(), sh()[:300])
    ok('U14b avisa que ya hay un catálogo de esa tienda y que este lo reemplaza', 'lo reemplaza' in sh() or 'reemplaza' in sh(), sh()[-300:])
    pg.locator('#sdg .sdsh button:has-text("Guardar catálogo")').click(); pg.wait_for_timeout(400)
    ok('U15 guardado: sigue habiendo un solo Novex (con 3 productos)', len([x for x in P("return C.list()") if x['tienda'] == 'Novex']) == 1 and [x for x in P("return C.list()") if x['tienda'] == 'Novex'][0]['n'] == 3)
    # archivos que no sirven
    pg.locator('#sdg label.filebtn input[type=file]').first.set_input_files(wfile('viejo.xls', b'xx')); pg.wait_for_timeout(400)
    ok('U16 un .xls antiguo da un aviso claro (guárdalo como .xlsx o CSV)', 'Excel antiguo' in sdg(), sdg()[-200:])
    pg.locator('#sdg label.filebtn input[type=file]').first.set_input_files(wfile('roto.xlsx', b'PK\x03\x04' + b'basura' * 20)); pg.wait_for_timeout(500)
    ok('U17 un .xlsx roto da un aviso y la pantalla sigue viva', ('No parece un archivo de Excel' in sdg() or 'No pude leer' in sdg()) and pg.locator('#sdg .sdsh').count() == 0)
    pg.locator('#sdg label.filebtn input[type=file]').first.set_input_files(wfile('malo.json', '{"items":[')); pg.wait_for_timeout(400)
    ok('U18 un JSON mal escrito da un aviso', 'El JSON no se lee bien' in sdg(), sdg()[-200:])
    # lo que viene en el archivo se muestra como texto, nunca como página
    evil = {"tienda": "<b>Mala</b>", "items": [{"nombre": "<img src=x onerror=\"window.__xss=1\"> Tornillo", "precio": 3}]}
    pg.locator('#sdg label.filebtn input[type=file]').first.set_input_files(wfile('mala.json', json.dumps(evil))); pg.wait_for_timeout(500)
    pg.locator('#sdg .sdsh button:has-text("Guardar catálogo")').click(); pg.wait_for_timeout(400)
    q.fill('tornillo'); pg.wait_for_timeout(300)
    ok('U19 un nombre con etiquetas HTML se muestra como texto y no se ejecuta nada', pg.evaluate("window.__xss") is None and pg.locator('#sdg img[src="x"]').count() == 0 and '<img src=x' in sdg() and '<b>Mala</b>' in sdg(), sdg()[-300:])
    # quitar con doble toque
    pg.evaluate("document.querySelector('#sdg input[aria-label=\"Buscar en los catálogos\"]').value=''")
    q.fill(''); pg.wait_for_timeout(200)
    epa = pg.locator('#sdg .catc:has(b:text-is("EPA"))')
    epa.locator('button:has-text("Quitar")').click(); pg.wait_for_timeout(120)
    ok('U20 «Quitar» pide confirmar con un segundo toque (no borra al primero)', 'Toca otra vez' in epa.inner_text() and 'EPA' in [x['tienda'] for x in P("return C.list()")])
    epa.locator('button:has-text("Toca otra vez")').click(); pg.wait_for_timeout(300)
    ok('U21 el segundo toque lo quita (y los demás se quedan)', 'EPA' not in [x['tienda'] for x in P("return C.list()")] and 'Novex' in [x['tienda'] for x in P("return C.list()")] and 'Quité el catálogo de EPA' in sdg())
    pg.locator('#sdg button:has-text("Instrucciones para la IA")').first.click(); pg.wait_for_timeout(250)
    ok('U22 las instrucciones para la IA se ven y se pueden copiar', pg.locator('#sdg .sdsh textarea').input_value().startswith('Convierte la lista de precios') and pg.locator('#sdg .sdsh button:has-text("Copiar")').count() == 1 and over())
    pg.locator('#sdg .sdsh button:has-text("Cerrar")').click(); pg.wait_for_timeout(120)

    # ---------- 6) el precio de un herraje desde un catálogo ----------
    P("C.list().filter(function(x){return x.o==='propio'&&x.tienda!=='Novex'}).forEach(function(x){C.remove(x.id)})")
    P("var r=C.parse(a,'novex.csv');return C.put(r.cat)", 'nombre,precio,unidad,cantidad\nTornillo confirmat 7 × 50 (caja de 100),45,caja,100\nTornillo confirmat 7 × 50 (caja de 200),80,caja,200\nJaladera barra 128 mm,18,pza,1\n')
    reload(pg)
    P("P.matResetAll();P.blank()"); pg.wait_for_timeout(150)
    P("P.filaPut('gabinete_bajo',[60,60])"); pg.wait_for_timeout(250)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(500)
    bb = pg.locator('#sdg button[aria-label^="Buscar el precio de «Tornillo confirmat"]')
    TC = re.search(r'«(.*)»', bb.first.get_attribute('aria-label')).group(1)
    ok('H1 cada herraje y cada tornillo del despiece trae su botón «Buscar precio» (el de «%s» está)' % TC, pg.locator('#sdg button:has-text("Buscar precio")').count() >= 5 and bb.count() == 1, pg.locator('#sdg button:has-text("Buscar precio")').count())
    e.shot('cat_despiece')
    bb.first.click(); pg.wait_for_timeout(350)
    inp = pg.locator('#sdg .sdsh input[aria-label="Buscar en los catálogos"]')
    ok('H2 abre la búsqueda con el nombre del herraje ya escrito y sugiere de los catálogos (primero la caja de menor precio por pieza)',
       'Precio de «%s»' % TC in sh() and inp.input_value() == TC and pg.locator('#sdg .sdsh button.mtr').count() >= 2 and 'Novex' in pg.locator('#sdg .sdsh button.mtr').first.inner_text() and 'Q0.40 c/u' in pg.locator('#sdg .sdsh button.mtr').first.inner_text(), sh()[:300])
    ok('H2b la hoja cabe en el celular', over() and pg.evaluate("(()=>{var b=document.querySelector('#sdg .sdbox').getBoundingClientRect();return b.right<=innerWidth+1&&b.left>=-1})()"))
    e.shot('cat_buscar_precio')
    pg.locator('#sdg .sdsh button.mtr', has_text='caja de 100').first.click(); pg.wait_for_timeout(450)
    ok('H3 tocar un producto pone su precio por pieza (Q0.45) y su tienda (Novex) en el herraje y avisa',
       P("return [P.matHwPrice({n:a}),P.matHwStore({n:a}),P.matHwStoreOwn(a)]", TC) == [.45, 'Novex', True] and pg.locator('#sdg .sdsh').count() == 0 and '«%s»: Q0.45 c/u en Novex' % TC in sdg(), (P("return [P.matHwPrice({n:a}),P.matHwStore({n:a})]", TC), sdg()[-200:]))
    ok('H4 el despiece ya lo muestra: la casilla de tienda dice Novex, el precio 0.45 y «Para comprar» lo suma con su tienda',
       pg.locator('#sdg input[aria-label="Tienda de «%s»"]' % TC).input_value() == 'Novex' and pg.locator('#sdg input[aria-label^="Precio de «%s"]' % TC).input_value() == '0.45' and '· Novex' in sdg(), sdg()[-500:])
    # sin resultados: ofrece subir un catálogo
    pg.locator('#sdg button[aria-label^="Buscar el precio de «Bisagras»"]').first.click(); pg.wait_for_timeout(300)
    inp = pg.locator('#sdg .sdsh input[aria-label="Buscar en los catálogos"]')
    inp.fill('zzzz'); pg.wait_for_timeout(250)
    ok('H5 si no hay nada lo dice y ofrece «Subir catálogo» y «Ver catálogos»', 'No encontré eso' in sh() and pg.locator('#sdg .sdsh :is(button,label):has-text("Subir catálogo")').count() == 1 and pg.locator('#sdg .sdsh button:has-text("Ver catálogos")').count() == 1)
    inp.fill('bisagra'); pg.wait_for_timeout(250)
    ok('H6 al escribir se buscan todas las palabras («bisagra» trae las de San Miguel, con su precio)', pg.locator('#sdg .sdsh button.mtr').count() >= 2 and 'Maderas San Miguel' in pg.locator('#sdg .sdsh button.mtr').first.inner_text(), pg.locator('#sdg .sdsh button.mtr').count())
    pg.locator('#sdg .sdsh button:has-text("Ver catálogos")').click(); pg.wait_for_timeout(400)
    ok('H7 «Ver catálogos» lleva a la pantalla de catálogos', pg.locator('#sdg .sdt:has-text("Catálogos de tiendas")').count() == 1 and pg.locator('#sdg .sdsh').count() == 0)
    # un catálogo en otra moneda avisa
    P("var r=C.parse(a,'usa.json');return C.put(r.cat)", json.dumps({"tienda": "Tienda USA", "moneda": "$", "items": [{"nombre": "Jaladera barra 128 mm", "precio": 3}]}))
    pg.locator('#sdg input[aria-label="Buscar en los catálogos"]').fill('jaladera'); pg.wait_for_timeout(250)
    ok('H8 un catálogo en otra moneda se nota en el resultado (moneda $)', 'Tienda USA · $3 c/u · moneda $' in sdg(), sdg()[-300:])
    pg.locator('#sdg .sdh .sdx').click(); pg.wait_for_timeout(450)
    jb = pg.locator('#sdg button[aria-label^="Buscar el precio de «Jaladera"]').first
    JN = re.search(r'«(.*)»', jb.get_attribute('aria-label')).group(1)
    jb.click(); pg.wait_for_timeout(300)
    pg.locator('#sdg .sdsh input[aria-label="Buscar en los catálogos"]').fill('jaladera barra'); pg.wait_for_timeout(250)
    pg.locator('#sdg .sdsh button.mtr', has_text='Tienda USA').first.click(); pg.wait_for_timeout(450)
    ok('H8b si se toma un precio de un catálogo en otra moneda, el aviso lo dice (Ojo: ese catálogo está en $ y el plano usa Q)', 'Ojo: ese catálogo está en $ y el plano usa Q' in sdg() and P("return P.matHwStore({n:a})", JN) == 'Tienda USA', sdg()[-300:])
    ls0 = pg.evaluate("Object.keys(localStorage).filter(function(k){return /-(mat|cat)$/.test(k)}).map(function(k){return k+':'+localStorage.getItem(k).length})")
    reload(pg)
    hw = P("return [P.matHwPrice({n:a}),P.matHwStore({n:a})]", TC)
    ok('H9 el precio y la tienda del herraje quedan guardados en el aparato y sobreviven al recargar', hw == [.45, 'Novex'], (hw, ls0))
    ok('H10 «matTiendas» suma las tiendas de los catálogos (Novex ya estaba; Tienda USA se agrega)', 'Tienda USA' in P("return P.matTiendas()") and P("return P.matTiendas().filter(function(t){return t==='Novex'}).length") == 1, (P("return P.matTiendas()"), P("return C.list()")))

    ok('Z1 no hubo errores de consola ni de página', not errs and not [x for x in e.errs if x[0] == 'pageerror'], (errs[:2], e.errs[:2]))
    e.close()

    # ---------- 7) la carpeta «catalogos» del sitio (por http: un servidor de esta prueba) ----------
    site = os.path.join(TMP, 'site')
    os.makedirs(os.path.join(site, 'catalogos'))
    shutil.copy(os.path.join(ROOT, 'index.html'), site)
    for f in os.listdir(os.path.join(ROOT, 'catalogos')):
        shutil.copy(os.path.join(ROOT, 'catalogos', f), os.path.join(site, 'catalogos', f))
    open(os.path.join(site, 'catalogos', 'novex-prueba.csv'), 'w', encoding='utf-8-sig', newline='').write('nombre;precio;unidad;cantidad\nTornillo confirmat 7 × 50 (caja de 100);46;caja;100\nBisagra cazoleta 35 mm;11;pza;1\n')
    open(os.path.join(site, 'catalogos', 'cemaco.json'), 'w', encoding='utf-8').write(json.dumps({"catalogo": 1, "tienda": "cemaco", "moneda": "Q", "items": [{"nombre": "Pata niveladora 100 mm", "precio": 14}]}))
    open(os.path.join(site, 'catalogos', 'epa-lista.xlsx'), 'wb').write(make_xlsx(rows))
    open(os.path.join(site, 'secreto.json'), 'w').write(json.dumps({"tienda": "NoDebeLeerse", "items": [{"nombre": "x", "precio": 1}]}))
    idx = {"catalogos": [{"archivo": "maderas-san-miguel.json"}, {"archivo": "novex-prueba.csv"}, "cemaco.json", {"archivo": "epa-lista.xlsx"}, {"archivo": "../secreto.json"}, {"archivo": "falta.json"}, {"archivo": "carpeta/otro.json"}, {"archivo": "malo.exe"}]}
    open(os.path.join(site, 'catalogos', 'index.json'), 'w', encoding='utf-8').write(json.dumps(idx))
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', site], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.2)
        e2 = Ed(p, mobile=True, w=390, h=844)
        pg2 = e2.pg
        pg2.goto('http://127.0.0.1:%d/index.html' % port); pg2.wait_for_timeout(2500)
        P2 = lambda js, arg=None: pg2.evaluate("(a)=>{var P=window.__plano,C=P.catApi;" + js + "}", arg)
        fs = P2("return C.folderState()")
        L = P2("return C.list()")
        by = {x['tienda']: x for x in L}
        ok('F1 con el sitio servido por http la página lee la carpeta sola: 4 catálogos (San Miguel, Novex, Cemaco y el Excel de EPA); no lee «../», subcarpetas, .exe ni archivos que faltan',
           fs == {'st': 'ok', 'n': 4} and set(by) == {'Maderas San Miguel', 'Novex', 'Cemaco', 'EPA'} and 'NoDebeLeerse' not in by, (fs, L))
        ok('F2 los de la carpeta dicen «carpeta»; el de San Miguel de la carpeta reemplaza al que trae la biblioteca; el Excel se leyó (3 productos)',
           all(by[t]['o'] == 'carpeta' for t in by) and by['Maderas San Miguel']['n'] == len(json.load(open(os.path.join(ROOT, 'catalogos', 'maderas-san-miguel.json'), encoding='utf-8'))['items']) and by['EPA']['n'] == 3 and by['Novex']['n'] == 2 and by['Cemaco']['n'] == 1, by)
        ok('F3 el CSV de la carpeta con BOM y «;» se leyó bien (Novex: Q46 por caja de 100)', any('Q46' in x['n'] or x['p'] == 46 for x in P2("return C.search('tornillo confirmat',{all:true})")))
        P2("var r=C.parse(a,'novex-propio.csv');return C.put(r.cat)", 'nombre,precio\nTornillo confirmat 7 × 50 (caja de 100),50\n')
        L = P2("return C.list()")
        nv = [x for x in L if x['tienda'] == 'Novex']
        ok('F4 si subes la misma tienda, el tuyo gana al de la carpeta (un solo Novex, «propio»)', len(nv) == 1 and nv[0]['o'] == 'propio' and nv[0]['n'] == 1, nv)
        ok('F5 las tiendas de la carpeta también salen como sugerencia de tienda (Cemaco, EPA, Novex, sin repetir)', P2("return P.matTiendas()") == ['Maderas San Miguel', 'CELASA', 'Novex', 'EPA', 'Cemaco'], P2("return P.matTiendas()"))
        ok('F6 sin errores de página en el sitio servido', not [x for x in e2.errs if x[0] == 'pageerror'], e2.errs[:2])
        e2.close()
        # una carpeta sin index.json o sin catalogos: la página funciona igual
        os.remove(os.path.join(site, 'catalogos', 'index.json'))
        e3 = Ed(p, mobile=True, w=390, h=844)
        e3.pg.goto('http://127.0.0.1:%d/index.html' % port); e3.pg.wait_for_timeout(2000)
        fs3 = e3.pg.evaluate("window.__plano.catApi.folderState()")
        L3 = e3.pg.evaluate("window.__plano.catApi.list()")
        ok('F7 si falta index.json no pasa nada: queda el catálogo de San Miguel que ya trae la página (incluido)', fs3['n'] == 0 and [(x['tienda'], x['o']) for x in L3] == [('Maderas San Miguel', 'incluido')] and not [x for x in e3.errs if x[0] == 'pageerror'], (fs3, L3))
        e3.close()
    finally:
        srv.terminate()
        try:
            srv.wait(5)
        except Exception:
            srv.kill()

# ---------- 8) el service worker: los catálogos se piden primero a la red ----------
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
ok('W1 el service worker trae la regla de la carpeta «catalogos» (primero la red, así llegan los precios nuevos)', 'catalogos' in sw and 'no-cache' in sw and 'respondWith' in sw)
r = subprocess.run(['node', '--check', os.path.join(ROOT, 'sw.js')], capture_output=True, text=True)
ok('W2 el service worker no tiene errores de sintaxis', r.returncode == 0, r.stderr[:200])
shutil.rmtree(TMP, ignore_errors=True)
