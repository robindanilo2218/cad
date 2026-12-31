import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Entre niveles: la luz sube desde el tablero, el agua por las subidas y el drenaje por las bajantes; las hojas de detalle no cuentan como piso.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
M = 75; X0, Y0 = 150, 200; HALF = 5.5
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 't_niveles.py')).read().split('def plano(')[0].split('M = 75')[0])
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 't_niveles.py')).read()
exec(SRC[SRC.index('def plano('):SRC.index('W2 = 3 + 2 * HALF / M')])

N1 = plano([('Cocina', 0, 0, 3, 3.5)], objs=[('fre', 2.4, .3, 1, .55), ('h-calentador', .3, 3.1, .5, .5)], syms=[('tab', .05, 2.0), ('luz', 1.5, 1.7)])
N2 = plano([('Baño', 0, 0, 2.2, 2.5)], objs=[('inod', .35, .4, .4, .7), ('lava', 1.2, .25, .6, .45), ('duch', 1.7, 2.0, .9, .9)], syms=[('luz', 1.1, 1.25), ('t120', 2.15, 1.0), ('sw', .05, 1.5)])
# los números de pieza del segundo piso no pueden repetir los del primero
def renum(st, off):
    ids = {}
    def nid(k):
        ids[k] = k[0] + str(int(k[1:]) + off); return ids[k]
    st['nodes'] = {nid(k): v for k, v in st['nodes'].items()}
    for w in st['walls']: w['id'] = nid(w['id']); w['a'] = ids[w['a']]; w['b'] = ids[w['b']]
    for v in st['wins']: v['id'] = nid(v['id']); v['w'] = ids[v['w']]
    for k in ('rooms', 'objs', 'syms'):
        for o in st.get(k, []): o['id'] = nid(o['id'])
    return st
N2 = renum(N2, 500)
BASE = dict(N1); BASE['seq'] = 2000; BASE['cur'] = 0
BASE['hojas'] = [{'id': 'h1', 'n': 'Nivel 1'}, {'id': 'h2', 'n': 'Nivel 2', 'ppm': M, **{k: N2[k] for k in ('nodes', 'walls', 'wins', 'syms', 'txts', 'dims', 'rooms', 'objs')}}]

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, full=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    wait = pg.wait_for_timeout
    api("(S)=>{window.__plano.load(S)}", BASE); wait(500)
    F = api("window.__plano.nivFaltas()")
    tipos = sorted(f['t'] for f in F)
    ok('avisa que arriba falta agua fría, caliente, drenaje y ventilación', tipos == ['h-bajante-negras', 'h-subida-caliente', 'h-subida-fria', 'h-ventilacion'], F)
    ok('y dice cuántos muebles la piden', any('3 muebles' in f['txt'] for f in F), [f['txt'] for f in F])
    L = api("window.__plano.nivLuz()")
    ok('la luz del nivel 2 sube desde el tablero del nivel 1', L[0]['tab'] == 1 and L[1]['pts'] >= 3 and len(L[1]['sube']) >= 1 and L[1]['de'] == 0, L)
    rec = api("(()=>{const R=window.__plano.rec&&window.__plano.rec();return R?R.circuits.map(c=>[c.name,c.tubo]):null})()")

    # la pantalla
    api("window.__plano.openNiveles()"); wait(400)
    ok('la pantalla trae el dibujo de los pisos y los avisos', pg.locator('#dlg svg.nivsv').count() == 1 and pg.locator('#dlg .nivf button:has-text("Ponerla")').count() == 4)
    e.shot('niv_faltas')
    pg.locator('#dlg .nivf:has-text("agua fría") button').click(); wait(600)
    G = api("window.__plano.nivSubidas()")
    fria = [g for g in G if g['t'] == 'h-subida-fria']
    ok('«Ponerla» la pone en los dos pisos, en el mismo lugar', len(fria) == 1 and fria[0]['en'] == [0, 1] and fria[0]['pisos'] == 1, G)
    ok('de piso a piso: techo 2.6 + losa 0.25', abs(fria[0]['m'] - 2.85) < .001, fria)
    for t in ('drenaje', 'caliente', 'ventilación'):
        pg.locator('#dlg .nivf:has-text("%s") button' % t).click(); wait(600)
    ok('puestas las cuatro, ya no falta nada', not api("window.__plano.nivFaltas()") and 'están unidos' in pg.locator('#dlg').inner_text(), api("window.__plano.nivFaltas()"))
    e.shot('niv_listo')
    G = api("window.__plano.nivSubidas()")
    vent = [g for g in G if g['t'] == 'h-ventilacion'][0]
    ok('la ventilación sube hasta el techo (2 pisos)', vent['pisos'] == 2 and abs(vent['m'] - 5.7) < .001, vent)
    pg.click('#dlg button:text-is("Listo")'); wait(300)
    S = e.S()
    h2 = S['hojas'][1]
    baja = [o for o in h2['objs'] if o['t'] == 'h-bajante-negras']
    ok('las piezas quedan en la hoja de arriba', len(baja) == 1, [o['t'] for o in h2['objs']])
    bom = api("window.__plano.pipeRows()")
    ok('en la Lista salen los metros entre pisos', bom and any('entre pisos' in r['r'] for r in bom), bom)

    # las hojas de detalle no cuentan como piso
    if rec is None:
        rec = api("(()=>{const R=window.__plano.rec();return R.circuits.map(c=>[c.name,c.tubo])})()")
    antes = api("(()=>{const R=window.__plano.rec();return R.circuits.map(c=>[c.name,Math.round(c.tubo*100)/100])})()")
    rid = api("JSON.parse(window.__plano.state()).rooms[0].id")
    api("(r)=>window.__plano.detCrear(r)", rid); wait(700)
    ok('hay una hoja de detalle entre los dos niveles', api("window.__plano.hojaNombres()") == ['Nivel 1', 'Cocina · N1', 'Nivel 2'], api("window.__plano.hojaNombres()"))
    despues = api("(()=>{const R=window.__plano.rec();return R.circuits.map(c=>[c.name,Math.round(c.tubo*100)/100])})()")
    ok('el tubo de los circuitos no cambia por la hoja de detalle', antes == despues and antes, (antes, despues))
    ok('ni los pisos de las subidas', [g['pisos'] for g in api("window.__plano.nivSubidas()")] == [g['pisos'] for g in G])

    # acomodar no mueve las piezas de agua
    pg.click('#hojas .ht >> text=Nivel 2'); wait(500)
    before = [(o['t'], o['x'], o['y']) for o in e.S()['objs'] if o['t'].startswith('h-')]
    rb = api("JSON.parse(window.__plano.state()).rooms[0].id")
    api("(r)=>window.__plano.ambOpen(r,'planta')", rb); wait(500)
    pg.click('#sdg button:has-text("Acomodar muebles")'); wait(1500)
    api("window.__plano.sdClose()"); wait(300)
    after = [(o['t'], o['x'], o['y']) for o in e.S()['objs'] if o['t'].startswith('h-')]
    ok('«Acomodar muebles» no mueve bajantes ni subidas', before and sorted(before) == sorted(after), (before, after))
    errs = [x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x) and 'ERR_' not in str(x)]
    ok('sin errores en la página', not errs, errs[:3])
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
