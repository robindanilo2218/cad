import sys, json, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=.12): return a is not None and b and abs(a / b - 1) <= t

# El tamaño de los símbolos vale para todos: tomas, interruptores, luces, pero también el tablero y el medidor (que se dibujan pegados a la pared),
# su letra, y lo que sale en una burbuja. Con el plano de ejemplo (el que abre la app), con el tamaño fijo y sin él.
MED = """(ids)=>{
  var out={};
  ids.forEach(function(id){
    var fl=document.querySelector('#snal [data-sn="'+id+'"]'),g=document.querySelector('#gDyn [data-sy="'+id+'"]'),r={flush:false,lab:null,body:null};
    function bb(nodes){var u=null;nodes.forEach(function(el){var b=el.getBoundingClientRect();if(!b.width&&!b.height)return;var q={x1:b.left,y1:b.top,x2:b.right,y2:b.bottom};u=u?{x1:Math.min(u.x1,q.x1),y1:Math.min(u.y1,q.y1),x2:Math.max(u.x2,q.x2),y2:Math.max(u.y2,q.y2)}:q});return u}
    if(fl&&fl.querySelector('[data-fl]')){
      r.flush=true;
      var tx=fl.querySelectorAll('text');if(tx.length)r.lab=tx[tx.length-1].getBoundingClientRect().height;
      var u=bb(Array.prototype.slice.call(fl.querySelectorAll('[data-fl] path,[data-fl] circle,[data-fl] line,[data-fl] rect')));
      if(u)r.body=[u.x2-u.x1,u.y2-u.y1];
    }else if(g){
      var t2=g.querySelectorAll('text'),h=0;t2.forEach(function(x){h=Math.max(h,x.getBoundingClientRect().height)});r.lab=h||null;
      var u2=bb(Array.prototype.slice.call(g.querySelectorAll('path,circle,line,rect')));if(u2)r.body=[u2.x2-u2.x1,u2.y2-u2.y1];
    }
    out[id]=r;
  });
  return out;
}"""

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1500)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    S0 = e.S()
    tab = [s for s in S0['syms'] if s['t'] == 'tab'][0]
    med = [s for s in S0['syms'] if s['t'] == 'med'][0]
    luz = [s for s in S0['syms'] if s['t'] == 'luz'][0]
    t120 = [s for s in S0['syms'] if s['t'] == 't120'][0]
    ids = [tab['id'], med['id'], luz['id'], t120['id']]
    ok('el plano de ejemplo abre con el tamaño fijo y el de celular (60 %)', api("window.__plano.sfOn()") is True and api("window.__plano.ssDef()") == .6)
    def at(s, k):
        api("([x,y,k])=>window.__plano.setView(x,y,k)", [s['x'], s['y'], k]); pg.wait_for_timeout(350)
        return api("(ids)=>(" + MED + ")(ids)", ids)

    # ---------- tamaño fijo: el tablero y el medidor, con la letra de los demás
    seen = {}
    for k in (.45, 1.0, 2.0, 3.5):
        r = at(tab, k)
        seen[k] = r
        ft, fm, lz, tm = r[tab['id']], r[med['id']], r[luz['id']], r[t120['id']]
        ok('zoom %s: la letra del tablero mide lo mismo que la de una luz (pegado a la pared o no)' % k, near(ft['lab'], lz['lab'], .12), (ft['flush'], ft['lab'], lz['lab']))
        ok('zoom %s: la letra del medidor también' % k, near(fm['lab'], lz['lab'], .12), (fm['flush'], fm['lab'], lz['lab']))
        ok('zoom %s: la letra de un toma y la de una luz miden lo mismo' % k, near(tm['lab'], lz['lab'], .12), (tm['lab'], lz['lab']))
    ok('de lejos (zoom .45) el tablero y el medidor salen pegados a la pared, en su dibujo aparte (así se prueba esa parte)', seen[.45][tab['id']]['flush'] and seen[.45][med['id']]['flush'], (seen[.45][tab['id']]['flush'], seen[.45][med['id']]['flush']))
    ks = sorted(seen)
    a, b = seen[ks[0]], seen[ks[-1]]
    ok('con cualquier zoom el tablero mide lo mismo en pantalla (alto y ancho)', all(near(b[tab['id']]['body'][i], a[tab['id']]['body'][i], .06) for i in (0, 1)), (a[tab['id']]['body'], b[tab['id']]['body']))
    ok('con cualquier zoom el medidor también', all(near(b[med['id']]['body'][i], a[med['id']]['body'][i], .06) for i in (0, 1)), (a[med['id']]['body'], b[med['id']]['body']))
    ok('y su letra tampoco cambia con el zoom (tablero y medidor)', near(b[tab['id']]['lab'], a[tab['id']]['lab'], .06) and near(b[med['id']]['lab'], a[med['id']]['lab'], .06), (a[tab['id']]['lab'], b[tab['id']]['lab'], a[med['id']]['lab'], b[med['id']]['lab']))
    k1 = api("(id)=>window.__plano.symK(id)", tab['id'])
    ok('el dibujo del tablero en pantalla es el que dice su caja (con el tamaño y el zoom de ahora)', k1 and near(max(b[tab['id']]['body']), max(k1['box'][2] - k1['box'][0], k1['box'][3] - k1['box'][1]) * 3.5, .3), (k1, b[tab['id']]['body']))

    # ---------- los que no caben y salen con flecha (burbujas): también con la letra y el tamaño que elegiste
    api("([x,y,k])=>window.__plano.setView(x,y,k)", [400, 420, .32]); pg.wait_for_timeout(500)
    bub = api("""()=>{var out=[],inl=0;document.querySelectorAll('#gDyn [data-sy] text').forEach(function(t){var h=t.getBoundingClientRect().height;if(h>inl)inl=h});
      document.querySelectorAll('#snal [data-sn]').forEach(function(g){if(g.querySelector('[data-fl]'))return;var tx=g.querySelectorAll('text');if(tx.length)out.push(tx[tx.length-1].getBoundingClientRect().height)});return{b:out,inl:inl}}""")
    ok('en una vista llena salen burbujas con flecha (para probar esa parte)', len(bub['b']) >= 2, bub)
    ok('la letra de cada burbuja mide lo mismo que la de un símbolo que no salió (no más grande)', bub['b'] and all(near(x, bub['inl'], .2) for x in bub['b']), bub)

    # ---------- el tamaño de todo el plano mueve todo parejo (tablero y medidor incluidos)
    base = at(tab, 1.0)
    api("window.__plano.ssSet(1)"); pg.wait_for_timeout(300)
    big = at(tab, 1.0)
    rat = lambda i, f: big[i][f] / base[i][f]
    ok('al subir el tamaño de todo el plano de 60 % a 100 %, la letra de la luz, del tablero y del medidor suben igual (×1.67)', all(abs(rat(i, 'lab') - 1 / .6) < .12 for i in ids[:3]), [round(rat(i, 'lab'), 2) for i in ids[:3]])
    ok('y su dibujo también (tablero y medidor)', all(abs(big[i]['body'][0] / base[i]['body'][0] - 1 / .6) < .2 for i in ids[:2]), [(big[i]['body'], base[i]['body']) for i in ids[:2]])
    ok('la letra del tablero y la de la luz siguen midiendo lo mismo', near(big[tab['id']]['lab'], big[luz['id']]['lab'], .12) and near(big[med['id']]['lab'], big[luz['id']]['lab'], .12), (big[tab['id']]['lab'], big[med['id']]['lab'], big[luz['id']]['lab']))
    api("window.__plano.ssSet(.6)"); pg.wait_for_timeout(200)
    # el tamaño de un solo símbolo («Este»): el tablero a 150 %: su letra y su dibujo suben, los demás no
    st = e.S()
    for s in st['syms']:
        if s['id'] == tab['id']: s['ts'] = 1.5
    api("t=>window.__plano.load(t)", json.dumps(st)); pg.wait_for_timeout(300)
    one = at(tab, 1.0)
    ok('un tablero a 150 %% (el tamaño de «Este»): su letra sube ×1.5 y la de los demás no', abs(one[tab['id']]['lab'] / base[tab['id']]['lab'] - 1.5) < .15 and near(one[luz['id']]['lab'], base[luz['id']]['lab'], .06), (one[tab['id']]['lab'], base[tab['id']]['lab'], one[luz['id']]['lab']))

    # ---------- sin tamaño fijo («Crecen con el plano»): todo crece con el zoom, parejo
    st = e.S()
    for s in st['syms']: s.pop('ts', None)
    api("t=>window.__plano.load(t)", json.dumps(st)); api("window.__plano.sfSet(false)"); pg.wait_for_timeout(300)
    g1 = at(tab, 1.0); g2 = at(tab, 2.0)
    ok('sin tamaño fijo, el tablero, el medidor y la luz crecen ×2 al pasar de zoom 1 a 2 (dibujo y letra)', all(abs(g2[i]['lab'] / g1[i]['lab'] - 2) < .25 for i in ids[:3]) and all(abs(g2[i]['body'][0] / g1[i]['body'][0] - 2) < .35 for i in ids[:3]), [(i, g1[i]['lab'], g2[i]['lab']) for i in ids[:3]])
    ok('sin tamaño fijo, la letra del tablero y la de la luz miden lo mismo', near(g2[tab['id']]['lab'], g2[luz['id']]['lab'], .15) and near(g2[med['id']]['lab'], g2[luz['id']]['lab'], .15), (g2[tab['id']]['lab'], g2[med['id']]['lab'], g2[luz['id']]['lab']))
    api("window.__plano.sfSet(true)"); pg.wait_for_timeout(200)
    at(tab, 1.0); e.shot('tamfijo_tablero')
    errs = [x for x in e.errs if 'agent-proxy' not in str(x) and 'accounts.google' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
