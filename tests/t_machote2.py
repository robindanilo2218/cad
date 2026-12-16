import sys, json
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)

def S(pg): return pg.evaluate("JSON.parse(window.__plano.state())")
def G(pg): return pg.evaluate("(()=>{const g=window.__plano.get();return {ms:g.ms,sel:g.sel,tool:g.tool,view:g.view}})()")
def mc(pg): return pg.evaluate("window.__plano.mac()")
def menu_item(pg, text):
    if pg.is_hidden('#menu'):
        pg.click('#bMenu'); pg.wait_for_timeout(80)
    pg.click('#menu button:has-text("%s")' % text); pg.wait_for_timeout(150)

with sync_playwright() as p:
    ed=Ed(p).open(900); pg=ed.pg
    base=S(pg)

    # ---------- atajo "Machote" desde la barra de varias piezas, con un grupo ----------
    ed.tool('multi'); ed.drag(140,160,410,470,steps=10); pg.wait_for_timeout(100)
    g=G(pg); n=len(g['ms']['items']) if g['ms'] else 0
    chk('marquee picked several pieces', n>=3, n)
    pg.click('#insp .bt:has-text("Agrupar")'); pg.wait_for_timeout(120)
    g=G(pg); oldg=g['ms']['g']
    chk('group created', bool(oldg))
    chk('Machote shortcut sits in the title row', pg.locator('#insp .ti .hb .bt:has-text("Machote")').count()==1)
    r=pg.evaluate("(()=>{const i=document.getElementById('insp').getBoundingClientRect();const b=document.querySelector('#insp .ti .hb .bt').getBoundingClientRect();return {ih:i.height,bt:b.top,it:i.top,br:b.right,ir:i.right}})()")
    chk('card stays compact (<=170px, con la fila de Altura)', r['ih']<=170, r)
    chk('button inside the card', r['br']<=r['ir'] and r['bt']>=r['it'], r)
    ed.shot('mac2_00_bar')
    pg.click('#insp .ti .hb .bt:has-text("Machote")'); pg.wait_for_timeout(300)
    chk('dialog opened', pg.is_visible('#dlg .box'))
    chk('name field focused', pg.evaluate("document.activeElement&&document.activeElement.classList.contains('vname')"))
    what=pg.inner_text('#mcWhat')
    chk('what: selection', 'lo que tienes elegido' in what, what)
    pg.keyboard.type('Esquina con tomas'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    m=mc(pg)
    chk('saved with Enter', len(m['items'])==1 and m['items'][0]['name']=='Esquina con tomas', [x['name'] for x in m['items']])
    fr=json.loads(m['items'][0]['json'])
    gs=[o.get('g') for k in ('syms','txts','dims','walls','wins') for o in fr[k]]
    chk('fragment keeps the grouping', len(gs)>=3 and len(set(x for x in gs if x))==1 and oldg not in [None] , (gs[:5],))
    chk('fragment group id is a single shared id', len([x for x in gs if x])>=2)
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(100)
    pg.click('#insp .bt:has-text("Listo")'); pg.wait_for_timeout(100)

    # ---------- ponerlo: llega agrupado con un grupo nuevo ----------
    before=S(pg)
    mid=m['items'][0]['id']
    ok=pg.evaluate("window.__plano.macPut(%s)"%json.dumps(mid)); pg.wait_for_timeout(250)
    aft=S(pg)
    new=[o for k in ('syms','txts','dims','walls','wins') for o in aft[k] if o['id'] not in {x['id'] for kk in ('syms','txts','dims','walls','wins') for x in before[kk]}]
    ng={o.get('g') for o in new if o.get('g')}
    chk('placed ok with new pieces', ok and len(new)>=3, len(new))
    chk('new group id (different from the original one)', len(ng)==1 and oldg not in ng, (ng,oldg))
    chk('original group untouched', len([o for k in ('syms','txts','dims','walls','wins') for o in aft[k] if o.get('g')==oldg])==len([o for k in ('syms','txts','dims','walls','wins') for o in before[k] if o.get('g')==oldg]))
    g=G(pg)
    chk('placed group is selected as a group', g['ms'] and g['ms']['g'] in ng, g['ms'] and g['ms']['g'])
    # drag it by a symbol: the whole group moves together
    nsy=[o for o in aft['syms'] if o.get('g') in ng]
    if nsy:
        s0=nsy[0]; pos0={o['id']:(o['x'],o['y']) for o in nsy}
        ed.drag(s0['x'],s0['y'],s0['x']+50,s0['y']+40); pg.wait_for_timeout(120)
        a2=S(pg); d0=None; same=True
        for o in a2['syms']:
            if o['id'] in pos0:
                d=(round(o['x']-pos0[o['id']][0],1),round(o['y']-pos0[o['id']][1],1))
                if d0 is None: d0=d
                same=same and d==d0
        chk('dragging moves the whole placed group by the same amount', same and d0 and abs(d0[0])>20, d0)

    # ---------- una ventana sola no se guarda ----------
    pg.evaluate("window.__plano.load(%s)"%json.dumps(json.dumps(base))); pg.wait_for_timeout(100)
    ed.tool('multi'); ed.tap(193,741.7); pg.wait_for_timeout(80)
    g=G(pg)
    chk('only a window is selected', g['ms'] and len(g['ms']['items'])==1 and g['ms']['items'][0]['kind']=='win', g['ms'])
    menu_item(pg,'Machotes y cuartos')
    what=pg.inner_text('#mcWhat')
    chk('window alone is not saved', 'ventana no se guarda sola' in what, what)
    pg.fill('#dlg .vname','solo ventana'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(150)
    chk('save refused with a message', len(mc(pg)['items'])==1 and 'ventana' in pg.inner_text('#dlg .msg.mm >> nth=1'), pg.inner_text('#dlg')[-250:])
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(80)
    # ... pero con su pared sí (la ventana viaja con la pared)
    ed.tap(193,741.7); pg.wait_for_timeout(60)        # quita la ventana
    # busca un punto libre de una pared que tenga ventana
    spot=None
    for w in base['walls']:
        if not any(v['w']==w['id'] for v in base['wins']): continue
        a=base['nodes'][w['a']]; b=base['nodes'][w['b']]
        for t_ in [i/20 for i in range(1,20)]:
            x_=a['x']+(b['x']-a['x'])*t_; y_=a['y']+(b['y']-a['y'])*t_
            pk=pg.evaluate("window.__plano.pick(%f,%f)"%(x_,y_))
            if pk and pk.get('kind')=='wall' and pk.get('id')==w['id']: spot=(x_,y_); break
        if spot: break
    chk('found a wall with a window to tap', spot is not None)
    ed.tap(spot[0],spot[1]); pg.wait_for_timeout(60)
    g=G(pg)
    kinds=sorted(i['kind'] for i in g['ms']['items']) if g['ms'] else []
    chk('wall selected', 'wall' in kinds, kinds)
    r=pg.evaluate("window.__plano.macCapture()")
    chk('wall + its window are captured', r['ok'] and r['counts']['wall']>=1 and r['counts']['win']>=1, r.get('counts') or r.get('msg'))

    # ---------- sincronía con la nube: baja lo que hay allá y sube lo que falta ----------
    ed.close()
    ed2=Ed(p); pg=ed2.pg
    cloudfrag={"v":1,"ppm":75,"nodes":{},"walls":[],"wins":[],"syms":[{"id":"s1","t":"t120","x":20,"y":20,"on":1,"tg":[14,-13,"start"]}],"txts":[],"dims":[]}
    pg.add_init_script("""
      window.__dbdocs=window.__dbdocs||{};
      window.__dbdocs['machotes/mcloud1']=%s;
      window.__dbdocs['machotes/mbad2']={id:'mbad2',name:'sin json',at:5};
    """ % json.dumps({"v":1,"id":"mcloud1","name":"De la nube","at":1700000000000,"n":1,"json":json.dumps(cloudfrag)}))
    ed2.open(500)
    # local-only machote: stored with cloud:0 before reload
    pg.evaluate("window.__plano.macSave('Solo local')"); pg.wait_for_timeout(300)
    pg.evaluate("""()=>{const k='plano-editor-v1-machotes';const r=JSON.parse(localStorage.getItem(k));r.items.forEach(i=>{if(i.name==='Solo local')i.cloud=0});localStorage.setItem(k,JSON.stringify(r))}""")
    pg.reload(); pg.wait_for_timeout(1500)
    m=mc(pg)
    names=sorted(x['name'] for x in m['items'])
    chk('cloud machote pulled down, invalid one ignored', names==['De la nube','Solo local'], names)
    keys=sorted(k for k in pg.evaluate("Object.keys(window.__dbdocs)") if k.startswith('machotes/'))
    chk('local-only machote pushed up', len(keys)>=3 and any(k not in ('machotes/mcloud1','machotes/mbad2') for k in keys), keys)
    # the pulled-down one can be placed
    ok=pg.evaluate("window.__plano.macPut('mcloud1')"); pg.wait_for_timeout(200)
    s=S(pg)
    chk('cloud machote can be placed', ok and len(s['syms'])==19, len(s['syms']))
    # delete the pulled one: removed from the cloud as well
    pg.evaluate("window.__plano.macDel('mcloud1')"); pg.wait_for_timeout(300)
    keys=pg.evaluate("Object.keys(window.__dbdocs)")
    chk('deleted from the cloud too', 'machotes/mcloud1' not in keys, keys)

    chk('no page errors', not ed2.errs, ed2.errs[:3])
    ed2.close()

print('FALLAS:', fails if fails else 'ninguna')
