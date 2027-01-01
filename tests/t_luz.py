"""Fotometría: datos de cada luminaria, cuántas van y cómo, color de paredes, mapa de luz y la Lista por vatios"""
import sys, copy, math
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import Ed, sync_playwright

ok = [0, 0]
def chk(c, m):
    ok[0 if c else 1] += 1
    if not c: print('  FALLA:', m)

PPM = 75.0
def sala(base, nombre='Sala'):
    S = copy.deepcopy(base)
    S['nodes'] = {'n1': {'x': 200, 'y': 300}, 'n2': {'x': 500, 'y': 300}, 'n3': {'x': 500, 'y': 525}, 'n4': {'x': 200, 'y': 525}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['wins'] = []; S['txts'] = []; S['dims'] = []; S['objs'] = []
    S['syms'] = [{'id': 's901', 't': 'luz', 'x': 350, 'y': 412, 'r': 13, 'on': 1}, {'id': 's902', 't': 'sw', 'x': 215, 'y': 320, 'on': 1}]
    S['links'] = {'s902': ['s901']}
    S['ppm'] = PPM
    S['rooms'] = [{'id': 'r1', 'n': nombre, 'x': 350, 'y': 460}]
    return S

IES = """IESNA:LM-63-2002
[TEST] prueba
[LUMINAIRE] Panel de prueba 30 W
TILT=NONE
1 -1 1 10 1 1 2 0 0 0
1 1 30
0 10 20 30 40 50 60 70 80 90
0
""" + ' '.join('%.1f' % (1000 * math.cos(math.radians(a))) for a in range(0, 91, 10)) + "\n"

def run(mobile, w, h):
    with sync_playwright() as p:
        e = Ed(p, mobile, w=w, h=h).open(900); pg = e.pg
        pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
        base = e.S()
        pg.evaluate("(s)=>window.__plano.load(s)", sala(base)); pg.wait_for_timeout(300)
        L = lambda s: pg.evaluate("window.__plano.lz." + s)
        def syms(t='luz'): return [s for s in e.S()['syms'] if s['t'] == t]
        # las cuentas de base
        chk(abs(L('ff(1,1)') - 0.1998) < .001, 'factor de forma de un cubo: %s' % L('ff(1,1)'))
        d = L('dist({lm:1000,a:120})')
        chk(abs(d['i0'] - 1000 / math.pi) < 1 and d['up'] == 0, 'plafón: reparto de coseno: %s' % d)
        d = L('dist({lm:1000,a:200})')
        chk(.05 < d['up'] < .2, 'un foco manda algo hacia arriba: %s' % d)
        ies = pg.evaluate("(t)=>window.__plano.lz.ies(t)", IES)
        chk(ies and ies['w'] == 30 and abs(ies['lm'] - 3141) < 60 and 110 <= ies['a'] <= 130 and len(ies['i']) == 37 and ies['n'] == 'Panel de prueba 30 W', 'lee el .ies: %s' % (ies and {k: v for k, v in ies.items() if k != 'i'}))
        chk(L('ies("no es")') is None, 'un texto cualquiera no es .ies')
        # la sala con un foco
        r = L("calc('r1')")
        chk(30 < r['avg'] < 110 and r['ind'] > 5 and r['n'] == 1 and r['w'] == 12, 'la sala con un foco de 12 W: %s' % r)
        chk(L("cfg('r1')")['u'] == 'sala' and L("cfg('r1')")['e'] == 150, 'la sala pide 150: %s' % L("cfg('r1')"))
        n = L("nec('r1','f12')")
        chk(2 <= n['n'] <= 4 and n['avg'] >= 140, 'con focos de 12 W hacen falta 2 a 4: %s' % n)
        # paredes oscuras: menos luz
        S = e.S(); S['rooms'][0]['lz'] = {'w': 'oscuro', 'c': 'oscuro', 'f': 'oscuro'}
        pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
        r2 = L("calc('r1')")
        chk(r2['avg'] < r['avg'] * .85 and r2['ind'] < r['ind'] / 3, 'con todo oscuro baja la luz: %s vs %s' % (r2, r))
        chk(e.S()['rooms'][0]['lz'] == {'w': 'oscuro', 'c': 'oscuro', 'f': 'oscuro'}, 'los colores quedan guardados')
        pg.evaluate("(s)=>window.__plano.load(s)", sala(base, 'Cocina')); pg.wait_for_timeout(200)
        chk(L("cfg('r1')")['u'] == 'cocina' and L("nec('r1','f12')")['n'] > n['n'], 'la cocina pide más')
        # la ficha de la luminaria
        pg.evaluate("(s)=>window.__plano.load(s)", sala(base)); pg.wait_for_timeout(300)
        pg.evaluate("window.__plano.selone('sym','s901')"); pg.wait_for_timeout(500)
        tab = pg.locator('#insp .tjt button[data-pg="z"]')
        if tab.count():
            tab.click(); pg.wait_for_timeout(300)
        box = pg.locator('#insp .lzbox')
        chk(box.count() == 1 and box.is_visible(), 'la tarjeta tiene la página Luz')
        chk('se toma como foco led 12 w' in box.inner_text().lower() and 'lux' in box.inner_text(), 'dice qué se supone: ' + box.inner_text())
        pg.select_option('#insp .lzbox select', 'p18'); pg.wait_for_timeout(400)
        chk(syms()[0].get('fm') == {'p': 'p18'}, 'guarda la lámpara elegida: %s' % syms()[0])
        if tab.count(): pg.locator('#insp .tjt button[data-pg="z"]').click(); pg.wait_for_timeout(200)
        inp = pg.locator('#insp .lzbox input[aria-label="Vatios"]')
        inp.fill('15'); inp.press('Enter'); pg.wait_for_timeout(500)
        fm = syms()[0].get('fm')
        chk(fm and fm['p'] == 'x' and fm['w'] == 15 and fm['lm'] == 1450, 'escribir vatios la vuelve propia: %s' % fm)
        chk(L("data('s901')")['w'] == 15, 'y cuenta con eso')
        # «¿Cuántas van aquí?» y ponerlas
        if pg.locator('#insp .tjt button[data-pg="z"]').count(): pg.locator('#insp .tjt button[data-pg="z"]').click(); pg.wait_for_timeout(200)
        pg.click('#insp .lzbox >> text=¿Cuántas van aquí?'); pg.wait_for_timeout(800)
        t = pg.evaluate("document.getElementById('dlg').innerText")
        chk('Luz en «Sala»' in t and 'Van ' in t and 'Poner así en el plano' in t and 'rebote' in t, 'la calculadora: ' + t[:500])
        chk(pg.locator('#dlg canvas.lzcv').count() == 1, 'con su dibujo')
        pg.select_option('#dlg select[aria-label="Luminaria"]', 'f9'); pg.wait_for_timeout(800)
        t = pg.evaluate("document.getElementById('dlg').innerText")
        import re
        m = re.search(r'Van (\d+) de 9 W', t)
        chk(m, 'recalcula con focos de 9 W: ' + t[t.find('Van'):][:200])
        N = int(m.group(1)) if m else 0
        pg.click('#dlg >> text=Poner así en el plano'); pg.wait_for_timeout(700)
        ls = syms()
        chk(len(ls) == N and all(s.get('fm') == {'p': 'f9'} for s in ls), 'quedan %d focos de 9 W: %s' % (N, [(s['x'], s['y'], s.get('fm')) for s in ls]))
        chk(any(s['id'] == 's901' for s in ls), 'la que estaba se movió, no se borró')
        chk(set(e.S()['links']['s902']) == set(s['id'] for s in ls), 'todas quedan con el mismo interruptor: %s' % e.S().get('links'))
        chk(all(212 < s['x'] < 488 and 312 < s['y'] < 513 for s in ls), 'adentro de la sala')
        r = L("calc('r1')")
        chk(r['avg'] >= 140 and r['n'] == N, 'ahora la sala llega: %s' % r)
        # poner otra vez con menos: se quitan las que sobran
        pg.evaluate("window.__plano.lz.dlg('r1',{p:'p24'})"); pg.wait_for_timeout(700)
        m = re.search(r'Van (\d+) de 24 W', pg.evaluate("document.getElementById('dlg').innerText"))
        if m:
            pg.click('#dlg >> text=Poner así en el plano'); pg.wait_for_timeout(600)
            chk(len(syms()) == int(m.group(1)) and set(e.S()['links']['s902']) == set(s['id'] for s in syms()), 'sobran y se quitan: %d' % len(syms()))
        else: chk(False, 'calculadora con plafón 24')
        # en la Lista: cuántas de cuántos vatios
        pg.evaluate("document.getElementById('dlg').hidden=true")
        if pg.locator('#tabList').count(): pg.click('#tabList')
        else: pg.click('text=Lista')
        pg.wait_for_timeout(700)
        t = pg.evaluate("document.body.innerText")
        chk(re.search(r'Plafón LED 24 W \(2000 lm\)', t), 'la Lista dice cuántas de cuántos vatios: ' + t[t.find('Lumin') - 40:][:200])
        e.b.close()

def run2(mobile, w, h):
    with sync_playwright() as p:
        e = Ed(p, mobile, w=w, h=h).open(900); pg = e.pg
        pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
        base = e.S()
        pg.evaluate("(s)=>window.__plano.load(s)", sala(base)); pg.wait_for_timeout(300)
        # el mapa de luz
        pg.evaluate("window.__plano.lz.mapa(1)"); pg.wait_for_timeout(500)
        chk(pg.locator('#svg .lzmapa image').count() >= 1, 'el mapa se pinta en el plano')
        chk(pg.locator('#lzPill').is_visible(), 'sale la pastilla para apagarlo')
        chk('lux (ideal 150)' in pg.evaluate("document.getElementById('svg').textContent"), 'y los lux de la sala')
        pg.click('#lzPill button'); pg.wait_for_timeout(400)
        chk(pg.locator('#svg .lzmapa').count() == 0 and not pg.locator('#lzPill').is_visible(), 'se apaga de un toque')
        # desde la ventana del ambiente
        pg.evaluate("window.__plano.roomDlg('r1')"); pg.wait_for_timeout(400)
        t = pg.evaluate("document.getElementById('dlg').innerText")
        chk('Iluminación' in t and 'Calcular iluminación' in t, 'la ventana del cuarto lo ofrece')
        pg.click('#dlg >> text=Calcular iluminación'); pg.wait_for_timeout(600)
        pg.select_option('#dlg select[aria-label="Para qué es"]', 'cocina'); pg.wait_for_timeout(600)
        pg.select_option('#dlg select[aria-label="Color de las paredes"]', 'fuerte'); pg.wait_for_timeout(600)
        z = e.S()['rooms'][0].get('lz')
        chk(z == {'u': 'cocina', 'w': 'fuerte'}, 'guarda para qué es y el color: %s' % z)
        chk(not e.errs, 'sin errores: %s' % e.errs[:3])
        e.b.close()

run(True, 390, 844); run2(True, 390, 844)
run(False, 1366, 820); run2(False, 1366, 820)
print('t_luz: %d bien, %d fallas' % (ok[0], ok[1]))
sys.exit(1 if ok[1] else 0)
