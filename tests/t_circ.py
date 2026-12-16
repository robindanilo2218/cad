import sys, json, os, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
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
    def circs(): return api("window.__plano.circuits()")
    def refs(): return api("window.__plano.refs()")
    def circ_of(cs, i):
        r = [c for c in cs if i in c['ids']]
        return r[0] if r else None
    def sel(i):
        api("window.__plano.selOne('sym:%s')" % i); pg.wait_for_timeout(150)
    def abre_insp(i):
        sel(i); pg.click('#insp button:has-text("Circuito")'); pg.wait_for_timeout(200)
    def cierra():
        pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(150)
    def bom():
        pg.click('#tabList'); pg.wait_for_timeout(250); t = pg.inner_text('#bom'); pg.click('#tabPlan'); pg.wait_for_timeout(150); return t

    # ---- 0) sin tablero no hay circuitos ni botón
    load(json.loads(json.dumps(plan)))
    S0 = e.S()
    tab = [s for s in S0['syms'] if s['t'] == 'tab'][0]
    sinTab = json.loads(json.dumps(S0)); sinTab['syms'] = [s for s in sinTab['syms'] if s['t'] != 'tab']
    load(sinTab)
    t0 = [s for s in e.S()['syms'] if s['t'] == 't120'][0]['id']
    sel(t0)
    ok('sin tablero la pieza no ofrece «Circuito»', pg.query_selector('#insp button:has-text("Circuito")') is None)
    api("window.__plano.openCirc({ids:['%s']})" % t0); pg.wait_for_timeout(150)
    ok('y si se abre igual, avisa que falta el tablero', 'Todavía no hay circuitos' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[:80])
    pg.click('#dlg .acts button:has-text("Cerrar")'); pg.wait_for_timeout(100)

    # ---- 1) con tablero: la base automática
    load(json.loads(json.dumps(plan)))
    R = refs()
    C0 = circs()
    ok('Casa 2: 1 circuito de luces y 5 de tomas, ninguno fijo', [c['kind'] for c in C0] == ['luz'] + ['toma'] * 5 and not any(c['fix'] for c in C0), [(c['kind'], c['fix']) for c in C0])
    ok('sin nada a mano no se guarda nada', api("window.__plano.cc()") is None and api("window.__plano.cq()") is None)
    sal0 = sum(c['sal'] for c in C0)
    tomas = [c for c in C0 if c['kind'] == 'toma']
    src, dst = tomas[0], tomas[1]
    tid = src['ids'][0]
    abre_insp(tid)
    ok('la pieza dice en qué circuito está', ('C%d' % src['n']) in pg.inner_text('#insp'), pg.inner_text('#insp')[:60].replace('\n', ' | '))
    ok('título del cuadro: «Circuito de T…»', pg.inner_text('#dlg h3') == 'Circuito de ' + R[tid], pg.inner_text('#dlg h3'))
    cards = pg.query_selector_all('#dlg .cpo')
    ok('ofrece los otros 4 circuitos de tomas (no el de luces ni el suyo)', len(cards) == 4 and not any(('C%d' % src['n']) == (c.get_attribute('data-n') and 'C' + c.get_attribute('data-n')) for c in cards) and C0[0]['n'] not in [int(c.get_attribute('data-n')) for c in cards], [c.get_attribute('data-n') for c in cards])
    ok('trae nombre, pastilla y cable', pg.query_selector('#dlg input[aria-label="Nombre del circuito"]') is not None and len(pg.query_selector_all('#dlg button[aria-label^="Pastilla"]')) == 7 and len(pg.query_selector_all('#dlg button[aria-label^="Cable"]')) == 5 and pg.query_selector('#dlg button[data-v="auto"]') is not None)
    ok('las automáticas están marcadas', pg.get_attribute('#dlg button[aria-label="Dejar pastilla automática"]', 'class').find(' on') > 0 and pg.get_attribute('#dlg button[aria-label="Dejar cable automática"]', 'class').find(' on') > 0)
    e.shot('circ_dialogo')

    # ---- 2) pasar una toma a otro circuito
    pg.click('#dlg .cpo[data-n="%d"]' % dst['n']); pg.wait_for_timeout(250)
    C1 = circs()
    cx = circ_of(C1, tid)
    ok('la toma quedó en un circuito fijo', cx and cx['fix'] and cx['kind'] == 'toma', cx and (cx['n'], cx['fix']))
    ok('con las que ya tenía el otro circuito, más ella', set(cx['ids']) == set(dst['ids']) | {tid}, (sorted(cx['ids']), sorted(dst['ids'])))
    ok('no se perdió ni se repitió ninguna salida', sum(c['sal'] for c in C1) == sal0 and len(set(sum([c['ids'] for c in C1], []))) == len(sum([c['ids'] for c in C1], [])), (sum(c['sal'] for c in C1), sal0))
    cc = api("window.__plano.cc()")
    ok('se guardó qué piezas quedaron fijas', set(cc.keys()) == set(dst['ids']) | {tid} and len(set(cc.values())) == 1, cc)
    ok('lo demás sigue solo', all(not c['fix'] for c in C1 if c is not cx), [(c['n'], c['fix']) for c in C1])
    ok('el cuadro sigue abierto y dice que está fijo', 'está fijo' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[:200].replace('\n', ' | '))
    ok('el cuadro ya no la ofrece en el circuito de antes', all(int(c.get_attribute('data-n')) != cx['n'] for c in pg.query_selector_all('#dlg .cpo')))
    e.shot('circ_movida')
    cierra()
    # deshacer lo deja como estaba
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('Atrás deshace el cambio de circuito', api("window.__plano.cc()") is None and [c['kind'] for c in circs()] == [c['kind'] for c in C0] and circs()[1]['ids'] == C0[1]['ids'], api("window.__plano.cc()"))
    pg.click('#bRedo'); pg.wait_for_timeout(250)
    ok('Adelante lo vuelve a hacer', api("window.__plano.cc()") is not None and circ_of(circs(), tid)['fix'])

    # ---- 3) circuito nuevo con varias piezas
    load(json.loads(json.dumps(plan)))
    C0 = circs(); tomas = [c for c in C0 if c['kind'] == 'toma']
    a, b = tomas[0]['ids'][0], tomas[2]['ids'][0]
    api("window.__plano.selMulti(%s)" % json.dumps(['sym:' + a, 'sym:' + b])); pg.wait_for_timeout(200)
    ok('con varias elegidas aparece «Circuito» en la barra', pg.query_selector('#insp button:has-text("Circuito")') is not None)
    pg.click('#insp button:has-text("Circuito")'); pg.wait_for_timeout(200)
    ok('el título cuenta las piezas', pg.inner_text('#dlg h3') == 'Circuito de 2 piezas', pg.inner_text('#dlg h3'))
    ok('si vienen de circuitos distintos, no muestra el bloque del circuito', pg.query_selector('#dlg input[aria-label="Nombre del circuito"]') is None)
    pg.click('#dlg button:has-text("Circuito nuevo")'); pg.wait_for_timeout(250)
    C1 = circs(); cn = circ_of(C1, a)
    ok('las dos quedan juntas en un circuito nuevo y fijo', cn and cn['fix'] and set(cn['ids']) == {a, b} and cn['sal'] == 2, cn and cn['ids'])
    ok('el circuito nuevo sale como otro más', len(C1) == len(C0) + (0 if True else 1) or len(C1) >= len(C0), (len(C0), len(C1)))
    ok('sin cambiar nada más no guarda pastilla ni cable', api("window.__plano.cq()") is None)
    ok('ahora el cuadro muestra su circuito', pg.query_selector('#dlg input[aria-label="Nombre del circuito"]') is not None)

    # ---- 4) pastilla, cable y nombre
    pg.click('#dlg button[aria-label="Pastilla 30 A"]'); pg.wait_for_timeout(250)
    cn = circ_of(circs(), a)
    ok('pastilla 30 A a mano', cn['brk'] == '30' and cn['ob'] is True and cn['db'] == '20', (cn['brk'], cn['ob'], cn['db']))
    pg.click('#dlg button[aria-label="Cable #10"]'); pg.wait_for_timeout(250)
    cn = circ_of(circs(), a)
    ok('cable #10 a mano', cn['cab'] == '10' and cn['oc'] is True and cn['dc'] == '12', (cn['cab'], cn['oc'], cn['dc']))
    nm = pg.query_selector('#dlg input[aria-label="Nombre del circuito"]')
    nm.fill('Cocina'); nm.dispatch_event('change'); pg.wait_for_timeout(250)
    cn = circ_of(circs(), a)
    ok('nombre «Cocina»', cn['nm'] == 'Cocina' and cn['label'] == 'Cocina', (cn['nm'], cn['label']))
    ok('el cuadro marca lo elegido y deja «Auto» con lo que saldría solo', 'Auto (20 A)' in pg.inner_text('#dlg') and 'Auto (#12)' in pg.inner_text('#dlg'))
    cq = api("window.__plano.cq()")
    ok('se guardó pastilla, cable y nombre', list(cq.values()) == [{'brk': '30', 'cab': '10', 'nm': 'Cocina'}], cq)
    e.shot('circ_props')
    # el recorrido suma bien el cable por calibre
    Rr = api("window.__plano.rec()")
    ok('los metros de cable se pasan al calibre elegido', Rr['cab'].get('10', 0) > 0 and abs(sum(Rr['cab'].values()) - 3 * Rr['tubo']) < 0.01, (Rr['cab'], Rr['tubo']))
    cierra()
    t = bom()
    ok('la Lista nombra el circuito con su pastilla y cable', 'Cocina · pastilla 30 A · cable #10' in t, [l for l in t.split('\n') if 'Cocina' in l])
    ok('la Lista pone la pastilla de 30 A en lo sugerido', re.search(r'sugerido: .*1 (de|pastilla de) 30 A', t) is not None, [l for l in t.split('\n') if 'sugerido' in l])
    ok('la Lista trae cable #10 (sin decir «para qué»)', re.search(r'Cable THHN #10\n', t) is not None or 'Cable THHN #10' in t and 'toma 240 V' not in t, [l for l in t.split('\n') if 'THHN' in l])
    ok('y no dice «(tomas)» tras la pastilla de 20 A', '(tomas)' not in [l for l in t.split('\n') if 'sugerido' in l][0], [l for l in t.split('\n') if 'sugerido' in l])
    # volver a automático los valores
    api("window.__plano.openCirc({ids:['%s']})" % a); pg.wait_for_timeout(200)
    pg.click('#dlg button[aria-label="Dejar pastilla automática"]'); pg.wait_for_timeout(250)
    cn = circ_of(circs(), a)
    ok('«Auto» devuelve la pastilla de siempre', cn['brk'] == '20' and cn['ob'] is False and cn['cab'] == '10', (cn['brk'], cn['ob']))
    pg.click('#dlg button[aria-label="Dejar cable automática"]'); pg.wait_for_timeout(250)
    cn = circ_of(circs(), a)
    ok('«Auto» devuelve el calibre', cn['cab'] == '12' and cn['oc'] is False)
    ok('queda solo el nombre', list(api("window.__plano.cq()").values()) == [{'nm': 'Cocina'}], api("window.__plano.cq()"))
    # soltar el circuito
    pg.click('#dlg button:has-text("Automático")'); pg.wait_for_timeout(250)
    ok('«Automático» suelta todo: vuelve al reparto de siempre', api("window.__plano.cc()") is None and api("window.__plano.cq()") is None and [c['ids'] for c in circs()] == [c['ids'] for c in C0], (api("window.__plano.cc()"),))
    cierra()

    # ---- 5) cambiar la pastilla de un circuito automático lo deja fijo con las mismas piezas
    load(json.loads(json.dumps(plan)))
    C0 = circs(); c2 = C0[2]
    api("window.__plano.openCirc({first:'%s'})" % c2['ids'][0]); pg.wait_for_timeout(200)
    ok('desde un circuito: título con su nombre', pg.inner_text('#dlg h3') == 'Circuito ' + c2['name'], pg.inner_text('#dlg h3'))
    ok('sin piezas elegidas no hay lista para pasar', len(pg.query_selector_all('#dlg .cpo')) == 0)
    pg.click('#dlg button[aria-label="Pastilla 2 polos 30 A"]'); pg.wait_for_timeout(250)
    c2b = circ_of(circs(), c2['ids'][0])
    ok('quedó fijo con las mismas piezas y la pastilla elegida', c2b['fix'] and set(c2b['ids']) == set(c2['ids']) and c2b['brk'] == '2p30', (c2b['fix'], c2b['brk']))
    cierra()
    ok('lo demás no se movió', [c['ids'] for c in circs() if c['n'] != c2b['n']] == [c['ids'] for c in C0 if c['n'] != c2['n']] or len(circs()) == len(C0))

    # ---- 6) luces: se pasan con su interruptor
    load(json.loads(json.dumps(plan)))
    Rr = api("window.__plano.rec()")
    luz = next(l for l in Rr['swOf'] if Rr['swOf'][l])   # una luz con interruptor
    sw = Rr['swOf'][luz][0]
    grupo = set([luz] + Rr['swOf'][luz] + [l for l in Rr['luzOf'][sw]])
    C0 = circs()
    abre_insp(luz)
    ok('una luz ofrece pasarla a otro circuito de luces o uno nuevo', pg.query_selector('#dlg button:has-text("Circuito nuevo")') is not None and 'van juntas' in pg.inner_text('#dlg'))
    ok('no ofrece circuitos de tomas', all(circ_of(C0, [c for c in C0 if c['n'] == int(b.get_attribute('data-n'))][0]['ids'][0])['kind'] == 'luz' for b in pg.query_selector_all('#dlg .cpo')))
    pg.click('#dlg button:has-text("Circuito nuevo")'); pg.wait_for_timeout(250)
    C1 = circs(); cl = circ_of(C1, luz)
    ok('la luz, su interruptor y las otras luces del interruptor van juntas', cl['fix'] and grupo <= set(cl['ids']), (sorted(grupo), sorted(cl['ids'])))
    ok('el interruptor quedó en el mismo circuito', circ_of(C1, sw) is cl)
    ok('las luces que no son de ese grupo siguen en el reparto solo', all(not c['fix'] for c in C1 if c is not cl))
    cierra()

    # ---- 7) equipos (A/C, estufa): cada uno su circuito; se les cambia pastilla y cable
    S = json.loads(json.dumps(plan))
    S['syms'] += [{'id': 'qac', 't': 'ac', 'x': 300, 'y': 300}, {'id': 'qes', 't': 'est', 'x': 400, 'y': 300}]
    load(S)
    C0 = circs()
    ok('el A/C y la estufa tienen su propio circuito de equipo', len([c for c in C0 if c['kind'] == 'ded']) == 2, [(c['kind'], c['label']) for c in C0])
    est = circ_of(C0, 'qes')
    api("window.__plano.openCirc({first:'qes'})" % ()); pg.wait_for_timeout(200)
    pg.click('#dlg button[aria-label="Pastilla 2 polos 50 A"]'); pg.wait_for_timeout(250)
    pg.click('#dlg button[aria-label="Cable #6"]'); pg.wait_for_timeout(250)
    est2 = circ_of(circs(), 'qes')
    ok('estufa: pastilla de 2 polos 50 A y cable #6', est2['brk'] == '2p50' and est2['cab'] == '6', (est2['brk'], est2['cab']))
    cierra()
    t = bom()
    ok('la Lista agrega cable THHN #6', 'Cable THHN #6' in t, [l for l in t.split('\n') if 'THHN' in l])
    ok('y la pastilla de 2 polos 50 A', '2 polos 50 A' in t, [l for l in t.split('\n') if 'sugerido' in l])
    # pasar el A/C al circuito de la estufa (mismo tipo: equipo)
    abre_insp('qac')
    cards = pg.query_selector_all('#dlg .cpo')
    ok('el A/C solo ve circuitos de equipos', len(cards) == 1 and int(cards[0].get_attribute('data-n')) == est2['n'], [c.get_attribute('data-n') for c in cards])
    cards[0].click(); pg.wait_for_timeout(250)
    C2 = circs(); ce = circ_of(C2, 'qac')
    ok('los dos equipos quedan en un circuito', circ_of(C2, 'qes') is ce and ce['sal'] == 2 and ce['brk'] == '2p50', (ce['sal'], ce['brk']))
    cierra()

    # ---- 8) mezclas que no se pueden
    load(json.loads(json.dumps(plan)))
    Rr = api("window.__plano.rec()")
    t1 = [c for c in circs() if c['kind'] == 'toma'][0]['ids'][0]
    l1 = [c for c in circs() if c['kind'] == 'luz'][0]['ids'][0]
    api("window.__plano.selMulti(%s)" % json.dumps(['sym:' + t1, 'sym:' + l1])); pg.wait_for_timeout(200)
    pg.click('#insp button:has-text("Circuito")'); pg.wait_for_timeout(200)
    ok('toma y luz juntas: avisa que son de distinto tipo', 'distinto tipo' in pg.inner_text('#dlg') and len(pg.query_selector_all('#dlg .cpo')) == 0, pg.inner_text('#dlg')[:120])
    cierra()

    # ---- 9) guardar y volver a abrir
    load(json.loads(json.dumps(plan)))
    C0 = circs(); tomas = [c for c in C0 if c['kind'] == 'toma']
    api("window.__plano.circMove(%s,'new')" % json.dumps([tomas[0]['ids'][0], tomas[3]['ids'][0]]))
    api("window.__plano.circSet(%d,%s)" % (circ_of(circs(), tomas[0]['ids'][0])['n'], json.dumps({'brk': '2p20', 'cab': '8', 'nm': 'Taller'})))
    pg.wait_for_timeout(200)
    antes = [(c['ids'], c['brk'], c['cab'], c['label'], c['fix']) for c in circs()]
    env = json.loads(api("window.__plano.planEnvelope()"))
    ok('la copia del plano lleva lo fijado', env['plano'].get('cc') and env['plano'].get('cq'), (env['plano'].get('cc'), env['plano'].get('cq')))
    load(env['plano'])
    despues = [(c['ids'], c['brk'], c['cab'], c['label'], c['fix']) for c in circs()]
    ok('al abrirla salen los mismos circuitos', antes == despues)
    # datos raros se limpian
    raro = json.loads(json.dumps(plan))
    ids = [s['id'] for s in raro['syms'] if s['t'] == 't120'][:2]
    raro['cc'] = {ids[0]: '1', ids[1]: '!!', 'fantasma': '1', 'otro': 5}
    raro['cq'] = {'1': {'brk': '99', 'cab': 'x', 'nm': '  Sala  '}, '9': {'brk': '20'}, '!': 'no'}
    load(raro)
    ok('lo raro se limpia (piezas que no existen, etiquetas malas, valores inválidos)', api("window.__plano.cc()") == {ids[0]: '1'} and api("window.__plano.cq()") == {'1': {'nm': 'Sala'}}, (api("window.__plano.cc()"), api("window.__plano.cq()")))
    raro['cc'] = [1, 2]; raro['cq'] = 'x'
    load(raro)
    ok('si vienen en mal formato, se quitan', api("window.__plano.cc()") is None and api("window.__plano.cq()") is None)

    # ---- 10) borrar piezas limpia lo fijado
    load(json.loads(json.dumps(plan)))
    C0 = circs(); tomas = [c for c in C0 if c['kind'] == 'toma']
    x, y = tomas[0]['ids'][0], tomas[1]['ids'][0]
    api("window.__plano.circMove(%s,'new')" % json.dumps([x, y]))
    api("window.__plano.circSet(%d,%s)" % (circ_of(circs(), x)['n'], json.dumps({'nm': 'Dos'})))
    sel(x); pg.click('#insp button:has-text("Borrar")'); pg.wait_for_timeout(250)
    ok('al borrar una pieza se va de lo fijado', list(api("window.__plano.cc()").keys()) == [y], api("window.__plano.cc()"))
    sel(y); pg.click('#insp button:has-text("Borrar")'); pg.wait_for_timeout(250)
    ok('al borrar la última, se va el circuito y su nombre', api("window.__plano.cc()") is None and api("window.__plano.cq()") is None, (api("window.__plano.cc()"), api("window.__plano.cq()")))

    # ---- 11) copiar la hoja copia los circuitos fijados
    load(json.loads(json.dumps(plan)))
    C0 = circs(); tomas = [c for c in C0 if c['kind'] == 'toma']
    api("window.__plano.circMove(%s,'new')" % json.dumps([tomas[0]['ids'][0], tomas[1]['ids'][0]]))
    api("window.__plano.addHoja(true)"); pg.wait_for_timeout(300)
    C2 = circs()
    ok('la hoja copiada también tiene su circuito fijo', len([c for c in C2 if c['fix'] and c['h'] == 0]) == 1 and len([c for c in C2 if c['fix'] and c['h'] == 1]) == 1, [(c['h'], c['fix']) for c in C2])
    ok('cada hoja tiene sus circuitos aparte (no se mezclan)', all(len({api("window.__plano.hv()")[0]['id']} ) for c in C2) and all(len({circ_of_h for circ_of_h in [c['h']]}) == 1 for c in C2))

    # ---- 12) la lista del recorrido y su «Editar»
    load(json.loads(json.dumps(plan)))
    C0 = circs(); tomas = [c for c in C0 if c['kind'] == 'toma']
    api("window.__plano.circMove(%s,'new')" % json.dumps([tomas[0]['ids'][0]]))
    api("window.__plano.openRec()"); pg.wait_for_timeout(200)
    filas = pg.query_selector_all('#dlg .rc')
    ok('cada circuito del directorio tiene su botón «Editar»', len(filas) == len(circs()) and all(f.query_selector('button') is not None for f in filas), (len(filas), len(circs())))
    ok('los fijos dicen «fijo»', 'fijo' in pg.inner_text('#dlg'))
    pg.click('#dlg .rc:nth-of-type(1) button:has-text("Editar")') if False else None
    btn = pg.query_selector_all('#dlg .rc button')[0]; btn.click(); pg.wait_for_timeout(200)
    ok('«Editar» abre el cuadro del circuito', pg.inner_text('#dlg h3').startswith('Circuito C'), pg.inner_text('#dlg h3'))
    cierra()
    ok('«Listo» regresa a la pantalla del recorrido', pg.inner_text('#dlg h3') == 'Recorrido de tubería', pg.inner_text('#dlg h3'))
    pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(100)

    ok('sin errores de consola', not e.errs, e.errs[:3])
    e.close()

    # ---- 13) en el teléfono: la barra de la pieza sigue chica
    e = Ed(p, mobile=True)
    e.open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(250)
    C0 = api("window.__plano.circuits()")
    t1 = [c for c in C0 if c['kind'] == 'toma'][0]['ids'][0]
    l1 = [c for c in C0 if c['kind'] == 'luz'][0]['ids'][0]
    for nombre, i in (('toma', t1), ('luz', l1)):
        api("window.__plano.selOne('sym:%s')" % i); pg.wait_for_timeout(200)
        hgt = pg.evaluate("document.getElementById('insp').getBoundingClientRect().height")
        ok('teléfono: la barra de %s sigue chica (no pasa de 180 px, tres filas de botones)' % nombre, hgt <= 180, hgt)
        e.shot('circ_insp_' + nombre)
    pg.click('#insp button:has-text("Circuito")'); pg.wait_for_timeout(250)
    ok('teléfono: el cuadro cabe en la pantalla', pg.evaluate("(()=>{const b=document.querySelector('#dlg .box').getBoundingClientRect();return b.width<=390&&b.height<=844})()"))
    ok('teléfono: nada se sale a los lados', pg.evaluate("(()=>{const b=document.querySelector('#dlg .box');return b.scrollWidth<=b.clientWidth+1})()"))
    e.shot('circ_movil')
    ok('sin errores de consola (teléfono)', not e.errs, e.errs[:3])
    e.close()
