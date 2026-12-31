import sys, json, copy, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, t=0.02): return a is not None and abs(a - b) <= t

def menu_item(pg, text):
    if pg.is_hidden('#menu'):
        pg.click('#bMenu'); pg.wait_for_timeout(80)
    pg.click('#menu button:has-text("%s")' % text); pg.wait_for_timeout(200)

servir()
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1300).open(900)
    pg = e.pg
    ev = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    S = lambda: json.loads(ev("window.__plano.state()"))
    R = lambda: ev("window.__plano.rooms()")
    def fresh(gw=12):
        ev("window.__plano.blank()"); pg.wait_for_timeout(150)
        ev("(g)=>{const s=JSON.parse(window.__plano.state());s.par=s.par||{};s.par.gw=g;s.ppm=75;window.__plano.load(s)}", gw); pg.wait_for_timeout(150)

    # =========== 1. un cuarto por dentro con nombre, techo y tres aberturas ===========
    fresh(12)
    ppm = S()['ppm']
    res = ev("""()=>window.__plano.room(3.5,4,{name:'Dormitorio',ht:2.4,inter:true,ab:[
        {k:'d',lado:'d',from:.5,w:.9,abre:'in',bis:'min'},
        {k:'v',lado:'u',w:1.2,al:1.2,an:.9},
        {k:'v',lado:'l',from:.3,w:1.0}]})""")
    ok('1. mcRoom devuelve ok y 3 aberturas', res and res['ok'] and len(res['wins']) == 3, res)
    s = S()
    ok('1. 4 paredes, 3 aberturas, 1 cuarto, 2 medidas', len(s['walls']) == 4 and len(s['wins']) == 3 and len(s.get('rooms', [])) == 1 and len(s['dims']) == 2,
       (len(s['walls']), len(s['wins']), len(s.get('rooms', [])), len(s['dims'])))
    rm = R()
    ok('1. el cuarto se llama Dormitorio y mide 3.5 × 4 por dentro (14 m²)', len(rm) == 1 and rm[0]['n'] == 'Dormitorio' and near(rm[0]['area'], 14.0, .03), rm[0] if rm else None)
    ok('1. techo 2.4 m', len(rm) == 1 and near(rm[0]['ht'], 2.4), rm[0]['ht'] if rm else None)
    ok('1. perímetro por dentro 15 m y 4 caras', len(rm) == 1 and near(rm[0]['perim'], 15.0, .05) and len(rm[0]['faces']) == 4)
    xs = sorted(set(round(n['x'], 1) for n in s['nodes'].values())); ys = sorted(set(round(n['y'], 1) for n in s['nodes'].values()))
    ew = (xs[1] - xs[0] - 3.5 * ppm) / 2
    ok('1. los ejes quedan medio grueso afuera: 12 cm = %.2f px' % (12 * ppm / 100 / 2), near(ew, 12 * ppm / 200, .3), ew)
    xi0, xi1, yi0, yi1 = xs[0] + ew, xs[1] - ew, ys[0] + ew, ys[1] - ew
    ok('1. el interior mide 3.5 × 4 m', near((xi1 - xi0) / ppm, 3.5, .01) and near((yi1 - yi0) / ppm, 4.0, .01), ((xi1 - xi0) / ppm, (yi1 - yi0) / ppm))
    wins = {w['id']: w for w in s['wins']}
    door = ev("(id)=>window.__plano.doorInfo(id)", res['wins'][0])
    ok('1. la puerta de abajo empieza a 0.5 m de la esquina de la izquierda y mide 0.9 m',
       door and near(min(door['x1'], door['x2']), xi0 + .5 * ppm, .6) and near(abs(door['x2'] - door['x1']), .9 * ppm, .6) and near(door['y1'], ys[1], .6), door)
    ok('1. la puerta abre hacia adentro (la punta de la hoja queda arriba de la pared de abajo)', door and door['Ey'] < ys[1] - 10, door)
    ok('1. la bisagra está en el extremo de la izquierda', door and near(door['Hx'], xi0 + .5 * ppm, .6), door)
    v1 = ev("(id)=>window.__plano.doorInfo(id)", res['wins'][1])
    ok('1. la ventana de arriba queda centrada', v1 and near((v1['x1'] + v1['x2']) / 2, (xi0 + xi1) / 2, .6) and near(v1['y1'], ys[0], .6), v1)
    v2 = ev("(id)=>window.__plano.doorInfo(id)", res['wins'][2])
    ok('1. la ventana de la izquierda empieza a 0.3 m desde arriba y mide 1 m',
       v2 and near(min(v2['y1'], v2['y2']), yi0 + .3 * ppm, .6) and near(abs(v2['y2'] - v2['y1']), 1.0 * ppm, .6) and near(v2['x1'], xs[0], .6), v2)
    # el cuarto cuenta lo que descuentan las aberturas
    f = rm[0]['faces']
    tot_open = sum(x['open'] for x in f)
    exp_open = .9 * 2.1 + 1.2 * 1.2 + 1.0 * 1.2
    ok('1. descuenta puerta 0.9×2.1 + ventana 1.2×1.2 + ventana 1×1.2 = %.2f m²' % exp_open, near(tot_open, exp_open, .02), tot_open)
    ok('1. pintura = paredes netas + techo', near(rm[0]['paint'], rm[0]['net'] + rm[0]['area'], .01) and near(rm[0]['net'], rm[0]['gross'] - tot_open, .02))
    ok('1. quedan elegidas las 4 paredes, 2 medidas y 3 aberturas (9 piezas)', ev("window.__plano.get().ms") and len(ev("window.__plano.get().ms")['items']) == 9)
    e.shot('cuarto2_1')

    # =========== 2. las 4 paredes × abre adentro/afuera × bisagra de un lado/otro ===========
    bad = []
    for lado in 'udlr':
        for abre in ('in', 'out'):
            for bis in ('min', 'max'):
                fresh(12)
                r = ev("(o)=>window.__plano.room(3,4,{inter:true,ab:[{k:'d',lado:o[0],from:.4,w:.8,abre:o[1],bis:o[2]}]})", [lado, abre, bis])
                s = S(); ppm = s['ppm']
                xs = sorted(set(round(n['x'], 1) for n in s['nodes'].values())); ys = sorted(set(round(n['y'], 1) for n in s['nodes'].values()))
                ew = (xs[1] - xs[0] - 3 * ppm) / 2
                xi0, yi0 = xs[0] + ew, ys[0] + ew
                d = ev("(id)=>window.__plano.doorInfo(id)", r['wins'][0])
                w = .8 * ppm; f0 = .4 * ppm
                if lado in 'ud':
                    lo = xi0 + f0; hx = lo if bis == 'min' else lo + w; hy = ys[0] if lado == 'u' else ys[1]
                    inw = (0, 1) if lado == 'u' else (0, -1)
                else:
                    lo = yi0 + f0; hy = lo if bis == 'min' else lo + w; hx = xs[0] if lado == 'l' else xs[1]
                    inw = (1, 0) if lado == 'l' else (-1, 0)
                sg = 1 if abre == 'in' else -1
                tx, ty = hx + inw[0] * sg * w, hy + inw[1] * sg * w
                if not (d and near(d['Hx'], hx, .8) and near(d['Hy'], hy, .8) and near(d['Ex'], tx, .8) and near(d['Ey'], ty, .8)):
                    bad.append((lado, abre, bis, d, (hx, hy, tx, ty)))
    ok('2. las 16 combinaciones (pared, abre, bisagra) ponen la bisagra y la hoja donde deben', not bad, bad[:2])

    # =========== 3. igual que el JSON «Machote con IA» (mismo cuarto, mismas aberturas) ===========
    AB_J = [{"pared": "abajo", "tipo": "puerta", "desde": .5, "ancho": .9, "abre": "adentro", "bisagra": "izquierda"},
            {"pared": "arriba", "tipo": "ventana", "ancho": 1.2, "alto": 1.2, "antepecho": .9},
            {"pared": "izquierda", "tipo": "ventana", "desde": .3, "ancho": 1.0},
            {"pared": "derecha", "tipo": "puerta", "desde": 1.0, "ancho": .8, "abre": "afuera", "bisagra": "abajo"},
            {"pared": "derecha", "tipo": "ventana fija", "desde": 2.4, "ancho": .6, "alto": .5, "antepecho": 1.8}]
    AB_U = [{'k': 'd', 'lado': 'd', 'from': .5, 'w': .9, 'abre': 'in', 'bis': 'min'},
            {'k': 'v', 'lado': 'u', 'w': 1.2, 'al': 1.2, 'an': .9},
            {'k': 'v', 'lado': 'l', 'from': .3, 'w': 1.0},
            {'k': 'd', 'lado': 'r', 'from': 1.0, 'w': .8, 'abre': 'out', 'bis': 'max'},
            {'k': 'f', 'lado': 'r', 'from': 2.4, 'w': .6, 'al': .5, 'an': 1.8}]
    def describe():
        s = S(); ppm = s['ppm']
        xs = sorted(set(round(n['x'], 1) for n in s['nodes'].values())); ys = sorted(set(round(n['y'], 1) for n in s['nodes'].values()))
        ew = (xs[1] - xs[0] - 3.5 * ppm) / 2
        xi0, yi0 = xs[0] + ew, ys[0] + ew
        out = []
        for w in s['wins']:
            d = ev("(id)=>window.__plano.doorInfo(id)", w['id'])
            c = lambda v, o: round((v - o) / ppm, 2)
            kk = w.get('k', 'v')
            al = w['al'] if 'al' in w else {'v': 1.2, 'f': 1.2}.get(kk, 2.1); an = w['an'] if 'an' in w else {'v': .9, 'f': .9}.get(kk, 0)
            out.append((kk, al, an,
                        c(d['x1'], xi0), c(d['y1'], yi0), c(d['x2'], xi0), c(d['y2'], yi0),
                        c(d['Hx'], xi0) if w.get('k') == 'd' else None, c(d['Hy'], yi0) if w.get('k') == 'd' else None,
                        c(d['Ex'], xi0) if w.get('k') == 'd' else None, c(d['Ey'], yi0) if w.get('k') == 'd' else None))
        r = R()[0]
        nums = (round(r['area'], 2), round(r['perim'], 2), round(r['gross'], 2), round(r['open'], 2), round(r['net'], 2), round(r['paint'], 2))
        faces = sorted((round(f['len'], 2), round(f['open'], 2)) for f in r['faces'])
        return sorted(out, key=lambda t: (t[0], t[3], t[4], t[5], t[6])), nums, faces
    fresh(12)
    ev("(a)=>window.__plano.room(3.5,4,{name:'Dormitorio',ht:2.4,inter:true,ab:a})", AB_U)
    d_ui = describe()
    txt = json.dumps({"formato": "plano-facil", "nombre": "T", "unidad": "m", "medidas": "interiores", "grueso": .12, "techo": 2.6,
                      "cuartos": [{"nombre": "Dormitorio", "x": 0, "y": 0, "ancho": 3.5, "largo": 4, "techo": 2.4, "aberturas": AB_J}]})
    fr = ev("(t)=>window.__plano.facil(t)", txt)
    ok('3. el JSON del mismo cuarto abre sin avisos', fr and fr['ok'] and not fr['avisos'], fr and (fr.get('err'), fr.get('avisos')))
    ev("(j)=>window.__plano.load(j)", fr['plano']); pg.wait_for_timeout(200)
    d_js = describe()
    ok('3. mismas áreas, perímetro, caras y pintura que el JSON', d_ui[1] == d_js[1] and d_ui[2] == d_js[2], (d_ui[1], d_js[1], d_ui[2], d_js[2]))
    def igual(x, y):
        return x[0] == y[0] and all((a is None and b is None) or (a is not None and b is not None and abs(a - b) <= .03) for a, b in zip(x[1:], y[1:]))
    same = len(d_ui[0]) == len(d_js[0]) and all(igual(x, y) for x, y in zip(d_ui[0], d_js[0]))
    ok('3. cada abertura queda igual que con el JSON (lugar, bisagra, hacia dónde abre, alto y antepecho)', same, (d_ui[0], d_js[0]))

    # =========== 4. errores: nada se crea ===========
    fresh(12)
    n0 = len(S()['walls'])
    r1_ = ev("window.__plano.room(3,4,{inter:true,ab:[{k:'d',lado:'d',w:.9},{k:'v',lado:'d',w:1.2}]})")
    ok('4. dos aberturas centradas en la misma pared se avisan y no se crea nada', r1_ and not r1_['ok'] and 'se montan' in r1_['msg'] and 'abajo' in r1_['msg'] and len(S()['walls']) == n0, r1_)
    r2_ = ev("window.__plano.room(3,4,{inter:true,ab:[{k:'d',lado:'d',from:.2,w:.9},{k:'v',lado:'d',from:1.5,w:1.2}]})")
    ok('4. en la misma pared pero separadas sí se puede', r2_ and r2_['ok'] and len(r2_['wins']) == 2, r2_)
    fresh(12)
    r3_ = ev("window.__plano.room(1.2,4,{inter:true,ab:[{k:'d',lado:'u',w:3}]})")
    s3 = S()
    ok('4. una puerta más ancha que la pared se recorta al ancho de adentro', r3_ and r3_['ok'] and len(s3['wins']) == 1 and near(s3['wins'][0]['len'], 1.2 * s3['ppm'], .6), s3['wins'])
    fresh(12)
    r4_ = ev("window.__plano.room(3,4,{inter:false,name:'Eje'})")
    s4 = S()
    ls = sorted(round(math.hypot(s4['nodes'][w['a']]['x'] - s4['nodes'][w['b']]['x'], s4['nodes'][w['a']]['y'] - s4['nodes'][w['b']]['y']) / s4['ppm'], 2) for w in s4['walls'])
    ok('4. de eje a eje: las paredes miden justo 3 y 4 m', ls == [3.0, 3.0, 4.0, 4.0], ls)
    fresh(12)
    ev("window.__plano.room(3,4)")
    s5 = S()
    ok('4. sin opciones sale como antes: 4 paredes, 2 medidas, sin cuarto', len(s5['walls']) == 4 and len(s5['dims']) == 2 and not s5.get('rooms'), (len(s5['walls']), len(s5['dims']), s5.get('rooms')))
    fresh(12)
    ev("window.__plano.room(2,2,{inter:true,ex:true,name:'Patio'})")
    pr = R()[0]
    ok('4. exterior: sin techo, no pinta cielo', pr['ceil'] == 0 and near(pr['paint'], pr['net'], .01), pr)

    # =========== 5. el cuarto acompaña a sus paredes: mover, girar, copiar, borrar ===========
    fresh(12)
    res = ev("window.__plano.room(3.5,4,{name:'Sala',inter:true,ab:[{k:'d',lado:'d',w:.9}]})")
    s = S()
    rr0 = R()[0]
    # un mueble adentro
    cx, cy = s['rooms'][0]['x'], s['rooms'][0]['y']
    oid = ev("(p)=>window.__plano.objAdd('mesa',p[0],p[1])", [cx + 20, cy + 30])
    s = S()
    ev("window.__plano.selmulti(%s)" % json.dumps([{'kind': 'wall', 'id': w['id']} for w in s['walls']]))
    g = ev("window.__plano.get().ms")
    ok('5. 4 paredes elegidas', g and len(g['items']) == 4, g)
    # mover con el arrastre de una pared elegida
    w0 = s['walls'][0]; a = s['nodes'][w0['a']]; b = s['nodes'][w0['b']]
    mx, my = (a['x'] + b['x']) / 2 + 20, (a['y'] + b['y']) / 2
    pk = ev("(p)=>window.__plano.pick(p[0],p[1])", [mx, my])
    e.drag(mx, my, mx + 60, my + 45)
    s2 = S(); rr1 = R()[0]
    dx = s2['nodes'][w0['a']]['x'] - a['x']; dy = s2['nodes'][w0['a']]['y'] - a['y']
    ok('5. las paredes se movieron (%.0f, %.0f)' % (dx, dy), abs(dx) > 20 and abs(dy) > 15, (dx, dy))
    ok('5. el cuarto sigue cerrado y con la misma área', rr1['ok'] and near(rr1['area'], rr0['area'], .001) and rr1['n'] == 'Sala', rr1)
    ok('5. el punto del cuarto se movió con las paredes', near(s2['rooms'][0]['x'], cx + dx, .3) and near(s2['rooms'][0]['y'], cy + dy, .3), (s2['rooms'][0], cx + dx, cy + dy))
    ob = [o for o in s2['objs'] if o['id'] == oid][0]; ob0 = [o for o in s['objs'] if o['id'] == oid][0]
    ok('5. el mueble de adentro también se movió', near(ob['x'], ob0['x'] + dx, .3) and near(ob['y'], ob0['y'] + dy, .3), (ob, ob0))
    ev("document.getElementById('bUndo').click()"); pg.wait_for_timeout(120)
    s3 = S(); ob3 = [o for o in s3['objs'] if o['id'] == oid][0]
    ok('5. deshacer devuelve el cuarto y el mueble', near(s3['rooms'][0]['x'], cx, .3) and near(ob3['x'], ob0['x'], .3), (s3['rooms'][0], ob3))
    # girar 90 con el botón
    ev("window.__plano.selmulti(%s)" % json.dumps([{'kind': 'wall', 'id': w['id']} for w in s3['walls']]))
    pg.click('#insp .bt:has-text("Girar")'); pg.wait_for_timeout(250)
    s4 = S(); rr4 = R()
    nx = [n['x'] for n in s4['nodes'].values()]; ny = [n['y'] for n in s4['nodes'].values()]
    ob4 = [o for o in s4['objs'] if o['id'] == oid][0]
    ok('5. girado 90°: el cuarto sigue cerrado, con el mismo nombre y área', len(rr4) == 1 and rr4[0]['ok'] and rr4[0]['n'] == 'Sala' and near(rr4[0]['area'], rr0['area'], .001), rr4)
    ok('5. girado 90°: el punto del cuarto y el mueble siguen adentro', min(nx) < s4['rooms'][0]['x'] < max(nx) and min(ny) < s4['rooms'][0]['y'] < max(ny) and min(nx) < ob4['x'] < max(nx) and min(ny) < ob4['y'] < max(ny), (s4['rooms'][0], ob4))
    ok('5. el mueble gira 90° con el cuarto', abs(((ob4.get('rot', 0) - ob3.get('rot', 0)) % 360) - 90) < .5, (ob4.get('rot'), ob3.get('rot')))
    ev("document.getElementById('bUndo').click()"); pg.wait_for_timeout(150)
    ev("window.__plano.selmulti(%s)" % json.dumps([{'kind': 'wall', 'id': w['id']} for w in S()['walls']]))
    # copiar
    n_rooms = len(S()['rooms']); n_objs = len(S()['objs'])
    pg.click('#insp .bt:has-text("Duplicar")'); pg.wait_for_timeout(250)
    s6 = S()
    ok('5. copiar un cuarto completo copia también el nombre y el mueble', len(s6['rooms']) == n_rooms + 1 and len(s6['objs']) == n_objs + 1, (len(s6['rooms']), len(s6['objs'])))
    rs = R()
    ok('5. los dos cuartos están cerrados y con la misma área', len(rs) == 2 and all(r['ok'] for r in rs) and near(rs[0]['area'], rs[1]['area'], .001), rs)
    ok('5. la copia lleva el mismo nombre', sorted(r['n'] for r in rs) == ['Sala', 'Sala'], [r['n'] for r in rs])
    # borrar la copia (queda elegida)
    pg.click('#insp .bt:has-text("Borrar")'); pg.wait_for_timeout(250)
    s7 = S()
    ok('5. borrar las paredes de un cuarto borra su nombre (y el mueble se queda)', len(s7['rooms']) == 1 and len(s7['objs']) == n_objs + 1 and len(R()) == 1, (len(s7['rooms']), len(s7['objs'])))

    # =========== 5b. un cuarto nuevo no cae encima de otro y se puede acomodar con su nombre ===========
    fresh(12)
    ev("window.__plano.room(3,4,{name:'A',inter:true})")
    ev("window.__plano.room(3,4,{name:'B',inter:true,ab:[{k:'d',lado:'u',w:.9}]})")
    ev("window.__plano.room(2,2,{name:'C',inter:true})")
    s = S(); rs = R()
    def rect(names):
        ids = {r['id']: r['n'] for r in s['rooms']}
        return ids
    ok('5b. tres cuartos, los tres cerrados, ninguno repetido', len(rs) == 3 and all(r['ok'] and not r['dup'] for r in rs), [(r['n'], r['ok'], r['dup']) for r in rs])
    # los cuadros de las paredes no se cruzan
    boxes = {}
    for w in s['walls']:
        pass
    seeds = {r['n']: (r['x'], r['y']) for r in s['rooms']}
    ok('5b. cada nombre queda en su propio cuarto (las áreas son 12, 12 y 4 m²)', sorted(round(r['area'], 1) for r in rs) == [4.0, 12.0, 12.0], [round(r['area'], 2) for r in rs])
    # el cuarto C está elegido: se arrastra desde una de sus paredes
    g = ev("window.__plano.get().ms"); wid = [i['id'] for i in g['items'] if i['kind'] == 'wall']
    ws = [w for w in s['walls'] if w['id'] in wid]
    w0 = ws[0]; a = s['nodes'][w0['a']]; b = s['nodes'][w0['b']]
    mx, my = (a['x'] + b['x']) / 2, (a['y'] + b['y']) / 2
    cb = [r for r in s['rooms'] if r['n'] == 'C'][0]
    e.drag(mx, my, mx + 20, my + 40)
    s2 = S(); rs2 = R(); cb2 = [r for r in s2['rooms'] if r['n'] == 'C'][0]
    ok('5b. al acomodar C su nombre lo acompaña y los tres siguen cerrados', len(rs2) == 3 and all(r['ok'] and not r['dup'] for r in rs2) and near(cb2['x'] - cb['x'], 20, .3) and near(cb2['y'] - cb['y'], 40, .3), (cb, cb2))

    # =========== 6. guardar y poner un machote con cuarto, aberturas y muebles ===========
    fresh(12)
    ev("window.__plano.room(3,3.2,{name:'Baño',inter:true,ht:2.3,ab:[{k:'d',lado:'d',from:.3,w:.8,abre:'out'},{k:'v',lado:'u',w:.6,an:1.5}]})")
    s = S(); cx, cy = s['rooms'][0]['x'], s['rooms'][0]['y']
    ev("(p)=>window.__plano.objAdd('inod',p[0],p[1])", [cx - 30, cy - 20])
    ev("window.__plano.selmulti(%s)" % json.dumps([{'kind': 'wall', 'id': w['id']} for w in s['walls']] + [{'kind': 'win', 'id': w['id']} for w in s['wins']]))
    cap = ev("(()=>{const c=window.__plano.macCapture();return {ok:c.ok,sum:c.sum,counts:c.counts}})()")
    ok('6. el resumen cuenta cuarto y mueble', cap['ok'] and cap['counts']['room'] == 1 and cap['counts']['obj'] == 1 and 'cuarto' in cap['sum'] and 'mueble' in cap['sum'], cap)
    sv = ev("(()=>{const r=window.__plano.macSave('Baño completo');return {ok:r.ok,id:r.item&&r.item.id}})()")
    ok('6. se guarda el machote', sv['ok'])
    base_r = R()[0]
    ev("window.__plano.blank()"); pg.wait_for_timeout(150)
    ev("(g)=>{const s=JSON.parse(window.__plano.state());s.par=s.par||{};s.par.gw=g;window.__plano.load(s)}", 12)
    put = ev("(id)=>window.__plano.macPut(id)", sv['id']); pg.wait_for_timeout(150)
    s8 = S(); rs8 = R()
    ok('6. al ponerlo salen el cuarto con su nombre, techo y aberturas', put and len(rs8) == 1 and rs8[0]['n'] == 'Baño' and near(rs8[0]['ht'], 2.3) and len(s8['wins']) == 2, (put, rs8))
    ok('6. mismo área y mismas caras que el original', rs8 and near(rs8[0]['area'], base_r['area'], .001) and near(rs8[0]['open'], base_r['open'], .01) and near(rs8[0]['paint'], base_r['paint'], .01), (rs8[0] if rs8 else None, base_r))
    ok('6. el mueble también viene', len(s8.get('objs', [])) == 1 and s8['objs'][0]['t'] == 'inod', s8.get('objs'))
    inside = rs8 and len(s8.get('objs', [])) == 1
    res = []
    recarga(pg, lambda: res.append(ev("(id)=>window.__plano.macNew(id)", sv['id'])))      # con algo dibujado: se abre aparte
    nr = res[0]
    s9 = S()
    ok('6. «Plano nuevo con este» trae cuarto y mueble', nr and len(s9.get('rooms', [])) == 1 and len(s9.get('objs', [])) == 1 and len(R()) == 1 and R()[0]['ok'], (len(s9.get('rooms', [])), len(s9.get('objs', []))))
    ok('6. sin errores en la consola hasta aquí', not e.errs, e.errs[:3])

    pg.close(); e.b.close()

    # =========== 7. la pantalla del teléfono: tarjetas de puertas y ventanas ===========
    e2 = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e2.pg
    ev2 = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    S2 = lambda: json.loads(ev2("window.__plano.state()"))
    ev2("window.__plano.blank()"); pg.wait_for_timeout(200)
    menu_item(pg, 'Machotes y cuartos')
    ok('7. se abre «Machotes y cuartos» con nombre, medidas, techo y puertas', all(k in pg.inner_text('#dlg') for k in ['Armar un cuarto', 'Por dentro', 'De eje a eje', 'Techo', 'Puertas y ventanas', '+ Puerta', '+ Ventana']), pg.inner_text('#dlg')[:300])
    ok('7. «Por dentro» viene elegido', 'on' in (pg.locator('#dlg .mcseg .bt').nth(0).get_attribute('class') or ''))
    ok('7. el techo viene con el de siempre (2.6)', pg.locator('#dlg .mcrow2 input.mcnum').input_value() == '2.6', pg.locator('#dlg .mcrow2 input.mcnum').input_value())
    pg.fill('#dlg .mcname', 'Baño'); pg.fill('.mcroom input >> nth=0', '2'); pg.fill('.mcroom input >> nth=1', '2.5')
    pg.click('#dlg .mcadd .bt >> nth=0'); pg.wait_for_timeout(80)
    pg.click('#dlg .mcadd .bt >> nth=1'); pg.wait_for_timeout(80)
    ok('7. salen dos tarjetas', pg.locator('#dlg .mcop').count() == 2)
    ok('7. la primera es puerta en la pared de abajo y la segunda ventana en la de arriba',
       pg.locator('#dlg .mcop select.mck >> nth=0').input_value() == 'd' and pg.locator('#dlg .mcop select.mcl >> nth=0').input_value() == 'd' and
       pg.locator('#dlg .mcop select.mck >> nth=1').input_value() == 'v' and pg.locator('#dlg .mcop select.mcl >> nth=1').input_value() == 'u')
    ok('7. la puerta muestra Abre y Bisagra; la ventana, Antepecho',
       pg.locator('#dlg .mcop >> nth=0').inner_text().count('Bisagra') == 1 and 'Antepecho' not in pg.locator('#dlg .mcop >> nth=0').inner_text() and
       'Antepecho' in pg.locator('#dlg .mcop >> nth=1').inner_text() and 'Bisagra' not in pg.locator('#dlg .mcop >> nth=1').inner_text(), pg.locator('#dlg .mcop >> nth=0').inner_text())
    e2.shot('cuarto2_ui_1')
    pg.locator('#dlg .mcop >> nth=0').locator('input >> nth=0').fill('0.3')
    pg.locator('#dlg .mcop >> nth=0').locator('input >> nth=1').fill('0.8')
    pg.locator('#dlg .mcop >> nth=1').locator('input >> nth=3').fill('1.5')
    # cambiar a «Izquierda» cambia el rótulo de «Desde» y de la bisagra
    pg.locator('#dlg .mcop select.mcl >> nth=0').select_option('l'); pg.wait_for_timeout(60)
    ok('7. en la pared de la izquierda el rótulo dice «Desde arriba» y la bisagra Arriba/Abajo',
       'Desde arriba' in pg.locator('#dlg .mcop >> nth=0').inner_text() and 'Arriba' in pg.locator('#dlg .mcop >> nth=0').inner_text(), pg.locator('#dlg .mcop >> nth=0').inner_text())
    pg.locator('#dlg .mcop select.mcl >> nth=0').select_option('d'); pg.wait_for_timeout(60)
    # una abertura con un valor mal escrito avisa y no cierra
    pg.locator('#dlg .mcop >> nth=0').locator('input >> nth=1').fill('abc')
    pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(120)
    ok('7. un ancho mal escrito avisa con el nombre de la abertura', pg.is_visible('#dlg .box') and 'Puerta 1' in pg.inner_text('#dlg') and 'ancho' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-200:])
    ok('7. no se creó nada con el error', len(S2()['walls']) == 0)
    pg.locator('#dlg .mcop >> nth=0').locator('input >> nth=1').fill('0.8')
    e2.shot('cuarto2_ui_2')
    pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(300)
    ok('7. se cierra la ventana al armar', pg.is_hidden('#dlg'))
    s = S2(); rs = ev2("window.__plano.rooms()")
    ok('7. quedan 4 paredes, 2 aberturas y el cuarto «Baño» de 2 × 2.5 = 5 m²', len(s['walls']) == 4 and len(s['wins']) == 2 and len(rs) == 1 and rs[0]['n'] == 'Baño' and near(rs[0]['area'], 5.0, .03), (len(s['walls']), len(s['wins']), rs))
    ok('7. la ventana tiene antepecho 1.5 (solo descuenta hasta el techo 2.6)', any(near(w.get('an'), 1.5) for w in s['wins']), s['wins'])
    ok('7. el aviso dice «Baño» y trae Deshacer', 'Baño' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.wait_for_timeout(300)
    e2.shot('cuarto2_ui_3')
    ok('7. sin errores en la consola', not e2.errs, e2.errs[:3])
    # ---- 8. la ayuda de la app habla de lo nuevo
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Cómo se usa")'); pg.wait_for_timeout(150)
    ayuda = pg.inner_text('#dlg')
    claves = ['Ventanas y puertas', 'Cuartos y pintura', 'Armar un cuarto', 'Gradas y muebles', 'Ajustes', 'Imán y lupa', 'Más pantalla', 'Calibrar, ángulo y cotas', 'Por dentro', 'antepecho']
    falta = [k for k in claves if k not in ayuda]
    ok('8. la ayuda explica puertas, cuartos, armador, muebles, ajustes, imán, pantalla y calibrar', not falta, falta)
    ok('8. la ayuda sigue explicando machotes y «Machote con IA»', 'Machotes:' in ayuda and 'Machote con IA' in ayuda and 'etiqueta' not in ayuda.lower() or 'dónde va su nombre' in ayuda)
    pg.click('#dlg .acts .bt >> text=Entendido'); pg.wait_for_timeout(80)
    ok('8. «Entendido» cierra la ayuda', pg.is_hidden('#dlg'))
    pg.close(); e2.b.close()

print('\nFALLAS:', len(fails), fails)
