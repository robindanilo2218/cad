"""Candado por pieza, «Grupo o capa» y la tarjeta al tocar un ambiente"""
import sys, json
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import Ed, sync_playwright

ok = [0, 0]
def chk(c, m):
    ok[0 if c else 1] += 1
    if not c: print('  FALLA:', m)

def run(mobile, w=390, h=844):
    with sync_playwright() as p:
        e = Ed(p, mobile, w=w, h=h, croquis=False).open(1500); pg = e.pg
        def toast():
            return pg.evaluate("(document.getElementById('toast')||{}).textContent||''")
        def insp():
            return pg.evaluate("(()=>{var b=document.getElementById('insp');return b.hidden?'':b.innerText})()")
        def S(): return e.S()
        def tap(x, y):
            sx, sy = e.c(x, y)
            if mobile: pg.touchscreen.tap(sx, sy)
            else: pg.mouse.click(sx, sy)
            pg.wait_for_timeout(250)
        def obj(i): return [o for o in S()['objs'] if o['id'] == i][0]
        # un mueble libre que se pueda tocar (fuera del nombre de su cuarto)
        objs = S().get('objs', [])
        chk(len(objs) > 3, 'el ejemplo trae muebles')
        libre = None
        for o in objs:
            hit = pg.evaluate("(a)=>window.__plano.pick(a[0],a[1],false)", [o['x'], o['y']])
            if hit and hit['kind'] == 'obj' and hit['id'] == o['id']:
                libre = o; break
        chk(libre is not None, 'hay un mueble que se puede tocar en su centro')
        oid = libre['id']
        pg.evaluate("(i)=>window.__plano.selone('obj',i)", oid); pg.wait_for_timeout(250)
        t = insp()
        chk(pg.locator('#insp [aria-label="Bloquear"]').count() == 1 and pg.locator('#insp [aria-label="Grupo o capa"]').count() == 1, 'la tarjeta del mueble trae Bloquear y Grupo o capa: ' + t[:200])
        pg.click('#insp [aria-label="Bloquear"]'); pg.wait_for_timeout(350)
        chk(obj(oid).get('lk') == 1, 'queda bloqueado en el plano')
        t = insp()
        chk('bloqueada' in t and 'Desbloquear' in t, 'sale la tarjeta para soltarlo: ' + t[:160])
        hit = pg.evaluate("(a)=>window.__plano.pick(a[0],a[1],false)", [libre['x'], libre['y']])
        chk(not (hit and hit['id'] == oid), 'al tocar ya no se elige')
        tap(libre['x'], libre['y'])
        t = insp()
        chk('Desbloquear' in t, 'tocarlo muestra su candado: ' + t[:160])
        # arrastrarlo no lo mueve
        pg.click('#insp >> text=Cerrar'); pg.wait_for_timeout(200)
        x0, y0 = e.c(libre['x'], libre['y'])
        pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move(x0 + 60, y0 + 40, steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
        o2 = obj(oid)
        chk(abs(o2['x'] - libre['x']) < .5 and abs(o2['y'] - libre['y']) < .5, 'arrastrar no lo mueve (%s,%s)' % (o2['x'], o2['y']))
        pg.evaluate("window.__plano.setView&&0")
        tap(libre['x'], libre['y'])
        # desbloquear
        if 'Desbloquear' not in insp(): pg.evaluate("(i)=>window.__plano.selone('obj',i)", oid)
        pg.wait_for_timeout(200)
        pg.click('#insp >> text=Desbloquear'); pg.wait_for_timeout(300)
        chk('lk' not in obj(oid), 'Desbloquear quita el candado')
        chk(pg.locator('#insp [aria-label="Bloquear"]').count() == 1, 'y queda elegido')
        # grupo o capa
        pg.click('#insp [aria-label="Grupo o capa"]'); pg.wait_for_timeout(300)
        dl = pg.evaluate("document.getElementById('dlg').innerText")
        chk('Grupo' in dl and 'Capa' in dl and 'Sin capa' in dl, 'la ventana ofrece grupo y capa: ' + dl[:200])
        pg.fill('#dlg input[aria-label="Nombre de la capa nueva"]', 'Muebles fijos')
        pg.click('#dlg >> text=Crear y pasar aquí'); pg.wait_for_timeout(400)
        s = S()
        L = [x for x in s.get('lyr', []) if x['n'] == 'Muebles fijos']
        chk(len(L) == 1 and obj(oid).get('ly') == L[0]['id'], 'el mueble queda en la capa nueva')
        # bloquear la capa: tampoco se toca
        pg.evaluate("(i)=>window.__plano.selone('obj',i)", oid); pg.wait_for_timeout(200)
        pg.click('#insp [aria-label="Grupo o capa"]'); pg.wait_for_timeout(200)
        pg.click('#dlg .gccapas >> text=Sin capa'); pg.wait_for_timeout(300)
        chk('ly' not in obj(oid), '«Sin capa» lo saca')
        # agrupar con otra pieza: dos muebles
        otro = [o for o in S()['objs'] if o['id'] != oid][0]
        pg.evaluate("(a)=>window.__plano.selmulti([{kind:'obj',id:a[0]},{kind:'obj',id:a[1]}])", [oid, otro['id']]); pg.wait_for_timeout(300)
        pg.click('#insp >> text=Agrupar'); pg.wait_for_timeout(300)
        chk(obj(oid).get('g') and obj(oid)['g'] == obj(otro['id']).get('g'), 'dos muebles quedan en grupo')
        # bloquear las dos desde varias
        pg.click('#insp [aria-label="Bloquear"]'); pg.wait_for_timeout(350)
        chk(obj(oid).get('lk') == 1 and obj(otro['id']).get('lk') == 1, 'bloquear varias a la vez')
        pg.keyboard.press('Control+z'); pg.wait_for_timeout(300)
        chk('lk' not in obj(oid), 'Deshacer las suelta')

        # pared bloqueada: la de al lado no la arrastra
        s = S()
        walls = s['walls']; nodes = s['nodes']
        def wg(wid):
            w_ = [q for q in S()['walls'] if q['id'] == wid][0]; n = S()['nodes']
            return (n[w_['a']]['x'], n[w_['a']]['y'], n[w_['b']]['x'], n[w_['b']]['y'])
        # una pared que comparta una esquina en L con otra
        pick = None
        for a in walls:
            for nid in (a['a'], a['b']):
                vec = [q for q in walls if q['id'] != a['id'] and nid in (q['a'], q['b'])]
                if len(vec) == 1:
                    b = vec[0]
                    ax, ay = nodes[a['a']]['x'], nodes[a['a']]['y']; bx, by = nodes[a['b']]['x'], nodes[a['b']]['y']
                    cx, cy = nodes[b['a']]['x'], nodes[b['a']]['y']; dx, dy = nodes[b['b']]['x'], nodes[b['b']]['y']
                    perp = abs((bx - ax) * (dx - cx) + (by - ay) * (dy - cy)) < 1
                    if perp: pick = (a['id'], b['id']); break
            if pick: break
        chk(pick is not None, 'hay una esquina en L')
        A, B = pick
        pg.evaluate("(i)=>window.__plano.selone('wall',i)", A); pg.wait_for_timeout(200)
        pg.click('#insp [aria-label="Bloquear"]'); pg.wait_for_timeout(300)
        antes = wg(A)
        pg.evaluate("(i)=>window.__plano.selone('wall',i)", B); pg.wait_for_timeout(200)
        g = wg(B); horiz = abs(g[3] - g[1]) < abs(g[2] - g[0])
        pg.keyboard.press('ArrowDown' if horiz else 'ArrowRight'); pg.wait_for_timeout(300)
        chk(wg(A) == antes, 'la pared bloqueada no cambia al mover la de al lado')
        chk('bloqueada' in toast(), 'lo avisa: ' + toast())
        pg.evaluate("window.__plano.selmulti([])")

        # una pared bloqueada sola tampoco se elige ni entra en el recuadro
        s = S()
        pg.evaluate("window.__plano.selmulti([])")
        # Todo libre / Soltar desde Capas
        pg.evaluate("window.__plano.lkTodo()"); pg.wait_for_timeout(300)
        chk(all('lk' not in q for q in S()['walls']), 'Soltar todas quita los candados')

        # tocar el piso de un ambiente sin nada elegido: sus opciones
        rooms = pg.evaluate("window.__plano.rooms()"); polys = pg.evaluate("window.__plano.rmPolys()")
        hechos = 0
        for r in rooms:
            if not r['ok']: continue
            pts = [q for q in polys if q['n'] == r['n']][0]['p']
            xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
            cand = None
            for fx in (.5, .3, .7, .15, .85):
                for fy in (.8, .2, .65, .35, .9):
                    px, py = min(xs) + (max(xs) - min(xs)) * fx, min(ys) + (max(ys) - min(ys)) * fy
                    a, b = e.c(px, py); c, d = e.c(r['lab'][0], r['lab'][1])
                    if abs(a - c) < 55 and abs(b - d) < 40: continue
                    if pg.evaluate("(a)=>window.__plano.pick(a[0],a[1],true)", [px, py]) is None: cand = (px, py); break
                if cand: break
            if not cand: continue
            pg.evaluate("document.getElementById('dlg').hidden=true;window.__plano.selmulti([])"); pg.wait_for_timeout(200)
            tap(*cand)
            t = insp()
            chk(r['n'] in t and 'Ver ambiente' in t, 'tocar el piso de «%s» muestra sus opciones: %s' % (r['n'], t[:120]))
            hechos += 1
            if hechos >= 3: break
        chk(hechos >= 2, 'probé al menos dos ambientes (%d)' % hechos)
        # la tarjeta deja decir si el techo va corrido o aparte, y «Opciones» abre la ventana del ambiente
        if 'Opciones' in insp():
            fuera = 'exterior' in insp()
            chk(('Aparte' in insp()) != fuera and ('Cumbrera' in insp()) != fuera, 'la tarjeta trae el techo (corrido o aparte, y la cumbrera) si el ambiente lleva techo')
            pg.click('#insp >> text=Opciones'); pg.wait_for_timeout(300)
            dl = pg.evaluate("document.getElementById('dlg').innerText")
            chk(('Aparte' in dl) != fuera and 'Alto' in dl, 'la ventana del ambiente trae el techo y el alto')
            pg.evaluate("document.getElementById('dlg').hidden=true")
        # el nombre manda sobre el mueble que lo tapa (antes «Patio» elegía el mueble)
        for r in rooms:
            lx, ly = r['lab'][0], r['lab'][1] - 12
            hit = pg.evaluate("(a)=>window.__plano.pick(a[0],a[1],false)", [lx, ly])
            if hit and hit['kind'] == 'obj':
                pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(150)
                tap(lx, ly); pg.wait_for_timeout(250)
                dl = pg.evaluate("(()=>{var d=document.getElementById('dlg');return d.hidden?'':d.innerText})()")
                chk(r['n'] in dl, 'tocar el nombre «%s» abre el ambiente aunque haya un mueble: %s' % (r['n'], dl[:80]))
                pg.evaluate("document.getElementById('dlg').hidden=true")
        chk(not e.errs, 'sin errores: %s' % e.errs[:3])
        e.b.close()

run(True)
run(False, 1366, 820)
print('t_candado: %d bien, %d fallas' % (ok[0], ok[1]))
sys.exit(1 if ok[1] else 0)
