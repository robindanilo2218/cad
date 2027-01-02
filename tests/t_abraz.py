import sys, json, os, re, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# Ductos (piezas de tubo) y abrazaderas por circuito: cada tramo de tubo y cada bajada se cuenta aparte; cada pieza lleva al menos 2 y hay una cada metro.
CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']
plan.setdefault('par', {})['tl'] = 2          # aquí se cuenta con piezas de 2 m (lo normal ahora es 3 m: t_registro)
LOW = ('tv', 'dat', 'timb')

def runs_of(c):
    rx = c['tubo'] - (c['m'] + c['drops'] + c['pd'] + c['rz'])          # los desvíos a los registros
    return [q['m'] for q in c['segs']] + [v for v in c['dm'].values()] + [c['pd'], c['rz'], rx]
def abr_of(c, ab, abm, tl):
    if ab <= 0: return 0
    n = 0
    for L in runs_of(c):
        if L > .005: n += max(abm * math.ceil(L / tl - 1e-9), math.ceil(L / ab - 1e-9))
    return n
def duc_of(c, tl):
    m = sum(L for L in runs_of(c) if L > .005)
    return math.ceil(m / tl - 1e-9) if m > .005 else 0

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1100).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def rec(): return api("window.__plano.rec()")
    def bom(): return api("window.__plano.bom()")
    def par(k): return api("k=>(window.__plano.get().S.par||{})[k]", k)
    def setf(label, v):
        inp = pg.locator('#dlg input[aria-label^="%s"]' % label); inp.fill(str(v)); inp.dispatch_event('change'); pg.wait_for_timeout(280)
    def brow(k):
        for s in bom()['sections']:
            if s['k'] == 'B':
                for r in s['rows']:
                    if r['k'] == k: return r
        return None
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    R = rec()
    ok('Casa 2 tiene recorrido', R['ok'] and len(R['circuits']) >= 3)
    ok('por defecto: una abrazadera cada 1 m y mínimo 2 por tubo', R['P']['ab'] == 1 and R['P']['abm'] == 2 and par('ab') is None and par('abm') is None, (R['P'], par('ab'), par('abm')))

    # ---- 1) las cuentas de cada circuito coinciden con la regla
    bien = all(c['abr'] == abr_of(c, 1, 2, 2) and c['duc'] == duc_of(c, 2) for c in R['circuits'])
    ok('cada circuito: abrazaderas = por cada tramo y bajada, máx(2 por pieza, una por metro)', bien, [(c['name'], c['abr'], abr_of(c, 1, 2, 2), c['duc'], duc_of(c, 2)) for c in R['circuits']])
    ok('cada circuito lleva más de una abrazadera por metro de tubo (cada tramo lleva las suyas)', all(c['abr'] >= math.ceil(c['tubo'] - 1e-9) for c in R['circuits']), [(c['name'], c['abr'], round(c['tubo'], 1)) for c in R['circuits']])
    ok('los ductos de cada circuito son sus metros entre el largo de cada tubo (2 m)', all(c['duc'] == math.ceil(c['tubo'] / 2 - 1e-9) for c in R['circuits']), [(c['name'], c['duc'], c['tubo']) for c in R['circuits']])
    ok('el total del plano suma los circuitos (y por diámetro)', R['abr'] == sum(c['abr'] for c in R['circuits']) and sum(R['abrD'].values()) == R['abr'], (R['abr'], R['abrD']))

    # ---- 2) un tubo corto sigue llevando dos abrazaderas; una bajada también
    one = [c for c in R['circuits'] if c['kind'] == 'toma'][0]
    ok('cada tramo corto (menos de 1 m) lleva sus 2 abrazaderas como mínimo', abr_of(one, 1, 2, 2) >= 2 * len([L for L in runs_of(one) if L > .005]), one['name'])

    # ---- 3) la Lista: abrazaderas por diámetro, con el margen
    low = len([s for s in e.S()['syms'] if s['t'] in LOW and s.get('on', 1) != 0])
    run_low = max(2 * math.ceil(6 / 2 - 1e-9), math.ceil(6 / 1 - 1e-9))
    row = brow('abr')
    esperado = math.ceil((R['abrD']['½"'] + low * run_low) * 1.1 - 1e-9)
    ok('la Lista trae «Abrazadera para tubo ½"» (el tornillo y el taco van en su propia fila)', row is not None and 'Abrazadera para tubo ½"' in row['d'] and 'tornillo y taco' not in row['d'], row)
    tor = brow('tor'); tot_abr = sum(R['abrD'].values()) + low * run_low
    ok('y una fila «Tornillo y taco» con un juego por abrazadera (+ margen)', tor is not None and 'Tornillo y taco' in tor['d'] and tor['q'] == '~%d' % math.ceil(tot_abr * 1.1 - 1e-9), (tor, tot_abr))
    ok('con la cantidad del recorrido (+ baja tensión) y el margen', row is not None and row['q'] == '~%d' % esperado, (row, esperado, low))
    ok('y dice la regla que se usó', row is not None and 'mín. 2 por tubo y una cada 1 m' in row['r'] and '10 %' in row['r'], row)
    ok('el tubo de la Lista sigue igual (ductos de 2 m)', brow('tubo') is not None and 'x 2 m' in brow('tubo')['d'], brow('tubo'))
    pg.click('#tabList'); pg.wait_for_timeout(250)
    ok('en pantalla la Lista muestra la fila de abrazaderas', 'Abrazadera para tubo ½"' in pg.inner_text('#bom'))
    ok('y la nota dice cuántas lleva cada tubo', 'Abrazaderas: mínimo 2 por tubo y una cada 1 m' in pg.inner_text('#bom'))
    ok('la Lista trae «Abrazadera cada» y «Mínimo por tubo»', pg.locator('#bom input[aria-label="Abrazadera cada"]').input_value() == '1' and pg.locator('#bom input[aria-label="Abrazaderas mínimas por tubo"]').input_value() == '2')
    # editar desde la Lista
    inp = pg.locator('#bom input[aria-label="Abrazadera cada"]'); inp.fill('0,5'); inp.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('«Abrazadera cada» 0,5 m desde la Lista recalcula y se guarda en el plano', par('ab') == .5 and all(c['abr'] == abr_of(c, .5, 2, 2) for c in rec()['circuits']), (par('ab'), [(c['abr'], abr_of(c, .5, 2, 2)) for c in rec()['circuits']][:2]))
    inp = pg.locator('#bom input[aria-label="Abrazadera cada"]'); inp.fill('9'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('un valor fuera de rango (9 m) no se acepta', par('ab') == .5 and pg.locator('#bom input[aria-label="Abrazadera cada"]').input_value() == '0,5', (par('ab'), pg.locator('#bom input[aria-label="Abrazadera cada"]').input_value()))
    inp = pg.locator('#bom input[aria-label="Abrazadera cada"]'); inp.fill('1'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('volver a 1 m lo deja como de fábrica (no se guarda)', par('ab') is None, par('ab'))
    pg.click('#tabPlan'); pg.wait_for_timeout(200)

    # ---- 4) pantalla «Recorrido»: directorio, totales y campos
    pg.click('#recBtn'); pg.wait_for_timeout(300)
    t = pg.inner_text('#dlg')
    filas = api("[].map.call(document.querySelectorAll('#dlg .rc .rda'),x=>x.textContent)")
    ok('cada circuito del directorio dice sus ductos y abrazaderas', len(filas) == len(R['circuits']) and all(('%d ducto' % c['duc']) in f and ('%d abrazadera' % c['abr']) in f for c, f in zip(R['circuits'], filas)), filas)
    d_tot = math.ceil(R['tubo'] / 2 - 1e-9)
    ok('trae el total de ductos y abrazaderas del plano', ('Ductos y abrazaderas: %d ductos de 2 m y %d abrazaderas' % (d_tot, R['abr'])) in t, t[-900:])
    ok('y explica la regla (mínimo por tubo y una cada metro)', 'cada tubo lleva 2 como mínimo y hay una cada 1 m' in t, t[-900:])
    ok('«Ductos y abrazaderas» es una sección con tres campos', 'Ductos y abrazaderas' in api("[].map.call(document.querySelectorAll('#dlg .sec'),x=>x.textContent)") and all(pg.locator('#dlg input[aria-label^="%s"]' % l).count() == 1 for l in ('Largo de cada tubo', 'Abrazadera cada', 'Mínimo por tubo')))
    ok('con los valores de siempre: 2 m, 1 m y 2', pg.locator('#dlg input[aria-label^="Largo de cada tubo"]').input_value() == '2' and pg.locator('#dlg input[aria-label^="Abrazadera cada"]').input_value() == '1' and pg.locator('#dlg input[aria-label^="Mínimo por tubo"]').input_value() == '2')
    setf('Abrazadera cada', 0.5)
    R2 = rec()
    ok('«Abrazadera cada» 0,5 m: más abrazaderas en cada circuito', par('ab') == .5 and all(c['abr'] == abr_of(c, .5, 2, 2) for c in R2['circuits']) and R2['abr'] > R['abr'], (par('ab'), R2['abr'], R['abr']))
    ok('el total del cuadro se actualiza solo', ('%d abrazaderas' % R2['abr']) in pg.inner_text('#dlg') and 'una cada 0,5 m' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-600:])
    setf('Mínimo por tubo', 3)
    R3 = rec()
    ok('«Mínimo por tubo» 3: cada pieza lleva 3 como mínimo', par('abm') == 3 and all(c['abr'] == abr_of(c, .5, 3, 2) for c in R3['circuits']) and R3['abr'] >= R2['abr'], (par('abm'), R3['abr'], R2['abr']))
    setf('Mínimo por tubo', 9)
    ok('un mínimo de 9 no se acepta (el máximo es 6)', par('abm') == 3 and pg.locator('#dlg input[aria-label^="Mínimo por tubo"]').input_value() == '3', (par('abm'), pg.locator('#dlg input[aria-label^="Mínimo por tubo"]').input_value()))
    setf('Largo de cada tubo', 3)
    R4 = rec()
    ok('«Largo de cada tubo» 3 m cambia los ductos y las abrazaderas (más tubo por pieza)', par('tl') == 3 and all(c['duc'] == duc_of(c, 3) and c['abr'] == abr_of(c, .5, 3, 3) for c in R4['circuits']), (par('tl'), [(c['duc'], duc_of(c, 3)) for c in R4['circuits']][:2]))
    ok('la Lista usa ese largo en los ductos (tubo de 3 m)', 'x 3 m' in brow('tubo')['d'], brow('tubo'))
    setf('Largo de cada tubo', 2); setf('Mínimo por tubo', 2); setf('Abrazadera cada', 1)
    ok('al volver a los valores de siempre, las cuentas vuelven a las de antes', all(c['abr'] == abr_of(c, 1, 2, 2) for c in rec()['circuits']) and rec()['abr'] == R['abr'], (rec()['abr'], R['abr']))
    setf('Abrazadera cada', 0.05)
    ok('0,05 m es muy poco y no se acepta (de 0,1 a 3 m, o 0 para no contarlas)', par('ab') in (None, 1), par('ab'))
    # apagadas
    setf('Abrazadera cada', 0)
    R5 = rec()
    ok('0 = no contar abrazaderas: ningún circuito las lleva', par('ab') == 0 and R5['abr'] == 0 and all(c['abr'] == 0 for c in R5['circuits']) and all(c['duc'] > 0 for c in R5['circuits']), (par('ab'), R5['abr']))
    ok('el cuadro lo dice y el directorio solo cuenta ductos', 'abrazaderas apagadas' in pg.inner_text('#dlg') and all('abrazadera' not in f for f in api("[].map.call(document.querySelectorAll('#dlg .rc .rda'),x=>x.textContent)")), pg.inner_text('#dlg')[-500:])
    ok('la Lista ya no trae la fila de abrazaderas', brow('abr') is None)
    ok('y se guarda en el plano como 0', json.loads(api("window.__plano.state()"))['par'].get('ab') == 0)
    setf('Abrazadera cada', 1)
    ok('1 m otra vez: vuelven las abrazaderas', brow('abr') is not None and par('ab') in (None, 1), (brow('abr'), par('ab')))
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(150)

    # ---- 5) la tarjeta de la pieza: ductos y abrazaderas hasta ahí
    api("window.__plano.selone('sym','__nada__')"); pg.wait_for_timeout(100)
    R = rec()
    cand = None
    for pid, n in R['cOf'].items():
        c = R['circuits'][n - 1]
        ch, i, g = [], pid, 0
        while i and g < 300:
            g += 1
            h = [k for k, q in enumerate(c['segs']) if q['b'] == i]
            if not h: break
            ch.append(h[0]); i = c['segs'][h[0]]['a']
        if len(ch) >= 2 and any(s['id'] == pid for s in e.S()['syms']): cand = (pid, c, ch); break
    pid, c, ch = cand
    runs = [c['segs'][k]['m'] for k in ch] + [c['dm'].get(pid, 0), c['pd']]
    exp_abr = sum(max(2 * math.ceil(L / 2 - 1e-9), math.ceil(L - 1e-9)) for L in runs if L > .005)
    exp_duc = math.ceil(sum(L for L in runs if L > .005) / 2 - 1e-9)
    e.b.close()

    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', pid]); pg.wait_for_timeout(300)
    api("document.querySelector('#insp .tjt button[data-pg=r]').click()"); pg.wait_for_timeout(250)
    txt = api("(document.querySelector('#insp .tjp.on .tjr3')||{}).textContent||''")
    ok('la tarjeta dice los ductos y abrazaderas hasta esa pieza', txt == 'Hasta aquí: %d %s de 2 m · %d %s' % (exp_duc, 'ducto' if exp_duc == 1 else 'ductos', exp_abr, 'abrazadera' if exp_abr == 1 else 'abrazaderas'), (txt, exp_duc, exp_abr))
    ok('la tarjeta sigue entrando en la pantalla del teléfono', api("(()=>{const r=document.getElementById('insp').getBoundingClientRect();return r.height<300&&r.bottom<=window.innerHeight})()"), api("document.getElementById('insp').getBoundingClientRect().height"))
    e.shot('abraz_tarjeta')
    tabs = [s for s in e.S()['syms'] if s['t'] == 'tab' and s.get('on', 1) != 0][0]
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', tabs['id']]); pg.wait_for_timeout(300)
    api("document.querySelector('#insp .tjt button[data-pg=r]').click()"); pg.wait_for_timeout(250)
    txt = api("(document.querySelector('#insp .tjp.on .tjr3')||{}).textContent||''")
    R = rec()
    mine = [c for c in R['circuits'] if c['pid'] == tabs['id']]
    ok('un tablero dice el total de ductos y abrazaderas de sus circuitos', txt == 'En total: %d ductos de 2 m · %d abrazaderas' % (math.ceil(sum(c['tubo'] for c in mine) / 2 - 1e-9), sum(c['abr'] for c in mine)), (txt, sum(c['abr'] for c in mine)))
    ok('sin errores de consola (teléfono)', not e.errs, e.errs[:3])
    e.b.close()

    # ---- 6) el modelo: valores raros se limpian al abrir un plano; y pasan al plano nuevo
    e = Ed(p, mobile=False, w=900, h=1100).open(800)
    pg = e.pg
    raro = json.loads(json.dumps(plan)); raro.setdefault('par', {}); raro['par'].update({'ab': 7, 'abm': 99})
    api("t=>window.__plano.load(t)", json.dumps(raro)); pg.wait_for_timeout(300)
    ok('un plano con abrazaderas fuera de rango vuelve a lo de siempre', par('ab') is None and par('abm') is None and rec()['P']['ab'] == 1 and rec()['P']['abm'] == 2, (par('ab'), par('abm')))
    bueno = json.loads(json.dumps(plan)); bueno.setdefault('par', {}); bueno['par'].update({'ab': .75, 'abm': 3})
    api("t=>window.__plano.load(t)", json.dumps(bueno)); pg.wait_for_timeout(300)
    ok('valores buenos se conservan', par('ab') == .75 and par('abm') == 3 and rec()['P']['ab'] == .75, (par('ab'), par('abm')))
    ok('y las cuentas siguen esas reglas', all(c['abr'] == abr_of(c, .75, 3, 2) for c in rec()['circuits']))
    # un plano nuevo en blanco hereda las abrazaderas y el largo de tubo que ya elegiste
    api("t=>window.__plano.load(t)", json.dumps(bueno)); pg.wait_for_timeout(200)
    api("window.__plano.blank()"); pg.wait_for_timeout(300)
    ok('un plano nuevo hereda «abrazadera cada» y «mínimo por tubo»', par('ab') == .75 and par('abm') == 3, (par('ab'), par('abm')))
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(200)
    api("window.__plano.blank()"); pg.wait_for_timeout(300)
    ok('y si todo era de fábrica, el plano nuevo no guarda nada de eso', par('ab') is None and par('abm') is None, (par('ab'), par('abm')))
    ok('sin errores de consola (computadora)', not e.errs, e.errs[:3])
    e.b.close()

print('\nFALLAS:', len(fails))
for f in fails: print(' -', f)
