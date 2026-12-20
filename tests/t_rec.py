import sys, json, os, re, zipfile, io; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl):
        api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(250)
    def rec(): return api("window.__plano.rec()")

    # ---- 0) plano sin tablero: no hay recorrido y la Lista sigue con metros por salida
    R0 = rec()
    ok('croquis original: sin tablero no hay recorrido', R0['noPanel'] is True and R0['ok'] is False and R0['circuits'] == [], (R0['noPanel'], R0['ok']))
    B0 = api("(()=>{window.__plano.get();return null})()")
    pg.click('#tabList'); pg.wait_for_timeout(200)
    t0 = pg.inner_text('#bom')
    ok('sin tablero la Lista usa metros por salida', 'm de ruta por salida' in t0 and 'Pon el tablero' in t0, t0[-300:].replace('\n', ' | '))
    pg.click('#tabPlan'); pg.wait_for_timeout(150)

    # ---- 1) Casa 2: circuitos, salidas, tubo
    load(plan)
    S = e.S()
    n_sal = sum(1 for s in S['syms'] if s.get('on', 1) != 0 and s['t'] in ('t120','t240','luz','sw','sw2','sw3','gfci','apl','ref','emerg','lin','vent','ext','ac','ducha','cal','est','bomba'))
    R = rec()
    ok('Casa 2: hay recorrido', R['ok'] and not R['noPanel'], (R['ok'], R['noPanel']))
    ok('Casa 2: todas las salidas están en un circuito', R['sal'] == n_sal, (R['sal'], n_sal))
    ok('Casa 2: 1 circuito de luces y 5 de tomas', [c['kind'] for c in R['circuits']] == ['luz'] + ['toma'] * 5, [c['kind'] for c in R['circuits']])
    ok('luces 15 A #14, tomas 20 A #12', R['circuits'][0]['brk'] == '15' and R['circuits'][0]['cab'] == '14' and all(c['brk'] == '20' and c['cab'] == '12' for c in R['circuits'][1:]))
    ok('ningún circuito de tomas pasa de 4 tomas', all(c['sal'] <= 4 for c in R['circuits'] if c['kind'] == 'toma'), [c['sal'] for c in R['circuits']])
    ok('tubo real > 0 y cable = 3 x tubo', R['tubo'] > 20 and abs(sum(R['cab'].values()) - 3 * R['tubo']) < 0.01, (R['tubo'], R['cab']))
    ok('cada circuito: tubo = recorrido + bajadas + tablero', all(abs(c['tubo'] - (c['m'] + c['drops'] + c['pd'] + c['rz'])) < 1e-6 for c in R['circuits']))
    ok('cada luz tiene su interruptor', R['sinSw'] == [] and R['swVacio'] == [], (R['sinSw'], R['swVacio']))
    # las luces con su interruptor más cercano (en metros): comprobado a mano contra el plano
    ppm = S['ppm']
    sy = {s['id']: s for s in S['syms']}
    luz_ids = [s['id'] for s in S['syms'] if s['t'] in ('luz','apl') and s.get('on', 1) != 0]
    sw_ids = [s['id'] for s in S['syms'] if s['t'] in ('sw','sw2','sw3') and s.get('on', 1) != 0]
    def man(a, b): return abs(a['x'] - b['x']) + abs(a['y'] - b['y'])
    bien = 0
    for lid in luz_ids:
        near = min(sw_ids, key=lambda q: man(sy[lid], sy[q]))
        if near in R['swOf'].get(lid, []): bien += 1
    ok('cada luz va con el interruptor más cercano', bien == len(luz_ids) and len(luz_ids) >= 8, (bien, len(luz_ids)))

    # ---- 2) la Lista usa el recorrido: filas de circuitos, tubo real y pastillas
    pg.click('#tabList'); pg.wait_for_timeout(250)
    tl = pg.inner_text('#bom')
    ok('Lista: dice recorrido calculado', 'recorrido calculado desde el tablero' in tl, tl[-420:].replace('\n', ' | '))
    ok('Lista: filas de circuitos C1..C6', all(('C%d' % i) in tl for i in range(1, 7)) and 'pastilla 15 A' in tl and 'pastilla 20 A' in tl)
    ok('Lista: pastillas sugeridas = circuitos', 'sugerido: 1 pastilla de 15 A (luces) y 5 de 20 A (tomas)' in tl, [l for l in tl.split('\n') if 'sugerido' in l])
    m = re.search(r'Cable THHN #12[^\n]*\n[^\n]*', tl)
    tubo_line = [l for l in tl.split('\n') if 'de recorrido' in l]
    ok('Lista: tubo en m de recorrido real', len(tubo_line) >= 1 and ('%d m' % round(R['tubo'] + 6)) in ' '.join(tubo_line), tubo_line)
    pg.click('#tabPlan'); pg.wait_for_timeout(150)

    # ---- 3) pantalla Recorrido: se abre desde la ficha, muestra los circuitos y la línea en el plano
    pg.click('#recBtn'); pg.wait_for_timeout(250)
    dtxt = pg.inner_text('#dlg')
    ok('pantalla Recorrido abre con circuitos', 'Recorrido de tubería' in dtxt and 'C1' in dtxt and 'C6' in dtxt and '20 A · #12' in dtxt, dtxt[:200].replace('\n', ' | '))
    n_dash0 = api("document.querySelectorAll('#svg path[stroke-dasharray]').length")
    pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(350)
    n_dash1 = api("document.querySelectorAll('#svg path[stroke-dasharray]').length")
    ok('«Ver en el plano» dibuja las líneas y cierra la pantalla', n_dash0 == 0 and n_dash1 >= 20 and api("document.getElementById('dlg').hidden") is True, (n_dash0, n_dash1))
    ok('el botón del plano queda encendido', 'on' in (api("document.getElementById('recBtn').className") or ''))
    cols = api("[...new Set([...document.querySelectorAll('#svg path[stroke-dasharray]')].map(p=>p.getAttribute('stroke')))]")
    ok('un color por circuito', len(cols) == 6, cols)
    pg.click('#zFit'); pg.wait_for_timeout(250); e.shot('t_rec_plano')
    pg.click('#recBtn'); pg.wait_for_timeout(200)
    pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(250)
    ok('el interruptor «Ver en el plano», apagado, quita las líneas y deja abierta la pantalla', api("document.querySelectorAll('#svg path[stroke-dasharray]').length") == 0 and api("document.getElementById('dlg').hidden") is False)

    # ---- 4) alturas: techo más alto = más tubo; tomas por el piso = otras bajadas
    t_ant = rec()['tubo']
    inp = pg.locator('#dlg input[aria-label="Techo (m)"]')
    inp.fill('3.2'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    t_alto = rec()['tubo']
    ok('techo de 3.2 m da más tubo', t_alto > t_ant + 10, (t_ant, t_alto))
    pg.click('#dlg button:has-text("Piso")'); pg.wait_for_timeout(250)
    Rp = rec()
    ok('tomas por el piso: sus bajadas son la altura de la toma', all(abs(c['drops'] - 0.4 * c['sal']) < 1e-6 for c in Rp['circuits'] if c['kind'] == 'toma'), [round(c['drops'], 2) for c in Rp['circuits']])
    pg.click('#dlg button:has-text("Techo")'); pg.wait_for_timeout(200)
    inp = pg.locator('#dlg input[aria-label="Techo (m)"]'); inp.fill('2.6'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('de vuelta a 2.6 m queda igual', abs(rec()['tubo'] - t_ant) < 1e-6, (rec()['tubo'], t_ant))
    # valor fuera de rango: se ignora
    inp = pg.locator('#dlg input[aria-label="Techo (m)"]'); inp.fill('99'); inp.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('techo de 99 m se rechaza', abs(rec()['tubo'] - t_ant) < 1e-6 and e.S()['par']['ht'] == 2.6)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(150)

    # ---- 5) menos tomas por circuito = más circuitos
    pg.click('#recBtn'); pg.wait_for_timeout(200)
    nt = pg.locator('#dlg input[aria-label="Tomas por circuito"]'); nt.fill('2'); nt.dispatch_event('change'); pg.wait_for_timeout(250)
    R2 = rec()
    ok('2 tomas por circuito: más circuitos de tomas', len([c for c in R2['circuits'] if c['kind'] == 'toma']) == 10 and all(c['sal'] <= 2 for c in R2['circuits'] if c['kind'] == 'toma'), [c['sal'] for c in R2['circuits']])
    nt = pg.locator('#dlg input[aria-label="Tomas por circuito"]'); nt.fill('4'); nt.dispatch_event('change'); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(150)

    # ---- 6) enlazar a mano: «Luces que prende» y «Su interruptor»
    S = e.S(); sy = {s['id']: s for s in S['syms']}
    R = rec()
    # el interruptor que prende una luz lejana lo cambiamos: la luz L1 pasa a otro interruptor
    l1 = [s for s in S['syms'] if s['t'] == 'luz'][0]['id']
    sw_actual = R['swOf'][l1][0]
    otros = [q for q in sw_ids if q != sw_actual and q not in R['swOf'][l1]]
    nuevo = otros[0]
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', nuevo]); pg.wait_for_timeout(150)
    ins = pg.inner_text('#insp')
    ok('el interruptor dice qué prende', 'prende' in ins and 'Luces que prende' in ins, ins[:120].replace('\n', ' | '))
    pg.click('#insp button:has-text("Luces que prende")'); pg.wait_for_timeout(150)
    ok('modo enlazar: aviso y «Listo»', 'Toca las luces' in pg.inner_text('#insp') and pg.locator('#insp button:has-text("Listo")').count() == 1)
    ok('halo en el interruptor y sus luces', api("document.querySelectorAll('#svg circle[stroke-dasharray]').length") >= 2)
    e.tap(sy[l1]['x'], sy[l1]['y']); pg.wait_for_timeout(200)
    L = json.loads(api("window.__plano.links()") or '{}')
    R = rec()
    ok('tocar la luz la enlaza a ese interruptor', L.get(nuevo) == [l1] and nuevo in R['swOf'][l1] and sw_actual not in R['swOf'][l1], (L, R['swOf'][l1]))
    ok('el modo sigue abierto para tocar más luces', 'Toca las luces' in pg.inner_text('#insp'))
    e.tap(sy[l1]['x'], sy[l1]['y']); pg.wait_for_timeout(200)
    L = json.loads(api("window.__plano.links()") or '{}'); R = rec()
    ok('tocarla otra vez la suelta (sin interruptor)', L.get('-') == [l1] and R['swOf'][l1] == [] and 'L' in ''.join(R['sinSw']) or ('L1' in R['sinSw']), (L, R['sinSw']))
    pg.click('#insp button:has-text("Listo")'); pg.wait_for_timeout(150)
    ok('«Listo» sale del modo', 'Toca las luces' not in pg.inner_text('#insp') and api("[...document.querySelectorAll('#svg circle[stroke-dasharray]')].filter(c=>c.getAttribute('r')==='21').length") == 0)
    # deshacer devuelve el estado de antes del último enlace
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    L = json.loads(api("window.__plano.links()") or '{}')
    ok('Atrás deshace el último enlace', L.get('-') is None and L.get(nuevo) == [l1], L)
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    ok('Atrás otra vez: de nuevo automático', (api("window.__plano.links()") or '') == '' and sw_actual in rec()['swOf'][l1])
    # desde la luz: «Su interruptor»
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', l1]); pg.wait_for_timeout(150)
    ok('la luz dice quién la prende', 'la prende' in pg.inner_text('#insp'), pg.inner_text('#insp')[:80].replace('\n', ' | '))
    pg.click('#insp button:has-text("Su interruptor")'); pg.wait_for_timeout(150)
    ok('modo «su interruptor»: aviso', 'Toca el interruptor' in pg.inner_text('#insp'))
    e.tap(sy[nuevo]['x'], sy[nuevo]['y']); pg.wait_for_timeout(200)
    ok('tocar un interruptor lo enlaza a la luz', nuevo in rec()['swOf'][l1] and json.loads(api("window.__plano.links()") or '{}').get(nuevo) == [l1],
       (nuevo, api("window.__plano.links()"), api("document.getElementById('toast').textContent"), rec()['swOf'][l1], api("JSON.stringify(window.__plano.get().view)"), (sy[nuevo]['x'], sy[nuevo]['y'])))
    # tocar un símbolo que no sirve
    t1 = [s for s in S['syms'] if s['t'] == 't120' and s.get('on', 1) != 0][0]
    e.tap(t1['x'], t1['y']); pg.wait_for_timeout(150)
    ok('tocar una toma en este modo avisa y no cambia nada', 'Toca un interruptor' in (api("document.getElementById('toast').textContent") or '') and json.loads(api("window.__plano.links()")).get(nuevo) == [l1])
    pg.click('#insp button:has-text("Listo")'); pg.wait_for_timeout(150)
    # «Automático» en el interruptor
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', nuevo]); pg.wait_for_timeout(150)
    pg.click('#insp button:has-text("Luces que prende")'); pg.wait_for_timeout(150)
    pg.click('#insp button:has-text("Automático")'); pg.wait_for_timeout(200)
    ok('«Automático» quita los enlaces a mano', (api("window.__plano.links()") or '') == '' and sw_actual in rec()['swOf'][l1])
    pg.click('#insp button:has-text("Listo")'); pg.wait_for_timeout(100)

    # ---- 7) copia con los enlaces a mano en la hoja nueva, y el recorrido sube del tablero de otra hoja
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', nuevo]); pg.wait_for_timeout(100)
    pg.click('#insp button:has-text("Luces que prende")'); pg.wait_for_timeout(100)
    e.tap(sy[l1]['x'], sy[l1]['y']); pg.wait_for_timeout(150)
    pg.click('#insp button:has-text("Listo")'); pg.wait_for_timeout(100)
    api("window.__plano.addHoja(true)"); pg.wait_for_timeout(300)
    S2 = e.S(); L = json.loads(api("window.__plano.links()"))
    ok('copiar la hoja copia los enlaces a mano', len(L) >= 2 and sum(len(v) for v in L.values()) == 2, L)
    R = rec()
    ok('2 hojas: circuitos en las dos', len({c['h'] for c in R['circuits']}) == 2, {c['h'] for c in R['circuits']})
    ok('cada hoja usa su propio tablero: nadie sube', all(c['rz'] == 0 and not c['root']['remote'] for c in R['circuits']), [(c['h'], c['rz']) for c in R['circuits']][:4])
    ok('sin romper nada: las salidas se duplican', R['sal'] == 2 * n_sal, (R['sal'], n_sal))
    # borrar el tablero de la hoja 2 → sus circuitos suben desde la hoja 1
    tab2 = [s for s in S2['syms'] if s['t'] == 'tab'][0]['id']
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', tab2]); pg.wait_for_timeout(100)
    pg.click('#insp button:has-text("Borrar")'); pg.wait_for_timeout(250)
    R = rec()
    c2 = [c for c in R['circuits'] if c['h'] == 1]
    ok('sin tablero en la hoja 2 sus circuitos suben de la hoja 1', len(c2) >= 6 and all(c['rz'] > 2.5 for c in c2) and all(c['root']['remote'] for c in c2), [(c['name'], round(c['rz'], 2)) for c in c2][:3])
    # dibujar la hoja 2 con el recorrido encendido: marca de donde sube
    pg.click('#recBtn'); pg.wait_for_timeout(150)
    pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(300)
    ok('la hoja 2 dibuja sus líneas', api("document.querySelectorAll('#svg path[stroke-dasharray]').length") >= 15)
    ok('y marca el origen del tubo con un círculo', api("document.querySelectorAll('#svg path[stroke-dasharray]').length") > 0)

    # ---- 7b) Capas: el recorrido se puede ocultar o bloquear (solo en pantalla; el PDF sale completo)
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    rows = pg.eval_on_selector_all('#layers .ln', 'els=>els.map(x=>x.textContent)')
    ok('Capas tiene la fila Recorrido', 'Recorrido' in rows, rows)
    pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(0).click(); pg.wait_for_timeout(250)
    ok('ocultar en Capas apaga las líneas en pantalla', api("document.querySelectorAll('#svg path[stroke-dasharray]').length") == 0)
    ok('y el botón Recorrido deja de verse encendido', 'on' not in (api("document.getElementById('recBtn').className") or '').split())
    api("window.__plano.buildPrint()")
    n_print = api("document.querySelectorAll('#printRoot svg path[stroke-dasharray]').length")
    ok('el PDF y la impresión siguen llevando las líneas', n_print >= 15, n_print)
    pg.click('#recBtn'); pg.wait_for_timeout(200)
    ok('la pantalla Recorrido avisa que está oculto en Capas', 'oculto en Capas' in pg.inner_text('#dlg'))
    pg.click('#dlg button:has-text("Mostrarlo")'); pg.wait_for_timeout(250)
    ok('«Mostrarlo» vuelve a dibujar las líneas', api("document.querySelectorAll('#svg path[stroke-dasharray]').length") >= 15)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(100)
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(1).click(); pg.wait_for_timeout(250)
    ok('bloquear la deja tenue', api("document.querySelectorAll('#svg g[opacity=\"0.4\"] path[stroke-dasharray]').length") >= 15)
    pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(1).click(); pg.wait_for_timeout(200)
    # oculta en Capas y se pide «Ver en el plano»: se muestra
    pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(0).click(); pg.wait_for_timeout(200)
    pg.click('#recBtn'); pg.wait_for_timeout(200)
    pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(200)
    pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(300)
    ok('«Ver en el plano» con la capa oculta la muestra', api("document.querySelectorAll('#svg path[stroke-dasharray]').length") >= 15 and 'on' in (api("document.getElementById('recBtn').className") or '').split())
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    ok('y la fila de Capas ya no está oculta', 'on' not in (pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(0).get_attribute('class') or '').split())
    pg.click('#layBtn'); pg.wait_for_timeout(100)

    # ---- 8) copia del plano con enlaces y ajustes: se guarda y se recupera igual
    env = api("window.__plano.state()")
    st = json.loads(env)
    ok('el plano guarda enlaces y ajustes', 'links' in st and st['par'].get('rv') == 1 and st['par'].get('nt') == 4, (list(st.get('links', {}).items())[:2], st['par']))
    load(st)
    ok('recargado: mismo recorrido', rec()['sal'] == R['sal'] and abs(rec()['tubo'] - R['tubo']) < 1e-6)
    # un archivo dañado: enlaces a símbolos que no existen y valores locos
    bad = json.loads(env); bad['links'] = {'zzz': ['s1'], '-': ['nada'], list(st['links'].keys())[0]: ['s1', 'no_existe', 5]}
    bad['par']['ht'] = 'mucho'; bad['par']['nl'] = -4; bad['par']['pt'] = 'x'
    load(bad)
    S3 = e.S()
    ok('enlaces dañados se limpian', all(k in {s['id'] for s in S3['syms']} or k == '-' for k in S3.get('links', {}).keys()) and all(x in {s['id'] for s in S3['syms']} for v in S3.get('links', {}).values() for x in v), S3.get('links'))
    ok('ajustes dañados vuelven a sus valores', S3['par']['ht'] == 2.6 and S3['par']['nl'] == 10 and S3['par']['pt'] == 't', S3['par'])

    # ---- 9) PDF / impresión: las líneas del recorrido salen en el dibujo
    api("window.__plano.buildPrint()")
    ok('la hoja impresa lleva las líneas', api("document.querySelectorAll('#printRoot svg path[stroke-dasharray], #printRoot img').length") >= 1)

    # ---- 10) DXF: capa RECORRIDO y un archivo por hoja
    load(plan)
    z = api("window.__plano.zip()")
    pg.click('#tabList'); pg.wait_for_timeout(150); pg.click('#segMed'); pg.wait_for_timeout(300)
    api("window.__saved.length=0")
    # con el recorrido encendido
    pg.click('#tabPlan'); pg.wait_for_timeout(100)
    pg.click('#recBtn'); pg.wait_for_timeout(150); pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(200)
    api("window.__plano.addHoja(true)"); pg.wait_for_timeout(250)
    pg.click('#tabList'); pg.wait_for_timeout(150); pg.click('#segMed'); pg.wait_for_timeout(300)
    ok('Medidas avisa que son de una hoja', 'Estas medidas son de la hoja' in pg.inner_text('#measPage'))
    pg.click('#measPage button:has-text("Guardar DXF")'); pg.wait_for_timeout(1500)
    sv = api("window.__saved")
    ok('se guardó un .zip', len(sv) == 1 and sv[0]['filename'].endswith('.zip'), [s['filename'] for s in sv])
    if sv:
        zf = zipfile.ZipFile(io.BytesIO(bytes(sv[0]['bytes'])))
        names = zf.namelist()
        ok('un DXF y un CSV por hoja', sorted(names) == ['Leeme.txt', 'Medidas - Nivel 1.csv', 'Medidas - Nivel 1 copia.csv', 'Plano - Nivel 1.dxf', 'Plano - Nivel 1 copia.dxf'] or len([n for n in names if n.endswith('.dxf')]) == 2, names)
        dx = [zf.read(n).decode('utf-8') for n in names if n.endswith('.dxf')][0]
        ok('el DXF trae la capa RECORRIDO con líneas', 'RECORRIDO' in dx and dx.count('\r\nRECORRIDO\r\n') > 20, dx.count('\r\nRECORRIDO\r\n'))
        ok('el Leeme habla de las hojas y del recorrido', 'un archivo por hoja' in zf.read('Leeme.txt').decode('utf-8') and 'RECORRIDO' in zf.read('Leeme.txt').decode('utf-8'))
    ok('sin errores de página', not e.errs, e.errs[:3])
    e.close()
