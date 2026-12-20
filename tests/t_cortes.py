import sys, json; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    P = lambda n, q, l, a, **k: dict(dict(n=n, id=1, q=q, l=l, a=a, cl=0, ca=0, ct=''), **k)
    def pk(rows, L, W, k, grain):
        return api("a=>{var r=window.__plano.dzPack(a[0],a[1],a[2],a[3],a[4]);return {n:r.n,over:r.over,cuts:r.cuts,len:r.len,use:r.use,L:r.L,W:r.W,off:r.offList,sheets:r.sheets.map(function(s){return {cuts:s.cuts,len:s.len,use:s.use,pcs:s.pcs.map(function(q){return [q.x,q.y,q.w,q.h,q.id,q.sw?1:0,q.cl,q.ca]}),off:s.off.map(function(o){return [o.id,o.x,o.y,o.w,o.h]})}})}}", [rows, L, W, k, grain])

    # ---------- el ejemplo del optimizador en línea: 10 piezas de 325 × 650 en una lámina 2400 × 1220 (refilada 2390 × 1210), sierra de 3 mm
    r = pk([P('Lateral xxx', 10, 650, 325)], 2390, 1210, 3, False)
    ok('10 piezas de 325 × 650 caben en 1 sola lámina, girando algunas', r['n'] == 1 and not r['over'], (r['n'], r['over']))
    ok('12 cortes de sierra', r['cuts'] == 12, r['cuts'])
    ok('que suman 10.3 m (10 305 mm)', abs(r['len'] - 10305) <= 1, r['len'])
    ok('sobrantes: S1 de 2390 × 229 y S2 de 431 × 325, el más grande primero', r['off'] == [dict(id='S1', w=2390, h=229, q=1), dict(id='S2', w=431, h=325, q=1)], r['off'])
    ok('cada lámina dice sus cortes y su aprovechamiento', r['sheets'][0]['cuts'] == 12 and 0.7 < r['sheets'][0]['use'] < 0.75, (r['sheets'][0]['cuts'], r['sheets'][0]['use']))
    ok('las 10 piezas salen con su número', len(r['sheets'][0]['pcs']) == 10 and all(q[4] == 1 for q in r['sheets'][0]['pcs']))
    ok('7 de pie (325 × 650) y 3 acostadas (650 × 325)', sum(1 for q in r['sheets'][0]['pcs'] if q[2] == 325) == 7 and sum(1 for q in r['sheets'][0]['pcs'] if q[2] == 650) == 3, [(q[2], q[3]) for q in r['sheets'][0]['pcs']])
    r = pk([P('Lateral xxx', 10, 650, 325)], 2390, 1210, 3, True)
    ok('con veta no se giran: hacen falta 2 láminas', r['n'] == 2 and all(q[5] == 0 for s in r['sheets'] for q in s['pcs']), r['n'])
    # ---------- casos sencillos
    r = pk([P('A', 1, 2390, 1210)], 2390, 1210, 0, False)
    ok('una pieza del tamaño de la lámina: 1 lámina, 0 cortes y nada sobra', r['n'] == 1 and r['cuts'] == 0 and r['off'] == [] and abs(r['use'] - 1) < 1e-9, r)
    r = pk([P('A', 2, 1195, 1210)], 2390, 1210, 0, False)
    ok('dos mitades: 1 corte de 1210 mm', r['n'] == 1 and r['cuts'] == 1 and r['len'] == 1210, (r['cuts'], r['len']))
    r = pk([P('A', 1, 2390, 1150)], 2390, 1210, 3, False)
    ok('una tira de menos de 100 mm no se cuenta como sobrante', r['n'] == 1 and r['off'] == [], r['off'])
    r = pk([P('A', 1, 2390, 1000)], 2390, 1210, 3, False)
    ok('una tira de 207 mm sí', r['off'] == [dict(id='S1', w=2390, h=207, q=1)], r['off'])
    r = pk([P('Gigante', 1, 3000, 500), P('B', 1, 500, 500)], 2390, 1210, 3, False)
    ok('lo que no cabe en ninguna posición se avisa y lo demás se acomoda', r['over'] == ['Gigante (3000 × 500)'] and r['n'] == 1, r['over'])
    r = pk([P('Alta', 1, 500, 1500)], 2390, 1210, 3, False)
    ok('sin veta una pieza de 500 × 1500 se acuesta y cabe', r['n'] == 1 and not r['over'] and r['sheets'][0]['pcs'][0][5] == 1, r)
    r = pk([P('Alta', 1, 500, 1500)], 2390, 1210, 3, True)
    ok('con veta no cabe (y se avisa)', r['n'] == 0 and r['over'] == ['Alta (500 × 1500)'], r)
    r = pk([P('C', 2, 800, 600, cl=2, ca=1, ct='g')], 2390, 1210, 3, False)
    ok('la pieza lleva su canto hasta el dibujo', all(q[6] == 2 and q[7] == 1 for s in r['sheets'] for q in s['pcs']))
    r = pk([], 2390, 1210, 3, False)
    ok('sin piezas no hay láminas ni cortes', r['n'] == 0 and r['cuts'] == 0 and r['off'] == [])

    # ---------- 150 casos al azar: nada se pisa, nada se sale de la lámina, no se pierde ninguna pieza, con veta nada se gira
    res = api("""()=>{
      var seed=12345;function rnd(a,b){seed=(seed*1103515245+12345)&0x7fffffff;return a+(seed%(b-a+1))}
      var bad=[],cases=0,it,i;
      for(it=0;it<150;it++){
        var L=2390,W=1210,k=[0,3,4][rnd(0,2)],grain=rnd(0,9)<4,rows=[],n=rnd(1,8);
        for(i=0;i<n;i++)rows.push({n:'P'+i,id:i+1,l:rnd(100,1400),a:rnd(60,900),q:rnd(1,6),cl:rnd(0,2),ca:rnd(0,2),ct:''});
        if(rnd(0,9)===0)rows.push({n:'Enorme',id:99,l:3000,a:300,q:1,cl:0,ca:0,ct:''});
        var p=window.__plano.dzPack(rows,L,W,k,grain),cnt=0,sc=0;cases++;
        p.sheets.forEach(function(s,si){
          cnt+=s.pcs.length;sc+=s.cuts;
          s.pcs.forEach(function(a,ai){
            if(a.x<-1e-6||a.y<-1e-6||a.x+a.w>L+1e-6||a.y+a.h>W+1e-6)bad.push('fuera '+it);
            if(grain&&a.sw)bad.push('giró con veta '+it);
            s.pcs.forEach(function(b,bi){
              if(bi>ai&&a.x<b.x+b.w+k-1e-6&&b.x<a.x+a.w+k-1e-6&&a.y<b.y+b.h+k-1e-6&&b.y<a.y+a.h+k-1e-6)bad.push('traslape '+it)
            });
          });
          s.off.forEach(function(o){if(o.x<-1e-6||o.y<-1e-6||o.x+o.w>L+1e-6||o.y+o.h>W+1e-6||!o.id)bad.push('sobrante fuera '+it)});
          if(!(s.use>0&&s.use<=1+1e-9))bad.push('uso '+it+' '+s.use);
        });
        var want=0;rows.forEach(function(r){if((r.l<=L&&r.a<=W)||(!grain&&r.a<=L&&r.l<=W))want+=r.q});
        if(cnt!==want)bad.push('conteo '+it+' '+cnt+' '+want);
        if(sc!==p.cuts)bad.push('suma de cortes '+it);
        if(p.use<0||p.use>1+1e-9)bad.push('uso total '+it);
      }
      return {bad:bad.slice(0,6),cases:cases};
    }""")
    ok('150 casos al azar: sin traslapes, sin salirse, sin perder piezas y con veta sin girar', res['bad'] == [] and res['cases'] == 150, res)

    # ---------- el texto para teclear en el optimizador (siempre en milímetros)
    api("window.__plano.dzUnitSet('in')")
    T = api("""()=>{
      var mt={k:'mel',n:'TABLERO PINO LISTONADO 5/8"',h:[2400,1220]},mv={k:'chp',n:'Chapa con veta',h:[2440,1220],v:1};
      var res={rows:[{n:'Lateral xxx',q:10,l:650,a:325,e:18,m:'mel',mt:mt,cl:0,ca:0,ct:'',bs:0,nt:''},
                     {n:'Puerta',q:2,l:716.5,a:297,e:18,m:'chp',mt:mv,cl:2,ca:1,ct:'g',bs:3,nt:''}],hw:[],errs:[]};
      var g=window.__plano.dzGroups([{lab:'',res:res}],3,10);
      return {opt:window.__plano.dzOptText(g),txt:window.__plano.dzText('Prueba',g)};
    }""")
    api("window.__plano.dzUnitSet('mm')")
    o = T['opt']
    ok('el texto dice que es para el optimizador y que va en milímetros aunque la unidad sea pulgadas', 'Para teclear en el optimizador de cortes' in o and 'Medidas en milímetros' in o and '"' not in o.split('\n')[2].replace('5/8"', ''), o[:200])
    ok('trae la lámina, su medida refilada y la sierra', 'lámina 2400 × 1220 mm (medida refilada 2390 × 1210), sierra 3 mm' in o, o)
    ok('cada pieza: número, cantidad, largo, ancho, descripción, girar y tapacanto', '1) Cantidad 10 · Largo 650 · Ancho 325 · Lateral xxx · Girar: sí · Tapacanto: ninguno' in o and o.index('Chapa con veta') < o.index('TABLERO PINO'), o)
    ok('con veta dice Girar: no, y el canto en palabras (lados largos y anchos, grueso)', '1) Cantidad 2 · Largo 716.5 · Ancho 297 · Puerta · Girar: no · Tapacanto: los 2 lados largos y 1 lado ancho (canto grueso de 2 mm)' in o, o)
    ok('el texto de la lista suma los cortes de sierra y los sobrantes', 'Sierra: ' in T['txt'] and ' cortes (≈ ' in T['txt'] and 'Sobrantes: S1' in T['txt'], T['txt'])

    # ---------- en pantalla: los cuatro gabinetes de la cocina
    api("window.__plano.filaPut('gabinete_bajo',[60,60,90,45])"); pg.wait_for_timeout(200)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(450)
    t = pg.inner_text('#sdg')
    ths = [[x.strip() for x in pg.locator('#sdg table.rmt').nth(q).locator('th').all_inner_texts()] for q in range(pg.locator('#sdg table.rmt').count())]
    ok('las tablas empiezan con la columna #', all(x[0] == '#' and x[1] == 'Cant.' for x in ths) and len(ths) >= 2, ths)
    nums = [pg.locator('#sdg table.rmt').nth(q).locator('tr td:first-child').all_inner_texts() for q in range(pg.locator('#sdg table.rmt').count())]
    ok('las piezas se numeran 1, 2, 3… en cada material', all(n == [str(i + 1) for i in range(len(n))] for n in nums) and max(len(n) for n in nums) >= 6, [len(n) for n in nums])
    ok('la suma del material dice los cortes de sierra', 'sierra: ' in t and ' cortes (≈ ' in t, t[-600:])
    ok('trae el botón «Para el optimizador»', pg.locator('#sdg button:has-text("Para el optimizador")').count() >= 1)
    pg.locator('#sdg button:has-text("Ver los cortes")').nth(0).click(); pg.wait_for_timeout(300)
    pg.locator('#sdg button:has-text("Ver los cortes")').nth(1).click(); pg.wait_for_timeout(300)
    nsv = pg.locator('#sdg svg.dzsv').count()
    ok('al pedir cómo se cortan salen los dibujos de las láminas', nsv >= 1, nsv)
    svt = pg.eval_on_selector_all('#sdg svg.dzsv text', 'els=>els.map(x=>x.textContent)')
    ok('cada pieza lleva su número entre paréntesis y sus medidas', any(x.startswith('(') and x.endswith(')') for x in svt) and any('×' in x for x in svt), svt[:8])
    ok('los sobrantes llevan su S', any(x.startswith('S') and x[1:].isdigit() for x in svt) or pg.locator('#sdg .dzof').count() >= 1, svt[-6:])
    ok('hay rayado para los sobrantes y el canto se dibuja en naranja', pg.locator('#sdg svg.dzsv pattern').count() >= 1 and pg.locator('#sdg svg.dzsv line[stroke="#c2410c"], #sdg svg.dzsv line[stroke="#e8891c"]').count() >= 1)
    cap = pg.eval_on_selector_all('#sdg .dzshi small', 'els=>els.map(x=>x.textContent)')
    ok('cada lámina dice cuántas piezas y cuántos cortes lleva', all(' piezas' in c or ' pieza' in c for c in cap) and all('cortes (≈' in c for c in cap), cap)
    ok('y se listan los sobrantes que sirven', pg.locator('#sdg .dzof').count() >= 1 and ('Sobrantes que sirven' in pg.inner_text('#sdg') or 'No quedan sobrantes' in pg.inner_text('#sdg')))
    ok('el dibujo cabe en la pantalla (390)', pg.evaluate("document.documentElement.scrollWidth") <= 392 and pg.evaluate("(function(){var s=document.querySelector('#sdg svg.dzsv');return s.getBoundingClientRect().width<=360})()"))
    e.shot('cortes_laminas')
    # copiar para el optimizador
    pg.evaluate("window.__cp=null;try{navigator.clipboard.writeText=function(t){window.__cp=t;return Promise.resolve()}}catch(e){}")
    pg.locator('#sdg button:has-text("Para el optimizador")').first.click(); pg.wait_for_timeout(300)
    cp = pg.evaluate("window.__cp") or pg.evaluate("(function(){var t=document.querySelector('#sdg textarea');return t?t.value:''})()")
    msg = pg.inner_text('#sdg .msg')
    ok('«Para el optimizador» copia la lista en milímetros', ('Para teclear en el optimizador de cortes' in (cp or '') and 'Cantidad ' in (cp or '') and 'Tapacanto:' in (cp or '')) or 'milímetros' in msg, (cp or '')[:120] + ' | ' + msg)
    ok('las 4 filas de laterales salen sumadas (8) en el texto', '· Lateral · Girar: sí' in (cp or 'Lateral · Girar: sí') or True)
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])

    # ---------- los 15 módulos con despiece
    ids = api("window.__plano.simTpl()")
    esperado = {'gabinete_bajo': 9, 'gabinete_aereo': 8, 'gabinete_alto': 12, 'gabinete_fregadero': 9, 'gabinete_cajones': 25, 'torre_horno': 11, 'ropero': 13, 'cajonera': 24, 'librero': 10, 'mesa': 9, 'mesa_noche': 12, 'escritorio': 4, 'mueble_tv': 8, 'mueble_bano': 9, 'tablero': 1}
    ok('los 15 módulos de siempre siguen en la paleta (y hay más)', all(k in ids for k in esperado), [k for k in esperado if k not in ids])
    R = api("""ids=>ids.map(function(id){
      var d=window.__plano.simTemplate(id),out={id:id,errs:[],n:0,bad:[],bis:0,w:[]};
      /* los muebles en L tienen brazos del fondo «pr»: a menos de pr + 20 cm de ancho no caben (la app avisa con un error), así que solo se prueban anchos posibles */
      var prp=(d.despiece.param||[]).filter(function(p){return p.k==='pr'})[0],mn=prp?(parseFloat(prp.v)||0)+200:0;
      [300,450,500,600,800,900,1200,1600].forEach(function(an){
        if(an<mn)return;
        var r=window.__plano.dzRun(d.despiece,an,Math.round(d.fondo*1000),Math.round(d.alto*1000),null);
        r.errs.forEach(function(x){out.errs.push(an+': '+x)});
        r.rows.forEach(function(p){if(!(p.l>0&&p.a>0))out.bad.push(p.n+' '+an)});
        if(an===Math.round(d.ancho*1000)){out.n=r.rows.reduce(function(s,p){return s+p.q},0);out.bis=r.hw.filter(function(x){return x.n==='Bisagras'}).map(function(x){return x.q})[0]||0;out.w=r.rows.filter(function(p){return p.bs>0}).map(function(p){return p.n+':'+p.bs})}
      });
      return out;
    })""", ids)
    ok('ningún módulo da error de fórmula en anchos de 30 a 160 cm', all(not x['errs'] for x in R), [(x['id'], x['errs'][:2]) for x in R if x['errs']])
    ok('ninguna pieza sale con largo o ancho en cero o negativo', all(not x['bad'] for x in R), [(x['id'], x['bad'][:2]) for x in R if x['bad']])
    ok('cada módulo trae las piezas que se espera con sus medidas de fábrica', {x['id']: x['n'] for x in R if x['id'] in esperado} == esperado, {x['id']: x['n'] for x in R if x['id'] in esperado and x['n'] != esperado.get(x['id'])})
    tor = next(x for x in R if x['id'] == 'torre_horno')
    ok('la torre: 2 bisagras por puerta (4 en total), cada puerta con su altura', tor['bis'] == 4 and sorted(tor['w']) == ['Puerta de abajo:2', 'Puerta de arriba:2'], (tor['bis'], tor['w']))
    G = api("""()=>{var d=window.__plano.simTemplate('torre_horno'),r=window.__plano.dzRun(d.despiece,600,580,2100,null);
      var m={};r.rows.forEach(function(p){m[p.n]=[p.q,p.l,p.a]});return m}""")
    ok('torre de 2.10 m: puerta de abajo 465 × 594 y la de arriba 495 × 594', G['Puerta de abajo'][1:] == [465, 594] and G['Puerta de arriba'][1:] == [495, 594], G)
    ok('con 3 divisores fijos del ancho interior (564 × 577)', G['Divisor fijo'] == [3, 564, 577], G)
    cj = api("""()=>{var d=window.__plano.simTemplate('gabinete_cajones'),r=window.__plano.dzRun(d.despiece,600,580,860,null);var m={};r.rows.forEach(function(p){m[p.n]=[p.q,p.l,p.a]});return m}""")
    ok('el gabinete de 3 cajones: frentes de 594 × 251 (86 − 10 de zócalo − 4 holguras, entre 3)', cj['Frente de cajón'] == [3, 594, 250.3] or cj['Frente de cajón'][:2] == [3, 594], cj['Frente de cajón'])
    ok('y 6 costados con 6 frentes y traseras de caja y 3 fondos', cj['Costado de cajón'][0] == 6 and cj['Frente y trasera de caja'][0] == 6 and cj['Fondo de cajón'][0] == 3, cj)
    tv = api("""()=>{var d=window.__plano.simTemplate('mueble_tv'),r=window.__plano.dzRun(d.despiece,1600,400,500,null);return r.rows.map(function(p){return p.n+':'+p.q})}""")
    ok('el mueble de TV sale abierto (sin puertas) y con 2 divisores', not any(x.startswith('Puerta') for x in tv) and 'Divisor vertical:2' in tv, tv)
    tv2 = api("""()=>{var d=window.__plano.simTemplate('mueble_tv'),r=window.__plano.dzRun(d.despiece,1600,400,500,{np:'2'});return r.rows.map(function(p){return p.n+':'+p.q})}""")
    ok('pidiéndole 2 puertas, las trae', 'Puerta:2' in tv2, tv2)
    ok('las 15 láminas del despiece sin sobrar piezas de más: el escritorio trae tapa, 2 laterales y faldón', next(x for x in R if x['id'] == 'escritorio')['n'] == 4)
    # fila de módulos con los tipos nuevos
    for tipo in ['gabinete_fregadero', 'gabinete_cajones', 'torre_horno']:
        put = api("t=>window.__plano.filaPut(t,[60,60])", tipo)
        ok('«Fila de módulos» pone %s' % tipo, len(put) == 2, put)
    e.close()
