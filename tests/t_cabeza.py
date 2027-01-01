import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# La cabeza al subir las gradas: lo dibujado contra lo que hace falta, en Revisar, en «Gradas y vano» y en la torre.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

servir()
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    w = lambda ms=500: pg.wait_for_timeout(ms)
    api = pg.evaluate
    libre = lambda: {q['piso']: q for q in api("window.__plano.grLibre()")}
    avisos = lambda: [i for i in api("window.__plano.revisar()") if i['c'] in ('gravano', 'gralto')]

    # ---- el ejemplo ya sale bien: las que suben al tercer piso van detrás del clóset ----
    L = libre()
    ok('en el ejemplo se pasa en los dos tramos, con su vano', all(q['ok'] and q['dibujado'] and not q['sinVano'] for q in L.values()) and len(L) == 2, L)
    ok('y Revisar no dice nada de las gradas', avisos() == [], [i['t'] for i in avisos()])
    gra = []
    for i in (0, 1, 2):
        api("window.__plano.goHoja(%d)" % i); w(300)
        gra.append([o for o in e.S()['objs'] if o['t'] == 'gra'][0])
    ok('el tramo de arriba no cae sobre el de planta baja', gra[1]['y'] + gra[1]['h'] / 2 <= gra[0]['y'] - gra[0]['h'] / 2 + .5, (gra[0]['y'], gra[1]['y']))
    ok('y en el tercer piso se ve llegar ahí mismo («Baja»)', gra[2]['n'] == 'Baja' and abs(gra[2]['y'] - gra[1]['y']) < 1, gra[2])

    # ---- un plano mal armado: sin vanos y las de arriba corridas encima ----
    api("window.__plano.goHoja(1)"); w(300)
    S = e.S()
    S['objs'] = [o for o in S['objs'] if o['t'] != 'vano']
    S['hojas'][2]['objs'] = [o for o in S['hojas'][2]['objs'] if o['t'] != 'vano']
    for o in S['objs']:
        if o['t'] == 'gra': o['y'] += 65
    api("s=>window.__plano.load(s)", json.dumps(S)); w()
    L = libre()
    a, b = L['Planta baja'], L['Segundo piso']
    ok('las de arriba quedan encima de las de planta baja', not a['ok'] and a['por'] == 'gradas' and 0.5 < a['corre'] < 0.65 and a['hacia'] == 'arriba', a)
    ok('las del segundo piso pasan, pero sin vano marcado', b['ok'] and b['sinVano'] and b['libre'] >= b['hmin'] - .02, (b['libre'], b['hmin']))
    V = avisos()
    ok('Revisar avisa: dos vanos sin marcar y un golpe', sorted(i['c'] for i in V) == ['gralto', 'gravano', 'gravano'], [i['t'] for i in V])

    # ---- correr las de arriba lo que dice el aviso lo resuelve ----
    api("window.__plano.goHoja(1)"); w(300)
    S = e.S()
    for o in S['objs']:
        if o['t'] == 'gra': o['y'] -= a['corre'] * S['ppm']
    api("s=>window.__plano.load(s)", json.dumps(S)); w()
    L = libre()
    ok('al correrlas ya se pasa', L['Planta baja']['ok'], L['Planta baja']['libre'])

    # ---- marcar el vano desde Revisar ----
    k = [i['k'] for i in avisos() if i['c'] == 'gravano' and i['t'].startswith('Planta baja')][0]
    ok('el aviso trae «Arreglar»', api("(k)=>window.__plano.rvArreglar(k)", k)); w()
    L = libre()
    ok('el vano marcado deja la altura pedida', L['Planta baja']['ok'] and L['Planta baja']['dibujado'] and not L['Planta baja']['sinVano'], L['Planta baja'])

    # ---- un vano corto: dice cuánto abrirlo ----
    api("window.__plano.goHoja(1)"); w(300)
    S = e.S()
    v = [o for o in S['objs'] if o['t'] == 'vano'][0]
    v['w'] -= 1.0 * S['ppm']; v['x'] -= 0.5 * S['ppm']          # estas gradas suben hacia la izquierda: el pie queda a la derecha
    api("s=>window.__plano.load(s)", json.dumps(S)); w()
    q = libre()['Planta baja']
    ok('con el vano corto te topas con la losa', not q['ok'] and q['por'] == 'losa' and 0.9 < q['abre'] < 1.1, q)
    it = [i for i in avisos() if i['c'] == 'gralto']
    ok('y Revisar dice cuánto abrirlo', it and 'abre el vano' in it[0]['w'] and it[0]['fix'], it)
    if it:
        api("(k)=>window.__plano.rvArreglar(k)", it[0]['k']); w()
        ok('«Arreglar» lo agranda', libre()['Planta baja']['ok'])

    # ---- en «Gradas y vano» y en la torre ----
    api("window.__plano.goHoja(0)"); w(300)
    gid = [o['id'] for o in e.S()['objs'] if o['t'] == 'gra'][0]
    api("(i)=>window.__plano.grOpen(i)", gid); w()
    ok('«Gradas y vano» dice lo que libra', '✓ Con lo dibujado libran' in pg.inner_text('#sdg .grlibre'), pg.inner_text('#sdg .grlibre'))
    pg.click('#sdg button.grtorre'); w(800)
    n = lambda: api("document.querySelectorAll('#sdg .casapg svg .torre-cab').length")
    ok('la torre dibuja la franja de cada tramo', n() == 2, n())
    pg.click('#sdg .casabar button:has-text("Cabeza")'); w()
    ok('«Cabeza» la quita', n() == 0, n())
    pg.click('#sdg .casabar button:has-text("Cabeza")'); w()
    pg.screenshot(path='shots/cabeza.png')
    ok('sin errores', not e.errs, e.errs[:3])
    e.close()
print('FALLOS:', len(fails))
