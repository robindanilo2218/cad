import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def lados(pg):
    return {pg.locator('#insp .bt.side').nth(i).get_attribute('data-side'): pg.locator('#insp .bt.side').nth(i).inner_text().split('\n')[-1].strip() for i in range(4)}

def abrir_cota(pg, ids):
    pg.evaluate("(ids)=>window.__plano.selmulti(ids.map(i=>({kind:'wall',id:i})))", ids); pg.wait_for_timeout(120)
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(120)

def modo(pg, m):
    pg.click('#insp .cmodo button[data-modo="%s"]' % m); pg.wait_for_timeout(120)

def nuevo(e, antes):
    S = e.S(); ids = {d['id'] for d in antes['dims']}
    return [d for d in S['dims'] if d['id'] not in ids]

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=360, h=740).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(200)
    S = e.S(); walls = S['walls']; N = S['nodes']; ppm = S['ppm']
    xs = [N[n]['x'] for w in walls for n in (w['a'], w['b'])]; ys = [N[n]['y'] for w in walls for n in (w['a'], w['b'])]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    ids = [w['id'] for w in walls]
    hw = 5.5

    abrir_cota(pg, ids)
    mb = pg.locator('#insp .cmodo button')
    ok('la cota pregunta qué mide: 3 opciones', mb.count() == 3, [mb.nth(i).inner_text() for i in range(mb.count())])
    ok('de entrada mide de eje a eje', 'on' in (pg.get_attribute('#insp .cmodo button[data-modo="e"]', 'class') or ''))
    ok('de eje a eje: 4 m y 3 m (como siempre)', lados(pg) == {'u': '4 m', 'd': '4 m', 'l': '3 m', 'r': '3 m'}, lados(pg))
    ok('de eje a eje no pide grueso', pg.locator('#insp input[aria-label^="Grueso"]').count() == 0)
    modo(pg, 'f')
    ok('por fuera: 4.15 m y 3.15 m', lados(pg) == {'u': '4.15 m', 'd': '4.15 m', 'l': '3.15 m', 'r': '3.15 m'}, lados(pg))
    ok('por fuera pide el grueso de la pared (14.7 cm dibujado)', pg.locator('#insp input[aria-label^="Grueso"]').input_value() == '14.7', pg.locator('#insp input[aria-label^="Grueso"]').input_value())
    modo(pg, 'd')
    ok('por dentro (libre): 3.85 m y 2.85 m', lados(pg) == {'u': '3.85 m', 'd': '3.85 m', 'l': '2.85 m', 'r': '2.85 m'}, lados(pg))
    e.shot('cota_dentro')

    # ---- poner la cota por dentro, arriba
    a0 = e.S()
    pg.click('#insp .bt.side[data-side="u"]'); pg.wait_for_timeout(200)
    nd = nuevo(e, a0)
    ok('se puso una cota', len(nd) == 1, len(nd))
    d = nd[0] if nd else {}
    ok('por dentro: dice «3.85 m libre»', d.get('s') == '3.85 m libre', d.get('s'))
    ok('por dentro: va de la cara de adentro a la cara de adentro', abs(d.get('x1', 0) - (x0 + hw)) < .2 and abs(d.get('x2', 0) - (x1 - hw)) < .2, (d.get('x1'), d.get('x2'), x0, x1))
    ok('la línea queda afuera (arriba de la pared de arriba)', d.get('y1', 999) < y0 - 20, d.get('y1'))
    fin = d.get('y1', 0) + d.get('st', [0, 0])[1]
    ok('las patitas cruzan la pared hasta la cara de adentro', abs(fin - (y0 + hw)) < .3, fin)

    # ---- por fuera, arriba
    a0 = e.S(); abrir_cota(pg, ids); modo(pg, 'f')
    pg.click('#insp .bt.side[data-side="u"]'); pg.wait_for_timeout(200)
    nd = nuevo(e, a0); d = nd[0] if nd else {}
    ok('por fuera: dice «4.15 m ext.»', d.get('s') == '4.15 m ext.', d.get('s'))
    ok('por fuera: de cara exterior a cara exterior', abs(d.get('x1', 0) - (x0 - hw)) < .2 and abs(d.get('x2', 0) - (x1 + hw)) < .2, (d.get('x1'), d.get('x2')))
    fin = d.get('y1', 0) + d.get('st', [0, 0])[1]
    ok('las patitas llegan junto a la cara de afuera', abs(fin - (y0 - hw - 2)) < .3, fin)
    ok('queda más afuera que la anterior (no se encima)', d.get('y1', 0) < y0 - 40, d.get('y1'))

    # ---- de eje a eje sigue igual
    a0 = e.S(); abrir_cota(pg, ids); modo(pg, 'e')
    pg.click('#insp .bt.side[data-side="l"]'); pg.wait_for_timeout(200)
    nd = nuevo(e, a0); d = nd[0] if nd else {}
    ok('de eje a eje: «3 m» sin etiqueta', d.get('s') == '3 m', d.get('s'))
    ok('de eje a eje: de centro a centro', abs(d.get('y1', 0) - y0) < .2 and abs(d.get('y2', 0) - y1) < .2, d)

    # ---- grueso real de la pared
    abrir_cota(pg, ids); modo(pg, 'd')
    g = pg.locator('#insp input[aria-label^="Grueso"]')
    g.fill('20'); g.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('el grueso queda en el plano (20 cm)', e.S()['par'].get('gw') == 20, e.S()['par'])
    ok('por dentro con 20 cm: 3.8 m y 2.8 m', lados(pg) == {'u': '3.8 m', 'd': '3.8 m', 'l': '2.8 m', 'r': '2.8 m'}, lados(pg))
    modo(pg, 'f')
    ok('por fuera con 20 cm: 4.2 m y 3.2 m', lados(pg) == {'u': '4.2 m', 'd': '4.2 m', 'l': '3.2 m', 'r': '3.2 m'}, lados(pg))
    g = pg.locator('#insp input[aria-label^="Grueso"]')
    g.fill('2'); g.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('un grueso absurdo (2 cm) no se acepta y avisa', e.S()['par'].get('gw') == 20 and 'grueso' in pg.inner_text('#toast').lower(), pg.inner_text('#toast'))
    pg.click('#insp button:has-text("Cancelar")'); pg.wait_for_timeout(100)

    # ---- se acuerda del último modo
    pg.reload(); pg.wait_for_timeout(900)
    abrir_cota(pg, ids)
    ok('al recargar sigue en «Por fuera»', 'on' in (pg.get_attribute('#insp .cmodo button[data-modo="f"]', 'class') or ''))
    pg.click('#insp button:has-text("Cancelar")'); pg.wait_for_timeout(100)

    # ---- una pared sola
    abrir_cota(pg, [ids[0]]); modo(pg, 'e')
    l1 = lados(pg)
    ok('una pared sola, de eje a eje: solo mide a lo largo', (l1['u'] != 'sin largo' or l1['l'] != 'sin largo') and 'sin largo' in l1.values(), l1)
    pg.click('#insp button:has-text("Cancelar")'); pg.wait_for_timeout(100)

    # ---- en pies, y lo ya escrito se convierte con su «libre»
    S = e.S(); S['par'].pop('gw', None)
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    abrir_cota(pg, ids); modo(pg, 'd'); pg.click('#insp .bt.side[data-side="u"]'); pg.wait_for_timeout(200)
    txt = [d['s'] for d in e.S()['dims'] if d['s'].endswith('libre')]
    ok('hay una cota «libre» en metros', any(t == '3.85 m libre' for t in txt), txt)
    pg.click('#bMenu'); pg.wait_for_timeout(100); pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)
    pg.locator('#dlg .box button', has_text=re.compile('^Pies$')).first.click(); pg.wait_for_timeout(150)
    pg.locator('#dlg .box button', has_text='Convertir las medidas escritas').first.click(); pg.wait_for_timeout(200)
    txt = [d['s'] for d in e.S()['dims'] if d['s'].endswith('libre')]
    ok('al cambiar a pies se convierte sola, desde el dibujo, y conserva «libre»: 12.64 ft libre', any(t == '12.64 ft libre' for t in txt), txt)
    abrir_cota(pg, ids); modo(pg, 'f')
    ok('en pies por fuera: 13.6 ft (4.147 m = 13.60 ft)', lados(pg)['u'] == '13.6 ft', lados(pg))

    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
