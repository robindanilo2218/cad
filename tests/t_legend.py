import sys, json, subprocess; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
ORDER = ["ac","vent","ext","ducha","cal","bomba","est","sw2","sw3","gfci","tv","dat","apl","ref","emerg","lin","timb","caja","med"]
CHECK = """(()=>{
  const svg=document.querySelector('#stage svg');
  const out=[];
  svg.querySelectorAll('text').forEach(t=>{
    let b; try{b=t.getBBox()}catch(e){return}
    if(b.y>835 && b.x<505 && b.y<1100){ out.push({t:t.textContent,x:b.x,y:b.y,w:b.width,h:b.height}) }
  });
  return out;
})()"""
def boxes_overlap(a,b):
    ah,bh=a['h']*.72,b['h']*.72; ay,by=a['y']+a['h']*.14,b['y']+b['h']*.14
    return not (a['x']+a['w']<=b['x']+0.5 or b['x']+b['w']<=a['x']+0.5 or ay+ah<=by+0.5 or by+bh<=ay+0.5)
def scenario(e, pg, base, types, wins=True, label=''):
    st = json.loads(base)
    st['syms'] = [s for s in st['syms'] if s['t'] in ('t120','luz','sw','t240','tab')]
    for i,t in enumerate(types):
        st['syms'].append({'id':'q%d'%i,'t':t,'x':120+(i%12)*55,'y':120+(i//12)*60,'on':1})
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(250)
    T = pg.evaluate(CHECK)
    bad = []
    for i in range(len(T)):
        for j in range(i+1,len(T)):
            if boxes_overlap(T[i],T[j]) and T[i]['t']!='Leyenda' and T[j]['t']!='Leyenda': bad.append((T[i]['t'],T[j]['t']))
    right = max(b['x']+b['w'] for b in T)
    low = max(b['y']+b['h'] for b in T)
    ok(label+' legend texts do not overlap', not bad, bad[:4])
    ok(label+' legend stays left of the notes (x<=516)', right<=516, round(right,1))
    ok(label+' legend ends above the page bottom (y<=1092)', low<=1092, round(low,1))
    return T
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(900)
    pg = e.pg
    base = pg.evaluate("window.__plano.state()")
    T = scenario(e, pg, base, [], label='base:')
    ok('base legend unchanged: label x=170', any(abs(b['x']-170)<2 and b['t']=='Luminaria de techo' for b in T), [b for b in T if b['t']=='Luminaria de techo'])
    scenario(e, pg, base, ['ac','vent'], label='5-6 rows:')
    scenario(e, pg, base, ['ac','vent','ext','ducha'], label='8 rows:')
    scenario(e, pg, base, ['ac','vent','ext','ducha','cal','bomba','est','tv'], label='12 rows:')
    T13 = scenario(e, pg, base, ['ac','vent','ext','ducha','cal','bomba','est','tv','dat'], label='13 rows:')
    ok('13 rows are in two columns', len({round(b['x']) for b in T13 if b['t'] in ('Ventana','Luminaria de techo','Aire acondicionado')})>=2 or any(b['x']>300 for b in T13), sorted({round(b['x']) for b in T13})[:12])
    e.shot('legend_14')
    scenario(e, pg, base, ORDER[:14], label='14 types:')
    T24 = scenario(e, pg, base, ORDER, label='19 types:')
    ok('all names present in 24 rows', any('Medidor' in b['t'] for b in T24), [b['t'] for b in T24][-6:])
    # also with every base type: 5 + 19 + window + tachado = 26 -> "y N más"
    st = json.loads(base)
    st['syms'] += [{'id':'z1','t':'t240','x':100,'y':100,'on':1},{'id':'z2','t':'tab','x':140,'y':100,'on':1}]
    for i,t in enumerate(ORDER): st['syms'].append({'id':'q%d'%i,'t':t,'x':120+(i%12)*55,'y':180+(i//12)*60,'on':1})
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(250)
    T26 = pg.evaluate(CHECK)
    ok('26 rows: last line says how many more', any('más (ver la Lista)' in b['t'] for b in T26), [b['t'] for b in T26][-3:])
    e.shot('legend_26')
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    pg.pdf(path='out/legend26.pdf', prefer_css_page_size=True, print_background=True)
    ok('no console errors', not e.errs, e.errs)
    e.close()
txt = subprocess.run(['pdftotext','-f','1','-l','1','-layout','out/legend26.pdf','-'],capture_output=True,text=True).stdout
ok('PDF legend has the last-line text', 'más (ver la Lista)' in txt, txt[-300:])
subprocess.run(['pdftoppm','-r','110','-f','1','-l','1','-x','80','-y','930','-W','860','-H','330','-png','out/legend26.pdf','shots/legend26_pdf'])
