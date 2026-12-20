import sys, json, re, os, math, copy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.02): return a is not None and abs(a - b) <= t

def sym(i, t, x, y, **k):
    d = {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
    d.update(k); return d

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(st): api("t=>window.__plano.load(t)", json.dumps(st)); pg.wait_for_timeout(250)
    def K(i): return api("id=>window.__plano.symK(id)", i)
    def view(cx, cy, k): api("([a,b,c])=>window.__plano.setView(a,b,c)", [cx, cy, k]); pg.wait_for_timeout(120)
    def wr(i): return api("id=>{const g=document.querySelector('#gDyn [data-sy=\"'+id+'\"]');return g?{t:g.getAttribute('transform'),n:g.querySelectorAll('*').length}:null}", i)
    def mat(t):
        m = re.match(r'matrix\(([-\d.]+),0,0,([-\d.]+),([-\d.]+),([-\d.]+)\)', t or '')
        return tuple(float(x) for x in m.groups()) if m else None
    base = e.S()
    def plan(**par):
        st = copy.deepcopy(base)
        st['syms'] = [sym(1, 't120', 200, 300), sym(2, 't120', 260, 300), sym(3, 'sw', 200, 360), sym(4, 'luz', 300, 360, r=13),
                      sym(5, 'tab', 400, 300), sym(6, 't240', 500, 300), sym(7, 'mot3', 560, 360)]
        st.setdefault('par', {}).update(par)
        return st
    sel = lambda i: api("id=>window.__plano.selOne('sym:'+id)", i)

    # ---------- 1) lo de siempre: tamaño normal y toque como antes de grande
    load(plan()); view(250, 330, 1)
    k1 = K('s1')
    ok('sin cambiar nada, el símbolo es normal (100 %, caja de siempre)', k1['kn'] == 1 and k1['kd'] == 1 and k1['half'] == 11 and k1['box'] == [-11, -11, 11, 11] and not k1['own'], k1)
    ok('las pruebas de siempre corren con «crecen con el plano»', api("window.__plano.sfOn()") is False)

    # ---------- 2) la fila «Tamaño» de la barra: todos (lo normal), por tipo y de uno solo
    sel('s1'); pg.wait_for_timeout(150)
    BT = '#insp button.szb'
    ok('la barra del símbolo trae el ícono de tamaño y la fila cerrada (no le quita lugar al plano)', pg.locator('#insp .tsz').count() == 0 and pg.locator(BT).count() == 1 and pg.locator(BT + ' svg').count() == 1)
    pg.locator(BT).click(); pg.wait_for_timeout(150)
    ok('al tocarlo se abre la fila y el ícono queda marcado', pg.locator('#insp .tsz').count() == 1 and pg.locator(BT + '.on').count() == 1)
    ok('la fila trae 100 % y «Todos» marcado (es lo normal)', '100 %' in pg.inner_text('#insp .tsz') and pg.locator('#insp .tsz button.on', has_text='Todos').count() == 1, pg.inner_text('#insp .tsz') if pg.locator('#insp .tsz').count() else None)
    cabe = api("(()=>{const r=document.querySelector('#insp .tsz'),b=r.getBoundingClientRect();return{sw:r.scrollWidth,cw:r.clientWidth,l:b.left,r:b.right,w:innerWidth,h:b.height}})()")
    ok('la fila cabe en la tarjeta del celular, en un solo renglón y sin salirse de la pantalla', cabe['sw'] <= cabe['cw'] + 1 and cabe['l'] >= 0 and cabe['r'] <= cabe['w'] and cabe['h'] < 50, cabe)
    menos = lambda: pg.locator('#insp .tsz button', has_text='−').first.click()
    mas = lambda: pg.locator('#insp .tsz button', has_text='+').first.click()
    menos(); pg.wait_for_timeout(150)
    S = e.S(); kns = [K('s%d' % i)['kn'] for i in range(1, 8)]
    ok('«−» en «Todos» baja todos los símbolos del plano al 90 % y se guarda con el plano', S['par'].get('ss') == .9 and all(near(v, .9, .001) for v in kns) and 'ty' not in S['par'], (S['par'], kns))
    ok('el valor de la fila sigue a «Todos» (90 %)', '90 %' in pg.inner_text('#insp .tsz'), pg.inner_text('#insp .tsz'))
    menos(); menos(); pg.wait_for_timeout(100)
    ok('baja de paso en paso para todos: 80 %, 70 %', e.S()['par'].get('ss') == .7 and near(K('s4')['kn'], .7, .001) and near(K('s7')['kn'], .7, .001), (e.S()['par'], K('s4')['kn']))
    mas(); mas(); mas(); pg.wait_for_timeout(100)
    ok('de vuelta al 100 % no queda nada guardado', 'ss' not in e.S()['par'] and near(K('s1')['kn'], 1, .001), e.S()['par'])
    # por tipo
    pg.locator('#insp .tsz button', has_text='Tipo').click(); pg.wait_for_timeout(150)
    menos(); pg.wait_for_timeout(150)
    S = e.S()
    ok('«−» en «Tipo» baja todos los tomas al 90 % y se guarda en el plano', S['par'].get('ty') == {'t120': 0.9} and near(K('s1')['ty'], .9) and near(K('s2')['ty'], .9), S['par'].get('ty'))
    ok('los otros tipos no cambian', K('s3')['ty'] == 1 and K('s4')['ty'] == 1 and 'ss' not in S['par'])
    ok('la caja del símbolo y su toque se achican (9 → 90 %)', near(K('s1')['half'], 9.9, .01) and K('s1')['box'][0] == -9.9, K('s1'))
    menos(); menos(); pg.wait_for_timeout(100)
    ok('baja de paso en paso: 80 %, 70 %', near(K('s2')['ty'], .7) and '70 %' in pg.inner_text('#insp .tsz'), pg.inner_text('#insp .tsz'))
    pg.locator('#insp .tsz button', has_text='Este').click(); pg.wait_for_timeout(120)
    menos(); pg.wait_for_timeout(150)
    S = e.S(); s1 = [s for s in S['syms'] if s['id'] == 's1'][0]
    ok('«Este» baja solo ese símbolo (60 %); el otro toma sigue en 70 %', near(s1.get('ts'), .6) and near(K('s2')['ty'], .7) and K('s1')['own'] and not K('s2')['own'], (s1.get('ts'), K('s2')))
    pg.locator('#insp .tsz button', has_text='Tipo').click(); pg.wait_for_timeout(150)
    S = e.S(); s1 = [s for s in S['syms'] if s['id'] == 's1'][0]
    ok('«Tipo» le quita el tamaño propio: vuelve a seguir a su tipo', 'ts' not in s1 and near(K('s1')['ty'], .7) and not K('s1')['own'], s1)
    pg.locator('#insp .tsz button', has_text='Este').click(); pg.wait_for_timeout(100)
    mas(); pg.wait_for_timeout(120)
    S = e.S(); s1 = [s for s in S['syms'] if s['id'] == 's1'][0]
    ok('en «Este», subir hasta el tamaño de su tipo no deja tamaño propio de más (80 %, no es el del tipo)', near(s1.get('ts'), .8), s1.get('ts'))
    pg.locator('#insp .tsz button', has_text='Tipo').click(); pg.wait_for_timeout(100)
    # de vuelta al 100 % de su tipo: ya no queda nada guardado
    for _ in range(3): mas(); pg.wait_for_timeout(100)
    S = e.S()
    ok('al volver el tipo a 100 % no queda nada guardado de él', 'ty' not in S['par'], S['par'].get('ty'))
    # dos veces seguidas en otra selección
    api("window.__plano.selOne('sym:s3')"); pg.wait_for_timeout(100)
    ok('el escoger «Tipo» o «Este» se queda para los demás símbolos', pg.locator('#insp .tsz button.on', has_text='Tipo').count() == 1)
    pg.locator('#insp .tsz button', has_text='Todos').click(); pg.wait_for_timeout(100)

    # ---------- 3) varios símbolos elegidos
    st = plan(); st['syms'][0]['ts'] = .6; st['syms'][2]['ts'] = .9; load(st)
    api("window.__plano.selMulti(['sym:s1','sym:s3'])"); pg.wait_for_timeout(150)
    ok('con varios elegidos sale la fila Tamaño con «Todos» marcado y el 100 % del plano', pg.locator('#insp .tsz').count() == 1 and '100 %' in pg.inner_text('#insp .tsz') and pg.locator('#insp .tsz button.on', has_text='Todos').count() == 1, pg.inner_text('#insp .tsz') if pg.locator('#insp .tsz').count() else None)
    pg.locator('#insp .tsz button', has_text='−').first.click(); pg.wait_for_timeout(150)
    S = e.S(); a = {s['id']: s for s in S['syms']}
    ok('«Todos» baja todo el plano (90 %); el que tiene tamaño propio lo conserva (se ve al 90 % de su 60 %)', S['par'].get('ss') == .9 and near(a['s1'].get('ts'), .6) and near(a['s3'].get('ts'), .9) and near(K('s2')['kn'], .9, .001) and near(K('s1')['kn'], .54, .001), (S['par'].get('ss'), a['s1'].get('ts'), K('s1')['kn'], K('s2')['kn']))
    pg.locator('#insp .tsz button', has_text='+').first.click(); pg.wait_for_timeout(150)
    ok('«+» lo vuelve a 100 % y no queda nada guardado', 'ss' not in e.S()['par'])
    pg.locator('#insp .tsz button', has_text='Elegidos').click(); pg.wait_for_timeout(120)
    ok('«Elegidos» muestra — (cada uno tiene el suyo)', '—' in pg.inner_text('#insp .tsz') and pg.locator('#insp .tsz button.on', has_text='Elegidos').count() == 1, pg.inner_text('#insp .tsz'))
    pg.locator('#insp .tsz button', has_text='−').first.click(); pg.wait_for_timeout(150)
    S = e.S(); a = {s['id']: s for s in S['syms']}
    ok('cada uno baja un paso desde el suyo (60 → 50 %, 90 → 80 %)', near(a['s1'].get('ts'), .5) and near(a['s3'].get('ts'), .8) and 'ss' not in S['par'], (a['s1'].get('ts'), a['s3'].get('ts')))
    pg.locator('#insp .tsz button', has_text='+').first.click(); pg.wait_for_timeout(150)
    a = {s['id']: s for s in e.S()['syms']}
    ok('y suben un paso (60 y 90 %)', near(a['s1'].get('ts'), .6) and near(a['s3'].get('ts'), .9), (a['s1'].get('ts'), a['s3'].get('ts')))
    pg.locator('#insp .tsz button', has_text='Todos').click(); pg.wait_for_timeout(100)
    api("window.__plano.selOne('sym:s2')")

    # ---------- 4) Ajustes: todo el plano y tamaño fijo
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(200)
    fila = lambda l: api("""(l)=>{const r=[...document.querySelectorAll('#dlg .ajr')].find(x=>x.querySelector('.sec')&&x.querySelector('.sec').textContent===l);
      return r?[...r.querySelectorAll('button')].map(b=>[b.textContent,b.classList.contains('on')]):null}""", l)
    f1 = fila('Tamaño de todos los símbolos (se guarda con el plano)')
    ok('Ajustes trae el tamaño de todos los símbolos (100 % marcado)', f1 and ['100 %', True] in f1 and ['70 %', False] in f1, f1)
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Tamaño de todos')).locator('button', has_text=re.compile('^70 %$')).click(); pg.wait_for_timeout(250)
    S = e.S()
    ok('al 70 % se guarda en el plano y todos los símbolos lo siguen', S['par'].get('ss') == .7 and near(K('s4')['kn'], .7) and near(K('s3')['kn'], .63, .01), (S['par'].get('ss'), K('s4'), K('s3')))
    f2 = fila('Símbolos al acercar o alejar (en este aparato)')
    ok('Ajustes trae «Tamaño fijo» y «Crecen con el plano» (esta última marcada)', f2 and f2[0][0] == 'Tamaño fijo' and f2[1] == ['Crecen con el plano', True], f2)
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Símbolos al acercar')).locator('button', has_text='Tamaño fijo').click(); pg.wait_for_timeout(250)
    ok('«Tamaño fijo» se prende', api("window.__plano.sfOn()") is True)
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Tamaño de todos')).locator('button', has_text=re.compile('^100 %$')).click(); pg.wait_for_timeout(250)
    ok('al volver a 100 % se quita del plano', 'ss' not in e.S()['par'], e.S()['par'].get('ss'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    if pg.locator('#dlg').is_visible(): api("document.getElementById('dlg').hidden=true")

    # ---------- 5) tamaño fijo: igual en pantalla al acercar o alejar, y sin moverse de su punto
    load(plan()); api("window.__plano.sfSet(true)"); view(250, 330, 1)
    api("document.querySelector('#gDyn [data-sy=\"s1\"]').__marca=1")
    t1 = wr('s1'); m1 = mat(t1['t'])
    view(250, 330, 3)
    ok('al acercar no se vuelve a dibujar todo: es el mismo grupo, solo cambia su escala', api("!!document.querySelector('#gDyn [data-sy=\"s1\"]').__marca"))
    t3 = wr('s1'); m3 = mat(t3['t'])
    ok('en pantalla mide lo mismo a zoom 1 y a zoom 3 (85 % de su tamaño)', m1 and m3 and near(m1[0] * 1, .85, .01) and near(m3[0] * 3, .85, .01), (m1, m3))
    ok('el símbolo no se mueve de su punto: la escala deja su centro (200, 300) en su lugar', near(m1[0] * 200 + m1[2], 200, .1) and near(m3[0] * 200 + m3[2], 200, .1) and near(m3[0] * 300 + m3[3], 300, .1), (m1, m3))
    ok('su caja de toque en pantalla también es la misma (11 × 0.85 px de cada lado)', near(K('s1')['half'] * 3, 11 * .85, .05), K('s1'))
    view(250, 330, 8)
    m8 = mat(wr('s1')['t'])
    ok('con mucho zoom sigue igual', near(m8[0] * 8, .85, .01), m8)
    enp = []
    for kz in (.5, .7, 1, 2, 5):
        view(250, 330, kz); mz = mat(wr('s1')['t']); enp.append((kz, round(mz[0] * kz, 3) if mz else None))
    ok('con cualquier zoom (.5, .7, 1, 2, 5) miden en pantalla exactamente lo mismo: el 85 % de su tamaño normal', all(v is not None and near(v, .85, .005) for _, v in enp), enp)

    # ---------- 6) zoom lejos
    far = plan(); far['pw'] = 3700; far['ph'] = 3000
    load(far); api("window.__plano.sfSet(true)"); view(250, 330, .5); pg.wait_for_timeout(120)
    view(250, 330, .01); pg.wait_for_timeout(300)
    kk = e.st()['view']['k']
    ok('con papel grande se puede alejar mucho (zoom %.2f)' % kk, kk < .12, kk)
    k6 = K('s1'); m6 = mat(wr('s1')['t'])
    ok('«Tamaño fijo»: muy lejos (%.2f) el símbolo mide lo mismo que de cerca (.85), no es marca y sigue en su punto' % kk,
       not k6['mark'] and m6 and near(m6[0] * kk, .85, .005) and near(m6[0] * 200 + m6[2], 200, .1) and near(m6[0] * 300 + m6[3], 300, .1), (kk, k6['mark'], m6))
    sin = [(t, K('s%d' % i)['mark']) for t, i in (('sw', 3), ('luz', 4), ('tab', 5), ('mot3', 7))]
    ok('ningún tipo se vuelve marca', not any(m for _, m in sin), sin)
    ok('su toque tampoco se hace chiquito (al menos 18 px de pantalla)', K('s1')['hit'] * kk >= 17.9, K('s1'))
    # «Crecen con el plano»: como en el papel, muy lejos queda la marca simple en su punto
    api("window.__plano.sfSet(false)"); view(250, 330, .5); view(250, 330, .01); pg.wait_for_timeout(300)
    k6 = K('s1'); w6 = wr('s1')
    ok('«Crecen con el plano»: muy lejos (%.2f) el símbolo queda como marca en su punto' % kk, k6['mark'] and w6['t'].startswith('translate(200,300) scale('), (kk, k6['mark'], w6))
    ok('la marca es un dibujo simple (pocas líneas)', w6['n'] <= 3, w6['n'])
    view(250, 330, 1); pg.wait_for_timeout(300)
    w7 = wr('s1')
    ok('al acercar vuelve el dibujo completo en su mismo punto', not K('s1')['mark'] and w7['n'] > 3, w7)
    marcas = []
    for t, i in (('sw', 3), ('luz', 4), ('tab', 5), ('mot3', 7)):
        view(250, 330, .12); pg.wait_for_timeout(250); marcas.append((t, K('s%d' % i)['mark'], wr('s%d' % i)['n']))
    ok('cada tipo tiene su marca (interruptor S, luz ⊕, tablero, otros)', all(m[1] and m[2] <= 3 for m in marcas), marcas)

    # ---------- 7) poner un símbolo cerca de otro: ya no se elige el de al lado
    load(plan()); api("window.__plano.sfSet(false)"); view(230, 300, 3)
    n0 = len(e.S()['syms'])
    e.tool('t120'); e.tap(200 + 10, 300)
    ok('a 10 unidades (cerca del dibujo de siempre) selecciona el que ya estaba (no pone otro)', len(e.S()['syms']) == n0, len(e.S()['syms']))
    e.tap(200 - 5, 300 + 24); pg.wait_for_timeout(80)
    ok('a 22 unidades pone uno nuevo', len(e.S()['syms']) == n0 + 1, len(e.S()['syms']))
    # símbolos más chicos: caben más juntos
    st = e.S(); st['par']['ty'] = {'t120': .5}; load(st); view(230, 300, 3)
    n1 = len(e.S()['syms'])
    e.tool('t120'); e.tap(200 + 8, 300 - 20)
    ok('con los tomas al 50 %% se puede poner uno a 8 unidades (su toque es de %.1f)' % K('s1')['hit'], len(e.S()['syms']) == n1 + 1 and near(K('s1')['hit'], 6.5, .1), (len(e.S()['syms']), K('s1')))
    # tamaño fijo: con zoom se separan
    st = e.S(); st['par'].pop('ty', None); load(st); api("window.__plano.sfSet(true)"); view(230, 300, 3)
    n2 = len(e.S()['syms'])
    e.tool('t120'); e.tap(200 + 8, 300 + 30)
    ok('con «Tamaño fijo» a zoom 3, a 8 unidades ya cabe otro (toque de %.1f)' % K('s1')['hit'], len(e.S()['syms']) == n2 + 1, (len(e.S()['syms']), K('s1')))
    e.tool('select')

    # ---------- 8) lo elegido: halo según el tamaño y la cruz del punto exacto
    load(plan()); api("window.__plano.sfSet(false)"); view(230, 300, 3)
    sel('s1'); pg.wait_for_timeout(120)
    ov = api("""(()=>{const g=document.getElementById('gOv');const c=[...g.querySelectorAll('circle')].filter(x=>x.getAttribute('stroke-dasharray')).map(x=>+x.getAttribute('r'));
      const ps=[...g.querySelectorAll('path')].filter(x=>/^M[\\d.\\-]+ [\\d.\\-]+H/.test(x.getAttribute('d')||'')).length;return{c:c,cruz:ps}})()""")
    ok('el halo de lo elegido sale del tamaño del símbolo (11 + 6/3 = 13) y trae la cruz de su punto', ov['c'] and near(ov['c'][0], 13, .1) and ov['cruz'] == 1, ov)
    st = e.S(); st['par']['ty'] = {'t120': .5}; load(st); view(230, 300, 3); sel('s1'); pg.wait_for_timeout(120)
    r2 = api("[...document.getElementById('gOv').querySelectorAll('circle')].filter(x=>x.getAttribute('stroke-dasharray')).map(x=>+x.getAttribute('r'))")
    ok('con el símbolo al 50 % el halo es chico (5.5 + 2 = 7.5)', r2 and near(r2[0], 7.5, .1), r2)

    # ---------- 9) PDF y letras: salen al tamaño del plano, no al fijo
    st = plan(); st['par']['ty'] = {'t120': .5}; load(st); api("window.__plano.sfSet(true)"); view(230, 300, 3)
    sk = api("window.__plano.symSink('s1')")
    tag = [r for r in sk if r['s'] == 'T1']
    ok('la etiqueta de un símbolo al 50 %% se corre y se achica igual (14 → 7, tamaño 11.5 → 5.75): %s' % str(tag and (tag[0]['x'], tag[0]['y'], tag[0]['size'])), tag and near(tag[0]['x'], 200 + 7, .05) and near(tag[0]['y'], 300 - 6.5, .05) and near(tag[0]['size'], 5.75, .01), sk)
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    pr = api("""(()=>{const g=document.querySelector('#printRoot [data-sy="s1"]');return g?g.getAttribute('transform'):null})()""")
    ok('en el PDF el símbolo va al 50 %% de su tamaño y no al fijo de pantalla: %s' % str(pr), pr and mat(pr) and near(mat(pr)[0], .5, .001), pr)
    pr2 = api("""(()=>{const g=document.querySelector('#printRoot [data-sy="s3"]');return g?g.getAttribute('transform'):null})()""")
    ok('uno sin tamaño propio sale sin escala en el PDF', pr2 is None, pr2)
    api("(()=>{const r=document.getElementById('printRoot');if(r)r.textContent=''})()")

    # ---------- 10) lo guardado se limpia
    st = plan(); st['par'].update({'ss': 99, 'ty': {'t120': 5, 'xx': .5, 'sw': .5, 'luz': 1}})
    for s in st['syms']:
        if s['id'] == 's1': s['ts'] = 'a'
        if s['id'] == 's3': s['ts'] = .25
        if s['id'] == 's4': s['ts'] = 1.0
        if s['id'] == 's5': s['ts'] = 2.333
    load(st); S = e.S(); a = {s['id']: s for s in S['syms']}
    ok('tamaños sin sentido se limpian al abrir el plano', 'ss' not in S['par'] and S['par'].get('ty') == {'sw': .5} and 'ts' not in a['s1'] and 'ts' not in a['s3'], (S['par'], a['s1'].get('ts'), a['s3'].get('ts')))
    ok('un tamaño propio de 100 % se conserva (sirve para destacarse de su tipo); 2.333 se redondea', a['s4'].get('ts') == 1 and a['s5'].get('ts') == 2.33, (a['s4'].get('ts'), a['s5'].get('ts')))
    st = plan(); st['par']['ss'] = .6; st['par']['ty'] = {'t120': .8}
    load(st); S = e.S()
    ok('lo bueno se conserva al abrir el plano', S['par'].get('ss') == .6 and S['par'].get('ty') == {'t120': .8})

    # ---------- 11) duplicar copia el tamaño propio
    st = plan(); st['syms'][0]['ts'] = 1.5; load(st); sel('s1'); pg.wait_for_timeout(100)
    pg.locator('#insp button', has_text='Duplicar').click(); pg.wait_for_timeout(200)
    S = e.S(); cop = [s for s in S['syms'] if s['id'] not in ('s1', 's2', 's3', 's4', 's5', 's6', 's7')]
    ok('Duplicar copia el tamaño propio', len(cop) == 1 and cop[0].get('ts') == 1.5, cop)

    # ---------- 12) el tamaño normal del aparato: 60 % en el celular, 70 % en una laptop, 100 % en lo demás, y fijo con cualquier zoom
    pg.evaluate("localStorage.setItem('plano-editor-v1-ssdef','auto'); window.__plano.ssDefReset()")
    api("window.__plano.sfSet(true)")
    load(plan()); view(250, 330, 1)
    dd = api("window.__plano.ssDef()")
    ok('en el celular el tamaño normal es 60 %% (el aparato dice %s) y todos los símbolos lo siguen' % dd, dd == .6 and all(near(K('s%d' % i)['kn'], .6, .001) for i in range(1, 8)) and 'ss' not in e.S()['par'], (dd, K('s1')))
    enp = []
    for kz in (.5, 1, 2, 5):
        view(250, 330, kz); mz = mat(wr('s1')['t']); enp.append((kz, round(mz[0] * kz, 3) if mz else None))
    ok('al 60 %% miden en pantalla lo mismo con cualquier zoom (.5, 1, 2, 5): el 51 %% de su tamaño de papel', all(v is not None and near(v, .51, .005) for _, v in enp), enp)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(200)
    f1 = fila('Tamaño de todos los símbolos (se guarda con el plano)')
    ok('Ajustes marca el 60 %% normal del celular: %s' % f1, f1 and ['60 %', True] in f1 and ['100 %', False] in f1 and ['50 %', False] in f1, f1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    if pg.locator('#dlg').is_visible(): api("document.getElementById('dlg').hidden=true")
    sel('s1'); pg.wait_for_timeout(150)
    if pg.locator('#insp .tsz').count() == 0: pg.locator(BT).click(); pg.wait_for_timeout(150)
    ok('la fila ⤢ muestra 60 % y «Todos»', '60 %' in pg.inner_text('#insp .tsz') and pg.locator('#insp .tsz button.on', has_text='Todos').count() == 1, pg.inner_text('#insp .tsz'))
    mas(); pg.wait_for_timeout(150)
    S = e.S()
    ok('«+» sube todos a 70 % y se guarda (es distinto del normal del aparato)', S['par'].get('ss') == .7 and near(K('s5')['kn'], .7, .001), S['par'].get('ss'))
    menos(); pg.wait_for_timeout(150)
    ok('«−» de vuelta al 60 %: es el normal del aparato y no se guarda nada', 'ss' not in e.S()['par'] and near(K('s5')['kn'], .6, .001), e.S()['par'])
    load(plan(ss=1)); S = e.S()
    ok('un plano que ya trae 100 % lo conserva en el celular', S['par'].get('ss') == 1 and near(K('s1')['kn'], 1, .001), (S['par'].get('ss'), K('s1')))
    load(plan(ss=.8)); S = e.S()
    ok('un plano que trae 80 % se ve al 80 % aunque el celular normal sea 60 %', S['par'].get('ss') == .8 and near(K('s1')['kn'], .8, .001), (S['par'].get('ss'), K('s1')))
    # una pantalla grande: 100 %
    pc = Ed(p, mobile=False, w=1280, h=800).open(600)
    pc.pg.evaluate("localStorage.setItem('plano-editor-v1-ssdef','auto'); window.__plano.ssDefReset()")
    dc = pc.pg.evaluate("[window.__plano.ssDef(), screen.width]")
    ok('en una laptop de 15″ (%s × 800 px) el tamaño normal es 70 %%' % dc[1], dc[0] == .7 and dc[1] >= 1000, dc)
    # el candado de la derecha: fija el tamaño o lo suelta
    pc.pg.evaluate("window.__plano.sfSet(true)")
    ok('el candado está a la derecha, junto al zoom, y marca «Tamaño fijo»', pc.pg.locator('#zoomBtns #zLock').count() == 1 and pc.pg.get_attribute('#zLock', 'aria-pressed') == 'true' and 'on' in (pc.pg.get_attribute('#zLock', 'class') or ''))
    pc.pg.click('#zLock'); pc.pg.wait_for_timeout(250)
    ok('al tocarlo suelta el tamaño: crecen con el plano', pc.pg.evaluate("window.__plano.sfOn()") is False and pc.pg.get_attribute('#zLock', 'aria-pressed') == 'false' and 'on' not in (pc.pg.get_attribute('#zLock', 'class') or '').split(), pc.pg.get_attribute('#zLock', 'class'))
    ok('y avisa qué pasó', 'crecen' in pc.pg.inner_text('#toast').lower(), pc.pg.inner_text('#toast'))
    pc.pg.click('#zLock'); pc.pg.wait_for_timeout(250)
    ok('otro toque lo vuelve a fijar', pc.pg.evaluate("window.__plano.sfOn()") is True and pc.pg.get_attribute('#zLock', 'aria-pressed') == 'true')
    pc.pg.evaluate("window.__plano.sfSet(false)")
    ok('si se cambia desde Ajustes, el candado lo sigue', pc.pg.get_attribute('#zLock', 'aria-pressed') == 'false')
    pc.close()
    pm = Ed(p, mobile=False, w=1920, h=1080).open(600)
    pm.pg.evaluate("localStorage.setItem('plano-editor-v1-ssdef','auto'); window.__plano.ssDefReset()")
    dm = pm.pg.evaluate("[window.__plano.ssDef(), screen.height]")
    ok('en un monitor grande (alto %s px) el tamaño normal es 100 %%' % dm[1], dm[0] == 1 and dm[1] >= 1000, dm)
    pm.close()
    pg.evaluate("localStorage.setItem('plano-editor-v1-ssdef','1'); window.__plano.ssDefReset()")

    errs = [x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x)]
    ok('sin errores en la consola', not errs, errs[:3])
    e.shot('simbtam_fin')
    e.close()
