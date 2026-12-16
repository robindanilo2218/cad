import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def ok(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
    if not cond: fails.append(name)
ORDER = ["ac","vent","ext","ducha","cal","bomba","est","sw2","sw3","gfci","tv","dat","apl","ref","emerg","lin","timb","caja","med"]
with sync_playwright() as p:
    for (w,h) in [(360,740),(390,844),(412,915)]:
        e=Ed(p,w=w,h=h).open(700); pg=e.pg
        tag='%d'%w
        ok('no horizontal page overflow '+tag, pg.evaluate("document.scrollingElement.scrollWidth<=innerWidth+1"))
        hint = pg.evaluate("(()=>{const x=document.getElementById('hint');if(x.hidden)return null;const b=x.getBoundingClientRect();return {l:b.left,r:b.right,sh:x.scrollHeight,ch:x.clientHeight,sw:x.scrollWidth,cw:x.clientWidth,t:x.textContent}})()")
        print('hint', hint)
        ok('first hint not clipped '+tag, hint is None or (hint['sh']<=hint['ch']+1 and hint['sw']<=hint['cw']+1 and hint['l']>=0 and hint['r']<=w), hint)
        # toolbar
        nav = pg.evaluate("(()=>{const n=document.getElementById('tools');const bs=[...n.querySelectorAll('.tl')];return {sw:n.scrollWidth,cw:n.clientWidth,n:bs.length,names:bs.map(b=>b.textContent.trim()),minw:Math.min(...bs.map(b=>b.getBoundingClientRect().width)),h:Math.min(...bs.map(b=>b.getBoundingClientRect().height))}})()")
        print('toolbar', nav)
        ok('toolbar has 15 buttons incl AC, Más and Cuarto '+tag, nav['n']==15 and 'Cuarto' in nav['names'] and any(x.endswith('AC') for x in nav['names']) and 'Más' in nav['names'], nav['names'])
        ok('toolbar buttons are big enough '+tag, nav['minw']>=44 and nav['h']>=44, (nav['minw'],nav['h']))
        pg.evaluate("document.querySelector('#tools [data-tool=\"mas\"]').scrollIntoView({inline:'center'})"); pg.wait_for_timeout(80)
        vis = pg.evaluate("(()=>{const n=document.getElementById('tools').getBoundingClientRect();const b=document.querySelector('#tools [data-tool=\"mas\"]').getBoundingClientRect();return b.left>=n.left-1&&b.right<=n.right+1})()")
        ok('Más reachable by scrolling the bar '+tag, vis)
        # palette
        pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(150)
        box = pg.evaluate("(()=>{const d=document.getElementById('dlg');const b=d.querySelector('.box').getBoundingClientRect();return {l:b.left,r:b.right,t:b.top,b:b.bottom,sh:d.querySelector('.box').scrollHeight,ch:d.querySelector('.box').clientHeight}})()")
        print('palette box', box)
        ok('palette fits the screen width '+tag, box['l']>=0 and box['r']<=w, (box['l'],box['r']))
        ok('palette fits the screen height '+tag, box['t']>=0 and box['b']<=h, (box['t'],box['b']))
        pb = pg.evaluate("(()=>[...document.querySelectorAll('#dlg .pb')].map(b=>({t:b.textContent.trim().slice(0,22),w:Math.round(b.getBoundingClientRect().width),h:Math.round(b.getBoundingClientRect().height),ow:b.scrollWidth>b.clientWidth+1,oh:b.scrollHeight>b.clientHeight+1})))()")
        ok('palette buttons not clipped '+tag, not any(x['ow'] or x['oh'] for x in pb), [x for x in pb if x['ow'] or x['oh']][:3])
        ok('palette buttons are 3 per row, wide enough '+tag, min(x['w'] for x in pb)>=80, min(x['w'] for x in pb))
        pg.evaluate("(()=>{const bx=document.querySelector('#dlg .box');bx.scrollTop=bx.scrollHeight})()"); pg.wait_for_timeout(80)
        cl = pg.evaluate("(()=>{const b=[...document.querySelectorAll('#dlg .acts button')].find(x=>x.textContent.trim()==='Cerrar');if(!b)return null;const r=b.getBoundingClientRect();return {t:r.top,b:r.bottom}})()")
        ok('Cerrar visible after scrolling the palette '+tag, cl and cl['t']>=0 and cl['b']<=h, cl)
        if w==360: e.shot('l3_palette_360')
        # choose the longest short name: Extractor -> Más button content
        pg.click('#dlg .pb[data-sym="ext"]'); pg.wait_for_timeout(120)
        b = pg.evaluate("(()=>{const b=document.querySelector('#tools [data-tool=\"mas\"]');return {t:b.textContent.trim(),ow:b.scrollWidth>b.clientWidth+1,w:b.getBoundingClientRect().width,on:b.classList.contains('on')}})()")
        ok('Más shows Extractor and is on '+tag, b['t']=='Extractor' and b['on'] and not b['ow'], b)
        for sh in ('Reflector','Calent.','Emerg.','Medidor','Timbre'):
            key={'Reflector':'ref','Calent.':'cal','Emerg.':'emerg','Medidor':'med','Timbre':'timb'}[sh]
            pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(60); pg.click('#dlg .pb[data-sym="%s"]'%key); pg.wait_for_timeout(60)
            b = pg.evaluate("(()=>{const b=document.querySelector('#tools [data-tool=\"mas\"]');return {t:b.querySelector('span').textContent.trim(),ow:b.scrollWidth>b.clientWidth+1}})()")
            ok('Más label fits for %s %s'%(sh,tag), b['t']==sh and not b['ow'], b)
        # place an AC and open its card
        e.tool('select')
        pg.evaluate("window.__plano.selone('sym', %s)" % json.dumps(e.S()['syms'][0]['id'])); pg.wait_for_timeout(80)
        e.tool('ac')
        spot=None
        r = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        for y in range(120,1100,40):
            for x in range(120,820,40):
                cx_,cy_=e.c(x,y)
                if r[0]+20<cx_<r[0]+r[2]-20 and r[1]+60<cy_<r[1]+r[3]*0.45 and pg.evaluate("(a)=>!window.__plano.pick(a[0],a[1],true)",[x,y]): spot=(x,y);break
            if spot: break
        e.tap(*spot); pg.wait_for_timeout(100)
        e.tool('select')
        acid=[s for s in e.S()['syms'] if s['t']=='ac'][0]
        pg.evaluate("(i)=>window.__plano.selone('sym',i)", acid['id']); pg.wait_for_timeout(120)
        hc = pg.evaluate("document.getElementById('insp').getBoundingClientRect().height")
        ok('AC card is compact '+tag+' (h=%d)'%hc, hc<=170, hc)
        ok('AC card within width '+tag, pg.evaluate("(()=>{const r=document.getElementById('insp');return r.scrollWidth<=r.clientWidth+1})()"))
        if w==360: e.shot('l3_card_360')
        # list tab with many new rows
        st=json.loads(pg.evaluate("window.__plano.state()"))
        for i,t in enumerate(ORDER): st['syms'].append({'id':'q%d'%i,'t':t,'x':120+(i%12)*55,'y':180+(i//12)*60,'on':1})
        pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)
        pg.click('#tabList'); pg.wait_for_timeout(250)
        ok('list has no horizontal overflow '+tag, pg.evaluate("(()=>{const v=document.getElementById('viewList');return v.scrollWidth<=v.clientWidth+1})()"))
        ok('page has no horizontal overflow in list '+tag, pg.evaluate("document.scrollingElement.scrollWidth<=innerWidth+1"))
        if w==390: e.shot('l3_list_390')
        pg.click('#tabPlan'); pg.wait_for_timeout(150)
        ok('no console errors '+tag, not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs)
        e.close()
print('FALLAS:', fails if fails else 'ninguna')
