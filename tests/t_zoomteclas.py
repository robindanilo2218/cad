import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# + y − (también las del teclado numérico): un toque es un paso (×1.25); mantenidas, siguen parejo (unos 5 pasos por segundo) sin importar qué tan
# rápido repita el teclado; con una ventana abierta o escribiendo en un campo no tocan el plano.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1366, h=768, croquis=False, full=False).open(1300)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def kv(): return api("window.__plano.get().view.k")
    def steps(a, b): return math.log(b / a) / math.log(1.25)
    def press(k, w=180):
        pg.keyboard.press(k); pg.wait_for_timeout(w)
    def hold(k, n, gap):
        # la tecla apretada y el teclado repitiendo n veces cada «gap» ms; devuelve los segundos que pasaron de verdad
        t0 = api("performance.now()")
        pg.keyboard.down(k)
        for _ in range(n):
            pg.wait_for_timeout(gap); pg.keyboard.down(k)
        pg.keyboard.up(k)
        return (api("performance.now()") - t0) / 1000.0

    api("window.__plano.setView(600,400,1)"); pg.wait_for_timeout(250)
    k0 = kv()
    press('+'); k1 = kv()
    ok('un toque de + es un solo paso (×1.25)', abs(k1 / k0 - 1.25) < 0.01, (k0, k1))
    press('-'); k2 = kv()
    ok('un toque de − lo devuelve', abs(k2 / k1 - 0.8) < 0.01 and abs(k2 - k0) < 0.005 * k0, (k1, k2))
    press('=');  k3 = kv()
    ok('la «=» (la + sin Mayús) también acerca un paso', abs(k3 / k2 - 1.25) < 0.01, (k2, k3))
    press('_'); k4 = kv()
    ok('y la «_» (la − con Mayús) aleja un paso', abs(k4 / k3 - 0.8) < 0.01, (k3, k4))
    press('NumpadAdd'); k5 = kv()
    ok('la + del teclado numérico acerca un paso', abs(k5 / k4 - 1.25) < 0.01, (k4, k5))
    press('NumpadSubtract'); k6 = kv()
    ok('la − del teclado numérico aleja un paso', abs(k6 / k5 - 0.8) < 0.01 and abs(k6 - k0) < 0.005 * k0, (k5, k6))

    # mantener: unos 5 pasos por segundo, vaya el teclado a 30 o a 10 repeticiones por segundo
    api("window.__plano.setView(600,400,.6)"); pg.wait_for_timeout(250)
    a = kv(); T = hold('+', 28, 35); b = kv()
    s = steps(a, b)
    ok('mantener la + acerca parejo (~5 pasos por segundo): ' + ('%.1f pasos en %.2f s' % (s, T)), abs(s / T - 5) < 1.6 and s > 2, (s, T))
    a = kv(); T = hold('-', 28, 35); b = kv()
    s = -steps(a, b)
    ok('mantener la − aleja igual de parejo: ' + ('%.1f pasos en %.2f s' % (s, T)), abs(s / T - 5) < 1.6 and s > 2, (s, T))
    api("window.__plano.setView(600,400,.6)"); pg.wait_for_timeout(250)
    a = kv(); T = hold('NumpadAdd', 9, 100); b = kv()
    s = steps(a, b)
    ok('con un teclado que repite más lento (10 por segundo) va igual de rápido: ' + ('%.1f pasos en %.2f s' % (s, T)), abs((s - 1) / T - 5) < 1.8 and s > 2, (s, T))
    pg.wait_for_timeout(300)
    kq = kv(); pg.wait_for_timeout(500)
    ok('al soltar la tecla se detiene', abs(kv() - kq) < 1e-9)

    # no tocan el plano con una ventana abierta, ni escribiendo en un campo
    kb = kv()
    api("window.__plano.setView(600,400,1)"); pg.wait_for_timeout(200); kb = kv()
    pg.keyboard.press('?'); pg.wait_for_timeout(300)
    press('+'); press('-')
    ok('con la hoja de teclas abierta + y − no mueven el plano', abs(kv() - kb) < 1e-9, (kb, kv()))
    press('Escape', 250)
    press('u', 450)
    pg.keyboard.type('cama +', delay=20); pg.wait_for_timeout(200)
    ok('escribiendo en el buscador la + es un carácter más y no acerca', abs(kv() - kb) < 1e-9 and api("document.querySelector('input.mpi').value") == 'cama +', (kb, kv(), api("document.querySelector('input.mpi').value")))
    press('Escape', 150); press('Escape', 300)
    k7 = kv(); press('+'); k8 = kv()
    ok('ya sin la ventana, vuelve a acercar', abs(k8 / k7 - 1.25) < 0.01, (k7, k8))

    # la hoja de teclas lo dice
    pg.keyboard.press('?'); pg.wait_for_timeout(300)
    tx = api("document.getElementById('dlg').innerText")
    ok('la hoja de teclas dice que + y − sirven también en el teclado numérico y qué hace mantenerlas', 'teclado numérico' in tx and 'unos 5 pasos por segundo' in tx, tx[:400])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    e.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
