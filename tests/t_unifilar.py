import sys, json, copy, re
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

PPM = 75.0
NODES = {'n1': {'x': 100, 'y': 100}, 'n2': {'x': 900, 'y': 100}, 'n3': {'x': 900, 'y': 450}, 'n4': {'x': 100, 'y': 450}}
WALLS = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]

def sym(i, t, x, y, **kw):
    d = {'id': i, 't': t, 'x': x, 'y': y, 'on': 1}; d.update(kw); return d

def base_syms():
    s = [sym('tb', 'tab', 130, 420)]
    s += [sym('a%d' % i, 't120', 200 + 40 * i, 300) for i in range(3)]
    s += [sym('sw', 'sw', 160, 130), sym('lz', 'luz', 300, 200), sym('ac1', 'ac', 400, 120)]
    return s

def make(S0, syms, par=None, cv=None):
    S = copy.deepcopy(S0)
    S['nodes'] = copy.deepcopy(NODES); S['walls'] = copy.deepcopy(WALLS)
    S['wins'] = []; S['txts'] = []; S['dims'] = []; S['rooms'] = []; S['ppm'] = PPM
    S['syms'] = syms; S['par'] = dict(par or {})
    if cv: S['cv'] = cv
    return S

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(S): api("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(350)
    def U(): return json.loads(api("JSON.stringify(window.__plano.unifilar())"))
    def pages(): return json.loads(api("JSON.stringify(window.__plano.uniPages())"))
    def uni_tab():
        pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segUni'); pg.wait_for_timeout(500)

    # ---------- sin tablero no hay diagrama
    api("window.__plano.blank()"); pg.wait_for_timeout(200)
    S0 = copy.deepcopy(e.S())
    u = U()
    ok('sin tablero: no hay diagrama y dice que falta el tablero', (not u['ok']) and u['noPanel'] and u['panels'] == [] and 'Falta el tablero' in u['text'], u)
    ok('sin tablero no salen hojas del diagrama en el PDF', pages() == [])
    uni_tab()
    t = pg.inner_text('#uniPage')
    ok('la pestaña Unifilar pide poner el tablero y no dibuja nada', 'Pon un tablero' in t and pg.locator('#uniPage svg.un').count() == 0, t[:120])
    ok('los cinco botones de la Lista caben en el celular', api("[...document.querySelectorAll('#listSeg button')].every(b=>b.scrollWidth<=b.clientWidth+1)") and api("[...document.querySelectorAll('#listSeg button')].map(b=>b.textContent).join()") == 'Materiales,Precios,Cargas,Medidas,Unifilar')

    # ---------- un tablero con luz, tomas y un aire (sin medidor)
    load(make(S0, base_syms()))
    u = U(); C = json.loads(api("JSON.stringify(window.__plano.calc())"))
    P = u['panels'][0]
    ok('hay diagrama con un tablero y tres circuitos', u['ok'] and len(u['panels']) == 1 and [r['name'] for r in P['rows']] == ['C1', 'C2', 'C3'], [r['name'] for r in P['rows']])
    ok('el tablero se llama como en el plano', P['title'] == 'Tablero TC1' and not P['farm'], P['title'])
    ok('pastillas y polos: 15 A, 20 A y 30 A de 2 polos', [r['amp'] for r in P['rows']] == [15, 20, 30] and [r['poles'] for r in P['rows']] == [1, 1, 2], [(r['amp'], r['poles']) for r in P['rows']])
    ok('cada circuito dice su cable, su tubo, su carga, su voltaje y su fase',
       all(re.match(r'^#\d+ · tubo \S+ · [\d,]+ VA · (120|240) V · fase (A|B|A y B)$', r['l2']) for r in P['rows']), [r['l2'] for r in P['rows']])
    ok('lo mismo que «Cargas»: pastilla, VA y fase de cada circuito',
       all(c['amps'] == r['amp'] and ('{:,}'.format(round(c['va'])) + ' VA') in r['l2'] and r['l2'].endswith('fase ' + c['ph']) for c, r in zip(C['circuits'], P['rows'])), [(c['amps'], round(c['va']), c['ph']) for c in C['circuits']])
    ok('las piezas del plano van juntas: T1–T3, L1 y S1, AC1', P['rows'][1]['l3'] == 'Piezas: T1–T3' and set(P['rows'][0]['l3'].replace('Piezas: ', '').split(', ')) == {'L1', 'S1'} and P['rows'][2]['l3'] == 'Piezas: AC1', [r['l3'] for r in P['rows']])
    ok('sin medidor ni metros avisa qué falta', 'escribe los metros' in u['svc']['tr']['l2'] and 'no está en el plano' in u['svc']['me']['l2'], u['svc'])
    ok('el principal es el orientativo de «Cargas»', u['svc']['mn']['l1'] == 'Principal %d A · 2 polos' % C['main'] and ('%s VA conectados' % '{:,}'.format(round(C['va']))) in u['svc']['mn']['l2'], u['svc']['mn'])
    ok('el texto para copiar trae la cadena, el tablero y cada circuito',
       all(x in u['text'] for x in ['DIAGRAMA UNIFILAR', 'Transformador', 'Medidor', 'Principal', 'Tablero TC1', 'C1 · Luces · 15 A', 'C2 · Tomas · 20 A', 'C3 · Aire acondicionado · 2P 30 A', 'Piezas: T1–T3']), u['text'][:300])

    # ---------- la pantalla
    uni_tab()
    ok('la pestaña Unifilar dibuja el diagrama', pg.locator('#uniPage svg.un').count() == 1 and pg.locator('#segUni.on').count() == 1 and 'Diagrama unifilar' in pg.inner_text('#uniPage h1'))
    tx = api("[...document.querySelectorAll('#uniPage svg.un text')].map(t=>t.textContent)")
    ok('el dibujo escribe el transformador, el medidor, el principal, el tablero y los circuitos', all(any(x in s for s in tx) for x in ['Transformador', 'Medidor', 'Principal', 'Tablero TC1', 'C1 · Luces', 'C2 · Tomas', 'C3 · Aire acondicionado', '15 A', '20 A', '30 A', '2P']), tx[:14])
    ok('tocar un circuito: una zona por circuito', pg.locator('#uniPage svg.un .unhit').count() == 3)
    sh = api("(()=>{const r=document.querySelector('#uniPage svg.un').getBoundingClientRect();return [r.width,r.height]})()")
    ok('el dibujo ocupa el ancho del teléfono y crece hacia abajo', sh[0] > 300 and sh[1] > 350, sh)
    pg.locator('#uniPage svg.un .unhit').nth(1).click(); pg.wait_for_timeout(350)
    ok('tocar C2 abre la edición de ese circuito', pg.locator('#dlg').is_visible() and pg.locator('#dlg .box[data-circ]').count() == 1 and 'C2' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[:100])
    pg.locator('#dlg .cpa button[data-v="30"]').first.click(); pg.wait_for_timeout(300)
    pg.locator('#dlg button:has-text("Listo")').click(); pg.wait_for_timeout(350)
    ok('al volver sigue en Unifilar y el dibujo ya trae el cambio (C2 de 30 A)', pg.locator('#uniPage').is_visible() and U()['panels'][0]['rows'][1]['amp'] == 30 and api("[...document.querySelectorAll('#uniPage svg.un text')].map(t=>t.textContent)").count('30 A') == 2, U()['panels'][0]['rows'][1]['amp'])
    pg.click('#uniPage button:has-text("Copiar texto")'); pg.wait_for_timeout(350)
    ok('«Copiar texto» avisa que copió', 'copiado' in pg.inner_text('#uniPage .mmsg') or pg.locator('#uniPage textarea.mcopy').is_visible(), pg.inner_text('#uniPage .mmsg'))
    pg.click('#uniPage button:has-text("Cargas")'); pg.wait_for_timeout(300)
    ok('«Cargas» lleva a la pestaña de Cargas', pg.locator('#carPage').is_visible() and pg.locator('#uniPage').is_hidden())

    # ---------- con medidor y distancia: la acometida completa
    load(make(S0, base_syms() + [sym('med', 'med', 130, 330)], par={'ad': 25}))
    u = U(); A = json.loads(api("JSON.stringify(window.__plano.aco())"))
    ok('el transformador dice los metros, el cable y la caída de la acometida', u['svc']['tr']['l2'].startswith('25 m hasta el medidor') and ('#%s de cobre' % A['cab']) in u['svc']['tr']['l2'] and ('caída %.1f %%' % A['vdA']) in u['svc']['tr']['l2'], u['svc']['tr'])
    ok('el medidor sale con su nombre y su tubo', u['svc']['me']['l1'] == 'Medidor ME1' and ('tubo ' + A['dia']) in u['svc']['me']['l2'], u['svc']['me'])
    P = u['panels'][0]
    ok('el tablero dice los metros del medidor, el cable, el tubo y la caída', re.match(r'^[\d.]+ m del medidor · #%s · tubo %s · caída [\d.]+ %%$' % (A['cab'], re.escape(A['dia'])), P['ft']) is not None, P['ft'])

    # ---------- lo que «Cargas» marca para revisar sale en rojo
    load(make(S0, base_syms(), cv={'luz': 2000}))
    u = U(); P = u['panels'][0]
    ok('una luz de 2000 VA sobrecarga la pastilla de 15 A y el circuito lo dice', P['rows'][0]['lv'] == 2 and P['rows'][0]['l1'] == 'C1 · Luces · sobrecargado' and P['rows'][1]['lv'] == 0, (P['rows'][0]['lv'], P['rows'][0]['l1']))
    uni_tab()
    col = api("(()=>{const t=[...document.querySelectorAll('#uniPage svg.un text')].find(x=>x.textContent==='C1 · Luces · sobrecargado');const u=[...document.querySelectorAll('#uniPage svg.un text')].find(x=>x.textContent==='C2 · Tomas');return t&&u?[getComputedStyle(t).fill,getComputedStyle(u).fill]:null})()")
    ok('el circuito para revisar se escribe en rojo y los demás en azul', col is not None and col[0] == 'rgb(211, 32, 47)' and col[1] != col[0], col)

    # ---------- dos tableros: la casa y un edificio aparte
    S2 = base_syms() + [sym('tb2', 'tab', 870, 420, gr=1, gd=40), sym('med', 'med', 130, 330)] + [sym('b%d' % i, 't120', 700 + 40 * i, 300) for i in range(3)]
    load(make(S0, S2, par={'ad': 25}))
    u = U(); P2 = u['panels']
    ok('salen los dos tableros, el segundo como edificio aparte con su alimentador', len(P2) == 2 and P2[1]['title'] == 'Tablero TC2 · edificio aparte' and P2[1]['farm'] and P2[1]['ft'].startswith('40 m del medidor') and 'pastilla' in P2[1]['ft'], [(q['title'], q['ft']) for q in P2])
    ok('cada tablero lleva solo sus circuitos', [r['name'] for r in P2[0]['rows']] == ['C1', 'C2', 'C3'] and [r['name'] for r in P2[1]['rows']] == ['C4'], [[r['name'] for r in q['rows']] for q in P2])
    ok('en el papel: la cadena, el primer tablero con sus filas y el segundo tablero', pages()[0]['blocks'] == ['tr', 'me', 'mn', 'ph', 'cr', 'cr', 'ph', 'cr'], pages())
    uni_tab()
    tx2 = api("[...document.querySelectorAll('#uniPage svg.un text')].map(t=>t.textContent)")
    ok('en pantalla salen los dos títulos de tablero', 'Tablero TC1' in tx2 and 'Tablero TC2 · edificio aparte' in tx2, tx2[:12])
    ok('y cada circuito es tocable', pg.locator('#uniPage svg.un .unhit').count() == 4)

    # ---------- el PDF y la vista de impresión
    load(make(S0, base_syms()))
    ok('con un tablero sale una hoja del diagrama', len(pages()) == 1 and pages()[0]['blocks'][:4] == ['tr', 'me', 'mn', 'ph'], pages())
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    n_all = api("document.querySelectorAll('#printRoot .sheet').length")
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segUni'); pg.wait_for_timeout(400)
    pg.click('#uniPage button:has-text("Imprimir o PDF")'); pg.wait_for_timeout(700)
    vp = api("window.__plano.vp()")
    ok('«Imprimir o PDF…» abre la vista previa en la hoja del diagrama (después del plano, antes de la lista)', vp['i'] == 1 and vp['total'] == n_all and pg.inner_text('#dlg .vpt b') == 'Diagrama unifilar', (vp, pg.inner_text('#dlg .vpt b')))
    pg.click('#dlg .vpn button[aria-label="Hoja siguiente"]'); pg.wait_for_timeout(500)
    ok('la hoja que sigue es la lista de materiales', pg.inner_text('#dlg .vpt b').startswith('Lista de materiales'), pg.inner_text('#dlg .vpt b'))
    pg.click('#dlg button:has-text("Cerrar")'); pg.wait_for_timeout(250)
    tt = api("window.__plano.sheetTexts(1)")
    ss = [t['s'] for t in tt['texts']]
    ok('el texto del PDF de la hoja del diagrama se puede buscar y copiar', 'Diagrama unifilar' in ss and any(s.startswith('C1 · Luces') for s in ss) and any(s.startswith('Tablero TC1') for s in ss), ss[:8])
    ok('esa hoja es carta vertical', tt['w'] == 850 and tt['h'] == 1100, (tt['w'], tt['h']))
    lt = api("window.__plano.sheetTexts(2)")
    ok('y la primera de la lista no se confunde: sigue diciendo «Lista de materiales»', any(t['s'].startswith('Lista de materiales') for t in lt['texts']), [t['s'] for t in lt['texts']][:4])

    # el interruptor «Poner el diagrama en el PDF y al imprimir»
    uni_tab()
    pg.locator('#uniPage label.prpdf input').uncheck(); pg.wait_for_timeout(350)
    ok('sin la casilla no salen hojas del diagrama y se guarda aparte', pages() == [] and e.S()['par'].get('uf') == 0, e.S()['par'])
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    ok('la impresión pierde justo esa hoja', api("document.querySelectorAll('#printRoot .sheet').length") == n_all - 1)
    uni_tab()
    pg.locator('#uniPage label.prpdf input').check(); pg.wait_for_timeout(350)
    ok('con la casilla otra vez, vuelve y ya no se guarda nada', len(pages()) == 1 and 'uf' not in e.S()['par'], e.S()['par'])
    S = e.S(); S['par']['uf'] = 0; load(S)
    ok('lo guardado con el diagrama apagado se vuelve a abrir apagado', e.S()['par'].get('uf') == 0 and pages() == [])
    S = e.S(); S['par']['uf'] = 7; load(S)
    ok('un valor raro se corrige a «encendido»', 'uf' not in e.S()['par'] and len(pages()) == 1, e.S()['par'])

    # ---------- menú ⋯
    pg.click('#tabPlan'); pg.wait_for_timeout(250)
    pg.click('#bMenu'); pg.wait_for_timeout(250)
    items = api("[].map.call(document.querySelectorAll('#menu button'),b=>b.textContent.trim())")
    ok('el menú ⋯ trae «Diagrama unifilar» justo después de «Medidas para dibujar (CAD)»', 'Diagrama unifilar' in items and items.index('Diagrama unifilar') == items.index('Medidas para dibujar (CAD)') + 1, items)
    pg.locator('#menu button:has-text("Diagrama unifilar")').click(); pg.wait_for_timeout(450)
    ok('y lo abre', pg.locator('#uniPage').is_visible() and pg.locator('#uniPage svg.un').count() == 1)
    ok('sin errores en la página', e.errs == [], e.errs)
    e.shot('unifilar_telefono')
    e.close()

    # ---------- la casa de ejemplo: 33 circuitos en dos hojas, y la unidad de medida sigue igual
    e = Ed(p, mobile=True, w=390, h=844, croquis=False)
    e.open(1200); pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    pg.evaluate("document.getElementById('dlg').hidden=true")
    u = U()
    ok('la casa de ejemplo: un tablero con 33 circuitos', u['ok'] and len(u['panels']) == 1 and len(u['panels'][0]['rows']) == 33, len(u['panels'][0]['rows']) if u['panels'] else None)
    ok('trae el medidor y la acometida del ejemplo', u['svc']['me']['l1'].startswith('Medidor ME') and u['svc']['tr']['l2'].startswith('20 m hasta el medidor'), u['svc'])
    ok('y el diagrama dice que el cable de la acometida del ejemplo es de aluminio', '#2/0 de aluminio' in u['svc']['tr']['l2'], u['svc']['tr'])
    pp = pages()
    ok('en el papel son dos hojas; la segunda sigue el tablero «(continuación)»', len(pp) == 2 and pp[0]['blocks'][-1] == 'cr' and pp[1]['blocks'][0] == 'pc' and pp[0]['n'] == 2, [p_['blocks'][:4] for p_ in pp])
    ok('los 33 circuitos van de dos en dos: 17 filas en total (9 + 8)', [p_['blocks'].count('cr') for p_ in pp] == [9, 8], [p_['blocks'].count('cr') for p_ in pp])
    ok('la unidad del plano (pies y pulgadas) sigue igual: el diagrama no pisa los ajustes', e.S()['par'].get('un') == 'fi', e.S()['par'])
    nH = len(json.loads(api("JSON.stringify(window.__plano.hv())")))
    t0 = api("window.__plano.sheetTexts(%d)" % nH); t1 = api("window.__plano.sheetTexts(%d)" % (nH + 1)); t2 = api("window.__plano.sheetTexts(%d)" % (nH + 2))
    s0 = [t['s'] for t in t0['texts']]; s1 = [t['s'] for t in t1['texts']]; s2 = [t['s'] for t in t2['texts']]
    ok('PDF: plano, 2 hojas del diagrama y luego la lista', 'Diagrama unifilar' in s0 and 'Diagrama unifilar' in s1 and any(x.startswith('instalación eléctrica · continuación (hoja 2 de 2)') for x in s1) and any(x.startswith('Lista de materiales') for x in s2), (s0[:2], s1[:3], s2[:2]))
    ok('PDF: la primera hoja del diagrama llega a C18 y la segunda empieza en C19', any(x.startswith('C18 ·') for x in s0) and not any(x.startswith('C19 ·') for x in s0) and any(x.startswith('C19 ·') for x in s1) and any(x.startswith('C33 ·') for x in s1), (len(s0), len(s1)))
    ok('PDF: la lista ya no dice «continuación» en su primera hoja', not any('continuación' in x for x in s2))
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(300)
    labs = api("[].map.call(document.querySelectorAll('#dockStrip .db'),b=>b.textContent.trim())")
    ok('engranaje › Eléctrico trae «Unifilar» entre Cargas y Normas', 'Unifilar' in labs and labs.index('Unifilar') == labs.index('Cargas') + 1 and labs.index('Normas') == labs.index('Unifilar') + 1, labs)
    pg.locator('#dockStrip .db:has-text("Unifilar")').first.click(); pg.wait_for_timeout(500)
    ok('y al tocarlo abre la pestaña Unifilar', pg.locator('#uniPage').is_visible() and pg.locator('#uniPage svg.un .unhit').count() == 33, pg.locator('#uniPage svg.un .unhit').count())
    e.shot('unifilar_ejemplo')
    ok('sin errores en la página (casa de ejemplo)', e.errs == [], e.errs)
    e.close()
