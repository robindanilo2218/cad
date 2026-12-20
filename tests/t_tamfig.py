import sys, json, re, os, copy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=.02): return a is not None and abs(a - b) <= t

def sym(i, t, x, y, **k):
    d = {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
    d.update(k); return d

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    base = e.S()
    def load(st): api("t=>window.__plano.load(t)", json.dumps(st)); pg.wait_for_timeout(250)
    def plan(**par):
        st = copy.deepcopy(base)
        st['syms'] = [sym(1, 'luz', 100, 100, r=13), sym(2, 't120', 200, 100), sym(3, 'sw', 300, 100), sym(4, 'sw2', 100, 200), sym(5, 'sw3', 200, 200), sym(6, 't240', 300, 200)]
        st.setdefault('par', {}).update(par)
        return st
    def box(i):   # lo que dibujan los trazos del símbolo (sin las letras), en unidades del plano
        return api("""id=>{const g=document.querySelector('#gDyn [data-sy="'+id+'"]');let u=null;
          g.querySelectorAll('path,circle,line,rect').forEach(el=>{const b=el.getBBox();const r={x1:b.x,y1:b.y,x2:b.x+b.width,y2:b.y+b.height};
            u=u?{x1:Math.min(u.x1,r.x1),y1:Math.min(u.y1,r.y1),x2:Math.max(u.x2,r.x2),y2:Math.max(u.y2,r.y2)}:r});return u}""", 's%d' % i)
    def wh(i, cx, cy):
        b = box(i); return (b['x2'] - b['x1'], b['y2'] - b['y1'], b['x1'] - cx, b['y1'] - cy, b['x2'] - cx, b['y2'] - cy)

    load(plan()); api("window.__plano.setView(200,150,1)"); pg.wait_for_timeout(120)
    # ---------- el interruptor ya no es flaco ----------
    lz, tm, sw, sd, sc = wh(1, 100, 100), wh(2, 200, 100), wh(3, 300, 100), wh(4, 100, 200), wh(5, 200, 200)
    ok('la luz mide unos 26 × 26 (entre 24 y 30)', 24 <= lz[0] <= 30 and 24 <= lz[1] <= 30, lz)
    ok('el toma no se pasa de la luz: su lado más largo es casi el de la luz (±12 %%, antes 13 %% más)', .88 * max(lz[0], lz[1]) <= max(tm[0], tm[1]) <= 1.12 * max(lz[0], lz[1]), (tm, lz))
    ok('y su ancho es al menos el 70 %% del de la luz', tm[0] >= .7 * lz[0], (tm[0], lz[0]))
    ok('el interruptor ($) mide casi lo mismo de ancho que la luz (entre 22 y 27, antes 20)', 22 <= sw[0] <= 27 and sw[0] >= .85 * lz[0], (sw, lz))
    ok('y de alto no se pasa mucho de la luz (entre 28 y 36, la rayita vertical se asoma poco)', 28 <= sw[1] <= 36 and abs(sw[1] - lz[1]) < 8, sw)
    ok('su ancho es al menos el 70 %% del de la luz y del toma', sw[0] >= .7 * lz[0] and sw[0] >= .7 * tm[0], (sw[0], lz[0], tm[0]))
    kb = api("id=>window.__plano.symK(id)", 's3')
    b = kb['box']
    ok('su caja de toque cubre todo el dibujo', b[0] <= sw[2] + .5 and b[1] <= sw[3] + .5 and b[2] >= sw[4] - .5 and b[3] >= sw[5] - .5, (b, sw))
    ok('el doble: dos $ sin encimarse (ancho entre 28 y 36) y dentro de su caja', 28 <= sd[0] <= 36 and api("id=>window.__plano.symK(id)", 's4')['box'][0] <= sd[2] + .5 and api("id=>window.__plano.symK(id)", 's4')['box'][2] >= sd[4] - .5, sd)
    ok('el de 3 vías: el $ y su «3» caben en su caja', api("id=>window.__plano.symK(id)", 's5')['box'][2] >= sc[4] - .5 and api("id=>window.__plano.symK(id)", 's5')['box'][0] <= sc[2] + .5, sc)
    tg = api("()=>JSON.stringify(window.__plano.tagOf?window.__plano.tagOf('s4'):null)")
    # ---------- el tamaño normal del celular es 60 % ----------
    pg.evaluate("localStorage.setItem('plano-editor-v1-ssdef','auto'); window.__plano.ssDefReset()")
    ok('en el celular el tamaño normal es 60 %', api("window.__plano.ssDef()") == .6, api("window.__plano.ssDef()"))
    pg.evaluate("localStorage.setItem('plano-editor-v1-ssdef','1'); window.__plano.ssDefReset()")

    # ---------- el tamaño al imprimir es aparte ----------
    load(plan()); api("window.__plano.sfSet(false)")
    ok('sin elegir, el de imprimir es el mismo de pantalla (100 %)', api("window.__plano.symSp()") == 1 and 'sp' not in e.S()['par'])
    def pr(i):
        api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
        t = api("""id=>{const g=document.querySelector('#printRoot [data-sy="'+id+'"]');return g?g.getAttribute('transform'):null}""", 's%d' % i)
        m = re.match(r'matrix\(([-\d.]+),0,0,([-\d.]+),', t or '')
        return float(m.group(1)) if m else None
    ok('en el PDF el símbolo va a su tamaño (sin escala)', pr(2) is None)
    api("window.__plano.spSet(.8)"); pg.wait_for_timeout(200)
    S = e.S()
    ok('«imprimir al 80 %» se guarda con el plano y no cambia el de pantalla', S['par'].get('sp') == .8 and 'ss' not in S['par'] and api("id=>window.__plano.symK(id)", 's2')['kn'] == 1, S['par'])
    ok('en el PDF el toma sale al 80 %', near(pr(2), .8, .001), pr(2))
    ok('en pantalla sigue al 100 %', api("id=>document.querySelector('#gDyn [data-sy=\"'+id+'\"]').getAttribute('transform')", 's2') is None)
    api("window.__plano.ssSet(.7)"); pg.wait_for_timeout(200)
    ok('si cambias el de pantalla (70 %), el de imprimir elegido se queda (80 %)', near(pr(2), .8, .001) and e.S()['par'].get('sp') == .8 and e.S()['par'].get('ss') == .7, (pr(2), e.S()['par']))
    api("window.__plano.spSet(null)"); pg.wait_for_timeout(200)
    ok('«Como en pantalla» quita el de imprimir y vuelve a seguir al de pantalla', 'sp' not in e.S()['par'] and api("window.__plano.symSp()") == .7 and near(pr(2), .7, .001), e.S()['par'])
    load(plan(sp=.9)); ok('un plano que trae el tamaño al imprimir lo conserva', e.S()['par'].get('sp') == .9 and api("window.__plano.symSp()") == .9)
    load(plan(sp=9)); ok('uno inventado (900 %) se quita', 'sp' not in e.S()['par'], e.S()['par'])

    # ---------- la vista previa ----------
    load(plan()); api("window.__plano.openVista()") if api("typeof window.__plano.openVista") == 'function' else None
    pg.wait_for_timeout(300)
    vis = pg.locator('#dlg .vps').count()
    ok('la vista previa trae «Símbolos en el papel»', vis == 1 and 'Símbolos en el papel' in pg.inner_text('#dlg .vps'), pg.inner_text('#dlg .vps') if vis else None)
    if vis:
        ok('sin tamaño propio no hay botón «Como en pantalla»', pg.locator('#dlg .vps button:has-text("Como en pantalla")').count() == 0)
        pg.locator('#dlg .vps button', has_text='−').first.click(); pg.wait_for_timeout(250)
        S = e.S()
        ok('«−» baja el del papel (90 %) sin tocar el de pantalla', S['par'].get('sp') == .9 and 'ss' not in S['par'], S['par'])
        ok('aparece «Como en pantalla»', pg.locator('#dlg .vps button:has-text("Como en pantalla")').count() == 1)
        pg.locator('#dlg .vps button:has-text("Como en pantalla")').click(); pg.wait_for_timeout(250)
        ok('y lo quita', 'sp' not in e.S()['par'] and pg.locator('#dlg .vps button:has-text("Como en pantalla")').count() == 0)
    ok('no hubo errores de consola', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
