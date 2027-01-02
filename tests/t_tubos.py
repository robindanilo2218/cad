import sys, json, os, re, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, tol=0.02): return a is not None and abs(a - b) <= tol
def num(s): return float(str(s).replace(',', '.'))

# Tubos del recorrido: tramos que hace el usuario (por el techo, la pared o el piso), circuitos que van juntos en un mismo tubo y su orden,
# el dibujo sin tubo y con tubo, y la cuenta exacta de tubos, cuplas, curvas, conectores, abrazaderas y tornillos.
def mini(syms, ppm=30, par=None):
    return {'v': 1, 'seq': 1000, 'ppm': ppm, 'nodes': {}, 'walls': [], 'wins': [], 'syms': syms, 'txts': [], 'dims': [],
            'extras': [], 'ticks': {}, 'par': dict({'m': 6, 'mar': 10, 'tl': 2}, **(par or {})), 'listNotes': ''}
def S(i, t, mx, my, ppm=30): return {'id': 's%d' % i, 't': t, 'x': round(mx * ppm, 1), 'y': round(my * ppm, 1)}

TAB = S(1, 'tab', 2, 2); LUZ = S(2, 'luz', 6, 2); SW = S(3, 'sw', 6, 4); TOMA = S(4, 't120', 9, 4)
BASE = [TAB, LUZ, SW, TOMA]
LINK = {'s4': {'f': 's3', 'v': 'p'}}              # la toma sale del interruptor, por la pared
M = '½"'

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl):
        api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(300)
        api("window.__plano.setView(150,90,1.2)"); pg.wait_for_timeout(120)
    def setTr(o): api("o=>window.__plano.setTr(o)", o); pg.wait_for_timeout(250)
    def tub(): return api("window.__plano.tubos()")
    def cir(T, n): return [c for c in T['cs'] if c['n'] == n][0]
    def tr(): return api("window.__plano.tr()")
    def par(k): return api("k=>(window.__plano.get().S.par||{})[k]", k)
    def brow(k):
        for s in api("window.__plano.bom()")['sections']:
            if s['k'] == 'B':
                for r in s['rows']:
                    if r['k'] == k: return r
        return None
    def tubes(T, bid): return [t for t in T['tubes'] if t['bid'] == bid]
    def clk(text, scope='#dlg', nth=0):
        pg.locator(scope + ' button').filter(has_text=re.compile('^' + re.escape(text) + '$')).nth(nth).click(); pg.wait_for_timeout(250)
    def has_btn(text, scope='#dlg'):
        return pg.locator(scope + ' button').filter(has_text=re.compile('^' + re.escape(text) + '$')).count() > 0
    def dlg(): return api("(()=>{const d=document.getElementById('dlg');return d.hidden?'':d.innerText})()")
    def dlg_open(): return not api("document.getElementById('dlg').hidden")
    def toast(): return api("(document.getElementById('toast')||{}).innerText||''")
    def card(s, i, page=None):
        api("([k,i])=>window.__plano.selone(k,i)", [s, i]); pg.wait_for_timeout(250)
        if page: api("p=>{const b=document.querySelector('#insp .tjt button[data-pg='+p+']');if(b)b.click()}", page); pg.wait_for_timeout(250)
    def tap(mx, my): e.tap(mx * 30, my * 30); pg.wait_for_timeout(250)

    # ---------- 1) sin tocar nada: el recorrido de siempre (el tubo no se mezcla) ----------
    load(mini(BASE)); T = tub()
    c1, c2 = cir(T, 1), cir(T, 2)
    ok('automático: C1 mide 8,5 m de tubo y C2 12,3 m, como siempre', near(c1['tubo'], 8.5) and near(c2['tubo'], 12.3), (c1['tubo'], c2['tubo']))
    ok('abrazaderas por circuito: 10 y 16 (2 por pieza o una por metro, cada tramo y cada bajada)', c1['abr'] == 10 and c2['abr'] == 16, (c1['abr'], c2['abr']))
    ok('totales: 20,8 m de tubo y 26 abrazaderas', near(T['tubo'], 20.8) and T['abr'] == 26 and T['tor'] == 26, (T['tubo'], T['abr'], T['tor']))
    ok('piezas exactas: 6 cuplas, 5 curvas de 90°, 4 conectores a caja y 2 a tablero', T['cup'] == {M: 6} and T['cur'] == {M: 5} and T['cb'] == {M: 4} and T['ct'] == {M: 2}, (T['cup'], T['cur'], T['cb'], T['ct']))
    ok('ningún tubo lleva varios circuitos y no hay enlaces hechos a mano', T['tubes'] == [] and tr() is None and T['avisos'] == [], (T['tubes'], tr(), T['avisos']))
    ok('cada circuito va por un solo diámetro: el tubo de la Lista es el del circuito', all(c['dia'] == M for c in T['cs']) and near(T['tuboD'][M], 20.8), (T['tuboD'], [c['dia'] for c in T['cs']]))

    # ---------- 2) un tramo por la pared: la toma sale del interruptor y comparte tubo con la luz ----------
    setTr(LINK); T = tub()
    c1, c2 = cir(T, 1), cir(T, 2)
    ok('la toma sale del interruptor: su tubo propio mide 3,8 m (3 m horizontal + 0,8 m por la pared)', near(c2['tubo'], 3.8) and near(c2['segs'][0]['hz'], 3) and near(c2['segs'][0]['vz'], .8), (c2['tubo'], c2['segs'][0]))
    ok('ese tramo va por la pared a 1,2 m (la altura del interruptor)', c2['segs'][0]['v'] == 'p' and near(c2['segs'][0]['z'], 1.2) and c2['segs'][0]['a'] == 's3' and c2['segs'][0]['b'] == 's4', c2['segs'][0])
    ok('el cable de la toma sí recorre todo: 6 m por el tubo de la luz + 1,4 de bajada + 1,1 del tablero + su tramo = 12,3 m', near(c2['tw'], 12.3, .05) and near(c2['mw'], 6) and near(c2['pdo'], 0) and near(c1['tw'], 8.5, .05), (c2['tw'], c2['mw'], c2['pdo'], c1['tw']))
    ok('el tablero y el tubo de la luz (del tablero al interruptor) ahora llevan a los dos circuitos', c1['rid'] == [2], c1['rid'])
    ts2, ts3 = tubes(T, 's2'), tubes(T, 's3')
    ok('hay 2 tubos compartidos (tablero → luz y luz → interruptor) con los circuitos 1 y 2 en ese orden', len(T['tubes']) == 2 and len(ts2) == 1 and len(ts3) == 1 and ts2[0]['ord'] == [1, 2] and ts3[0]['ord'] == [1, 2], T['tubes'])
    ok('Ø por los cables juntos: ½" con 4 hilos con corriente (factor 0,8) y sin avisos', all(t['dia'] == M and t['N'] == 4 and near(t['f'], .8) and t['av'] == [] for t in T['tubes']) and T['avisos'] == [], T['tubes'])
    ok('totales: 12,3 m de tubo (el compartido se cuenta una vez) y 14 abrazaderas', near(T['tubo'], 12.3) and T['abr'] == 14 and T['tor'] == 14, (T['tubo'], T['abr'], T['tor']))
    ok('piezas exactas: 2 cuplas, 3 curvas, 5 conectores a caja y 1 a tablero', T['cup'] == {M: 2} and T['cur'] == {M: 3} and T['cb'] == {M: 5} and T['ct'] == {M: 1}, (T['cup'], T['cur'], T['cb'], T['ct']))
    enl = [r for r in T['runs'] if r['k'] == 'enlace']
    ok('el enlace por la pared: 3,8 m, 2 ductos, 1 cupla, 1 curva, 2 conectores a caja y 4 abrazaderas', len(enl) == 1 and near(enl[0]['L'], 3.8) and enl[0]['pz'] == 2 and enl[0]['cup'] == 1 and enl[0]['cur'] == 1 and enl[0]['cb'] == 2 and enl[0]['abr'] == 4, enl)
    ok('el cable cuenta lo que recorre cada hilo: #14 a 25,5 m y #12 a 36,9 m (con los 3 hilos)', near(T['cab'].get('14'), 25.5, .1) and near(T['cab'].get('12'), 36.9, .1), T['cab'])
    ok('en cada tubo compartido cada circuito va en su carril, en orden', all(q.get('lc') == 2 for c in T['cs'] for q in c['segs'] if q.get('tk') in ('1|s2', '1|s3')) and
       sorted([q['la'] for c in T['cs'] for q in c['segs'] if q.get('tk') == '1|s2']) == [0, 1], [(c['name'], q.get('tk'), q.get('la')) for c in T['cs'] for q in c['segs']])

    # ---------- 3) lo que se guarda: S.tr limpio, con Atrás y Adelante ----------
    ok('lo hecho a mano queda en el plano (S.tr) y se guarda con él', tr() == LINK and e.S().get('tr') == LINK, (tr(), e.S().get('tr')))
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('Atrás deshace el tramo (vuelve al automático)', tr() is None and near(tub()['tubo'], 20.8), (tr(), tub()['tubo']))
    pg.click('#bRedo'); pg.wait_for_timeout(250)
    ok('Adelante lo vuelve a poner', tr() == LINK and near(tub()['tubo'], 12.3), (tr(), tub()['tubo']))
    sucio = mini(BASE)
    sucio['tr'] = {'s4': {'f': 's4'}, 'zz': {'f': 's3'}, 's3': {'f': 's4', 'v': 'x', 'z': 99}, 's2': {'v': 'p', 'z': 3.456, 'o': ['s2', 's2', 'zz']}, 's1': 5, 's5': {}}
    load(sucio)
    ok('al abrir un plano se limpian los enlaces que no valen (cajas que no existen, a sí misma, alturas fuera de rango, listas de 1)', tr() == {'s3': {'f': 's4'}, 's2': {'v': 'p', 'z': 3.46}}, tr())
    sucio['tr'] = 'hola'; load(sucio)
    ok('un S.tr que no es un objeto se descarta', tr() is None, tr())

    # ---------- 4) la tarjeta de la caja: «Dibujo» sin tubo / con tubo y «Tubo de esta caja…» ----------
    load(mini(BASE)); api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300); card('sym', 's4', 'r')
    chips = api("[].map.call(document.querySelectorAll('#insp .tbr button[data-rm]'),b=>[b.dataset.rm,b.textContent,b.getAttribute('aria-pressed')])")
    ok('la página «Recorrido» trae «Dibujo: Sin tubo | Con tubo» y empieza en «Sin tubo»', chips == [['s', 'Sin tubo', 'true'], ['c', 'Con tubo', 'false']], chips)
    ok('y el botón «Tubo de esta caja…»', has_btn('Tubo de esta caja…', '#insp'))
    ok('sigue habiendo una sola fila «Ver» (la de siempre)', api("document.querySelectorAll('#insp .rvr').length") == 1)
    pg.click('#insp .tbr button[data-rm="c"]'); pg.wait_for_timeout(300)
    ok('«Con tubo» se guarda (S.par.rm) y enciende el recorrido', par('rm') == 'c' and par('rv') == 1, (par('rm'), par('rv')))
    ok('el chip queda marcado y la tarjeta sigue en «Recorrido»', api("document.querySelector('#insp .tbr button[data-rm=c]').getAttribute('aria-pressed')") == 'true' and api("document.querySelectorAll('#insp .tjp.on .tbr').length") == 2)
    pg.click('#insp .tbr button[data-rm="s"]'); pg.wait_for_timeout(300)
    ok('«Sin tubo» lo deja como de fábrica (no se guarda)', par('rm') is None, par('rm'))

    # ---------- 5) la ventana «Tubo de esta caja» ----------
    clk('Tubo de esta caja…', '#insp')
    ok('abre «Tubo de «T1»» con Viene de, Va por, Lleva y Este tubo', dlg_open() and 'Tubo de «T1»' in dlg() and all(t in dlg() for t in ('Viene de', 'Va por', 'Lleva', 'Este tubo')), dlg()[:200])
    ok('automático: «el camino más corto», y los botones Cambiar…, Del tablero, Techo, Pared, Piso, Meter otro circuito…, Listo',
       'automático: el camino más corto' in dlg() and all(has_btn(t) for t in ('Cambiar…', 'Del tablero', 'Techo', 'Pared', 'Piso', 'Meter otro circuito en este tubo…', 'Listo')) and not has_btn('Automático'), dlg()[:300])
    ok('«Este tubo» dice cuánto mide, cuántos ductos y las piezas, con la regla de cómo se cuenta', 'Este tubo' in dlg() and 'ductos de 2 m' in dlg() and 'conectores' in dlg() and 'Cómo se cuenta' in dlg(), dlg()[-500:])
    clk('Pared')
    ok('«Pared»: queda en S.tr y pide la altura del tramo horizontal', tr() == {'s4': {'v': 'p'}} and api("document.querySelectorAll('#dlg input[aria-label^=\"Altura del tramo\"]').length") == 1 and has_btn('Automático'), tr())
    z0 = api("document.querySelector('#dlg input[aria-label^=\"Altura del tramo\"]').value")
    ok('la altura que propone es la de la caja de donde sale (el tablero, 1,5 m)', near(num(z0), 1.5), z0)
    zi = pg.locator('#dlg input[aria-label^="Altura del tramo"]'); zi.fill('2,1'); zi.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('escribir 2,1 m lo guarda y recalcula (sube hasta 2,1: 0,6 de subida)', tr() == {'s4': {'v': 'p', 'z': 2.1}} and near(cir(tub(), 2)['segs'][0]['z'], 2.1), (tr(), cir(tub(), 2)['segs'][0]))
    zi = pg.locator('#dlg input[aria-label^="Altura del tramo"]'); zi.fill('15'); zi.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('una altura fuera de rango (15 m) no se acepta', tr() == {'s4': {'v': 'p', 'z': 2.1}}, tr())
    clk('Piso')
    g = cir(tub(), 2)['segs'][0]
    ok('«Piso»: queda guardado, ya no pide altura y baja al piso, cruza y sube (1,5 del tablero + 0,4 de la toma = 1,9 m verticales)', tr() == {'s4': {'v': 's'}} and g['v'] == 's' and near(g['vz'], 1.9) and near(g['m'], g['hz'] + 1.9) and api("document.querySelectorAll('#dlg input[aria-label^=\"Altura del tramo\"]').length") == 0, (tr(), g))
    clk('Techo')
    ok('«Techo» sin enlace a mano vuelve al automático (no queda nada guardado)', tr() is None and not has_btn('Automático'), tr())
    clk('Del tablero')
    ok('«Del tablero»: el tubo sale directo del tablero (queda guardado)', tr() == {'s4': {'f': 'p'}} and 'lo elegiste tú' in dlg(), (tr(), dlg()[:200]))
    clk('Automático')
    ok('«Automático» borra lo hecho a mano de esta caja', tr() is None and 'automático: el camino más corto' in dlg(), tr())

    # ---------- 6) elegir en el plano la caja de donde sale, con avisos claros ----------
    api("window.__plano.setView(150,90,1.2)")
    clk('Cambiar…')
    ok('«Cambiar…»: la ventana se esconde y la tarjeta pide tocar la caja de donde sale', not dlg_open() and 'Toca la caja de donde sale este tubo' in api("(document.querySelector('#insp .alt')||{}).textContent||''") and has_btn('Cancelar', '#insp'))
    tap(9, 4)
    ok('tocar la misma caja avisa y no cambia nada', 'otra caja' in toast() and tr() is None and not dlg_open(), (toast(), tr()))
    tap(4.2, 3)
    ok('tocar un lugar vacío avisa', 'Toca una caja del plano' in toast() and tr() is None, toast())
    clk('Cancelar', '#insp')
    ok('«Cancelar» vuelve a la ventana del tubo y apaga el modo de elegir', dlg_open() and 'Tubo de «T1»' in dlg() and api("document.querySelectorAll('#insp .alt').length") == 0)
    clk('Cambiar…'); tap(6, 4)
    ok('tocar el interruptor: la toma sale de él y la ventana vuelve con «lo elegiste tú»', tr() == {'s4': {'f': 's3'}} and dlg_open() and 'lo elegiste tú' in dlg() and 'S1' in dlg().split('Va por')[0], (tr(), dlg()[:260]))
    ok('(sin decir por dónde, con un interruptor sale por la pared, a la altura del interruptor)', near(cir(tub(), 2)['segs'][0]['z'], 1.2) and cir(tub(), 2)['segs'][0]['v'] == 'p', cir(tub(), 2)['segs'][0])
    ok('«Lleva»: la toma y la luz van en el mismo tubo, la 1ª es la de la luz', len(tubes(tub(), 's2')) == 1 and tubes(tub(), 's2')[0]['ord'] == [1, 2], tub()['tubes'])
    clk('Listo')
    ok('«Listo» cierra', not dlg_open())

    # ---------- 7) circuitos juntos: meter otro circuito, ordenar y sacar ----------
    load(mini(BASE)); api("window.__plano.openTubo('s3')"); pg.wait_for_timeout(250)
    ok('la ventana del interruptor: Lleva a la luz, sin subir/bajar (va sola)', 'Tubo de «S1»' in dlg() and not has_btn('▲') and not has_btn('Sacar'), dlg()[:250])
    clk('Meter otro circuito en este tubo…')
    ok('pide tocar una caja de OTRO circuito', not dlg_open() and 'OTRO circuito' in api("(document.querySelector('#insp .alt')||{}).textContent||''"))
    tap(6, 2)
    ok('una caja del mismo circuito avisa y no cambia nada', 'otro circuito' in toast() and tr() is None, (toast(), tr()))
    tap(9, 4)
    ok('tocar la toma: su cable pasa por el interruptor y la ventana vuelve con los dos circuitos', tr() == {'s4': {'f': 's3'}} and dlg_open() and 'Lleva' in dlg() and '1. C1' in dlg() and '2. C2' in dlg(), (tr(), dlg()[:400]))
    ok('con dos circuitos aparecen ▲ ▼ y «Sacar» (solo en el que va dentro)', pg.locator('#dlg button').filter(has_text='▼').count() == 2 and pg.locator('#dlg button').filter(has_text='▲').count() == 2 and pg.locator('#dlg button').filter(has_text=re.compile('^Sacar$')).count() == 1)
    ok('y avisa del orden y del diámetro por los cables juntos', 'El orden es el de los carriles' in dlg() and 'Ø del tubo' in dlg() and '4 hilos con corriente' in dlg(), dlg()[-500:])
    clk('▼', nth=0)
    t3 = tubes(tub(), 's3')
    ok('▼ en el primero: el orden del tubo pasa a 2, 1 y se guarda', len(t3) == 1 and t3[0]['ord'] == [2, 1] and len(tr()['s3']['o']) == 2 and tr()['s4'] == {'f': 's3'}, (t3, tr()))
    ok('el orden se ve en la ventana (1. C2, 2. C1) y en los carriles (la toma toma el carril 0)', '1. C2' in dlg() and '2. C1' in dlg() and
       [q['la'] for c in tub()['cs'] if c['n'] == 2 for q in c['segs'] if q.get('tk') == '1|s3'] == [0] and [q['la'] for c in tub()['cs'] if c['n'] == 1 for q in c['segs'] if q.get('tk') == '1|s3'] == [1], dlg()[:300])
    clk('▲', nth=1)
    ok('▲ en el segundo lo regresa a 1, 2', tubes(tub(), 's3')[0]['ord'] == [1, 2], tubes(tub(), 's3'))
    clk('Sacar')
    ok('«Sacar» saca la toma del tubo: vuelve a su recorrido automático y ya no hay circuitos juntos', 's4' not in (tr() or {}) and tub()['tubes'] == [] and near(tub()['tubo'], 20.8), (tr(), tub()['tubes']))
    clk('Automático')
    ok('«Automático» en esa caja deja el plano como al principio', tr() is None and not has_btn('Automático'), tr())
    clk('Listo')

    # con las barras completas la tarjeta es la de siempre: el cuadro «Circuito» trae lo mismo
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(300)
    api("window.__plano.openCirc({ids:['s4']})"); pg.wait_for_timeout(250)
    ok('en el cuadro «Circuito» de siempre también: «Dibujo: Sin tubo | Con tubo» y «Tubo de esta caja…»', dlg_open() and 'Ver en el plano' in dlg() and api("document.querySelectorAll('#dlg .tbr button[data-rm]').length") == 2 and has_btn('Tubo de esta caja…'), dlg()[:300])
    clk('Con tubo'); pg.wait_for_timeout(200)
    ok('«Con tubo» desde ahí se guarda y el cuadro sigue abierto', par('rm') == 'c' and dlg_open() and api("document.querySelector('#dlg .tbr button[data-rm=c]').getAttribute('aria-pressed')") == 'true', (par('rm'), dlg()[:100]))
    clk('Sin tubo')
    clk('Tubo de esta caja…')
    ok('y abre el tubo de esa caja', 'Tubo de «T1»' in dlg() and par('rm') is None, dlg()[:120])
    clk('Listo')

    # ---------- 8) los avisos del plano: ciclos, otra hoja, otro tablero ----------
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    load(mini(BASE)); setTr({'s4': {'f': 's3'}}); api("window.__plano.openTubo('s3')"); pg.wait_for_timeout(250)
    clk('Cambiar…'); tap(9, 4)
    ok('un tubo que se muerde la cola entre dos circuitos: avisa, no guarda y deja el plano como estaba', 'cuelga de esta misma' in toast() and tr() == {'s4': {'f': 's3'}} and tub()['avisos'] == [], (toast(), tr(), tub()['avisos']))
    clk('Cancelar', '#insp'); clk('Listo')
    load(mini(BASE)); setTr({'s4': {'f': 's4x'}}); T = tub()
    ok('un enlace a una caja que no está en el plano no se guarda: el tubo sale del techo como siempre', tr() is None and near(T['tubo'], 20.8), (tr(), T['tubo']))
    load(mini(BASE)); setTr(LINK)
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', 's3']); pg.wait_for_timeout(200); pg.keyboard.press('Delete'); pg.wait_for_timeout(300)
    ok('si se borra la caja de donde sale un tubo a mano, ese enlace se quita solo y el plano sigue sin avisos', tr() is None and tub()['avisos'] == [] and len(api("window.__plano.get().S.syms")) == 3, (tr(), tub()['avisos']))
    load(mini(BASE + [S(5, 't120', 9, 6), S(6, 't120', 12, 6), S(7, 'tab', 2, 8)]))
    cc = api("window.__plano.circuits()")
    ok('(preparación) el segundo tablero arma sus propios circuitos con las tomas de abajo', len(cc) >= 3 and [c for c in cc if 's5' in c['ids']][0]['n'] != [c for c in cc if 's4' in c['ids']][0]['n'], [(c['name'], c['ids']) for c in cc])
    setTr({'s4': {'f': 's5'}}); T = tub()
    ok('un tubo que sale de una caja de otro tablero avisa (los circuitos solo van juntos si salen del mismo tablero)', any('otro tablero' in a['t'] for a in T['avisos']), T['avisos'])

    # ---------- 9) con tubo y sin tubo: cómo se dibuja ----------
    def dibujo():
        return api("""(()=>{const st=document.getElementById('stage'),q=(s)=>[].slice.call(st.querySelectorAll(s));
          const num=(d)=>(d.match(/-?\\d+(?:\\.\\d+)?/g)||[]).map(Number);
          const dash=q('svg path').filter(p=>['11 5','2 5'].indexOf(p.getAttribute('stroke-dasharray'))>=0).map(p=>{const n=num(p.getAttribute('d')),xs=n.filter((v,i)=>i%2==0),ys=n.filter((v,i)=>i%2==1);
            return {c:p.getAttribute('stroke'),x0:Math.min.apply(0,xs),x1:Math.max.apply(0,xs),y0:Math.min.apply(0,ys),y1:Math.max.apply(0,ys),ym:ys.reduce((a,b)=>a+b,0)/ys.length,xm:xs.reduce((a,b)=>a+b,0)/xs.length}});
          return {dash:dash,gris:q('svg path[stroke=\"#7d8696\"]').length,marcas:q('svg line[stroke=\"#7d8696\"]').length,puntos:q('svg circle[fill=\"#7d8696\"]').length,
                  diam:q('svg text').map(t=>t.textContent).filter(t=>t.indexOf('Ø')==0)}})()""")
    load(mini(BASE, par={'rv': 1})); setTr(LINK); D = dibujo()
    ok('sin tubo: se dibuja una línea por cada tramo de cada circuito (5: 2 de la luz, 1 propio de la toma y 2 por el tubo de la luz)', len(D['dash']) == 5, len(D['dash']))
    ok('sin tubo no hay bandas grises, marcas ni diámetros', D['gris'] == 0 and D['marcas'] == 0 and D['diam'] == [], D)
    tronco = [d for d in D['dash'] if d['x1'] - d['x0'] > 100 and d['y1'] - d['y0'] < 8]
    ok('sin tubo, los dos circuitos del mismo tubo van en líneas paralelas, una al lado de la otra (carriles de 5,5)', len(tronco) == 2 and 4.2 <= abs(tronco[0]['ym'] - tronco[1]['ym']) <= 6.8 and abs(tronco[0]['xm'] - tronco[1]['xm']) < 4, tronco)
    ok('sin tubo, la toma por la pared sale del interruptor hacia ella (su línea baja hasta 3 m al lado de la luz)', any(abs(d['x1'] - d['x0'] - 90) < 12 for d in D['dash']), [(d['x0'], d['x1']) for d in D['dash']])
    load(mini(BASE, par={'rv': 1, 'rm': 'c'})); setTr(LINK); D = dibujo()
    ok('el modo «Con tubo» se guarda y se abre con el plano', par('rm') == 'c' and par('rv') == 1, (par('rm'), par('rv')))
    ok('con tubo: una banda y sus dos bordes por cada tubo (9) y las mismas 5 líneas de los circuitos por dentro', D['gris'] >= 9 and len(D['dash']) == 5, (D['gris'], len(D['dash'])))
    ok('con tubo: abrazaderas marcadas a lo ancho del tubo y una vuelta marcada con un punto', D['marcas'] >= 8, D['marcas'])
    ok('con tubo: el Ø de cada tubo y qué circuitos lleva («Ø½" · C1+C2»); el de la pared dice a qué altura', D['diam'].count('Ø½" · C1+C2') >= 2 and any('pared 1,2 m' in t for t in D['diam']), D['diam'])
    load(mini(BASE, par={'rv': 1, 'rm': 'c'})); D = dibujo()
    ok('con tubo y sin circuitos juntos: los rótulos no nombran circuitos', D['gris'] >= 3 and not any('+C' in t for t in D['diam']) and len(D['diam']) >= 1, D['diam'])

    # ---------- 10) la Lista: la cuenta exacta ----------
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(300)             # con las barras completas está el botón «Lista»
    load(mini(BASE)); setTr(LINK)
    cuentas = {'cup': 3, 'cur': 4, 'cnb': 6, 'cnt': 2, 'abr': 16, 'tor': 16}          # 2, 3, 5, 1, 14 y 14 ×1,1 hacia arriba
    rows = {k: brow(k) for k in cuentas}
    ok('la Lista trae cuplas, curvas, conectores a caja y a centro de carga, abrazaderas y tornillos, cada uno con su cantidad más el margen',
       all(rows[k] is not None and rows[k]['q'] == '~%d' % v for k, v in cuentas.items()), {k: (r and r['q']) for k, r in rows.items()})
    ok('con los nombres de cada pieza', 'Cupla' in rows['cup']['d'] and 'Curva' in rows['cur']['d'] and 'a caja' in rows['cnb']['d'] and 'centro de carga' in rows['cnt']['d'] and 'Tornillo y taco' in rows['tor']['d'] and 'tornillo' not in rows['abr']['d'].lower(), {k: r['d'] for k, r in rows.items()})
    ok('y el tubo es el del recorrido: 12,3 m + 10 % entre ductos de 2 m = 7', brow('tubo') is not None and brow('tubo')['q'] == '~7' and 'x 2 m' in brow('tubo')['d'], brow('tubo'))
    pg.click('#tabList'); pg.wait_for_timeout(300)
    txt = pg.inner_text('#bom')
    ok('en pantalla: las filas y la nota de los tubos con varios circuitos', 'Cupla (unión) PVC' in txt and 'Tornillo y taco (tarugo)' in txt and 'Hay 2 tubos que llevan varios circuitos juntos' in txt, txt[-600:])
    tn = pg.locator('#bom input[aria-label="Tornillos por abrazadera"]')
    ok('la Lista trae «Tornillos por abrazadera» (1 por defecto)', tn.count() == 1 and tn.input_value() == '1')
    tn.fill('2'); tn.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('2 tornillos por abrazadera: se guarda y la fila de tornillos sube (14 × 2 × 1,1 = 31)', par('tn') == 2 and brow('tor')['q'] == '~31' and brow('abr')['q'] == '~16', (par('tn'), brow('tor'), brow('abr')))
    tn = pg.locator('#bom input[aria-label="Tornillos por abrazadera"]'); tn.fill('0'); tn.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('0 tornillos: la fila desaparece (por ejemplo si las abrazaderas ya traen su tornillo)', par('tn') == 0 and brow('tor') is None, (par('tn'), brow('tor')))
    tn = pg.locator('#bom input[aria-label="Tornillos por abrazadera"]'); tn.fill('9'); tn.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('un valor fuera de rango (9) no se acepta', par('tn') == 0, par('tn'))
    tn = pg.locator('#bom input[aria-label="Tornillos por abrazadera"]'); tn.fill('1'); tn.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('volver a 1 lo deja como de fábrica (no se guarda)', par('tn') is None and brow('tor')['q'] == '~16', (par('tn'), brow('tor')))
    L = api("window.__plano.listaTexto()")
    ok('el texto de la Lista (copiar/WhatsApp) trae las piezas', 'Cupla' in L and 'Tornillo y taco' in L, L[-500:])
    pg.click('#tabPlan'); pg.wait_for_timeout(200)

    # ---------- 11) «Recorrido»: la cuenta por diámetro, los tubos a mano y volver al lugar ----------
    api("window.__plano.openRec()"); pg.wait_for_timeout(300)
    t = dlg()
    ok('«Recorrido» trae el bloque «Tubo ½"» con tubo, cuplas, curvas, conectores, abrazaderas y tornillos', 'Tubo ½"' in t and all(w in t for w in ('Cuplas (uniones)', 'Curvas de 90°', 'Conectores a caja', 'Conectores a tablero', 'Abrazaderas', 'Tornillos y tacos')), t[:900])
    ok('y la regla con la que se cuentan', 'Cómo se cuenta' in t and 'una cupla por cada unión' in t, t)
    ok('y la lista «Tubos hechos a mano y compartidos» con el tubo a «T1», de dónde viene y «Editar»', 'Tubos hechos a mano y compartidos' in t and 'Tubo a «T1»' in t and 'viene de S1' in t and 'por la pared a 1,2 m' in t and has_btn('Editar'), t[-700:])
    ok('el campo «Tornillos por abrazadera» está con los ductos y abrazaderas', pg.locator('#dlg input[aria-label^="Tornillos por abrazadera"]').count() == 1)
    pg.locator('#dlg .rc', has_text='Tubo a «T1»').locator('button', has_text='Editar').click(); pg.wait_for_timeout(250)
    ok('«Editar» abre el tubo de esa caja (con 2 circuitos)', 'Tubo de «T1»' in dlg() and 'Lleva' in dlg(), dlg()[:200])
    clk('Listo')
    ok('«Listo» vuelve a «Recorrido» (no se sale de ahí)', dlg_open() and 'Tubos hechos a mano y compartidos' in dlg(), dlg()[:120])
    zr = pg.locator('#dlg input[aria-label^="Tornillos por abrazadera"]'); zr.fill('3'); zr.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('3 tornillos por abrazadera desde «Recorrido»: se guarda y la ventana sigue abierta', par('tn') == 3 and dlg_open() and brow('tor')['q'] == '~47', (par('tn'), dlg_open(), brow('tor')))
    zr = pg.locator('#dlg input[aria-label^="Tornillos por abrazadera"]'); zr.fill('1'); zr.dispatch_event('change'); pg.wait_for_timeout(250)
    clk('Listo')

    # ---------- 12) calor: muchos circuitos en un tubo avisan, con la regla de la NEC ----------
    load(mini([TAB, LUZ, SW, S(4, 't240', 9, 4), S(5, 't240', 9, 6), S(6, 't240', 9, 8)])); setTr({'s4': {'f': 's3'}, 's5': {'f': 's3'}, 's6': {'f': 's3'}})
    T = tub(); t2 = tubes(T, 's2')[0]
    ok('4 circuitos en un tubo: va el 1" (por los cables juntos), 8 hilos con corriente y factor 0,7', len(t2['ord']) == 4 and t2['dia'] == '1"' and t2['N'] == 8 and near(t2['f'], .7), t2)
    ok('avisa «Van 4 circuitos por el mismo tubo» y que el #10 ya no aguanta la pastilla de 30 A (28 A, NEC 310.15)', any('Van 4 circuitos por el mismo tubo' in a for a in t2['av']) and any('#10 aguanta 28 A y su pastilla es de 30 A (NEC 310.15)' in a for a in t2['av']), t2['av'])
    ok('el aviso llega al plano, a la ventana del tubo y a la Lista', len(T['avisos']) >= 4 and (api("window.__plano.openTubo('s3')") or True) and 'Van 4 circuitos' in dlg() and 'NEC 310.15' in dlg(), (len(T['avisos']), dlg()[-500:]))
    ok('1" = los dos tramos compartidos (6 m) + el tubo del tablero (1,1) y la bajada (1,4) que llevan a los 4; ½" = los 3 tubos propios de las tomas (17,4 m)', near(T['tuboD'].get('1"', 0), 8.5, .05) and near(T['tuboD'].get(M, 0), 17.4, .05), T['tuboD'])
    clk('Listo')
    pg.click('#tabList'); pg.wait_for_timeout(300)
    ok('la Lista separa las piezas por diámetro (cuplas de 1") y avisa «ojo»', brow('cup1') is not None and 'tubo 1"' in brow('cup1')['d'] and 'ojo' in pg.inner_text('#bom'), (brow('cup1'), pg.inner_text('#bom')[-400:]))
    pg.click('#tabPlan'); pg.wait_for_timeout(200)

    # ---------- 13) duplicar una hoja copia también lo hecho a mano ----------
    load(mini(BASE)); setTr(LINK)
    api("window.__plano.addHoja(true)"); pg.wait_for_timeout(500)
    tt = tr(); T = tub()
    ok('la hoja nueva trae sus propios enlaces (con las cajas de la copia, no las de la primera)', tt is not None and len(tt) == 2 and 's4' in tt and all(k != 's4' and v['f'] not in ('s3', 'p') for k, v in tt.items() if k != 's4'), tt)
    ok('y los dos planos suman lo mismo: 24,6 m de tubo, 28 abrazaderas y 4 tubos compartidos sin avisos', near(T['tubo'], 24.6) and T['abr'] == 28 and len(T['tubes']) == 4 and T['avisos'] == [], (T['tubo'], T['abr'], len(T['tubes']), T['avisos']))
    nuevo = [k for k in tt if k != 's4'][0]
    setTr(dict(tt, **{nuevo: {'f': 's3', 'v': 'p'}}))
    ok('un enlace a una caja de otra hoja se avisa (los tubos solo se comparten dentro de una hoja)', any('otra hoja' in a['t'] for a in tub()['avisos']), tub()['avisos'])

    # ---------- 14) cómo se ven las ventanas en el teléfono ----------
    load(mini(BASE)); setTr(LINK); api("window.__plano.openTubo('s3')"); pg.wait_for_timeout(300)
    clk('Meter otro circuito en este tubo…'); tap(9, 4)
    r = api("""(()=>{const b=document.querySelector('#dlg .box[data-tubo]'),w=b.getBoundingClientRect(),bad=[];
      [].forEach.call(b.querySelectorAll('button,input'),x=>{const r=x.getBoundingClientRect();if(r.width&&(r.left<w.left-1||r.right>w.right+1))bad.push([x.textContent||x.getAttribute('aria-label'),r.left|0,r.right|0])});
      return {sw:b.scrollWidth,cw:b.clientWidth,bad:bad,left:w.left|0,right:w.right|0,h:[].map.call(b.querySelectorAll('.rc .bt'),x=>x.getBoundingClientRect().height|0)}})()""")
    ok('«Tubo de esta caja» cabe a lo ancho en el teléfono (390 px), sin desbordar', r['sw'] <= r['cw'] + 1 and not r['bad'] and r['right'] <= 390, r)
    ok('y los botones ▲ ▼ Sacar se pueden tocar (alto de al menos 28 px)', r['h'] and min(r['h']) >= 28, r['h'])
    e.shot('t_tubos_dlg')
    clk('Listo')
    ok('sin errores en la página', not [x for x in e.errs if 'accounts.google' not in x[1] and 'redirector' not in x[1] and 'ERR_' not in x[1] and '403' not in x[1]], e.errs[:4])
    e.close()

print('FALLAS:', len(fails))
for f in fails: print(' -', f)
sys.exit(1 if fails else 0)
