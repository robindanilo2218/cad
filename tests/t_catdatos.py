"""Los archivos de precios que trae la carpeta «catalogos» del sitio (San Miguel, Novex, EPA, Cemaco y CELASA): válidos, sin códigos ni nombres
repetidos, la página los lee todos y «Buscar precio» encuentra herrajes en cada tienda con los nombres que usa el despiece. Solo lo nuevo."""
import sys, json, os, re, socket, subprocess, time, shutil, tempfile, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()


CAT = os.path.join(ROOT, 'catalogos')
idx = json.load(open(os.path.join(CAT, 'index.json'), encoding='utf-8'))['catalogos']
files = {}
for e in idx:
    files[e['tienda']] = json.load(open(os.path.join(CAT, e['archivo']), encoding='utf-8'))
ok('A1 el índice de la carpeta lista las 5 tiendas y cada archivo trae su nombre de tienda, moneda Q y fecha',
   set(files) == {'Maderas San Miguel', 'Novex', 'EPA', 'Cemaco', 'CELASA'} and all(d['tienda'] == t and d['moneda'] == 'Q' and re.match(r'^\d{4}-\d\d-\d\d$', d['fecha']) for t, d in files.items()), list(files))
bad = []
for t, d in files.items():
    cods = [i['codigo'] for i in d['items'] if i.get('codigo')]
    noms = [norm(i['nombre']) for i in d['items']]
    if len(cods) != len(set(cods)): bad.append((t, 'codigo repetido'))
    if len(noms) != len(set(noms)): bad.append((t, 'nombre repetido'))
    for i in d['items']:
        if not (isinstance(i['precio'], (int, float)) and 0 < i['precio'] < 5000) or not i.get('categoria') or not i['nombre'].strip(): bad.append((t, i['nombre']))
        if i.get('cantidad', 1) < 1 or i.get('unidad', 'pza') == '': bad.append((t, 'cantidad/unidad', i['nombre']))
bad = [b for b in bad if b != ('Maderas San Miguel', 'nombre repetido')]            # «Melamina blanca 16 mm» (dos marcas) ya venía repetida en las 99 de antes
nuevos = [norm(i['nombre']) for i in files['Maderas San Miguel']['items'][99:]]
ok('A2 sin códigos ni nombres repetidos dentro de cada tienda (en San Miguel, los herrajes nuevos), precios entre 0 y 5000 y todos con categoría; la categoría cabe en 24 letras (la página la corta ahí)',
   not bad and len(nuevos) == len(set(nuevos)) and all(len(i['categoria']) <= 24 for t, d in files.items() for i in d['items'][(99 if t == 'Maderas San Miguel' else 0):]), bad[:4])
sm = files['Maderas San Miguel']['items']
ok('A3 San Miguel conserva sus 99 productos de antes (maderas, tapacanto, puertas) en el mismo orden y suma herrajes con código de la tienda',
   len(sm) > 99 and not any(re.match(r'^F\d+-', i.get('codigo', '')) for i in sm[:99]) and sum(1 for i in sm[99:] if re.match(r'^F\d+-\d+', i.get('codigo', ''))) > 150, (len(sm), sm[0].get('codigo')))
ok('A4 los rieles de gaveta que se venden por par van como 1 par (el despiece cuenta «Correderas (par)»), no como 2 piezas',
   all(i.get('cantidad', 1) == 1 for d in files.values() for i in d['items'] if i['categoria'].startswith('Correderas')), [i['nombre'] for d in files.values() for i in d['items'] if i['categoria'].startswith('Correderas') and i.get('cantidad', 1) != 1][:3])

TMP = tempfile.mkdtemp(prefix='catdatos_')
site = os.path.join(TMP, 'site')
shutil.copytree(CAT, os.path.join(site, 'catalogos'))
shutil.copy(os.path.join(ROOT, 'index.html'), site)
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', site], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(1.2)
    with sync_playwright() as p:
        e = Ed(p, mobile=True, w=390, h=844)
        pg = e.pg
        pg.goto('http://127.0.0.1:%d/index.html' % port)
        pg.wait_for_function("window.__booted===true", timeout=15000)
        pg.wait_for_timeout(2500)
        P = lambda js, arg=None: pg.evaluate("(a)=>{var P=window.__plano,C=P.catApi;" + js + "}", arg)
        fs = P("return C.folderState()")
        L = {x['tienda']: x for x in P("return C.list()")}
        ok('B1 la página lee la carpeta sola: 5 catálogos, ninguno roto', fs == {'st': 'ok', 'n': 5} and P("return C.folderBad()") == 0, (fs, P("return C.folderBad()")))
        ok('B2 cada tienda trae en la página todos sus productos (ninguno se pierde al leerlo)',
           all(L[t]['n'] == len(d['items']) and L[t]['o'] == 'carpeta' for t, d in files.items()), {t: (L[t]['n'], len(d['items'])) for t, d in files.items()})
        qs = {'Patas niveladoras': 2, 'Jaladeras': 3, 'Bisagras': 4, 'Correderas (par)': 4, 'Soportes de repisa': 3, 'Escuadras o tornillos de unión': 3,
              'Tornillos para madera': 3, 'Tacos y tornillos para la pared': 3, 'Cola blanca para madera': 2, 'Espuma de poliuretano': 2, 'Silicón': 2,
              'Barra para colgar ropa': 2, 'Soportes de la barra': 2, 'Herrajes para colgar': 1, 'Pasacables': 1}
        res = {}
        for q, mn in qs.items():
            r = P("return C.search(a,{noParen:true,limit:200})", q)
            res[q] = sorted(set(x['t'] for x in r))
            ok('C %-34s %3d productos de %d tiendas: %s' % (q, len(r), len(res[q]), ', '.join(res[q])), len(res[q]) >= mn, '')
        ok('D1 los precios por unidad de «Buscar precio» tienen sentido (bisagras entre Q1 y Q80 c/u; rieles entre Q8 y Q200 el par; jaladeras entre Q1 y Q150)',
           all(1 <= x['up'] <= 80 for x in P("return C.search('Bisagras',{noParen:true,limit:200})")) and
           all(8 <= x['up'] <= 200 for x in P("return C.search('Correderas (par)',{noParen:true,limit:200})") if x['n'].lower().startswith(('riel', 'set de 2 rieles', 'kit de riel'))) and
           all(1 <= x['up'] <= 150 for x in P("return C.search('Jaladeras',{noParen:true,limit:200})")), '')
        ok('E1 sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:2])
        e.close()
finally:
    srv.terminate()
    try:
        srv.wait(5)
    except Exception:
        srv.kill()
    shutil.rmtree(TMP, ignore_errors=True)
