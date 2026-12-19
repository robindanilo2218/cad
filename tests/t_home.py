import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))

def vb(pg):
    return [float(x) for x in pg.evaluate("window.__plano.viewBox()").split()]

def run(mobile, w, h, tag):
    with sync_playwright() as p:
        e = Ed(p, mobile=mobile, w=w, h=h).open(900)
        pg = e.pg
        ok(tag+' el botón 0,0 existe y se ve', pg.is_visible('#zHome'))
        lab = pg.get_attribute('#zHome', 'aria-label') or ''
        ok(tag+' el botón dice 0,0 en su nombre', '0,0' in lab, lab)
        ok(tag+' al abrir no está "perdido"', 'lost' not in (pg.get_attribute('#zHome','class') or ''))
        # los cuatro botones no se pisan entre sí
        bx = pg.evaluate("[...document.querySelectorAll('#zoomBtns button')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
        pisan = any(not (a[2]<=c[0] or c[2]<=a[0] or a[3]<=c[1] or c[3]<=a[1]) for i,a in enumerate(bx) for c in bx[i+1:])
        ok(tag+' 6 botones de zoom (0,0, acercar, ver todo, cuadrícula, candado y alejar) sin pisarse', len(bx)==6 and not pisan, bx)
        # salirse de la hoja
        pg.evaluate("window.__plano.setView(-1500, -1500, 0.5)"); pg.wait_for_timeout(120)
        v = e.st()['view']
        ok(tag+' el centro quedó fuera de la hoja', v['cx'] < 0 or v['cy'] < 0, v)
        ok(tag+' fuera de la hoja se marca (lost)', 'lost' in (pg.get_attribute('#zHome','class') or ''))
        e.shot('home_perdido_'+tag)
        # tocar el botón: se ve la hoja entera con 0,0 arriba a la izquierda
        pg.click('#zHome'); pg.wait_for_timeout(150)
        b = vb(pg); S = e.st()
        pw, ph = 850, 1100
        ok(tag+' 0,0 queda arriba a la izquierda (x0≈-10, y0≈-10)', abs(b[0]+10) < 1.5 and abs(b[1]+10) < 1.5, b)
        ok(tag+' se ve la hoja entera', b[0]+b[2] >= pw+9 and b[1]+b[3] >= ph+9, b)
        ok(tag+' ya no está perdido', 'lost' not in (pg.get_attribute('#zHome','class') or ''))
        e.shot('home_vuelto_'+tag)
        # con mucho zoom también vuelve a la hoja entera
        pg.evaluate("window.__plano.setView(120, 140, 4)"); pg.wait_for_timeout(100)
        k1 = e.st()['view']['k']
        pg.click('#zHome'); pg.wait_for_timeout(120)
        b2 = vb(pg); k2 = e.st()['view']['k']
        ok(tag+' con zoom 4x vuelve a ver toda la hoja', k2 < k1 and abs(b2[0]+10) < 1.5 and abs(b2[1]+10) < 1.5, (k1,k2,b2))
        # tocar dos veces deja lo mismo
        pg.click('#zHome'); pg.wait_for_timeout(100)
        b3 = vb(pg)
        ok(tag+' tocar otra vez no cambia nada', all(abs(x-y) < .01 for x,y in zip(b2,b3)), (b2,b3))
        # el resto de botones siguen funcionando
        pg.click('#zIn'); pg.wait_for_timeout(100)
        ok(tag+' + sigue acercando', e.st()['view']['k'] > k2)
        pg.click('#zFit'); pg.wait_for_timeout(100)
        v = e.st()['view']
        ok(tag+' "ver todo el plano" sigue centrando el dibujo', 0 < v['cx'] < pw and 0 < v['cy'] < ph, v)
        ok(tag+' sin errores de consola', not e.errs, e.errs)
        e.close()

run(True, 390, 780, 'iPhone:')
run(False, 1280, 800, 'escritorio:')
