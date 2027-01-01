import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# La hoja crece sola: al armar ambientes, al hacer la casa por renglones o al escribir un largo que no cabe, el papel pasa al más
# justo (vertical u horizontal) sin cambiar la escala, nada queda fuera ni sobre la leyenda, y un solo «Deshacer» lo regresa.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

BLANCO = {"v": 1, "seq": 1, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": [], "txts": [], "dims": [], "extras": [], "ticks": {}, "par": {"m": 6, "mar": 10}, "listNotes": ""}
CASA = "Sala 5x5, Cocina 4x5\nDormitorio 4x4, Baño 2x4, Dormitorio 3x4\nDormitorio 4x4, Patio 5x4"

def papel(S): return (S.get('pw') or 850, S.get('ph') or 1100)
def caja(S):
    ns = list(S['nodes'].values())
    return (min(n['x'] for n in ns), min(n['y'] for n in ns), max(n['x'] for n in ns), max(n['y'] for n in ns))
def dentro(S):
    W, H = papel(S); x0, y0, x1, y1 = caja(S)
    return x0 >= 4 and y0 >= 4 and x1 <= W - 4 and y1 <= H - 264

servir()
with sync_playwright() as p:
    for movil in (True, False):
        e = Ed(p, mobile=movil, w=390 if movil else 1280, h=844 if movil else 800, croquis=False).open(900)
        pg = e.pg
        api = pg.evaluate
        w = lambda ms=450: pg.wait_for_timeout(ms)
        donde = 'teléfono' if movil else 'ordenador'
        def nuevo():                          # plano en blanco, cerrando antes la vista del ambiente si quedó abierta
            for i in range(3):
                if api("window.__plano.sd().open"): pg.keyboard.press('Escape'); w(200)
            api("s=>window.__plano.load(s)", BLANCO); w(300)
        api("()=>{window.__av=[];new MutationObserver(function(){window.__av.push(document.getElementById('toast').textContent)}).observe(document.getElementById('toast'),{childList:true,subtree:true,characterData:true})}")
        aviso = lambda: ' | '.join(api("window.__av"))

        # la casa por renglones en una hoja carta en blanco
        nuevo()
        ok(donde + ': empieza en carta vertical', papel(e.S()) == (850, 1100), papel(e.S()))
        api("t=>window.__plano.lsPoner(t)", CASA); w(900)
        S = e.S()
        ok(donde + ': la casa no cabía en carta: el papel creció', papel(S)[0] * papel(S)[1] > 850 * 1100, papel(S))
        ok(donde + ': la escala no cambió (1:52)', S['ppm'] == 75, S['ppm'])
        ok(donde + ': los 7 ambientes quedan dentro y arriba de la leyenda', len(S['rooms']) == 7 and dentro(S), (papel(S), caja(S)))
        ok(donde + ': el aviso dice a qué hoja pasó', 'la hoja pasó a' in aviso(), aviso())
        pg.keyboard.press('Control+z'); w()
        S = e.S()
        ok(donde + ': un «Deshacer» quita la casa y regresa la carta', not S.get('rooms') and papel(S) == (850, 1100), (len(S.get('rooms') or []), papel(S)))

        # armar ambientes uno tras otro hacia la derecha hasta que ya no quepan
        nuevo()
        seg = []
        for i in range(7):
            api("window.__plano.armOpen({})"); w(300)
            pg.locator('#sdg .dbfoot button:has-text("Poner en el plano")').click(); w(700)
            S = e.S()
            seg.append((len(S.get('rooms') or []), papel(S), dentro(S)))
        ok(donde + ': 7 ambientes pegados, ninguno rechazado', [q[0] for q in seg] == [1, 2, 3, 4, 5, 6, 7], seg)
        ok(donde + ': después de cada uno todo sigue dentro de la hoja', all(q[2] for q in seg), seg)
        ok(donde + ': el primero no hizo crecer nada y el último sí', seg[0][1] == (850, 1100) and seg[-1][1] != (850, 1100), seg)
        ok(donde + ': y siguen a 1:52', e.S()['ppm'] == 75)

                # una pared con el largo escrito que se sale de la carta (en el ordenador: tecla W, arrastrar, escribir y Enter)
        if not movil:
            nuevo(); api("window.__plano.setView(425,550,0.7)"); w(150)
            pg.keyboard.press('w'); w(150)
            a, b = e.c(100, 300), e.c(300, 300)
            pg.mouse.move(*a); pg.mouse.down()
            for i in range(1, 9): pg.mouse.move(a[0] + (b[0] - a[0]) * i / 8, a[1])
            w(100); pg.keyboard.type('14', delay=15); w(150); pg.keyboard.press('Enter'); w(600); pg.mouse.up(); w(150)
            S = e.S(); xs = sorted(n['x'] for n in S['nodes'].values())
            ok(donde + ': una pared escrita de 14 m no cabía en la carta: la hoja creció', len(S['walls']) == 1 and abs(xs[-1] - xs[0] - 14 * 75) < 1 and papel(S)[0] >= xs[-1] + 4, (papel(S), xs))
            pg.keyboard.press('Control+z'); w()
            S = e.S()
            ok(donde + ': y un «Deshacer» quita la pared y regresa la carta', not S['walls'] and papel(S) == (850, 1100), (len(S['walls']), papel(S)))

        # «Ajustar al dibujo» en Hojas: de una hoja enorme regresa a la más justa
        nuevo()
        api("t=>window.__plano.lsPoner(t)", "Sala 4x4, Cocina 3x4"); w(900)
        api("window.__plano.load(Object.assign(JSON.parse(window.__plano.state()),{pw:2400,ph:3600}))"); w(400)
        api("window.__plano.openHojas()"); w(400)
        pg.locator('#dlg button:text-is("Ajustar al dibujo")').click(); w(700)
        S = e.S()
        ok(donde + ': «Ajustar al dibujo» deja la hoja justa', papel(S) in ((850, 1100), (1100, 850)) and dentro(S), (papel(S), caja(S)))
        ok(donde + ': sin errores', not [x for x in e.errs if 'accounts.google' not in x[1]], e.errs[:3])
        e.b.close()

print('\n%d fallas' % len(fails)); sys.exit(1 if fails else 0)
