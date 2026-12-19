import sys, json, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails = []
def chk(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (not cond and extra != '') else ''))
    if not cond: fails.append(name)
def pick(pg, x, y, any_=False): return pg.evaluate("([x,y,a])=>window.__plano.pick(x,y,a)", [x, y, any_])
def lay(pg): return pg.evaluate("window.__plano.lay()")
def fila(pg, nombre): return pg.locator('#layers .lr:has-text("%s")' % nombre).first
def bt(pg, nombre, cual): return pg.locator('#layers .lr:has-text("%s") .bt' % nombre).nth(cual)   # 0 ocultar, 1 bloquear
def abre(pg):
    if pg.is_hidden('#layers'): pg.click('#layBtn'); pg.wait_for_timeout(120)
def cierra(pg):
    if pg.is_visible('#layers'): pg.click('#layers .lh .bt'); pg.wait_for_timeout(80)
def punto_libre(pg, t, e=None, solo=False):
    """un punto sobre ese texto (con la capa libre o no); con e: que además se vea en el plano y no quede debajo de las barras;
    con solo: que, estando el texto bloqueado, no haya otra pieza debajo"""
    for dx in range(-6, 160, 3):
        for dy in range(-30, 10, 3):
            x, y = t['x'] + dx, t['y'] + dy
            q = pick(pg, x, y, True)
            if q and q['kind'] == 'txt' and q['id'] == t['id']:
                if solo and pick(pg, x, y, False) is not None: continue
                if e is None: return x, y
                sx, sy = e.c(x, y)
                if pg.evaluate("([x,y])=>{const el=document.elementFromPoint(x,y);return !!el&&!!el.closest('#stage')}", [sx, sy]): return x, y
    return None
def mueve(pg, d, cuanto=None):
    abre(pg)
    if cuanto is not None:
        i = pg.locator('#layers .lm input'); i.fill(str(cuanto)); i.dispatch_event('input'); i.press('Enter'); pg.wait_for_timeout(40)
    pg.locator('#layers .lm .bt[data-d="%s"]' % d).click(); pg.wait_for_timeout(150)
def cerca(a, b, t=0.06): return abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=760).open(900); pg = e.pg
    base = e.S()
    tits = [t for t in base['txts'] if t.get('ch')]
    otros = [t for t in base['txts'] if not t.get('ch')]
    chk('el plano de ejemplo trae título y notas de la hoja y textos sueltos', len(tits) >= 3 and len(otros) >= 3, (len(tits), len(otros)))
    # un plano con cuarto, mueble y terreno para ver qué se mueve y qué no
    S2 = copy.deepcopy(base)
    S2['rooms'] = [{'id': 'r_t', 'n': 'Sala', 'x': 300, 'y': 320}]
    S2['objs'] = [{'id': 'o_t', 't': 'cama', 'x': 420, 'y': 300, 'w': 120, 'h': 150}]
    S2['terr'] = [{'id': 'te_t', 'n': 'Lote', 'pts': [[100, 100], [900, 100], [900, 700], [100, 700]]}]
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(300)
    S0 = e.S()
    chk('el cuarto, el mueble y el terreno quedaron en el plano', len(S0.get('rooms', [])) == 1 and len(S0.get('objs', [])) == 1 and len(S0.get('terr', [])) == 1,
        (len(S0.get('rooms', [])), len(S0.get('objs', [])), len(S0.get('terr', []))))
    t0 = [t for t in S0['txts'] if t.get('ch') and t['s'] == 'Plano eléctrico'][0]
    tx, ty = punto_libre(pg, t0)
    chk('el título se elige con un toque (capa libre)', (pick(pg, tx, ty) or {}).get('id') == t0['id'] and (pick(pg, tx, ty) or {}).get('kind') == 'txt', pick(pg, tx, ty))

    # ---------- 1. la capa «Título» ----------
    abre(pg)
    nombres = pg.eval_on_selector_all('#layers .ln', 'els=>els.map(x=>x.textContent)')
    chk('«Título» está en Capas, antes de «Textos»', 'Título' in nombres and nombres.index('Título') == nombres.index('Textos') - 1, nombres)
    chk('hay un botón «Solo el plano» y un renglón «Mover el plano»', pg.locator('#layers .lp .bt:has-text("Solo el plano")').count() == 1 and pg.locator('#layers .lm').count() == 1)
    bt(pg, 'Título', 1).click(); pg.wait_for_timeout(150)
    L = lay(pg)
    chk('bloquear «Título» no bloquea «Textos»', L['lock'].get('tit') == 1 and not L['lock'].get('txt'), L['lock'])
    chk('el título bloqueado ya no se elige con un toque', pick(pg, tx, ty) is None or pick(pg, tx, ty)['id'] != t0['id'], pick(pg, tx, ty))
    chk('…pero sí se puede usar de referencia (alinear)', (pick(pg, tx, ty, True) or {}).get('id') == t0['id'])
    o0 = otros[0]
    qx, qy = punto_libre(pg, o0)
    chk('un texto suelto sigue eligiéndose con «Título» bloqueado', (pick(pg, qx, qy) or {}).get('id') == o0['id'], pick(pg, qx, qy))
    cierra(pg)
    vis = [(t, punto_libre(pg, t, e, True)) for t in tits]
    vis = [(t, q) for t, q in vis if q]
    chk('hay un texto de la hoja a la vista para tocarlo', len(vis) >= 1, len(vis))
    tv, (vx, vy) = vis[0]
    pg.evaluate("document.getElementById('toast').hidden=true")
    e.tap(vx, vy); pg.wait_for_timeout(150)
    chk('tocar el título bloqueado no lo elige y el aviso dice «Título»', (e.st()['sel'] is None or e.st()['sel']['id'] != tv['id']) and 'Título' in pg.inner_text('#toast') and 'bloqueada' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    # «Varias › Todas» no agarra el título si está bloqueado
    e.tool('multi'); pg.wait_for_timeout(80)
    pg.click('#insp .bt:has-text("Todas")'); pg.wait_for_timeout(150)
    ids = [it['id'] for it in (e.st()['ms'] or {}).get('items', [])]
    tit_ids = [t['id'] for t in tits]
    chk('«Todas» no incluye el título, las notas ni la firma', not any(i in ids for i in tit_ids) and o0['id'] in ids, (len(ids), [i for i in ids if i in tit_ids]))
    e.tool('select'); pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    # desbloquear: «Todas» sí lo incluye
    abre(pg); bt(pg, 'Título', 1).click(); pg.wait_for_timeout(120); cierra(pg)
    e.tool('multi'); pg.click('#insp .bt:has-text("Todas")'); pg.wait_for_timeout(150)
    ids = [it['id'] for it in (e.st()['ms'] or {}).get('items', [])]
    chk('con «Título» libre «Todas» sí lo incluye', all(i in ids for i in tit_ids), (len(ids), len(tit_ids)))
    e.tool('select'); pg.keyboard.press('Escape'); pg.wait_for_timeout(60)

    # ---------- 2. ocultar «Título»: se esconde en pantalla, sale completo en el PDF ----------
    def en_pantalla(): return pg.evaluate("[...document.querySelectorAll('#svg text')].filter(x=>x.textContent.indexOf('Plano eléctrico')>=0).length")
    n_ver = en_pantalla()
    abre(pg); bt(pg, 'Título', 0).click(); pg.wait_for_timeout(150)
    chk('«Título» oculto: el título no se dibuja en pantalla pero los textos sueltos sí', n_ver >= 1 and en_pantalla() == 0 and pg.evaluate("document.querySelectorAll('#gDyn text').length") > 3, (n_ver, en_pantalla()))
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(250)
    chk('…y el PDF/impresión sale con el título', pg.evaluate("[...document.querySelectorAll('#printRoot text')].filter(x=>x.textContent.indexOf('Plano eléctrico')>=0).length") >= 1)
    abre(pg); bt(pg, 'Título', 0).click(); pg.wait_for_timeout(150)
    chk('al mostrarlo vuelve a dibujarse', en_pantalla() == n_ver, en_pantalla())

    # ---------- 3. atajos ----------
    abre(pg); pg.click('#layers .lp .bt:has-text("Solo el plano")'); pg.wait_for_timeout(150)
    L = lay(pg)
    cand = {k: v for k, v in L['lock'].items() if v}
    chk('«Solo el plano» bloquea solo el título y los cuartos', cand == {'tit': 1, 'room': 1}, cand)
    chk('la cifra del botón Capas dice 2', pg.inner_text('#layBtn b') == '2', pg.inner_text('#layBtn'))
    chk('lo demás sigue libre: un símbolo se elige', (lambda s: (pick(pg, s['x'], s['y']) or {}).get('kind') == 'sym')(S0['syms'][0]))
    pg.click('#layers .lp .bt:has-text("Solo textos")'); pg.wait_for_timeout(120)
    chk('«Solo textos» deja libre también el título', lay(pg)['lock'].get('tit') == 0 and lay(pg)['lock'].get('txt') == 0 and lay(pg)['lock'].get('sym') == 1, lay(pg)['lock'])
    pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(120)
    chk('«Todo libre» suelta todo', not any(lay(pg)['lock'].values()))

    # ---------- 4. «Mover el plano» ----------
    abre(pg)
    chk('el renglón trae la cantidad y las cuatro flechas', pg.locator('#layers .lm input').count() == 1 and pg.locator('#layers .lm .bt[data-d]').count() == 4)
    pg.click('#layers .lp .bt:has-text("Solo el plano")'); pg.wait_for_timeout(120)
    mueve(pg, 'r', 100)                       # 100 cm a la derecha = 75 px (75 px por metro)
    S1 = e.S()
    nx = all(cerca(S1['nodes'][k]['x'], S0['nodes'][k]['x'] + 75) and cerca(S1['nodes'][k]['y'], S0['nodes'][k]['y']) for k in S0['nodes'])
    chk('«Solo el plano» → derecha 100 cm: las paredes se movieron 75 px', nx, [(k, S0['nodes'][k], S1['nodes'][k]) for k in list(S0['nodes'])[:2]])
    chk('los símbolos y las medidas se movieron con ellas', all(cerca(a['x'], b['x'] + 75) and cerca(a['y'], b['y']) for a, b in zip(S1['syms'], S0['syms'])) and all(cerca(a['x1'], b['x1'] + 75) and cerca(a['x2'], b['x2'] + 75) for a, b in zip(S1['dims'], S0['dims'])))
    chk('los textos sueltos se movieron', all(cerca(a['x'], b['x'] + 75) for a, b in zip([t for t in S1['txts'] if not t.get('ch')], [t for t in S0['txts'] if not t.get('ch')])))
    chk('el título, las notas y la firma se quedaron', all(cerca(a['x'], b['x']) and cerca(a['y'], b['y']) for a, b in zip([t for t in S1['txts'] if t.get('ch')], [t for t in S0['txts'] if t.get('ch')])))
    chk('el cuarto bloqueado se quedó', cerca(S1['rooms'][0]['x'], 300) and cerca(S1['rooms'][0]['y'], 320), S1['rooms'])
    chk('el mueble y el terreno sí se movieron', cerca(S1['objs'][0]['x'], 420 + 75) and cerca(S1['terr'][0]['pts'][0][0], 100 + 75) and cerca(S1['terr'][0]['pts'][0][1], 100), (S1['objs'][0], S1['terr'][0]['pts'][0]))
    chk('avisa hacia dónde y deja Deshacer', 'derecha' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.click('#toast button'); pg.wait_for_timeout(200)
    chk('Deshacer deja todo como estaba', json.dumps(e.S(), sort_keys=True) == json.dumps(S0, sort_keys=True))
    # arriba y abajo, y la cantidad escrita con otra unidad
    mueve(pg, 'u', 50)                        # 50 cm arriba = 37.5 px
    S2b = e.S()
    chk('↑ 50 cm: sube 37.5 px', all(cerca(S2b['nodes'][k]['y'], S0['nodes'][k]['y'] - 37.5) for k in S0['nodes']) and all(cerca(S2b['nodes'][k]['x'], S0['nodes'][k]['x']) for k in S0['nodes']))
    mueve(pg, 'd'); mueve(pg, 'l', 100)
    S3 = e.S()
    chk('↓ 50 cm y ← 100 cm: queda a 75 px a la izquierda', all(cerca(S3['nodes'][k]['x'], S0['nodes'][k]['x'] - 75) and cerca(S3['nodes'][k]['y'], S0['nodes'][k]['y']) for k in S0['nodes']))
    pg.keyboard.press('Escape')
    for _ in range(3): pg.click('#bUndo'); pg.wait_for_timeout(120)
    chk('tres veces Atrás vuelven al plano de antes', json.dumps(e.S(), sort_keys=True) == json.dumps(S0, sort_keys=True))

    # con todo libre se mueve también el título y el cuarto
    abre(pg); pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(120)
    mueve(pg, 'r', 100)
    S4 = e.S()
    chk('con todo libre el título y el cuarto también se mueven', all(cerca(a['x'], b['x'] + 75) for a, b in zip(S4['txts'], S0['txts'])) and cerca(S4['rooms'][0]['x'], 375), (S4['rooms'], [(a['x'], b['x']) for a, b in zip(S4['txts'], S0['txts'])][:2]))
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    # lo oculto tampoco se mueve
    abre(pg); bt(pg, 'Muebles', 0).click(); pg.wait_for_timeout(120)
    mueve(pg, 'r', 100)
    S5 = e.S()
    chk('un mueble oculto se queda; lo demás se mueve', cerca(S5['objs'][0]['x'], 420) and cerca(S5['syms'][0]['x'], S0['syms'][0]['x'] + 75), (S5['objs'][0], S5['syms'][0]))
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    abre(pg); bt(pg, 'Muebles', 0).click(); pg.wait_for_timeout(100)
    # cantidad sin escribir o en cero: avisa y no mueve
    antes = json.dumps(e.S(), sort_keys=True)
    abre(pg); i = pg.locator('#layers .lm input'); i.fill(''); i.dispatch_event('input'); pg.locator('#layers .lm .bt[data-d="r"]').click(); pg.wait_for_timeout(100)
    chk('sin cantidad: avisa cómo escribirla y no mueve nada', 'cuánto' in pg.inner_text('#toast').lower() and json.dumps(e.S(), sort_keys=True) == antes, pg.inner_text('#toast'))
    i.fill('10'); i.dispatch_event('input')

    # ---------- 5. nada que mover ----------
    abre(pg); pg.click('#layers .lp .bt:has-text("Solo el plano")'); pg.wait_for_timeout(120)
    S6 = copy.deepcopy(e.S())
    for k in ['Símbolos', 'Cajas', 'Recorrido', 'Textos', 'Medidas', 'Ventanas', 'Paredes', 'Muebles', 'Terreno']:
        if fila(pg, k).count(): bt(pg, k, 1).click(); pg.wait_for_timeout(40)
    mueve(pg, 'r', 100)
    chk('todo bloqueado: avisa que no hay nada que mover', 'nada que mover' in pg.inner_text('#toast') and json.dumps(e.S(), sort_keys=True) == json.dumps(S6, sort_keys=True), pg.inner_text('#toast'))
    abre(pg); pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(100)
    e.shot('cap_tit_00_desktop')

    # ---------- 6. en el celular el renglón cabe ----------
    e.close()
    e = Ed(p, mobile=True, w=390, h=844).open(900); pg = e.pg
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(300)
    abre(pg)
    r = pg.evaluate("""()=>{const p=document.getElementById('layers').getBoundingClientRect();const m=document.querySelector('#layers .lm').getBoundingClientRect();
      const bs=[...document.querySelectorAll('#layers .lm .bt[data-d]')].map(b=>b.getBoundingClientRect());
      return {pl:p.left,pr:p.right,ml:m.left,mr:m.right,bs:bs.map(b=>[Math.round(b.left),Math.round(b.right),Math.round(b.height)]),vw:innerWidth,sw:document.getElementById('layers').scrollWidth,cw:document.getElementById('layers').clientWidth}}""")
    chk('celular: las flechas caben dentro del panel y se pueden tocar (≥30 px)', r['pr'] <= r['vw'] and all(b[1] <= r['pr'] + 1 and b[0] >= r['pl'] - 1 and b[2] >= 30 for b in r['bs']) and r['sw'] <= r['cw'] + 1, r)
    e.shot('cap_tit_01_celular')
    pg.click('#layers .lp .bt:has-text("Solo el plano")'); pg.wait_for_timeout(120)
    mueve(pg, 'd', 50)
    Sm = e.S()
    chk('celular: «Solo el plano» + ↓ funciona igual', all(cerca(Sm['nodes'][k]['y'], S2['nodes'][k]['y'] + 37.5) for k in S2['nodes']) and all(cerca(a['y'], b['y']) for a, b in zip([t for t in Sm['txts'] if t.get('ch')], [t for t in S2['txts'] if t.get('ch')])))
    chk('sin errores en la consola', e.errs == [], e.errs[:3])
    e.close()

print('\nFALLAS:', fails if fails else 'ninguna')
sys.exit(1 if fails else 0)
