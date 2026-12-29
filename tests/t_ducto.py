import sys, json, os, re, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, tol=0.05): return a is not None and abs(a - b) <= tol

# Circuitos distintos en un mismo ducto: alternados a mano, dibujando el ducto en el plano y con la sugerencia automática.
def mini(syms, ppm=30):
    return {'v': 1, 'seq': 1000, 'ppm': ppm, 'nodes': {}, 'walls': [], 'wins': [], 'syms': syms, 'txts': [], 'dims': [],
            'extras': [], 'ticks': {}, 'par': {'m': 6, 'mar': 10}, 'listNotes': ''}
def S(i, t, mx, my, ppm=30): return {'id': 's%d' % i, 't': t, 'x': round(mx * ppm, 1), 'y': round(my * ppm, 1)}

# tablero, toma (C2), luz (C1), toma (C2), interruptor (C1), todos en fila
BASE = [S(1, 'tab', 1, 2), S(2, 't120', 3, 2), S(3, 'luz', 5, 2), S(4, 't120', 7, 2), S(5, 'sw', 5, 4)]

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl):
        api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(300)
        api("window.__plano.setView(130,90,1.2)"); pg.wait_for_timeout(120)
    def setTr(o): api("o=>window.__plano.setTr(o)", o); pg.wait_for_timeout(250)
    def tub(): return api("window.__plano.tubos()")
    def tr(): return api("window.__plano.tr()")
    def duc(): return api("window.__plano.duc()")
    def cc(): return api("window.__plano.circuits()")
    def clk(text, scope='#dlg', nth=0):
        pg.locator(scope + ' button').filter(has_text=re.compile('^' + re.escape(text) + '$')).nth(nth).click(); pg.wait_for_timeout(250)
    def has_btn(text, scope='#dlg'):
        return pg.locator(scope + ' button').filter(has_text=re.compile('^' + re.escape(text) + '$')).count() > 0
    def dlg(): return api("(()=>{const d=document.getElementById('dlg');return d.hidden?'':d.innerText})()")
    def insp(): return api("(()=>{const d=document.getElementById('insp');return d.hidden?'':d.innerText})()")
    def toast(): return api("(document.getElementById('toast')||{}).innerText||''")
    def tap(mx, my): e.tap(mx * 30, my * 30); pg.wait_for_timeout(200)
    def labels(): return api("Array.prototype.map.call(document.querySelectorAll('#stage svg text'),t=>t.textContent).filter(t=>t.indexOf('Ø')===0)")

    # ---------- 1) alternados a mano: toma C2 -> luz C1 -> toma C2 ----------
    load(mini(BASE)); c = cc()
    ok('(preparación) dos circuitos: C1 luz e interruptor, C2 las dos tomas', len(c) == 2 and sorted(c[0]['ids']) == ['s3', 's5'] and sorted(c[1]['ids']) == ['s2', 's4'], [(x['name'], x['ids']) for x in c])
    antes = tub()['tubo']
    setTr({'s3': {'f': 's2'}, 's4': {'f': 's3'}}); T = tub()
    ok('la luz sale de la toma y la otra toma sale de la luz: se guarda sin avisos', T['avisos'] == [] and tr() == {'s3': {'f': 's2'}, 's4': {'f': 's3'}}, (T['avisos'], tr()))
    ts = {t['bid']: sorted(t['ord']) for t in T['tubes']}
    ok('tablero→toma y toma→luz llevan los dos circuitos', ts.get('s2') == [1, 2] and ts.get('s3') == [1, 2], ts)
    ok('y el tubo total baja', T['tubo'] < antes - 1, (antes, T['tubo']))
    c = cc(); s1 = c[0]['segs']; s2 = c[1]['segs']
    ok('el hilo de cada circuito llega: C1 pasa por tablero→toma, C2 pasa por toma→luz (por el techo)', ['', 's2', 't'] in s1 and ['s2', 's3', 't'] in s2, (s1, s2))

    # ---------- 2) dibujar el ducto ----------
    load(mini(BASE)); api("window.__plano.ducStart()"); pg.wait_for_timeout(200)
    ok('«Dibujar ducto»: la barra explica qué tocar y «Listo» espera a que haya cajas', 'Toca por dónde pasa el ducto' in insp() and pg.locator('#insp button', has_text=re.compile('^Listo$')).is_disabled(), insp())
    tap(1, 2); tap(7.2, 2.05); D = duc()
    ok('dos toques (tablero y final): engancha las 3 cajas de la fila, en orden', D['n'] == ['s2', 's3', 's4'] and len(D['pts']) == 2 and D['pts'][0] == [30, 60], D)
    ok('cada una sale de la anterior', [D['c'][k]['f'] for k in ('s2', 's3', 's4')] == ['p', 's2', 's3'], D['c'])
    ok('el interruptor (a 2 m de la línea) no entra con «1 m»', 's5' not in D['n'], D['n'])
    clk('2 m', '#insp')
    ok('con «2 m» sí entra', 's5' in duc()['n'], duc()['n'])
    clk('1 m', '#insp'); clk('Quitar punto', '#insp')
    ok('«Quitar punto» borra el último', len(duc()['pts']) == 1, duc()['pts'])
    tap(7, 2); clk('Listo', '#insp'); d = dlg()
    ok('la hoja de repaso lista las cajas con su circuito y dice qué va junto', 'Ducto dibujado' in d and d.count('C1') >= 2 and 'C1 + C2' in d and 'Tubo en total' in d, d)
    ok('antes de aplicar no cambió nada', tr() is None, tr())
    ck = pg.locator('#dlg .ducf input')
    ck.nth(2).uncheck(); pg.wait_for_timeout(200)
    ok('desmarcar la última toma la saca del cambio', 'Tubo en total' in dlg(), dlg())
    ck.nth(2).check(); pg.wait_for_timeout(200)
    clk('Aplicar'); T = tub()
    ok('«Aplicar»: quedan enganchadas y sin avisos', sorted(tr().keys()) == ['s2', 's3', 's4'] and tr()['s3']['f'] == 's2' and T['avisos'] == [] and duc() is None, (tr(), T['avisos']))
    ok('cada tramo guarda el camino dibujado', all(len(tr()[k]['w']) >= 2 for k in ('s2', 's3', 's4')), tr())
    ok('el rótulo del tubo dice los circuitos', any('C1+C2' in t for t in labels()), labels())
    api("window.__plano.undo&&window.__plano.undo()"); pg.keyboard.press('Control+z'); pg.wait_for_timeout(300)
    ok('«Atrás» deshace todo el ducto de una vez', tr() is None, tr())

    # ---------- 3) un ducto que da la vuelta: el tramo sigue el dibujo ----------
    L = [S(1, 'tab', 1, 2), S(2, 't120', 7, 6)]
    load(mini(L)); api("window.__plano.ducStart()"); pg.wait_for_timeout(200)
    tap(1, 2); tap(1, 6); tap(7, 6); clk('Listo', '#insp'); clk('Aplicar'); T = tub()
    w = tr()['s2']['w']
    ok('el camino pasa por la esquina dibujada (no corta derecho)', [30, 180] in w, w)
    hz = cc()
    api("window.__plano.setTr({})"); pg.wait_for_timeout(200); t0 = tub()['tubo']
    api("o=>window.__plano.setTr(o)", {'s2': {'f': 'p', 'w': [[30, 180], [30, 300], [210, 300], [210, 180]]}}); pg.wait_for_timeout(250)
    ok('un rodeo dibujado cuenta más metros de tubo', tub()['tubo'] > t0 + 5, (t0, tub()['tubo']))

    # ---------- 4) sugerencia automática ----------
    load(mini([S(1, 'tab', 1, 2), S(2, 'luz', 9, 2), S(3, 't120', 9, 3), S(4, 'sw', 9, 4)]))
    a = tub()['tubo']
    api("window.__plano.ducSug()"); pg.wait_for_timeout(300); d = dlg()
    ok('«Sugerir juntar» propone llevar la toma por el ducto de las luces y dice cuánto ahorra', 'Circuitos que conviene juntar' in d and 'ahorra' in d and 'C1 + C2' in d and tr() is None, (d, tr()))
    clk('Aplicar'); T = tub()
    ok('al aplicar baja el tubo y no salen avisos', T['tubo'] < a - 4 and T['avisos'] == [] and tr() is not None, (a, T['tubo'], T['avisos'], tr()))
    api("window.__plano.ducSug()"); pg.wait_for_timeout(300)
    ok('si ya no hay nada que juntar, lo dice', dlg() == '' and 'No hay tubos que convenga juntar' in toast(), (dlg(), toast()))

    # ---------- 5) se llega desde «Recorrido» ----------
    load(mini(BASE)); api("window.__plano.ducStart()"); pg.wait_for_timeout(150); clk('Cancelar', '#insp')
    ok('«Cancelar» sale sin cambiar nada', duc() is None and tr() is None, (duc(), tr()))
    ok('sin errores de la página', errs == [], errs)
    e.b.close()
print('FALLAS:', len(fails))
for f in fails: print(' -', f)
