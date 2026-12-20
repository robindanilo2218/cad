import sys, json, re, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def sym(i, t, x, y):
    return {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
PLAN = {"v": 1, "seq": 200, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": [sym(1, 't120', 300, 300), sym(2, 'luz', 420, 300)], "txts": [], "dims": []}

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def Q(): return api("window.__plano.dkq()")
    def D(): return api("window.__plano.dock()")
    def tool(): return api("window.__plano.get().tool")
    def R(sel):
        return api("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,d:c.display,o:+c.opacity}}", sel)
    def click(sel):
        pg.locator(sel).first.click(); pg.wait_for_timeout(250)      # trae a la vista los botones que quedan lejos en la tira
    def qb(i): return '#dockQ .dq[data-q="%s"]' % i
    def strip_btn(t): return '#dockStrip .db[data-tool="%s"]' % t
    def load(): api("t=>window.__plano.load(t)", json.dumps(PLAN)); pg.wait_for_timeout(250)
    def sc(i): return api("id=>window.__plano.dkqScore(id)", i)
    def dyn(): return Q()['rank'][:3]            # el orden por peso (lo último que usaste va aparte, siempre de segundo)
    def view(cx, cy, k): api("([a,b,c])=>window.__plano.setView(a,b,c)", [cx, cy, k]); pg.wait_for_timeout(200)

    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(400)
    load(); view(360, 300, 1.2)

    # ---------- de partida: la flecha y lo más importante ----------
    q = Q()
    ok('la barra mínima lleva atajos a la derecha del engranaje y la flecha es la primera', q['on'] and q['ids'][0] == 'select' and len(q['ids']) >= 2, q['ids'])
    ok('de partida mandan las importancias: toma, luz e interruptor, en ese orden (a 390 px caben cuatro con la flecha)', q['ids'] == ['select', 't120', 'luz', 'sw'], q['ids'])
    g, a, t1 = R('#dock .dc[data-cat=eng]'), R(qb('select')), R(qb('t120'))
    ok('los atajos están a la derecha del engranaje, la flecha pegada a él y los demás en fila', a['l'] >= g['r'] - .5 and t1['l'] >= a['r'] - .5 and abs(a['t'] - t1['t']) < 1, (g, a, t1))
    dk, wr = R('#dock'), R('#dockWrap')
    ok('la píldora no se sale de su lugar ni de la pantalla', dk['r'] <= wr['r'] + .5 and dk['r'] <= 390 and api("(()=>{const d=document.getElementById('dock');return d.scrollWidth<=d.clientWidth+.5})()"), (dk, wr))
    ok('hay un separador entre el engranaje y los atajos', q['sep'] is True and api("document.querySelectorAll('#dock .dsep').length") == 2)
    ok('las cinco categorías y el engranaje siguen igual (los atajos no son categorías)', api("[].map.call(document.querySelectorAll('#dock .dc'),b=>b.dataset.cat).join()") == 'ele,civ,plo,mue,dib,eng')
    ok('en Mover la flecha está marcada y ningún otro atajo', q['act'] == ['select'], q['act'])
    ok('cada atajo es solo el dibujo (sin letrero) pero dice su nombre al tocar y al leerlo', api("[].every.call(document.querySelectorAll('#dockQ .dq'),b=>!b.querySelector('span')&&b.getAttribute('aria-label')&&b.title)"))
    ok('los atajos miden unos 33-34 px de ancho y 42 de alto (se pueden tocar con el pulgar)', 31 <= t1['w'] <= 36 and t1['h'] >= 40, t1)

    # ---------- usarlos ----------
    n0 = len(e.S()['syms'])
    click(qb('t120'))
    q = Q()
    ok('tocar el atajo de la toma arma la herramienta y su fondo se marca (la flecha se desmarca)', tool() == 't120' and q['act'] == ['t120'], (tool(), q['act']))
    e.tap(330, 380)
    ok('con la toma en uso, tocar el plano pone un símbolo', len(e.S()['syms']) == n0 + 1, (n0, len(e.S()['syms'])))
    click(qb('select'))
    ok('tocar la flecha suelta la herramienta y vuelve a Mover', tool() == 'select' and Q()['act'] == ['select'], (tool(), Q()['act']))
    click(qb('luz')); click(qb('luz'))
    ok('tocar otra vez el atajo de lo que ya está en uso lo suelta', tool() == 'select', tool())
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(350)
    click(qb('sw'))
    ok('con la píldora opaca, tocar un atajo arma la herramienta y la deja fuerte (nivel 1)', tool() == 'sw' and D()['lv'] == 1 and R('#dock')['o'] > .95, (tool(), D(), R('#dock')['o']))
    click(qb('select'))
    api("window.__plano.dockLevel(2,'civ')"); pg.wait_for_timeout(200)
    ok('con una tira abierta los atajos siguen a la vista y se pueden usar sin cerrarla', D()['lv'] == 2 and R(qb('t120'))['d'] != 'none')
    click(qb('t120'))
    ok('y la tira se queda abierta', tool() == 't120' and D()['lv'] == 2, (tool(), D()))
    click(qb('select')); api("window.__plano.dockLevel(0)")

    # ---------- el uso mueve el orden, pero no por un toque ----------
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(200)
    ok('«Borrar lo aprendido» deja el orden de partida', dyn() == ['t120', 'luz', 'sw'] and Q()['u'] == {}, Q()['ids'])
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(200)
    def arma_y_suelta(t):
        click(strip_btn(t)); click(strip_btn(t))      # arma (suma) y vuelve a tocar para soltar (no suma)
    arma_y_suelta('o:cama')
    u = Q()['u']
    ok('elegir un mueble de la tira suma 1.25 al botón (la tira obliga a buscarlo) y soltarlo no suma', abs(u['o:cama'][0] - 1.25) < .01 and tool() == 'select', (u, tool()))
    ok('con un solo uso la cama ya queda de segundo (es lo último que usaste) aunque pese poco; en el orden por peso todavía no entra', Q()['ids'][:2] == ['select', 'o:cama'] and 'o:cama' not in Q()['rank'], (Q()['ids'], Q()['rank']))
    arma_y_suelta('o:cama'); arma_y_suelta('o:cama')
    ok('con tres usos la cama llega al primer lugar de los atajos, detrás de la flecha', Q()['ids'][:2] == ['select', 'o:cama'] and 'sw' not in Q()['ids'], Q()['ids'])
    ok('y su atajo trae el dibujo del mueble (no un letrero)', api("(()=>{const b=document.querySelector('#dockQ .dq[data-q=\"o:cama\"]');return !!b&&!!b.querySelector('svg')&&!b.querySelector('span')})()"))
    click(qb('o:cama'))
    ok('tocar ese atajo arma «cama» y queda marcado', tool() == 'o:cama' and Q()['act'] == ['o:cama'], (tool(), Q()['act']))
    click(qb('select'))
    ok('lo usado queda guardado en este aparato (localStorage) con su fecha', api("(()=>{const o=JSON.parse(localStorage.getItem('plano-editor-v1-atajos')||'{}');return !!o.u&&o.u['o:cama']&&o.u['o:cama'][1]>1e12&&Array.isArray(o.o)&&o.o[0]==='o:cama'&&o.l==='o:cama'})()"))

    # ---------- estabilidad: un toque de más no baraja ----------
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(200)
    api("window.__plano.dkqUse('luz',1)")
    ok('un uso de luz (1.9 + 1 = 2.9) no la pasa a la toma (2.0): hace falta ganarle por un punto, así que el orden no cambia', dyn()[:2] == ['t120', 'luz'], (dyn(), sc('luz'), sc('t120')))
    api("window.__plano.dkqUse('luz',1)")
    ok('dos usos (3.9) sí la suben por delante de la toma con claridad', dyn()[:2] == ['luz', 't120'], (dyn(), sc('luz'), sc('t120')))
    api("window.__plano.dkqUse('t120',1)")
    ok('un uso de la toma (3.0) no la devuelve al primer lugar (hace falta ganarle por un punto)', dyn()[:2] == ['luz', 't120'], (dyn(), sc('luz'), sc('t120')))

    # ---------- lo último que usaste va siempre de segundo ----------
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(200)
    ok('sin haber usado nada no hay «último»: la flecha y el orden de partida', Q()['last'] == '' and Q()['ids'] == ['select', 't120', 'luz', 'sw'], (Q()['last'], Q()['ids']))
    click(qb('sw'))
    q = Q()
    ok('tocar un atajo lo pasa al segundo lugar y los demás siguen por peso (toma, luz)', q['ids'] == ['select', 'sw', 't120', 'luz'] and q['last'] == 'sw', q['ids'])
    ok('el segundo lleva la marca de «lo último que usaste» en su nombre (y solo él)', api("[...document.querySelectorAll('#dockQ .dq[data-last]')].map(b=>b.dataset.q).join()") == 'sw' and 'lo último que usaste' in api("document.querySelector('#dockQ .dq[data-q=sw]').getAttribute('aria-label')"))
    click(qb('select'))
    ok('soltar la herramienta con la flecha no cambia lo último que usaste', Q()['last'] == 'sw' and Q()['ids'][1] == 'sw', Q()['ids'])
    click(qb('luz'))
    q = Q()
    ok('tocar otro lo pasa al segundo y el anterior vuelve a su lugar por peso', q['ids'] == ['select', 'luz', 't120', 'sw'] and q['last'] == 'luz', q['ids'])
    ok('nadie se repite en los atajos', len(set(q['ids'])) == len(q['ids']), q['ids'])
    click(qb('select'))
    ok('lo último que usaste no mueve el orden por peso (toma, luz, interruptor)', dyn() == ['t120', 'luz', 'sw'], dyn())
    now_ms = int(time.time() * 1000)
    api("([a,b,c])=>window.__plano.dkqSeed(a,b,c)", [{'wall': [6, now_ms], 't120': [3, now_ms], 'luz': [2, now_ms]}, [], 'sw']); pg.wait_for_timeout(250)
    ok('si lo último que usaste pesa poco (interruptor) va de segundo y lo demás sigue por peso (pared, toma)', Q()['ids'] == ['select', 'sw', 'wall', 't120'] and Q()['rank'][:3] == ['wall', 't120', 'luz'], (Q()['ids'], Q()['rank']))
    api("([a,b,c])=>window.__plano.dkqSeed(a,b,c)", [{'wall': [6, now_ms], 't120': [3, now_ms], 'luz': [2, now_ms]}, [], 'wall']); pg.wait_for_timeout(250)
    ok('si lo último que usaste ya es el de más peso, no sale dos veces y los demás siguen por peso', Q()['ids'] == ['select', 'wall', 't120', 'luz'], Q()['ids'])
    api("([a,b,c])=>window.__plano.dkqSeed(a,b,c)", [{}, [], 'zzz:no-existe']); pg.wait_for_timeout(250)
    ok('si lo último que usaste ya no existe, se ignora y queda el orden por peso', Q()['ids'] == ['select', 't120', 'luz', 'sw'], Q()['ids'])
    api("localStorage.setItem('plano-editor-v1-atajos', JSON.stringify({u:{}, o:[], l:'<img src=x onerror=alert(1)>'}))"); api("window.__plano.dkqLoad()"); pg.wait_for_timeout(250)
    ok('un «último» raro guardado en el aparato no se dibuja ni rompe nada', Q()['ids'] == ['select', 't120', 'luz', 'sw'] and api("!document.querySelector('#dockQ img')"), Q()['ids'])
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(200)
    # un símbolo que no sale en ninguna tira (solo en «Más símbolos») también queda de segundo, con su dibujo
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(200)
    reg = Q()['reg']
    click(strip_btn('mas')); pg.wait_for_timeout(250)
    raro = api("(r)=>{const b=[...document.querySelectorAll('#dlg .pb[data-sym]')].find(x=>r.indexOf(x.dataset.sym)<0);return b?b.dataset.sym:null}", reg)
    ok('hay símbolos que solo salen en «Más símbolos» (no están en ninguna tira)', raro is not None, reg)
    if raro:
        pg.click('#dlg .pb[data-sym="%s"]' % raro); pg.wait_for_timeout(300)
        q = Q()
        ok('al elegir uno queda de segundo, con su dibujo, aunque no esté en las tiras (%s)' % raro, tool() == raro and q['ids'][:2] == ['select', raro] and api("(id)=>{const b=document.querySelector('#dockQ .dq[data-q=\"'+id+'\"]');return !!b&&!!b.querySelector('svg')&&!b.querySelector('span')}", raro), (tool(), q['ids']))
        click(qb('select'))
        click(qb(raro))
        ok('y tocar su atajo arma esa herramienta', tool() == raro, tool())
        click(qb('select'))
    api("window.__plano.dockLevel(0)")
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(200)

    # ---------- el olvido ----------
    day = 864e5
    api("([a,b])=>window.__plano.dkqSeed(a,b)", [{'wall': [10, int(time.time() * 1000)]}, []]); pg.wait_for_timeout(200)
    fresh = sc('wall')
    ok('10 usos de hoy pesan 10 más su importancia (1.6)', abs(fresh - 11.6) < .05, fresh)
    api("([a,b])=>window.__plano.dkqSeed(a,b)", [{'wall': [10, int(time.time() * 1000 - 14 * day)]}, []]); pg.wait_for_timeout(200)
    ok('10 usos de hace 14 días pesan la mitad (5 + 1.6)', abs(sc('wall') - 6.6) < .05, sc('wall'))
    api("([a,b])=>window.__plano.dkqSeed(a,b)", [{'wall': [10, int(time.time() * 1000 - 100 * day)]}, []]); pg.wait_for_timeout(200)
    ok('10 usos de hace 100 días ya casi no pesan (menos de 1 punto sobre su importancia)', sc('wall') - 1.6 < 1, sc('wall'))
    api("([a,b])=>window.__plano.dkqSeed(a,b)", [{'wall': [10, int(time.time() * 1000)], 'dim': [2, int(time.time() * 1000)]}, []]); pg.wait_for_timeout(200)
    ok('lo más usado hoy queda de primero y le sigue lo de partida (pared, luego toma)', dyn()[:3] == ['wall', 'dim', 't120'] or dyn()[:2] == ['wall', 't120'], dyn())
    api("([a,b])=>window.__plano.dkqSeed(a,b)", [{'wall': [10, int(time.time() * 1000 - 100 * day)]}, []]); pg.wait_for_timeout(200)
    ok('y lo que se usó hace mucho vuelve a ceder su lugar al orden de partida', dyn()[:3] == ['t120', 'luz', 'sw'], dyn())

    # ---------- guardado: sobrevive a cerrar y abrir ----------
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(150)
    api("window.__plano.dkqUse('wall',1.25)"); api("window.__plano.dkqUse('wall',1.25)"); api("window.__plano.dkqUse('wall',1.25)")
    before = Q()['ids']
    ok('tres usos de pared la ponen de primera entre los atajos', before[:2] == ['select', 'wall'], before)
    pg.reload(); pg.wait_for_timeout(1500)
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(500)
    ok('al volver a abrir la página el orden es el mismo y lo último que usaste sigue de segundo (se guardó)', Q()['ids'] == before and 'wall' in Q()['u'] and Q()['last'] == 'wall', (Q()['ids'], before, Q()['last']))
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(150)

    # ---------- de dónde viene el uso ----------
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(200)
    click(strip_btn('mas')); pg.wait_for_timeout(250)
    ok('«Más» abre la ventana de símbolos y no cuenta como uso', api("!document.getElementById('dlg').hidden") and 'mas' not in Q()['u'], Q()['u'])
    pg.click('#dlg .pb[data-sym="ac"]'); pg.wait_for_timeout(300)
    u = Q()['u']
    ok('elegir un símbolo en la ventana de «Más símbolos» suma doble (2 puntos: costó encontrarlo)', tool() == 'ac' and abs(u['ac'][0] - 2) < .01, (tool(), u))
    click(qb('select')); api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(200)
    click(strip_btn('t240')); click(strip_btn('t240'))
    ok('elegirlo de la tira suma 1.25', abs(Q()['u']['t240'][0] - 1.25) < .01, Q()['u'])
    api("window.__plano.selMulti(['sym:s1'])"); pg.wait_for_timeout(250)
    ok('lo que el programa arma solo (por ejemplo varios elegidos) no cuenta como uso', 'multi' not in Q()['u'], Q()['u'])
    api("window.__plano.dockLevel(0)")
    click(qb('select'))

    # ---------- acciones como atajos ----------
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(150)
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    for _ in range(3):
        click('#dockStrip .db >> text=Cuadrícula'); api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(120)
    ok('un botón de acción (Cuadrícula) también suma y llega a los atajos', 'a:Cuadrícula' in Q()['ids'][:2] and abs(Q()['u']['a:Cuadrícula'][0] - 3.75) < .01, (Q()['ids'], Q()['u']))
    g0 = api("document.getElementById('zGrid').classList.contains('on')")
    click(qb('a:Cuadrícula'))
    g1 = api("document.getElementById('zGrid').classList.contains('on')")
    ok('tocar su atajo la prende o apaga, y su fondo sigue el estado (como el botón de la tira)', g1 != g0 and (('a:Cuadrícula' in Q()['act']) == g1), (g0, g1, Q()['act']))
    click(qb('a:Cuadrícula'))
    ok('y tocarlo otra vez la deja como estaba', api("document.getElementById('zGrid').classList.contains('on')") == g0 and ('a:Cuadrícula' in Q()['act']) == g0)
    ok('no se ofrecen como atajo el zoom (se pellizca), «Más», la ayuda, instalar ni Hojas (ya está arriba)', not any(k in api("Object.keys(window.__plano.dkq().sc)") for k in ['mas', 'a:Acercar', 'a:Alejar', 'a:Cómo se usa', 'a:Instalar', 'a:Hojas']))
    api("window.__plano.dockLevel(0)")

    # ---------- Ajustes: con atajos, sin atajos y borrar lo aprendido ----------
    api("window.__plano.dkqReset()"); pg.wait_for_timeout(150)
    api("window.__plano.dkqUse('wall',2.5)"); api("window.__plano.dkqUse('wall',2.5)")
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    click('#dockStrip .db >> text=Ajustes'); pg.wait_for_timeout(300)
    fila = lambda: api("""(()=>{const r=[...document.querySelectorAll('#dlg .ajr')].find(x=>x.querySelector('.sec')&&x.querySelector('.sec').textContent==='Atajos junto al engranaje (en este aparato)');
      return r?[...r.querySelectorAll('button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')):null})()""")
    ok('Ajustes trae «Atajos junto al engranaje» con tres botones a la vista: Con atajos (marcado), Sin atajos y Borrar lo aprendido', fila() == ['Con atajos*', 'Sin atajos', 'Borrar lo aprendido'], fila())
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Atajos junto al engranaje')).locator('button', has_text='Sin atajos').click(); pg.wait_for_timeout(350)
    q = Q(); dk0 = R('#dock')
    ok('«Sin atajos» quita la flecha y los atajos y la píldora queda como antes (solo categorías y engranaje)', q['on'] is False and q['ids'] == [] and q['sep'] is False and R('#dockQ')['d'] == 'none' and dk0['w'] < 270, (q, dk0))
    ok('y la elección se guarda', api("JSON.parse(localStorage.getItem('plano-editor-v1-pantalla')).q") == 0 and fila() == ['Con atajos', 'Sin atajos*', 'Borrar lo aprendido'], fila())
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Atajos junto al engranaje')).locator('button', has_text='Con atajos').click(); pg.wait_for_timeout(350)
    ok('«Con atajos» los trae de vuelta, con lo aprendido: lo último que usaste (Ajustes) de segundo y la pared por peso', Q()['on'] and Q()['ids'][:3] == ['select', 'a:Ajustes', 'wall'], Q()['ids'])
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Atajos junto al engranaje')).locator('button', has_text='Borrar lo aprendido').click(); pg.wait_for_timeout(350)
    ok('«Borrar lo aprendido» olvida el uso y lo último que usaste y vuelve el orden de partida (y avisa)', Q()['u'] == {} and Q()['last'] == '' and dyn()[:3] == ['t120', 'luz', 'sw'] and 'orden de siempre' in api("document.getElementById('toast').textContent"), (Q()['ids'], api("document.getElementById('toast').textContent")))
    pg.keyboard.press('Escape'); api("document.getElementById('dlg').hidden=true")

    # ---------- las otras barras ----------
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(400)
    ok('con la pantalla «Completa» no hay barra mínima ni atajos (solo las barras de siempre)', Q()['ids'] == [] and R('#dockWrap')['d'] == 'none')
    pg.click('#tools [data-tool="wall"]'); pg.wait_for_timeout(200); pg.click('#tools [data-tool="select"]'); pg.wait_for_timeout(100)
    ok('pero lo que tocas en las barras de siempre sí suma (1 punto)', abs(Q()['u'].get('wall', [0])[0] - 1) < .01, Q()['u'])
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(400)
    ok('y al volver a la barra mínima los atajos están otra vez', Q()['ids'][0] == 'select' and len(Q()['ids']) >= 2, Q()['ids'])

    ok('no hubo errores de consola', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.shot('atajos_390')
    e.close()

    # ---------- cuántos caben según el ancho (sin salirse nunca) ----------
    caps = []
    for W in (320, 360, 375, 390, 412, 430, 768):
        e2 = Ed(p, mobile=True, w=W, h=800).open(700)
        pg2 = e2.pg
        pg2.evaluate("window.__plano.dockSet(true)"); pg2.wait_for_timeout(400)
        r = pg2.evaluate("""()=>{const d=document.getElementById('dock'),w=document.getElementById('dockWrap'),k=window.__plano.dkq(),a=document.querySelector('#dockQ .dq');
          return {W:innerWidth,r:d.getBoundingClientRect().right,wr:w.getBoundingClientRect().right,fit:d.scrollWidth<=d.clientWidth+.5,cap:k.ids.length,first:k.ids[0],ar:a?a.getBoundingClientRect().width:0}}""")
        caps.append((W, r['cap']))
        ok('a %d px: la píldora cabe (sin desbordarse), la flecha va primera y hay lugar para %d' % (W, r['cap']), r['fit'] and r['r'] <= r['wr'] + .5 and r['first'] == 'select' and r['cap'] >= 1 and r['ar'] >= 31, r)
        e2.close()
    ok('mientras más ancho el teléfono, más atajos caben (sin quitarse nunca): %s' % caps, all(caps[i][1] <= caps[i + 1][1] for i in range(len(caps) - 1)) and caps[0][1] >= 1 and caps[3][1] >= 4 and caps[-1][1] >= 5, caps)

print('== t_atajos  FAIL=%d' % len(fails))
