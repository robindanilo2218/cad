"""Ambientes: planta, 3D y paredes (profundidad y muebles elegibles), modelos de baño y dormitorio,
armar un ambiente tocando puertas y ventanas, y las cantidades de piso, cielo y block."""
import sys, json, copy, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def S(pg): return json.loads(pg.evaluate("window.__plano.state()"))
def rooms(pg): return pg.evaluate("window.__plano.rooms()")
def ids(pg): return {r['n']: r['id'] for r in rooms(pg)}
def amb(pg): return pg.evaluate("window.__plano.amb()")
def arm(pg): return pg.evaluate("window.__plano.arm()")
def objs(pg): return S(pg).get('objs') or []
def wait(pg, t=350): pg.wait_for_timeout(t)
def tab(pg, t):
    pg.locator('#sdg .ambtabs button:text-is("%s")' % t).click(); wait(pg)
def tap_el(pg, sel):
    b = pg.locator(sel).first.bounding_box()
    pg.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); wait(pg, 200)

with sync_playwright() as p:
    # ================================================================ la casa de ejemplo, tercer piso
    e = Ed(p, croquis=False).open(1500); pg = e.pg
    pg.evaluate("window.__plano.goHoja(2)"); wait(pg, 500)
    R = ids(pg); bano, dorm = R['Baño'], R['Dormitorio']
    pg.evaluate("(i)=>window.__plano.ambOpen(i,'planta')", bano); wait(pg, 600)
    a = amb(pg)
    ok('se abre el ambiente Baño en «Planta»', a['open'] and a['id'] == bano and a['tab'] == 'planta', a)
    ok('dibujo de la planta con sus dos medidas por dentro', pg.locator('#sdg svg.ambsv').count() == 1 and pg.locator('#sdg svg.ambsv .ambm').count() >= 4)
    tab(pg, '3D')
    ok('3D: un dibujo en volumen', pg.locator('#sdg svg.ambsv polygon').count() > 30, pg.locator('#sdg svg.ambsv polygon').count())
    n0 = pg.locator('#sdg svg.ambsv').inner_html()
    pg.locator('#sdg button', has_text='Girar').click(); wait(pg)
    ok('«Girar» mira desde otra esquina', pg.locator('#sdg svg.ambsv').inner_html() != n0 and amb(pg)['rot'] == 1)

    tab(pg, 'Paredes')
    caras = pg.evaluate("(i)=>window.__plano.ambCaras(i)", bano)
    lados = {c['lado'] for c in caras}
    ok('paredes: las cuatro, y dice cuál ambiente está al otro lado', {'arriba', 'derecha', 'abajo', 'izquierda'} <= lados and any(c['al'] == 'Estudio' for c in caras), [(c['lado'], c['al']) for c in caras])
    ok('una tarjeta por pared', pg.locator('#sdg .ambw').count() == len(caras), [pg.locator('#sdg .ambw').count(), len(caras)])
    ok('profundidades a elegir (en pies)', pg.locator('#sdg .alzdps button').all_inner_texts()[:5] == ['1 pie', '2 pies', '3 pies', '6 pies', 'Todo'], pg.locator('#sdg .alzdps button').all_inner_texts())
    pg.locator('#sdg .alzdps button:text-is("1 pie")').click(); wait(pg)
    ok('se elige 1 pie', pg.locator('#sdg .alzdps button.on').inner_text() == '1 pie')

    # ---- elegir qué muebles salen en una pared
    card = pg.locator('#sdg .ambw').first
    wid = caras[0]['wid']
    card.locator('button', has_text='Muebles').click(); wait(pg)
    n = pg.locator('#sdg .alzel').count()
    ok('«Muebles» abre la lista para marcar', n >= 1, n)
    marcados = pg.locator('#sdg .alzel input:checked').count()
    if marcados:
        pg.locator('#sdg .alzel input:checked').first.click()
    else:
        pg.locator('#sdg .alzel input').first.click()
    wait(pg, 200)
    pg.locator('#sdg button:text-is("Listo")').click(); wait(pg)
    w = [q for q in S(pg)['walls'] if q['id'] == wid][0]
    ok('lo elegido se guarda en esa pared', isinstance(w.get('mv'), dict) and len(w['mv']) == 1, w.get('mv'))
    st = S(pg); st['walls'][0]['mv'] = [1]; st['walls'][0]['mat'] = 'oro'; st['par']['obra'] = 5
    st['rooms'][0]['piso'] = {'l': 2, 'a': 'x'}; st['rooms'][0]['cielo'] = 'zz'
    pg.evaluate("(s)=>window.__plano.load(s)", st); wait(pg)
    st = S(pg)
    ok('al cargar un archivo se descarta lo que no sirve', 'mv' not in st['walls'][0] and 'mat' not in st['walls'][0] and 'obra' not in st['par'] and 'piso' not in st['rooms'][0] and 'cielo' not in st['rooms'][0])
    ok('sin errores en la consola (ambientes)', not e.errs, e.errs)
    e.b.close()

    # ================================================================ modelos según la puerta
    e = Ed(p, croquis=False).open(1500); pg = e.pg
    pg.evaluate("window.__plano.goHoja(2)"); wait(pg, 500)
    R = ids(pg); bano, dorm = R['Baño'], R['Dormitorio']
    antes = S(pg)
    for kind, opt in (('90', None), ('80', None), ('tina', None), ('no', None)):
        M = pg.evaluate("([i,o])=>window.__plano.dbModelos(i,'bano',o)", [bano, kind])
        mal = []
        for m in M['list']:
            rs = [q['r'] for q in m['p']]
            for i, a in enumerate(rs):
                if a[0] < -.02 or a[1] < -.02 or a[2] > M['W'] + .02 or a[3] > M['H'] + .02: mal.append(('fuera', m['name']))
                for b in rs[i + 1:]:
                    if min(a[2], b[2]) - max(a[0], b[0]) > .02 and min(a[3], b[3]) - max(a[1], b[1]) > .02: mal.append(('encima', m['name']))
        ok('baño con ducha «%s»: hay modelos, dentro del cuarto y sin montarse' % kind, len(M['list']) >= 1 and not mal, mal[:3] or len(M['list']))
    pg.evaluate("(i)=>{window.__plano.ambOpen(i,'planta')}", bano); wait(pg, 500)
    pg.locator('#sdg button', has_text='Modelos de baño').click(); wait(pg, 600)
    ok('«Modelos de baño» enseña los dibujos', pg.locator('#sdg .dbcard').count() >= 2, pg.locator('#sdg .dbcard').count())
    ok('dice qué cambia de lo que ya está', 'Cambia lo que ya está' in pg.inner_text('#sdg'))
    ok('como hay dos lavamanos, propone «Dos juntos»', pg.locator('#sdg .dbseg button.on:text-is("Dos juntos")').count() == 1)
    pg.locator('#sdg .dbcard').nth(1).click(); wait(pg)
    h0 = pg.evaluate("window.__plano.get().hi")
    pg.locator('#sdg button:text-is("Usar este")').click(); wait(pg, 700)
    inr = lambda o: 200 < o['x'] < 600 and 180 < o['y'] < 460
    t = sorted(o['t'] for o in objs(pg) if inr(o) and o['t'] in ('inod', 'duch', 'tina', 'lava', 'm-bano_colgado'))
    ok('queda un inodoro, una ducha y los dos lavamanos del usuario', t == ['duch', 'inod', 'm-bano_colgado', 'm-bano_colgado'], t)
    ok('y es un solo paso de deshacer', pg.evaluate("window.__plano.get().hi") == h0 + 1)
    ok('el aviso con «Deshacer» se ve encima de la pantalla del ambiente', pg.evaluate("(()=>{const b=document.querySelector('#toast button');const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b})()"))
    pg.locator('#toast button').click(); wait(pg)
    ok('deshacer deja el baño como estaba', sorted(o['id'] for o in objs(pg)) == sorted(o['id'] for o in antes['objs']))

    pg.evaluate("(i)=>{window.__plano.ambOpen(i,'planta');window.__plano.distribOpen(i,'dorm')}", dorm); wait(pg, 600)
    ok('dormitorio: de entrada «La que tengo» y «Sin closet» (el clóset es el cuarto de al lado)', pg.locator('#sdg .dbseg button.on').all_inner_texts() == ['La que tengo', 'Sin closet'], pg.locator('#sdg .dbseg button.on').all_inner_texts())
    pg.locator('#sdg button:text-is("Usar este")').click(); wait(pg, 700)
    t = sorted(o['t'] for o in objs(pg) if o['t'] in ('m-cama_cajones', 'm-cabecera', 'm-mesa_noche', 'cama', 'arm'))
    ok('se queda su cama, su cabecera y sus dos mesas de noche', t == ['m-cabecera', 'm-cama_cajones', 'm-mesa_noche', 'm-mesa_noche'], t)
    ok('sin errores en la consola (modelos)', not e.errs, e.errs)
    e.b.close()

    # ================================================================ armar ambientes desde cero (en metros)
    e = Ed(p, croquis=False).open(900); pg = e.pg
    pg.evaluate("window.__plano.blank()"); wait(pg, 200)
    base = S(pg); base['par']['un'] = 'm'; base['par']['ht'] = 2.6; base['ppm'] = 100
    pg.evaluate("(s)=>window.__plano.load(s)", base); wait(pg)
    pg.evaluate("window.__plano.armOpen({})"); wait(pg, 500)
    pg.locator('#sdg .sdchip:text-is("Dormitorio")').click(); wait(pg)
    d = arm(pg)
    ok('al elegir «Dormitorio» ya trae 3 × 3, una puerta y una ventana', d['w'] == 3 and d['l'] == 3 and [o['k'] for o in d['ops']] == ['d', 'v'], [d['w'], d['l'], [o['k'] for o in d['ops']]])
    pg.locator('#sdg .armseg button:text-is("Ventana")').click(); wait(pg, 150)
    tap_el(pg, '#sdg g[data-spot="l-med"] circle')
    d = arm(pg)
    ok('tocar un + pone una ventana en esa pared y la deja elegida', len(d['ops']) == 3 and d['ops'][2]['lado'] == 'l' and d['sel'] == 2, d['ops'][-1])
    campo = pg.locator('#sdg .armsel input[aria-label="Ancho de la abertura"]')
    campo.fill('1.5'); campo.press('Enter'); wait(pg)
    ok('se le escribe el ancho', arm(pg)['ops'][2]['w'] == 1.5)
    pg.locator('#sdg button:text-is("Poner en el plano")').click(); wait(pg, 800)
    st = S(pg)
    r = [q for q in rooms(pg)]
    ok('queda el cuarto «Dormitorio» de 9 m²', [(q['n'], q['ok'], round(q['area'], 2)) for q in r] == [('Dormitorio', True, 9.0)], [(q['n'], q['area']) for q in r])
    ok('4 paredes y 3 aberturas, con la ventana de 1.50', len(st['walls']) == 4 and len(st['wins']) == 3 and any(abs(v['len'] - 150) < 1 for v in st['wins']), [len(st['walls']), [v['len'] for v in st['wins']]])
    t = sorted(o['t'] for o in st['objs'])
    ok('con cama, closet y mesas de noche', 'cama' in t and 'arm' in t and t.count('mue') >= 1, t)
    ok('y luz, interruptor y tomas', {'luz', 'sw', 't120'} <= {s['t'] for s in st['syms']}, [s['t'] for s in st['syms']])
    sw = [s for s in st['syms'] if s['t'] == 'sw'][0]
    tapa = [o['t'] for o in st['objs'] if o['t'] == 'arm' and pg.evaluate("([o,s])=>{const c=Math.cos((o.rot||0)*Math.PI/180),n=Math.sin((o.rot||0)*Math.PI/180),dx=s.x-o.x,dy=s.y-o.y,x=dx*c+dy*n,y=-dx*n+dy*c;return Math.abs(x)<o.w/2&&Math.abs(y)<o.h/2}", [o, sw])]
    ok('el closet no tapa el interruptor', not tapa)
    ok('se abre el ambiente recién armado', amb(pg)['open'] and amb(pg)['id'] == r[0]['id'])

    # ---- el baño pegado a su derecha
    pg.locator('#sdg button', has_text='+ Ambiente').first.click(); wait(pg, 500)
    pg.locator('#sdg .sdchip:text-is("Baño")').click(); wait(pg)
    d = arm(pg)
    ok('el siguiente ya viene pegado al que se acaba de hacer', d['pega'] and d['pega']['id'] == r[0]['id'] and d['pega']['lado'] == 'r', d['pega'])
    pg.locator('#sdg button:text-is("Poner en el plano")').click(); wait(pg, 800)
    st = S(pg); r = rooms(pg)
    ok('dos cuartos, el baño de 4.32 m²', [(q['n'], round(q['area'], 2)) for q in r] == [('Dormitorio', 9.0), ('Baño', 4.32)] and all(q['ok'] for q in r), [(q['n'], q['area'], q['ok']) for q in r])
    N = st['nodes']; dobles = 0
    for i, a in enumerate(st['walls']):
        for b in st['walls'][i + 1:]:
            A, B, C, D = N[a['a']], N[a['b']], N[b['a']], N[b['b']]
            for k, o in (('x', 'y'), ('y', 'x')):
                if abs(A[k] - B[k]) < 2 and abs(C[k] - D[k]) < 2 and abs(A[k] - C[k]) < 6:
                    if min(max(A[o], B[o]), max(C[o], D[o])) - max(min(A[o], B[o]), min(C[o], D[o])) > 4: dobles += 1
    ok('la pared de en medio se comparte: ninguna queda doble', dobles == 0, dobles)
    ok('baño con ducha, inodoro y lavamanos', {'duch', 'inod', 'lava'} <= {o['t'] for o in st['objs']})
    caras = pg.evaluate("(i)=>window.__plano.ambCaras(i)", r[1]['id'])
    ok('el baño dice que a su izquierda está el dormitorio', any(c['lado'] == 'izquierda' and c['al'] == 'Dormitorio' for c in caras), [(c['lado'], c['al']) for c in caras])
    pg.locator('#toast button', has_text='Deshacer').click(); wait(pg, 500)
    ok('«Deshacer» del aviso quita el baño completo', [q['n'] for q in rooms(pg)] == ['Dormitorio'], [q['n'] for q in rooms(pg)])
    ok('y la pantalla se vuelve a dibujar sin él', amb(pg)['open'] and pg.locator('#sdg .sdchips .sdchip:text-is("Baño")').count() == 0)
    pg.evaluate("(s)=>window.__plano.load(s)", st); wait(pg, 400)

    # ================================================================ piso, cielo y block del dormitorio de 3 × 3
    dorm = [q for q in rooms(pg) if q['n'] == 'Dormitorio'][0]['id']
    pg.evaluate("(i)=>window.__plano.ambOpen(i,'piso')", dorm); wait(pg, 500)
    pg.locator('#sdg .sdchip:text-is("45 × 45")').click(); wait(pg)
    O = pg.evaluate("(i)=>window.__plano.obra(i)", dorm)
    P = O['piso']
    ok('piso 45×45 centrado: 25 enteras, 24 cortadas, 54 con 10 % de más', (P['full'], P['cut'], P['n']) == (25, 24, 54), [P['full'], P['cut'], P['n']])
    ok('cortes parejos en las orillas (36.6 cm)', all(abs(v - 36.6) < .11 for v in P['x'] + P['y']), [P['x'], P['y']])
    ok('pegamento 3 bolsas y sisa 2 kg', (P['pega'], P['sisa']) == (3, 2), [P['pega'], P['sisa']])
    tab(pg, 'Cielo')
    pg.locator('#sdg .obraseg button:text-is("61×61")').click(); wait(pg)
    C = dict(pg.evaluate("(i)=>window.__plano.obra(i)", dorm)['cielo'])
    ok('cielo 61×61: 25 planchas, 2 vigas, 10 y 10 travesaños, 4 ángulos', [C['Planchas de 61 × 61 cm'], C['Viga principal de 3.66 m'], C['Travesaño de 1.22 m'], C['Travesaño de 61 cm'], C['Ángulo perimetral de 3.05 m']] == [25, 2, 10, 10, 4], C)
    pg.locator('#sdg .obraseg button:text-is("Tabla yeso")').click(); wait(pg)
    C = dict(pg.evaluate("(i)=>window.__plano.obra(i)", dorm)['cielo'])
    ok('en tabla yeso: 4 planchas (9 m² + 10 %)', C['Planchas de tabla yeso 1.22 × 2.44'] == 4, C)
    tab(pg, 'Block')
    casa0 = pg.evaluate("(i)=>window.__plano.obra(i)", dorm)['casa']
    ok('block de toda la hoja: cada pared una vez', casa0['n'] > 0 and casa0['n'] == math.ceil(casa0['m2'] / .08 * 1.1 - 1e-9), casa0)
    pg.locator('#sdg .obraw').first.locator('button:text-is("Tabla yeso")').click(); wait(pg)
    casa1 = pg.evaluate("(i)=>window.__plano.obra(i)", dorm)['casa']
    ok('pasar una pared a tabla yeso baja el block y suma planchas', casa1['n'] < casa0['n'] and casa1['planchas'] > 0 and casa1['canal'] > 0, casa1)
    pg.locator('#sdg button.tg', has_text='Sumar block y acabados').click(); wait(pg)
    bom = pg.evaluate("window.__plano.obraBOM()")
    d = ' | '.join(x['d'] for x in bom)
    ok('a la Lista van el piso, el cielo y el block', 'Cerámica 45 cm × 45 cm' in d and 'tabla yeso' in d and 'Block' in d, d)
    filas = pg.evaluate("window.__plano.prFilas()")
    ok('y salen como renglones con precio por poner', any(str(f['k']).startswith('obp') for f in filas), [f['k'] for f in filas if str(f['k']).startswith('ob')])
    tab(pg, '3D')
    ok('en 3D se ven las juntas del piso', pg.locator('#sdg svg.ambsv line').count() > 20, pg.locator('#sdg svg.ambsv line').count())
    ok('sin errores en la consola (armar y obra)', not e.errs, e.errs)
    e.b.close()

    # ================================================================ se llega desde los menús
    e = Ed(p, mobile=False, w=1280, h=800, croquis=False).open(1200); pg = e.pg
    pg.evaluate("window.__plano.goHoja(2)"); wait(pg, 500)
    pg.keyboard.press('r'); wait(pg, 400)
    pg.locator('button', has_text='Tocando puertas y ventanas').click(); wait(pg, 500)
    ok('de «R» (armar cuarto por medidas) se pasa a armarlo tocando', 'Armar ambiente' in pg.inner_text('#sdg'))
    pg.keyboard.press('Escape'); wait(pg)
    ok('Esc cierra la pantalla', pg.evaluate("document.getElementById('sdg').hidden"))
    pg.evaluate("window.__plano.ambOpen(null,'planta')"); wait(pg, 500)
    pg.locator('#sdg button', has_text='Modelos de dormitorio').click(); wait(pg, 500)
    pg.keyboard.press('Escape'); wait(pg)
    ok('en los modelos, Esc vuelve al ambiente', amb(pg)['open'] and pg.locator('#sdg .ambtabs').count() == 1)
    pg.keyboard.press('Escape'); wait(pg)
    ok('y otro Esc lo cierra', pg.evaluate("document.getElementById('sdg').hidden"))
    ok('sin errores en la consola (ordenador)', not e.errs, e.errs)
    e.b.close()
