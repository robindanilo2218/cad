"""Techo a un agua: hasta dónde sube cada pared y seguirlo al ambiente de al lado"""
import sys, copy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import Ed, sync_playwright

ok = [0, 0]
def chk(c, m):
    ok[0 if c else 1] += 1
    if not c: print('  FALLA:', m)

PPM = 75.0
def casa(base):
    S = copy.deepcopy(base)
    n = {'n1': (200, 400), 'n2': (500, 400), 'n3': (500, 650), 'n4': (200, 650), 'n5': (800, 400), 'n6': (800, 650), 'n7': (200, 200), 'n8': (500, 200)}
    S['nodes'] = {k: {'x': x, 'y': y} for k, (x, y) in n.items()}
    w = [('n1', 'n2'), ('n2', 'n3'), ('n3', 'n4'), ('n4', 'n1'), ('n2', 'n5'), ('n5', 'n6'), ('n6', 'n3'), ('n7', 'n8'), ('n8', 'n2'), ('n1', 'n7')]
    S['walls'] = [{'id': 'w%d' % (i + 1), 'a': a, 'b': b} for i, (a, b) in enumerate(w)]
    S['wins'] = []; S['syms'] = []; S['txts'] = []; S['dims'] = []; S['objs'] = []
    S['ppm'] = PPM
    S['rooms'] = [{'id': 'r1', 'n': 'Sala', 'x': 350, 'y': 540, 'tk': 1, 'td': 3, 'ht': 2.4, 'hb': 3.0},
                  {'id': 'r2', 'n': 'Cocina', 'x': 650, 'y': 540},
                  {'id': 'r3', 'n': 'Dormitorio', 'x': 350, 'y': 300}]
    return S

def run(mobile, w, h):
    with sync_playwright() as p:
        e = Ed(p, mobile, w=w, h=h).open(900); pg = e.pg
        pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
        base = e.S()
        pg.evaluate("(s)=>window.__plano.load(s)", casa(base)); pg.wait_for_timeout(300)
        def room(i): return [r for r in e.S()['rooms'] if r['id'] == i][0]
        def dl(): return pg.evaluate("(()=>{var d=document.getElementById('dlg');return d.hidden?'':d.innerText})()")
        def abre(i): pg.evaluate("(i)=>window.__plano.roomDlg(i)", i); pg.wait_for_timeout(300)
        def toca(t): pg.click('#dlg >> text=' + t); pg.wait_for_timeout(400)
        abre('r1')
        t = dl()
        chk('Hasta dónde sube cada pared' in t, 'sale el alto de cada pared')
        chk('2.4 a 3 m (inclinada)' in t, 'las paredes de arriba y abajo van inclinadas: ' + t[t.find('Hasta'):][:300])
        chk('Con los ambientes de al lado' in t and '«Cocina» (a la derecha)' in t and '«Dormitorio» (arriba)' in t, 'los dos vecinos: ' + t[t.find('Con los'):][:400])
        chk('Seguir el agua sobre «Cocina»' in t, 'ofrece seguir sobre la cocina')
        chk('escalón' in t, 'avisa el escalón con la cocina plana')
        toca('Seguir el agua sobre «Cocina»')
        c = room('r2')
        chk(c.get('tk') == 1 and c.get('td') == 3 and abs(c['ht'] - 3.0) < .01 and abs(c['hb'] - 3.6) < .01, 'la cocina sigue de 3 a 3.6: %s' % c)
        t = dl()
        chk('«Cocina» (a la derecha) sigue esta misma agua' in t, 'lo dice: ' + t[t.find('Con los'):][:300])
        chk('El agua corre 8 m' in t, 'corre 8 m de punta a punta: ' + t[t.find('El agua'):][:100])
        # cambiar el alto de la sala acomoda la cocina
        abre('r1')
        inp = pg.locator('#dlg label.f:has-text("Alto en el borde alto") input')
        inp.fill('3.2'); inp.press('Tab'); pg.wait_for_timeout(600)
        c = room('r2')
        chk(abs(c['ht'] - 3.2) < .01 and abs(c['hb'] - 4.0) < .01, 'la cocina se acomoda: 3.2 a 4: %s' % c)
        # láminas de todo el techo
        abre('r1'); toca('Láminas de todo este techo')
        s = pg.evaluate("(()=>{var x=document.querySelector('.sdb');return x?x.innerText:''})()")
        chk('«Sala» + «Cocina»' in s, 'el techo se calcula junto: ' + s[:200])
        pg.evaluate("window.__plano.sdClose&&window.__plano.sdClose()"); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        # borde bajo muy bajo: subir las paredes
        S = e.S()
        for r in S['rooms']:
            if r['id'] == 'r1': r.update({'ht': 2.0, 'hb': 2.6})
            if r['id'] == 'r2': r.update({'ht': 2.6, 'hb': 3.2})
        pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
        abre('r1')
        chk('es muy bajo' in dl(), 'avisa que es muy bajo')
        toca('Subir las paredes')
        chk(abs(room('r1')['ht'] - 2.4) < .01 and abs(room('r2')['ht'] - 3.0) < .01, 'suben los dos: %s %s' % (room('r1'), room('r2')))
        # desde el lado plano: seguir esa agua aquí
        pg.evaluate("(s)=>window.__plano.load(s)", casa(base)); pg.wait_for_timeout(300)
        abre('r2')
        t = dl()
        chk('«Sala» (a la izquierda) tiene techo a un agua' in t, 'la cocina ve el agua de la sala: ' + t[t.find('Con los'):][:300])
        toca('Seguir esa agua aquí')
        chk(room('r2').get('tk') == 1 and abs(room('r2')['ht'] - 3.0) < .01, 'la sigue: %s' % room('r2'))
        # el dormitorio (arriba, a lo largo de la pendiente): mismos altos
        abre('r1'); toca('Seguir el agua sobre «Dormitorio»')
        d = room('r3')
        chk(d.get('tk') == 1 and abs(d['ht'] - 2.4) < .01 and abs(d['hb'] - 3.0) < .01, 'dormitorio de 2.4 a 3: %s' % d)
        pg.evaluate("document.getElementById('dlg').hidden=true")
        # el aviso en la vista del ambiente
        pg.evaluate("(s)=>window.__plano.load(s)", casa(base)); pg.wait_for_timeout(300)
        pg.evaluate("window.__plano.ambOpen('r2')"); pg.wait_for_timeout(500)
        chk(pg.locator('.tsof').count() == 1, 'sale el aviso en la vista de la cocina')
        if pg.locator('.tsof').count():
            pg.click('.tsof >> text=Seguir el agua'); pg.wait_for_timeout(500)
            chk(room('r2').get('tk') == 1, 'el aviso sigue el agua')
            chk(pg.locator('.tsof').count() == 0, 'y el aviso se va')
        chk(not e.errs, 'sin errores: %s' % e.errs[:3])
        e.b.close()

run(True, 390, 844)
run(False, 1366, 820)
print('t_techoseg: %d bien, %d fallas' % (ok[0], ok[1]))
sys.exit(1 if ok[1] else 0)
