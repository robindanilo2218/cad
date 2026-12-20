import sys, json, re, base64; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# un despiece de prueba: dos materiales (uno con veta), canto, bisagras, varios muebles y herrajes
MK = """()=>{
  var mt={k:'mel',n:'Melamina blanca',h:[2440,1220]},mv={k:'chp',n:'Chapa con veta',h:[2440,1220],v:1};
  var A={rows:[{n:'Lateral',q:10,l:650,a:325,e:18,m:'mel',mt:mt,cl:0,ca:0,ct:'',bs:0,nt:''},
               {n:'Puerta con un nombre largo para ver cómo se parte en dos renglones',q:2,l:716.5,a:297,e:18,m:'chp',mt:mv,cl:2,ca:1,ct:'g',bs:3,nt:'lleva jaladera'},
               {n:'Repisa',q:4,l:560,a:300,e:18,m:'mel',mt:mt,cl:1,ca:0,ct:'d',bs:0,nt:''}],
         hw:[{n:'Bisagra',q:6,u:'pza',nt:''},{n:'Tornillo 5 × 50',q:48,u:'pza',nt:'para el armado'}],errs:[]};
  var B={rows:[{n:'Lateral',q:6,l:780,a:560,e:18,m:'mel',mt:mt,cl:0,ca:0,ct:'',bs:0,nt:''},
               {n:'Fondo',q:2,l:2300,a:1100,e:18,m:'mel',mt:mt,cl:0,ca:0,ct:'',bs:0,nt:''}],hw:[{n:'Bisagra',q:4,u:'pza',nt:''}],errs:[]};
  return window.__plano.dzGroups([{lab:'Cocina',res:A},{lab:'Baño',res:B}],3,10);
}"""

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    pg.evaluate("window.__plano.dzUnitSet('mm')")
    pg.evaluate("window.G0=(" + MK + ")();window.G0.multi=true")

    # ---------- las hojas
    P = api("()=>window.__plano.dzpBuild(window.G0,'Cocina y baño').map(function(x){return {t:x.t,w:x.w,h:x.h,n:x.its?x.its.length:0,si:x.si}})")
    nl = api("()=>window.G0.groups.reduce(function(a,g){return a+(g.pack?g.pack.n:0)},0)")
    ok('la primera hoja es una lista vertical (carta) con renglones', P[0]['t'] == 'lista' and P[0]['w'] == 850 and P[0]['h'] == 1100 and P[0]['n'] >= 8, P[0])
    ok('hay una hoja horizontal por cada lámina que hace falta (%d)' % nl, nl >= 2 and sum(1 for x in P if x['t'] == 'lam') == nl and all(x['w'] == 1100 and x['h'] == 850 for x in P if x['t'] == 'lam'), [(x['t'], x['w'], x['h']) for x in P])
    ok('las hojas de láminas van después de las de la lista', [x['t'] for x in P] == sorted([x['t'] for x in P], key=lambda t: 0 if t == 'lista' else 1), [x['t'] for x in P])

    # ---------- imprimir: arma las hojas en vector
    pg.evaluate("window.print=function(){window.__printed=(window.__printed||0)+1}")
    n0 = pg.evaluate("window.__printed||0")
    pg.evaluate("window.__plano.dzpPrint(window.G0,'Cocina y baño',function(m,b){window.__say=m})")
    pg.wait_for_timeout(200)
    nsh = pg.evaluate("document.querySelectorAll('#printRoot .sheet').length")
    ok('imprimir arma una hoja por página y abre la impresión', nsh == len(P) and pg.evaluate("window.__printed") == n0 + 1, (nsh, len(P), n0, pg.evaluate("window.__printed")))
    sizes = pg.evaluate("[...document.querySelectorAll('#printRoot .sheet')].map(s=>s.style.width+' '+s.style.height)")
    ok('cada hoja con su papel: carta vertical y carta horizontal', set(sizes) == {'8.5in 11in', '11in 8.5in'}, set(sizes))
    css = pg.evaluate("document.getElementById('printPages').textContent")
    ok('cada tamaño de papel lleva su @page', '@page p850x1100' in css and '@page p1100x850' in css, css[:200])
    T = pg.evaluate("[...document.querySelectorAll('#printRoot .sheet')].map(s=>[...s.querySelectorAll('svg text')].map(t=>t.textContent))")
    allt = ' | '.join(' | '.join(x) for x in T)
    ok('la lista dice «Para comprar», los materiales y las piezas', 'Para comprar' in allt and 'Melamina blanca · 18 mm' in allt and 'Chapa con veta · 18 mm' in allt and 'Lateral' in allt, T[0][:12])
    ok('trae el canto con su espesor (0.4 y 2), bisagras y el mueble de donde viene', '2' in T[0] and '0.4' in T[0] and '[Cocina]' in allt and '[Baño]' in allt, [x for x in T[0] if x in ('2', '0.4', '3') or x.startswith('[')])
    ok('el nombre largo se parte en dos renglones (sin salirse)', any(x.startswith('Puerta con un nombre') for x in T[0]) and not any(len(x) > 62 for x in T[0] if x.startswith('Puerta')), [x for x in T[0] if x.startswith('Puerta') or 'renglones' in x])
    ok('el total dice piezas, m², láminas, aprovechamiento y sierra', any('piezas ·' in x and 'm²' in x for x in T[0]) and any('aprovecha' in x and 'sierra:' in x for x in T[0]), [x for x in T[0] if 'aprovecha' in x])
    ok('los herrajes van en la lista', 'Herrajes' in allt and any('Bisagra' in x for x in T[0]), [x for x in T[0] if 'Bisagra' in x])
    li = next(i for i, x in enumerate(P) if x['t'] == 'lam')
    ok('la hoja de la lámina lleva su número, sus piezas, las tiras y los sobrantes', any(x.startswith('Lámina 1 de') for x in T[li]) and any(x.startswith('(') and x.endswith(')') for x in T[li]) and any(x.startswith('T1 · alto') for x in T[li]) and any(x.startswith('Sobrantes que sirven') for x in T[li]) and any(re.fullmatch(r'S\d+', x) for x in T[li]), T[li][:14])
    ok('cada hoja dice su página', all(('Página %d de %d' % (i + 1, len(P))) in T[i] for i in range(len(P))), [x for x in T[-1] if x.startswith('Página')])
    ok('cada hoja trae el pie con «cálculo aproximado»', all(any('cálculo aproximado' in x for x in t) for t in T))
    # las piezas de la lámina dibujadas: cuántos rectángulos hay (piezas + sobrantes + lámina)
    nrect = pg.evaluate("[...document.querySelectorAll('#printRoot .sheet')].map(s=>s.querySelectorAll('svg rect').length)")
    pcs = api("()=>window.G0.groups.map(function(g){return g.pack?g.pack.sheets.map(function(s){return s.pcs.length+s.off.length}):[]}).reduce(function(a,b){return a.concat(b)},[])")
    ok('cada lámina dibuja todas sus piezas y sobrantes', all(nrect[li + i] >= pcs[i] + 1 for i in range(len(pcs))), (nrect, pcs))
    ok('el rayado de los sobrantes y el corte a lo largo punteado están', pg.evaluate("document.querySelectorAll('#printRoot pattern').length") >= 1 and pg.evaluate("document.querySelectorAll('#printRoot line[stroke-dasharray]').length") >= 1)
    # el texto no se sale de la hoja
    out = pg.evaluate("""()=>{var bad=[];[...document.querySelectorAll('#printRoot .sheet')].forEach(function(s,si){var vb=s.querySelector('svg').viewBox.baseVal;
      [...s.querySelectorAll('svg text')].forEach(function(t){var x=+t.getAttribute('x'),y=+t.getAttribute('y'),an=t.getAttribute('text-anchor'),w=t.getComputedTextLength?t.getComputedTextLength():0;
        var l=an==='end'?x-w:(an==='middle'?x-w/2:x),r=an==='end'?x:(an==='middle'?x+w/2:x+w);
        if(l<20||r>vb.width-20||y<10||y>vb.height-10)bad.push([si,t.textContent.slice(0,30),Math.round(l),Math.round(r),Math.round(y)])})});return bad.slice(0,8)}""")
    ok('ningún texto se sale de la hoja', out == [], out)

    # ---------- unas fotos de las hojas
    pg.emulate_media(media='print')
    for i in (0, 1, len(P) - 1):
        pg.locator('#printRoot .sheet').nth(i).screenshot(path='/home/claude/cad/shots/dzp_%d.png' % i)
    pg.emulate_media(media='screen')

    # ---------- el PDF
    info = pg.evaluate("""()=>window.__plano.dzpBlob(window.G0,'Cocina y baño',null).then(function(b){return b.arrayBuffer().then(function(ab){
        var u=new Uint8Array(ab),s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return {n:u.length,b64:btoa(s),type:b.type}})})""")
    raw = base64.b64decode(info['b64'])
    ok('el PDF es un PDF (%d KB)' % (len(raw) // 1024), raw[:8] == b'%PDF-1.4' and info['type'] == 'application/pdf' and raw.rstrip().endswith(b'%%EOF'), raw[:8])
    cnt = re.search(rb'/Count (\d+)', raw)
    ok('tiene una página por hoja (%d)' % len(P), cnt and int(cnt.group(1)) == len(P), cnt and cnt.group(1))
    mb = re.findall(rb'/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]', raw)
    ok('las páginas son carta vertical y carta horizontal', set(mb) == {(b'612', b'792'), (b'792', b'612')}, set(mb))
    hexs = re.findall(rb'<([0-9a-f]+)> Tj', raw)
    txt = ' | '.join(bytes.fromhex(h.decode()).decode('latin-1') for h in hexs)
    ok('el PDF lleva el texto buscable y copiable', 'Despiece' in txt and 'Lámina 1 de' in txt and 'Melamina blanca' in txt and 'Para comprar' in txt, txt[:160])
    ok('no se queda pegado: el PDF de nuevo es el mismo (en caché)', pg.evaluate("()=>window.__plano.dzpBlob(window.G0,'Cocina y baño',null).then(function(b){return b.size})") == len(raw))
    ok('sin errores en la consola', not e.errs, e.errs[:3])
    e.close() if hasattr(e, 'close') else None
