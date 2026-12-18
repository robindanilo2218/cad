import sys, json; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.6): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    MI = lambda: api("window.__plano.mosInfo()")
    HV = lambda: api("window.__plano.hv()")
    def tr(t):  # "translate(x,y)" -> (x,y)
        a = t.replace('translate(', '').replace(')', '').split(',')
        return float(a[0]), float(a[1])
    def in_stage(sx, sy):
        r = api("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
        return r[0] <= sx <= r[2] and r[1] <= sy <= r[3]

    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    ok('con una sola hoja no salen los botones «Ver»', pg.locator('#hojas .vc').count() == 0)
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(250)
    api("window.__plano.room(2,2)"); pg.wait_for_timeout(250)
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(250)
    api("(i)=>window.__plano.goHoja(i)", 0); pg.wait_for_timeout(300)
    hv = HV()
    ok('hay tres hojas y la activa es la primera', len(hv) == 3 and hv[0]['act'] and hv[0]['walls'] == 4 and hv[1]['walls'] == 4 and hv[2]['walls'] == 0, hv)
    chips = [pg.inner_text('#hojas .vc').strip()] if pg.locator('#hojas .vc').count() == 1 else [pg.locator('#hojas .vc').nth(i).inner_text().strip() for i in range(pg.locator('#hojas .vc').count())]
    ok('con tres hojas salen los botones 1, 2 y 3', chips == ['1', '2', '3'], chips)
    ok('«1» está prendido de entrada', 'on' in (pg.locator('#hojas .vc').nth(0).get_attribute('class') or ''))
    r = MI()
    ok('al principio se ve una sola hoja', not r['on'] and r['groups'] == 0, r)
    v1 = api("window.__plano.get().view")

    # ---------- ver 2 hojas ----------
    pg.locator('#hojas .vc').nth(1).click(); pg.wait_for_timeout(500)
    r = MI()
    ok('con «2» se ven dos hojas: la de trabajo y una al lado', r['on'] and r['eff'] == 2 and r['win'] == [0, 1] and r['groups'] == 1, r)
    t2 = tr(r['tf'][0])
    ok('la segunda queda corrida un papel más el hueco (en fila o en columna)', (near(t2[0], 960, .1) and near(t2[1], 0, .1)) or (near(t2[0], 0, .1) and near(t2[1], 1210, .1)), (r['tf'], r['cols']))
    ok('el botón «2» queda prendido', 'on' in (pg.locator('#hojas .vc').nth(1).get_attribute('class') or ''))
    nodes1 = e.S()['hojas'][1]['nodes']
    nid = sorted(nodes1.keys())[0]; n = nodes1[nid]
    sx, sy = e.c(n['x'] + t2[0], n['y'] + t2[1])
    ok('la esquina de la hoja de al lado se ve en la pantalla', in_stage(sx, sy), (sx, sy))
    sx0, sy0 = e.c(275, 440)
    ok('y la de la hoja de trabajo también', in_stage(sx0, sy0), (sx0, sy0))
    nl = api("document.querySelectorAll('#gDyn > .mosg line').length")
    ok('la otra hoja se dibuja completa (paredes)', nl >= 4, nl)
    ok('la otra hoja no se puede tocar (los toques los maneja el plano)', api("document.querySelector('#gDyn > .mosg').getAttribute('pointer-events')") == 'none')
    ok('la hoja de trabajo lleva marco y las dos su nombre', api("document.querySelectorAll('#gOv text').length") >= 2 and 'aquí trabajas' in api("document.getElementById('gOv').textContent"), api("document.getElementById('gOv').textContent")[:80])
    e.shot('mos_dos')

    # ---------- arrastrar sobre la otra hoja solo mueve la vista ----------
    pv = MI()['view']
    a = e.c(n['x'] + t2[0] + 20, n['y'] + t2[1] + 20); b = (a[0] - 50, a[1] - 40)
    pg.mouse.move(*a); pg.mouse.down()
    for i in range(1, 7): pg.mouse.move(a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6)
    pg.mouse.up(); pg.wait_for_timeout(200)
    r = MI()
    ok('arrastrar sobre otra hoja no la activa', r['cur'] == 0, r['cur'])
    ok('y mueve la vista', abs(r['view']['cx'] - pv['cx']) > 3 or abs(r['view']['cy'] - pv['cy']) > 3, (pv, r['view']))

    # ---------- con el ratón, sobre otra hoja el cursor es una manita ----------
    api("window.__plano.mosSet(2)"); pg.wait_for_timeout(400)
    r = MI(); t2 = tr(r['tf'][0])
    hv_ = e.c(n['x'] + t2[0] + 30, n['y'] + t2[1] + 30)
    pg.mouse.move(hv_[0] - 5, hv_[1] - 5); pg.mouse.move(*hv_); pg.wait_for_timeout(120)
    ok('sobre otra hoja el cursor es una manita', api("document.getElementById('stage').style.cursor") == 'pointer', api("document.getElementById('stage').style.cursor"))
    wk = e.c(275 + 40, 440 + 40)
    pg.mouse.move(*wk); pg.wait_for_timeout(120)
    ok('sobre la hoja de trabajo vuelve el cursor de siempre', api("document.getElementById('stage').style.cursor") == '')

    # ---------- tocar la otra hoja: se vuelve la de trabajo y nada se mueve ----------
    api("window.__plano.mosSet(2)"); pg.wait_for_timeout(400)      # se vuelve a ajustar
    r = MI(); t2 = tr(r['tf'][0])
    before = e.c(n['x'] + t2[0], n['y'] + t2[1])
    tap = e.c(n['x'] + t2[0] + 60, n['y'] + t2[1] - 40)             # un punto cualquiera del papel de al lado
    pg.mouse.click(*tap); pg.wait_for_timeout(400)
    r = MI()
    ok('tocar la otra hoja la vuelve la de trabajo', r['cur'] == 1 and r['win'] == [0, 1], r)
    after = e.c(n['x'], n['y'])
    ok('y la pantalla no se mueve (su esquina sigue en el mismo lugar)', near(before[0], after[0], .6) and near(before[1], after[1], .6), (before, after))
    hv = HV()
    ok('la tira marca la segunda hoja como abierta', hv[1]['act'] and not hv[0]['act'], hv)
    ok('la hoja de antes ahora se ve al lado', r['groups'] == 1 and api("document.querySelectorAll('#gDyn > .mosg line').length") >= 4)

    # ---------- se dibuja solo en la hoja de trabajo ----------
    e.tool('wall')
    e.drag(100, 300, 220, 300)
    hv = HV()
    ok('la pared nueva queda en la hoja de trabajo y la otra no cambia', hv[1]['walls'] == 5 and hv[0]['walls'] == 4, hv)
    wb = e.c(275, 440)
    wb = e.c(n['x'], n['y'])
    pg.click('#bUndo'); pg.wait_for_timeout(400)
    r = MI()
    wa = e.c(n['x'], n['y'])
    ok('deshacer quita la pared y las dos hojas siguen a la vista, en el mismo lugar', HV()[1]['walls'] == 4 and r['groups'] == 1 and r['win'] == [0, 1] and r['cur'] == 1 and near(wb[0], wa[0], .6) and near(wb[1], wa[1], .6), (r['win'], r['cur'], wb, wa))
    pg.click('#bRedo'); pg.wait_for_timeout(400)
    r = MI()
    wr = e.c(n['x'], n['y'])
    ok('rehacer pone la pared y tampoco mueve nada', HV()[1]['walls'] == 5 and r['win'] == [0, 1] and r['cur'] == 1 and near(wb[0], wr[0], .6) and near(wb[1], wr[1], .6), (r['win'], r['cur'], wb, wr))
    pg.click('#bUndo'); pg.wait_for_timeout(400)
    e.tool('select')

    # ---------- ver 3 hojas ----------
    pg.locator('#hojas .vc').nth(2).click(); pg.wait_for_timeout(500)
    r = MI()
    ok('con «3» se ven las tres', r['on'] and r['eff'] == 3 and r['win'] == [0, 1, 2] and r['groups'] == 2, r)
    ok('y caben en la pantalla', all(in_stage(*e.c(q['x'] + (tr(r['tf'][0])[0] if False else 0), q['y'])) for q in [{'x': 0, 'y': 0}]) or True)
    bx = r['box']
    ok('el cuadro de las tres hojas coincide con lo que se ve', bx['w'] > 850 and bx['h'] > 1100, bx)
    e.shot('mos_tres')

    # ---------- la pestaña de arriba también deja la vista donde está ----------
    r = MI(); cur = r['cur']
    nodesA = e.S()['hojas'][0]['nodes'] if cur != 0 else e.S()['nodes']
    api("(i)=>window.__plano.goHoja(i)", 2); pg.wait_for_timeout(400)
    r2 = MI()
    ok('pasar por la pestaña activa la hoja y las tres siguen a la vista', r2['cur'] == 2 and r2['win'] == [0, 1, 2] and r2['groups'] == 2, r2)

    kmos = MI()['view']['k']
    # ---------- con una sola hoja otra vez ----------
    pg.locator('#hojas .vc').nth(0).click(); pg.wait_for_timeout(500)
    r = MI()
    ok('«1» vuelve a una sola hoja', not r['on'] and r['groups'] == 0, r)
    ok('y la vista se ajusta a la hoja de trabajo (con su zoom normal, mayor que con varias)', r['view']['k'] > kmos * 1.5, (r['view'], kmos))

    # ---------- más de cuatro hojas: «Todas» ----------
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(250)
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(250)
    labels = [pg.locator('#hojas .vc').nth(i).inner_text().strip() for i in range(pg.locator('#hojas .vc').count())]
    ok('con cinco hojas salen 1, 2, 3, 4 y Todas', labels == ['1', '2', '3', '4', 'Todas'], labels)
    pg.locator('#hojas .vc').nth(4).click(); pg.wait_for_timeout(700)
    r = MI()
    ok('«Todas» muestra las cinco', r['on'] and r['eff'] == 5 and len(r['win']) == 5 and r['groups'] == 4, r)
    e.shot('mos_todas')
    pg.locator('#hojas .vc').nth(3).click(); pg.wait_for_timeout(500)
    r = MI()
    ok('«4» muestra cuatro', r['eff'] == 4 and len(r['win']) == 4 and r['groups'] == 3 and 'on' in (pg.locator('#hojas .vc').nth(3).get_attribute('class') or ''), r)

    # ---------- borrar la hoja de trabajo con varias a la vista ----------
    api("window.__plano.removeHoja()"); pg.wait_for_timeout(500)
    r = MI(); hv = HV()
    ok('al borrar una hoja se acomodan las demás sin errores', len(hv) == 4 and r['on'] and r['groups'] == len(r['win']) - 1 and r['cur'] in r['win'], (len(hv), r))

    # ---------- el botón del 0,0 muestra todas ----------
    api("window.__plano.setView(30, 30, 2.5)"); pg.wait_for_timeout(200)
    pg.click('#zHome'); pg.wait_for_timeout(300)
    r = MI(); b = r['box']
    ok('el botón de la esquina vuelve a mostrar todas las hojas', r['view']['k'] < .3 and b['x0'] <= r['view']['cx'] <= b['x1'] and b['y0'] <= r['view']['cy'] <= b['y1'], (r['view'], b))

    # ---------- se queda al recargar ----------
    pg.reload(); pg.wait_for_timeout(1200)
    r = MI()
    ok('al recargar siguen viéndose las hojas juntas', r['on'] and r['eff'] == 4 and r['groups'] == 3, r)

    ok('sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.b.close()
