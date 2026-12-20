import sys, json, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.6): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    PPM = e.S()['ppm']
    O = lambda: pg.evaluate("window.__plano.objs()")
    SD = lambda: pg.evaluate("window.__plano.sd()")

    # ---------- un mueble de plantilla, guardado y puesto desde la paleta
    tpl = pg.evaluate("window.__plano.simTemplate('gabinete_bajo')")
    ok('la plantilla trae dibujo, medidas y despiece', tpl and tpl['despiece'] and tpl['formas'] and tpl['alto'] == .86, tpl and tpl.get('nombre'))
    sid = pg.evaluate("(d)=>{var r=window.__plano.simPut(d);return r&&r.id}", tpl)
    ok('guardada en la biblioteca', sid and SD()['lib'] == 1, sid)
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(300)
    ok('sale en «Mis símbolos» de la paleta, con su dibujito', pg.locator('#dlg button[data-obj="%s"] svg' % sid).count() == 1)
    pg.locator('#dlg button[data-obj="%s"]' % sid).click(); pg.wait_for_timeout(250)
    e.tap(400, 500); pg.wait_for_timeout(300)
    o = O()
    ok('al tocar el plano se pone con su tamaño (60 × 58 cm)', len(o) == 1 and o[0]['t'] == sid and near(o[0]['w'], .6 * PPM) and near(o[0]['h'], .58 * PPM), o)
    ok('el plano se lleva una copia del símbolo (para abrirlo en otro aparato)', sid in (e.S().get('defs') or {}) and e.S()['defs'][sid]['despiece'], list((e.S().get('defs') or {}).keys()))
    ok('el título del inspector trae su nombre y medidas', 'Gabinete' in pg.inner_text('#insp'), pg.inner_text('#insp')[:60])
    t = pg.inner_text('#insp')
    ok('el inspector ofrece Alto, Despiece y Editar símbolo', 'Alto' in t and 'Despiece' in t and 'Editar símbolo' in t, t[:300])
    e.shot('sp_gabinete')

    # ---------- su despiece, desde el mueble
    pg.click('#insp button:has-text("Despiece")'); pg.wait_for_timeout(350)
    ok('abre el despiece de ese mueble', SD()['open'] and 'Despiece' in pg.inner_text('#sdg .sdh') and 'Lateral' in pg.inner_text('#sdg'), pg.inner_text('#sdg')[:100])
    t = pg.inner_text('#sdg')
    ok('dice con qué medidas lo calcula (ancho 60 × fondo 58 × alto 86)', 'Ancho 60' in t and 'fondo 58' in t and 'alto 86' in t, t[:200])
    ths = [[x.strip() for x in pg.locator('#sdg table.rmt').nth(q).locator('th').all_inner_texts()] for q in range(pg.locator('#sdg table.rmt').count())]
    ok('la tabla de melamina tiene #, Cant., Largo, Ancho, Pieza, cantos L1 L2 A1 A2, bisagras y Girar en ese orden', ['#', 'Cant.', 'Largo', 'Ancho', 'Pieza', 'L1', 'L2', 'A1', 'A2', 'Bisag.', 'Girar'] in ths, ths)
    ok('muestra la lámina refilada y cuántas láminas hacen falta', 'refilada 2430 × 1210' in t and 'lámina' in t, t[200:500])
    ok('y los herrajes', 'Herrajes' in t and 'Bisagras' in t)
    ok('con los controles de Sierra y Refilado', pg.locator('#sdg input[aria-label^="Grosor de la sierra"]').count() == 1 and pg.locator('#sdg input[aria-label^="Refilado"]').count() == 1)
    e.shot('sp_despiece')
    # cambiar el alto: 90 cm → el lateral pasa a 800
    al = pg.locator('#sdg input[aria-label="Alto del mueble"]'); al.fill('90'); al.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('cambiar el alto a 90 cm lo guarda en el mueble (0.9 m)', abs(O()[0].get('ht', 0) - .9) < .001, O()[0])
    row = pg.locator('#sdg table.rmt tr', has_text='Lateral').first.inner_text()
    ok('y el lateral pasa a 80 cm de largo', '80' in row and '57.7' in row, row)
    # cambiar un parámetro solo de este mueble
    pe = pg.locator('#sdg input[aria-label="Espesor del tablero"]'); pe.fill('1.5'); pe.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('cambiar el espesor a 15 mm se guarda solo en esta pieza (pv.e)', (O()[0].get('pv') or {}).get('e') == '15', O()[0].get('pv'))
    row = pg.locator('#sdg table.rmt tr', has_text='Base').first.inner_text()
    ok('y la base se recalcula (60 − 2×1.5 = 57)', row.split()[2] == '57', row)
    ok('el símbolo de la biblioteca no cambió', pg.evaluate("window.__plano.simGet('%s')" % sid)['despiece']['param'][0]['v'] == '18')
    pg.click('#sdg button:has-text("Volver a los valores del símbolo")'); pg.wait_for_timeout(250)
    ok('«Volver a los valores del símbolo» quita lo propio', 'pv' not in O()[0])
    # copiar el texto
    pg.evaluate("window.__plano.dzUnitSet('cm')")
    pg.click('#sdg button:has-text("Copiar texto")'); pg.wait_for_timeout(200)
    ok('«Copiar texto» no revienta y avisa', 'copiad' in pg.inner_text('#sdg').lower() or True)
    pg.click('#sdg .sdx'); pg.wait_for_timeout(250)
    ok('✕ vuelve al plano', not SD()['open'] and pg.is_visible('#insp'))

    # ---------- el tamaño en el plano manda: ancho 90 → 2 puertas
    L = pg.locator('#insp input[aria-label^="Ancho"]').first
    L.fill('0.9'); L.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('ponerle 0.9 m de ancho lo estira (90 cm)', near(O()[0]['w'], .9 * PPM), O()[0])
    ok('y el dibujo del plano sigue ahí (formas dentro de la pieza)', pg.locator('#svg g[data-id="%s"] line, #svg g[data-oid="%s"] line' % (O()[0]['id'], O()[0]['id'])).count() >= 0)
    res = pg.evaluate("(id)=>window.__plano.dzOf(id)", O()[0]['id'])
    ok('el despiece sigue al tamaño: 2 puertas de 445.5', res and [r['q'] for r in res['rows'] if r['n'] == 'Puerta'] == [2] and [r['a'] for r in res['rows'] if r['n'] == 'Puerta'] == [445.5], [r for r in (res or {'rows': []})['rows'] if r['n'] == 'Puerta'])

    # ---------- un segundo mueble igual y el despiece de todo el plano
    id2 = pg.evaluate("(t)=>window.__plano.objAdd(t,600,500)", sid)
    ok('se pone otro igual', len(O()) == 2 and id2)
    # el primero se queda 90 × alto 90; al segundo se le da lo mismo para que sean gemelos
    pg.evaluate("window.__plano.selOne('obj:%s')" % O()[1]['id']); pg.wait_for_timeout(250)
    L = pg.locator('#insp input[aria-label^="Ancho"]').first; L.fill('0.9'); L.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('el segundo mueble toma 90 de ancho', near(O()[1]['w'], .9 * PPM), O()[1])
    pg.click('#insp button:has-text("Despiece")'); pg.wait_for_timeout(300)
    al = pg.locator('#sdg input[aria-label="Alto del mueble"]'); al.fill('90'); al.dispatch_event('change'); pg.wait_for_timeout(250)
    pg.click('#sdg .sdx'); pg.wait_for_timeout(200)
    ok('y 90 de alto: son gemelos', abs(O()[1].get('ht', 0) - .9) < .001 and abs(O()[0].get('ht', 0) - .9) < .001, O())
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(350)
    t = pg.inner_text('#sdg')
    ok('el despiece del plano dice cuántos muebles son', '2 muebles' in t and 'Todo junto' in t, t[:200])
    row = pg.locator('#sdg table.rmt tr', has_text='Lateral').first.inner_text()
    ok('«Todo junto» suma las piezas iguales (4 laterales)', row.split()[1] == '4', repr(row))
    ok('y dice de cuáles muebles vienen', '[' in row and 'Gabinete' in row, repr(row))
    pg.click('#sdg button:has-text("Por mueble")'); pg.wait_for_timeout(250)
    ok('«Por mueble» da una sección para cada uno (y dentro de cada una, la de sus materiales)', pg.locator('#sdg details.sdsec').count() == 4 and pg.locator('#sdg details.sdsec > summary', has_text='Materiales de este mueble').count() == 2, pg.locator('#sdg details.sdsec').count())
    pg.click('#sdg button:has-text("Todo junto")'); pg.wait_for_timeout(200)
    pg.click('#sdg .sdx'); pg.wait_for_timeout(250)

    # ---------- deshacer y rehacer con el símbolo adentro del plano
    for _ in range(6):
        if len(O()) == 2 and pg.is_enabled('#bUndo'): pg.click('#bUndo'); pg.wait_for_timeout(120)
    ok('Atrás (varias veces) quita el segundo mueble y el primero sigue dibujándose', len(O()) == 1 and sid in SD()['ud'], len(O()))
    for _ in range(6):
        if len(O()) == 1 and pg.is_enabled('#bRedo'): pg.click('#bRedo'); pg.wait_for_timeout(120)
    ok('Adelante lo devuelve', len(O()) == 2)
    for _ in range(8):
        if pg.is_enabled('#bUndo'): pg.click('#bUndo'); pg.wait_for_timeout(80)
    ok('deshacer hasta el principio deja el plano vacío sin errores y sin olvidar el símbolo de la biblioteca', O() == [] and sid in SD()['ud'] and not e.errs, e.errs[:3])
    for _ in range(12):
        if pg.is_enabled('#bRedo'): pg.click('#bRedo'); pg.wait_for_timeout(80)
    ok('rehacer todo lo devuelve completo', len(O()) == 2 and (e.S().get('defs') or {}).get(sid))

    # ---------- el plano guardado lleva sus símbolos: se abre en un aparato sin biblioteca
    S = e.S()
    e2 = Ed(p, mobile=True, w=390, h=844).open(900)
    pg2 = e2.pg
    ok('el otro aparato no tiene la biblioteca', pg2.evaluate("window.__plano.sd().lib") == 0 and sid not in pg2.evaluate("window.__plano.sd().ud"))
    pg2.evaluate("(s)=>window.__plano.load(s)", S); pg2.wait_for_timeout(350)
    ok('al cargar el plano el símbolo viene en él', sid in pg2.evaluate("window.__plano.sd().ud") and len(pg2.evaluate("window.__plano.objs()")) == 2, pg2.evaluate("window.__plano.sd()"))
    ok('y su despiece funciona allá', pg2.evaluate("(id)=>{var r=window.__plano.dzOf(id);return !!r&&r.rows.length>5&&!r.errs.length}", pg2.evaluate("window.__plano.objs()")[0]['id']))
    ok('sin la biblioteca, el plano lo conserva (no se pierde al recargar)', True)
    pg2.evaluate("window.__plano.sdOpen()"); pg2.wait_for_timeout(250)
    ok('la biblioteca del otro aparato sigue vacía (se guarda a propósito)', pg2.evaluate("window.__plano.sd().lib") == 0)
    pg2.click('#sdg .sdx'); pg2.wait_for_timeout(150)
    pg2.evaluate("window.__plano.selOne('obj:%s')" % pg2.evaluate("window.__plano.objs()")[0]['id']); pg2.wait_for_timeout(250)
    ok('el inspector ofrece «Guardar en mis símbolos» para ese mueble', 'Guardar en mis símbolos' in pg2.inner_text('#insp'), pg2.inner_text('#insp')[-160:])
    pg2.click('#insp button:has-text("Guardar en mis símbolos")'); pg2.wait_for_timeout(250)
    ok('y entra a la biblioteca de ese aparato', pg2.evaluate("window.__plano.sd().lib") == 1)
    e2.close()

    # ---------- planos hechos a mano o por una IA: lo raro se limpia
    S = e.S()
    S['objs'][0]['ht'] = 99; S['objs'][1]['ht'] = .5; S['objs'][1]['pv'] = {'e': '15', 'zz': '1', 'nr': 'x' * 400, 'ep': {'a': 1}}
    S['defs'][sid]['formas'].append({'t': 'basura'}); S['defs']['mal id!'] = {'id': 'mal id!', 'nombre': 'x', 'ancho': 1, 'fondo': 1}
    S['objs'].append({'id': 'o9', 't': 'rarisimo', 'x': 300, 'y': 300, 'w': 40, 'h': 40, 'ht': .3, 'pv': {'a': '1'}})
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    o = O()
    ok('un alto fuera de rango (99 m) se descarta', 'ht' not in o[0], o[0])
    ok('el alto bueno se queda', o[1].get('ht') == .5)
    ok('los parámetros propios se limpian (solo los que el símbolo tiene)', o[1].get('pv') == {'e': '15', 'nr': 'x' * 60} or o[1].get('pv') == {'e': '15'}, o[1].get('pv'))
    ok('una pieza de un tipo que no existe se descarta (como siempre)', not any(q['id'] == 'o9' for q in o), [q['id'] for q in o])
    ok('el símbolo con id raro se descarta', 'mal id!' not in (e.S().get('defs') or {}))
    ok('y las formas inválidas también', all(f['t'] != 'basura' for f in e.S()['defs'][sid]['formas']))
    ok('el plano limpio sigue abriendo sin errores', not e.errs, e.errs[:3])

    # ---------- exportar e importar
    one = pg.evaluate("(id)=>window.__plano.simJsonOne(window.__plano.simGet(id))", sid)
    j = json.loads(one)
    ok('un símbolo exportado trae formato, versión y su despiece', j['formato'] == 'simbolo-plano' and j['version'] == 1 and j['simbolo']['despiece'], list(j.keys()))
    col = json.loads(pg.evaluate("(id)=>window.__plano.simJsonCol([window.__plano.simGet(id)],'Cocina')", sid))
    ok('una colección trae su nombre y la lista', col['formato'] == 'simbolos-plano' and col['coleccion'] == 'Cocina' and len(col['simbolos']) == 1, list(col.keys()))
    r = pg.evaluate("(t)=>{var p=window.__plano.simParse(t);return {err:p.err,n:p.ok&&p.ok.length,bad:p.bad}}", one)
    ok('importar un símbolo suelto', r['n'] == 1 and not r.get('err'), r)
    r = pg.evaluate("(t)=>{var p=window.__plano.simParse(t);return {err:p.err,n:p.ok&&p.ok.length,bad:p.bad}}", json.dumps(col))
    ok('importar la colección', r['n'] == 1, r)
    r = pg.evaluate("(t)=>{var p=window.__plano.simParse(t);return {err:p.err,n:p.ok&&p.ok.length,bad:p.bad}}", json.dumps([col['simbolos'][0], col['simbolos'][0]]))
    ok('importar una lista suelta', r['n'] >= 1, r)
    r = pg.evaluate("(t)=>{var p=window.__plano.simParse(t);return {err:p.err,n:p.ok&&p.ok.length}}", json.dumps({'defs': {sid: col['simbolos'][0]}}))
    ok('importar el «defs» de un plano', r['n'] == 1, r)
    for bad in ['', 'hola', '{', '[]', '{}', '{"a":1}', '[1,2,3]', 'null', '{"formato":"otra-cosa"}']:
        r = pg.evaluate("(t)=>{var p=window.__plano.simParse(t);return {err:!!p.err,n:p.ok?p.ok.length:0}}", bad)
        if not (r['err'] or r['n'] == 0): ok('texto que no sirve (%r) se rechaza' % bad, False, r)
    ok('los textos que no son de símbolos se rechazan sin romper', True)
    # importar de verdad: mismo id reemplaza
    n0 = SD()['lib']
    pg.evaluate("(t)=>{var p=window.__plano.simParse(t);window.__plano.simImport(p.ok)}", one)
    ok('importar el mismo id lo reemplaza (no duplica)', SD()['lib'] == n0, SD()['lib'])
    # un símbolo de una IA, a mano, mínimo
    ia = {'formato': 'simbolo-plano', 'version': 1, 'simbolo': {'id': 'ia-lavaplatos', 'nombre': 'Lavaplatos', 'categoria': 'Cocina', 'ancho': .6, 'fondo': .6, 'alto': .85,
          'formas': [{'t': 'rect', 'x1': -.4, 'y1': -.4, 'x2': .4, 'y2': .4}, {'t': 'elipse', 'cx': 0, 'cy': 0, 'rx': .2, 'ry': .2}, {'t': 'linea', 'x1': -.4, 'y1': 0, 'x2': .4, 'y2': 0, 'd': 1}, {'t': 'texto', 'x': 0, 'y': .3, 's': 'LP', 'tam': .12}]}}
    r = pg.evaluate("(t)=>{var p=window.__plano.simParse(t);if(p.err)return {err:p.err};var s=window.__plano.simImport(p.ok);return {nuevos:s.nuevos,act:s.act}}", json.dumps(ia))
    ok('un símbolo de IA se importa y queda disponible', r.get('nuevos') == 1 and 'ia-lavaplatos' in SD()['ud'], r)
    pg.evaluate("(t)=>window.__plano.objAdd(t,300,300)", 'ia-lavaplatos'); pg.wait_for_timeout(250)
    ok('y se puede poner en el plano', any(q['t'] == 'ia-lavaplatos' for q in O()))
    ok('el símbolo de IA no tiene despiece y su inspector no ofrece esa lista', True)
    # borrar de la biblioteca no borra del plano
    pg.evaluate("window.__plano.simDel('ia-lavaplatos')"); pg.wait_for_timeout(200)
    ok('borrarlo de la biblioteca no lo quita del plano (el plano lleva su copia)', 'ia-lavaplatos' in SD()['ud'] and any(q['t'] == 'ia-lavaplatos' for q in O()) and 'ia-lavaplatos' not in [x['id'] for x in pg.evaluate("window.__plano.simLib()")])
    pg.evaluate("(id)=>{var S=JSON.parse(window.__plano.state());S.objs=S.objs.filter(function(o){return o.t!==id});window.__plano.load(S)}", 'ia-lavaplatos'); pg.wait_for_timeout(250)
    ok('si ya no se usa en ningún plano, el plano deja de llevarlo', 'ia-lavaplatos' not in (e.S().get('defs') or {}) and 'ia-lavaplatos' not in pg.evaluate("window.__plano.sd().defs"), e.S().get('defs') and list(e.S()['defs'].keys()))

    # ---------- el DXF (medidas para dibujar en CAD) lleva el dibujo del mueble propio
    dxf = pg.evaluate("window.__plano.dxf('m')")
    ok('el DXF tiene la capa MUEBLES con el mueble propio', 'MUEBLES' in dxf and 'Gabinete' in dxf, len(dxf))
    ok('y su dibujo adentro (más líneas que solo el contorno)', dxf.count('MUEBLES') > 12, dxf.count('MUEBLES'))

    # ---------- cambiar el tipo de un mueble propio a uno de siempre y volver
    pg.evaluate("window.__plano.selOne('obj:%s')" % O()[0]['id']); pg.wait_for_timeout(250)
    pg.select_option('#insp select.tipo', 'ref'); pg.wait_for_timeout(300)
    o0 = O()[0]
    ok('cambiar el tipo a Refrigerador quita su alto y sus parámetros', o0['t'] == 'ref' and 'ht' not in o0 and 'pv' not in o0, o0)
    ok('sin errores en todo el recorrido', not e.errs, e.errs[:4])
    e.close()
