import sys, json, os, re, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']
def up10(x): return math.ceil(x / 10 - 1e-9) * 10

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl): api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(300)
    def circs(): return api("window.__plano.circuits()")
    def cabT(): return api("window.__plano.cabT()")
    def lista(): return api("window.__plano.listaTexto()")
    def fila(txt, ini):                      # la línea de la lista que contiene txt: devuelve (metros, línea)
        for l in lista().split('\n'):
            if txt in l:
                m = re.match(r'• ~(\d+) m', l)
                return (int(m.group(1)) if m else None, l)
        return (None, '')
    def card(i): api("(id)=>window.__plano.openCirc({ids:[id]})", i); pg.wait_for_timeout(250)
    def chip(aria): pg.click('#dlg button[aria-label="%s"]' % aria); pg.wait_for_timeout(300)
    def on(aria):
        b = pg.query_selector('#dlg button[aria-label="%s"]' % aria)
        return bool(b) and 'on' in (b.get_attribute('class') or '').split()
    def tipos(): return [b.get_attribute('aria-label') for b in pg.query_selector_all('#dlg button[aria-label^="Tipo de cable"]')]
    def hilos(): return [b.get_attribute('aria-label') for b in pg.query_selector_all('#dlg button[aria-label^="Hilos"]')]
    def cerrar(): pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(150)
    mar = lambda: 1 + e.S()['par']['mar'] / 100

    # ---------- 1) de entrada todo es hilo suelto
    load(json.loads(json.dumps(plan)))
    C0 = circs(); tomas = [c for c in C0 if c['kind'] == 'toma']
    ok('sin elegir nada no hay cables con forro y no se guarda nada', cabT() == {} and api("window.__plano.cq()") is None and not any(c['ct'] for c in C0))
    ok('la lista solo trae hilo THHN (sin TSJ)', 'TSJ' not in lista() and fila('Cable THHN #12', 0)[0] is not None, fila('Cable THHN #12', 0))
    base12 = fila('Cable THHN #12', 0)[0]
    id1 = tomas[0]['ids'][0]
    card(id1)
    ok('la tarjeta del circuito trae «Tipo de cable»: hilo suelto, TSJ, encauchetado, multiconductor, armado y otro',
       tipos() == ['Tipo de cable: hilo suelto', 'Tipo de cable: TSJ', 'Tipo de cable: Encauchetado', 'Tipo de cable: Multiconductor', 'Tipo de cable: Armado MC', 'Tipo de cable: Otro…'], tipos())
    ok('el hilo suelto está marcado y todavía no pide hilos del forro', on('Tipo de cable: hilo suelto') and hilos() == [])
    ok('y explica qué es el hilo suelto', any(t.startswith('Hilo suelto:') for t in pg.eval_on_selector_all('#dlg .fine', 'els=>els.map(e=>e.textContent)')))
    e.shot('cable_tarjeta_base')

    # ---------- 2) un circuito en TSJ
    chip('Tipo de cable: TSJ')
    ok('queda marcado TSJ, pide los hilos del forro (3 marcado) y explica la norma', on('Tipo de cable: TSJ') and hilos() == ['Hilos en el forro: 2', 'Hilos en el forro: 3', 'Hilos en el forro: 4'] and on('Hilos en el forro: 3') and '400.12' in pg.inner_text('#dlg'))
    C1 = circs(); c1 = [c for c in C1 if c['ct'] == 'tsj']
    cq = api("window.__plano.cq()")
    ok('el circuito queda en TSJ y fijo; se guarda solo el tipo (3 hilos es lo normal)', len(c1) == 1 and c1[0]['fix'] and cq == {c1[0]['tag']: {'ct': 'tsj'}}, (c1, cq))
    T = cabT()
    ok('un renglón de cable con forro: TSJ de 3 hilos calibre 12, con los metros de su recorrido', list(T) == ['tsj-3-12'] and abs(T['tsj-3-12']['m'] - c1[0]['tubo']) < .01 and T['tsj-3-12']['cs'] == [c1[0]['name']], T)
    mt, lt = fila('Cable TSJ', 0)
    ok('en la Lista sale «Cable TSJ 3x12» aparte, con sus metros (+ margen) y el circuito', mt == up10(c1[0]['tubo'] * mar()) and 'TSJ 3x12 (flexible con forro)' in lt and c1[0]['name'] in lt, lt)
    rest = sum(c['tubo'] for c in C1 if c['kind'] == 'toma' and not c['ct'])
    ok('y los metros de hilo THHN #12 bajan: ya no incluyen ese circuito', fila('Cable THHN #12', 0)[0] == up10(rest * 3 * mar()) and fila('Cable THHN #12', 0)[0] < base12, (fila('Cable THHN #12', 0), base12, up10(rest * 3 * mar())))
    ok('la fila de tablero lo dice: «cable TSJ 3x12»', 'cable TSJ 3x12 (' in lista(), [l for l in lista().split('\n') if c1[0]['name'] + ' ·' in l])
    cal = api("window.__plano.calcItems()")
    car = [x for x in cal if x.get('t') == 'car' and 'TSJ 3x12' in x['lines'][0]]
    ok('Cargas (PDF) también lo dice en la línea del circuito y en la de la caída', len(car) == 1 and 'cable TSJ 3x12' in car[0]['lines'][2], [x['lines'][:3] for x in cal if x.get('t') == 'car'][:1])
    api("window.__plano.openRec()"); pg.wait_for_timeout(250)
    ok('el recorrido dice el tipo en su renglón y suma los metros «con forro»', 'TSJ 3x12' in pg.inner_text('#dlg') and 'Con forro: TSJ 3x12' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-260:])
    pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(150)

    # ---------- 3) cuántos hilos trae el forro
    card(c1[0]['ids'][0])
    chip('Hilos en el forro: 4')
    ok('con 4 hilos sale «TSJ 4x12» (y se guarda el 4)', list(cabT()) == ['tsj-4-12'] and api("window.__plano.cq()")[c1[0]['tag']] == {'ct': 'tsj', 'ch': 4} and 'Cable TSJ 4x12' in lista(), (cabT(), api("window.__plano.cq()")))
    chip('Hilos en el forro: 2')
    ok('con 2 hilos, «TSJ 2x12»', list(cabT()) == ['tsj-2-12'] and 'Cable TSJ 2x12' in lista())
    chip('Hilos en el forro: 3')
    ok('y volver a 3 no guarda nada de más', api("window.__plano.cq()")[c1[0]['tag']] == {'ct': 'tsj'} and list(cabT()) == ['tsj-3-12'])

    # ---------- 4) otro circuito con el mismo cable suma en el mismo renglón; con otro tipo, renglón aparte
    c2 = [c for c in circs() if c['kind'] == 'toma' and not c['ct']][0]
    card(c2['ids'][0]); chip('Tipo de cable: TSJ')
    T = cabT(); cs = circs()
    mm = sum(c['tubo'] for c in cs if c['ct'] == 'tsj')
    ok('dos circuitos en el mismo TSJ 3x12 se suman en un solo renglón', list(T) == ['tsj-3-12'] and abs(T['tsj-3-12']['m'] - mm) < .01 and len(T['tsj-3-12']['cs']) == 2, T)
    mt, lt = fila('Cable TSJ 3x12', 0)
    ok('y la Lista lo muestra con los dos circuitos', mt == up10(mm * mar()) and all(n in lt for n in T['tsj-3-12']['cs']), lt)
    chip('Tipo de cable: Encauchetado')
    T = cabT()
    ok('si uno cambia a encauchetado salen dos renglones, cada uno con lo suyo', sorted(T) == ['enc-3-12', 'tsj-3-12'], sorted(T))
    ok('la Lista nombra «Cable encauchetado 3x12 (uso rudo, forro de hule)»', 'Cable encauchetado 3x12 (uso rudo, forro de hule)' in lista(), [l for l in lista().split('\n') if 'able' in l][:6])
    chip('Tipo de cable: Multiconductor'); ok('multiconductor', 'Cable multiconductor 3x12 (forro de PVC)' in lista())
    chip('Tipo de cable: Armado MC');       ok('armado MC', 'Cable armado MC 3x12 (con armadura metálica)' in lista())

    # ---------- 5) otro tipo, con el nombre que escribas
    chip('Tipo de cable: Otro…')
    ok('«Otro…» pide el nombre y ya no pide hilos', pg.query_selector('#dlg input[aria-label="Nombre del cable"]') is not None and hilos() == [])
    ok('mientras no escribas nombre sale «otro tipo»', 'Cable otro tipo (calibre #12)' in lista(), [l for l in lista().split('\n') if 'otro' in l])
    pg.fill('#dlg input[aria-label="Nombre del cable"]', 'Sintenax 3x12'); pg.press('#dlg input[aria-label="Nombre del cable"]', 'Tab'); pg.wait_for_timeout(300)
    tg2 = [c for c in circs() if c['ct'] == 'otro'][0]
    ok('con nombre sale tal cual y con el calibre del circuito', 'Cable Sintenax 3x12 (calibre #12)' in lista() and api("window.__plano.cq()")[tg2['tag']] == {'ct': 'otro', 'cn': 'Sintenax 3x12'}, (api("window.__plano.cq()"), [l for l in lista().split('\n') if 'Sint' in l]))
    ok('en Cargas el circuito se llama por ese nombre', any('Sintenax 3x12 #12' in x['lines'][0] for x in api("window.__plano.calcItems()") if x.get('t') == 'car'))
    cerrar()

    # ---------- 6) se guarda con el plano y lo raro se limpia al abrir
    S = e.S(); tags = sorted(S['cq'])
    ok('el tipo viaja en el archivo del plano', all('ct' in S['cq'][t] for t in tags), S['cq'])
    load(json.loads(json.dumps(S)))
    ok('al volver a abrir el archivo siguen igual', sorted(x['ct'] for x in circs() if x['ct']) == ['otro', 'tsj'] and [x['cn'] for x in circs() if x['ct'] == 'otro'] == ['Sintenax 3x12'], [(x['ct'], x['cn']) for x in circs() if x['ct']])
    t_a, t_b = tags[0], tags[1]
    S2 = json.loads(json.dumps(S))
    S2['cq'][t_a] = {'ct': 'zzz', 'ch': 7, 'cn': 'x'}
    S2['cq'][t_b] = {'ct': 'tsj', 'ch': 9}
    load(S2)
    cq = api("window.__plano.cq()")
    ok('un tipo que no existe se descarta y los hilos fuera de 2, 3 o 4 también', cq is None or (t_a not in cq and cq.get(t_b) == {'ct': 'tsj'}), cq)
    S3 = json.loads(json.dumps(S))
    S3['cq'][t_a] = {'ct': 'tsj', 'ch': 2}
    S3['cq'][t_b] = {'ct': 'otro', 'cn': '   '}
    load(S3)
    cq = api("window.__plano.cq()")
    ok('2 hilos se respeta; «otro» sin nombre se queda sin nombre', cq.get(t_a) == {'ct': 'tsj', 'ch': 2} and cq.get(t_b) == {'ct': 'otro'}, cq)

    # ---------- 7) volver a hilo suelto lo deja como antes
    load(json.loads(json.dumps(S)))
    for c in [x for x in circs() if x['ct']]:
        card(c['ids'][0]); chip('Tipo de cable: hilo suelto'); cerrar()
    ok('al volver a hilo suelto desaparecen los renglones y no queda nada guardado del tipo',
       cabT() == {} and 'TSJ' not in lista() and 'Sintenax' not in lista() and not any('ct' in v for v in (api("window.__plano.cq()") or {}).values()), (cabT(), api("window.__plano.cq()")))
    ok('y la lista vuelve a contar todo como THHN', fila('Cable THHN #12', 0)[0] == up10(sum(c['tubo'] for c in circs() if c['kind'] == 'toma') * 3 * mar()))

    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
