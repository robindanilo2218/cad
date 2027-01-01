import sys, json, datetime
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)

def menu_open(pg):
    if pg.is_hidden('#menu'):
        pg.click('#bMenu'); pg.wait_for_timeout(80)
def menu_item(pg, text):
    menu_open(pg)
    pg.click('#menu button:has-text("%s")' % text); pg.wait_for_timeout(150)
def open_mac(pg, save=False):
    menu_item(pg,'Machotes y cuartos')
def S(pg): return pg.evaluate("JSON.parse(window.__plano.state())")
def G(pg): return pg.evaluate("(()=>{const g=window.__plano.get();return {ms:g.ms,sel:g.sel,tool:g.tool,view:g.view,hist:g.hist,hi:g.hi}})()")
def mc(pg): return pg.evaluate("window.__plano.mac()")
def cloud_keys(pg): return sorted(k for k in pg.evaluate("Object.keys(window.__dbdocs)") if k.startswith('machotes/'))
def wlen(s,w):
    a=s['nodes'][w['a']]; b=s['nodes'][w['b']]
    return ((a['x']-b['x'])**2+(a['y']-b['y'])**2)**.5
def msItems(pg):
    m=G(pg)['ms']; return m['items'] if m else []

servir()
with sync_playwright() as p:
    ed=Ed(p).open(900); pg=ed.pg
    base=S(pg); nW0=len(base['walls']); nD0=len(base['dims']); nS0=len(base['syms'])
    chk('initial: 14 walls, 5 windows, 18 symbols', nW0==14 and len(base['wins'])==5 and nS0==18, (nW0,len(base['wins']),nS0))

    # ---- menu ----
    menu_open(pg)
    items=pg.eval_on_selector_all('#menu button','els=>els.map(e=>e.textContent)')
    chk('menu has Machotes y cuartos', any('Machotes y cuartos' in t for t in items), items)
    chk('menu has Plano nuevo en blanco', any('Plano nuevo en blanco' in t for t in items), items)
    r=pg.evaluate("(()=>{const r=document.getElementById('menu').getBoundingClientRect();return {b:r.bottom,h:innerHeight,r:r.right,w:innerWidth}})()")
    chk('menu fits inside the screen', r['b']<=r['h'] and r['r']<=r['w'], r)
    ed.shot('mac_00_menu')
    pg.click('#bMenu'); pg.wait_for_timeout(60)

    # ---- dialog, nothing selected: whole plan ----
    open_mac(pg)
    chk('dialog open', pg.is_visible('#dlg .box'))
    txt=pg.inner_text('#dlg')
    chk('title', 'Machotes y cuartos' in txt)
    chk('sections', all(k in txt for k in ['Armar un cuarto','Guardar como machote','Mis machotes (0)','Empezar de cero']), txt[:400])
    chk('empty list text', 'Todavía no tienes machotes' in txt)
    what=pg.inner_text('#mcWhat')
    chk('whole plan will be saved', 'todo el plano' in what and '14 paredes' in what and '5 ventanas' in what and '18 símbolos' in what and '7 medidas' in what, what)
    chk('defaults 3 x 4', pg.input_value('.mcroom input >> nth=0')=='3' and pg.input_value('.mcroom input >> nth=1')=='4')
    ed.shot('mac_01_dialog')

    # ---- errors ----
    pg.fill('.mcroom input >> nth=0',''); pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(80)
    chk('empty width -> message', 'Escribe el ancho' in pg.inner_text('#dlg') and pg.is_visible('#dlg .box'))
    pg.fill('.mcroom input >> nth=0','0'); pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(80)
    chk('zero width -> message', pg.is_visible('#dlg .box') and 'Escribe el ancho' in pg.inner_text('#dlg'))
    pg.fill('.mcroom input >> nth=0','50'); pg.fill('.mcroom input >> nth=1','50'); pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(80)
    t=pg.inner_text('#dlg')
    chk('too big even for the largest paper -> message (20 × 30 would just grow the paper)', 'No cabe ni en la hoja más grande' in t, t[-300:])
    chk('plan untouched after errors', len(S(pg)['walls'])==nW0)

    # ---- armar cuarto 3,5 x 4 (con coma) ----
    pg.fill('.mcroom input >> nth=0','3,5'); pg.fill('.mcroom input >> nth=1','4')
    pg.click('#dlg .mcseg .bt >> nth=1')    # «De eje a eje»: así las paredes miden justo 3.5 y 4
    pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(250)
    chk('dialog closed after Armar', pg.is_hidden('#dlg'))
    s1=S(pg)
    chk('4 walls + 2 dims added', len(s1['walls'])==nW0+4 and len(s1['dims'])==nD0+2, (len(s1['walls']),len(s1['dims'])))
    new_w=s1['walls'][nW0:]
    ls=sorted(round(wlen(s1,w),1) for w in new_w)
    chk('wall lengths 3.5 m and 4 m (x75)', ls==[262.5,262.5,300.0,300.0], ls)
    nd=s1['dims'][nD0:]
    chk('dim texts', sorted(d['s'] for d in nd)==['3.5 m','4 m'], [d['s'] for d in nd])
    g=G(pg)
    chk('6 pieces selected as multi', g['ms'] and len(g['ms']['items'])==6 and g['sel'] is None, g['ms'])
    chk('toast with Deshacer', 'Cuarto de 3.5 × 4 m' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    chk('inspector shows 6 pieces', '6 piezas' in pg.inner_text('#insp'), pg.inner_text('#insp'))
    ed.shot('mac_02_room')
    # room is a closed rectangle
    xs=sorted(set(round(s1['nodes'][w['a']]['x'],1) for w in new_w)); ys=sorted(set(round(s1['nodes'][w['a']]['y'],1) for w in new_w))
    chk('room is a closed rectangle', len(xs)==2 and len(ys)==2 and abs((xs[1]-xs[0])-262.5)<.2 and abs((ys[1]-ys[0])-300)<.2, (xs,ys))
    chk('inside the sheet and above the legend (the paper grows if needed)', xs[0]>=30 and xs[1]<=(s1.get('pw') or 850)-30 and ys[0]>=40 and ys[1]<=(s1.get('ph') or 1100)-264, (xs,ys,s1.get('pw'),s1.get('ph')))
    # drag the room with one finger (Mover tool, drag a selected wall)
    newids={w['id'] for w in new_w}
    spot=None
    for w in new_w:
        a_=s1['nodes'][w['a']]; b_=s1['nodes'][w['b']]
        for t_ in (.5,.35,.65,.25,.75,.15,.85):
            x_=a_['x']+(b_['x']-a_['x'])*t_; y_=a_['y']+(b_['y']-a_['y'])*t_
            pk=pg.evaluate("window.__plano.pick(%f,%f)"%(x_,y_))
            if pk and pk.get('kind')=='wall' and pk.get('id') in newids:
                spot=(w,x_,y_); break
        if spot: break
    chk('found a free spot on a new wall to grab', spot is not None)
    wA,mx,my=spot
    a=s1['nodes'][wA['a']]; b=s1['nodes'][wA['b']]
    ed.drag(mx,my,mx+40,my+30)
    s2=S(pg)
    dx=s2['nodes'][wA['a']]['x']-a['x']; dy=s2['nodes'][wA['a']]['y']-a['y']
    moved_all=all(abs((s2['nodes'][w['a']]['x']-s1['nodes'][w['a']]['x'])-dx)<.2 and abs((s2['nodes'][w['a']]['y']-s1['nodes'][w['a']]['y'])-dy)<.2 for w in new_w)
    chk('dragging moves the whole room', abs(dx)>20 and abs(dy)>15 and moved_all, (dx,dy))
    chk('other walls did not move', all(s2['nodes'][w['a']]==s1['nodes'][w['a']] for w in s1['walls'][:nW0]))
    chk('dims moved too', all(abs((s2['dims'][nD0+i]['x1']-s1['dims'][nD0+i]['x1'])-dx)<.2 for i in range(2)))
    # undo twice -> original
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(80); pg.keyboard.press('Control+z'); pg.wait_for_timeout(120)
    chk('undo x2 removes the room', len(S(pg)['walls'])==nW0 and len(S(pg)['dims'])==nD0)
    pg.keyboard.press('Control+y'); pg.wait_for_timeout(60); pg.keyboard.press('Control+y'); pg.wait_for_timeout(120)
    chk('redo x2 brings it back', len(S(pg)['walls'])==nW0+4)

    # ---- guardar lo elegido (se arma el cuarto otra vez y queda elegido) ----
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(80); pg.keyboard.press('Control+z'); pg.wait_for_timeout(120)
    chk('room removed again', len(S(pg)['walls'])==nW0)
    rr=pg.evaluate("window.__plano.room(3.5,4)"); pg.wait_for_timeout(200)
    chk('room() via API ok', rr['ok'] and len(msItems(pg))==6, rr)
    open_mac(pg)
    what=pg.inner_text('#mcWhat')
    chk('what: selection (4 walls, 2 dims)', 'lo que tienes elegido' in what and '4 paredes' in what and '2 medidas' in what, what)
    pg.fill('#dlg .vname','Cuarto 3.5x4'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(250)
    chk('saved msg', 'Machote guardado' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-300:])
    m=mc(pg)
    chk('stored 1 item', len(m['items'])==1 and m['items'][0]['name']=='Cuarto 3.5x4')
    chk('card + thumbnail', pg.locator('#dlg .vi.mc').count()==1 and pg.locator('#dlg .vi.mc svg.mini').count()==1)
    ct=pg.inner_text('#dlg .vi.mc')
    chk('card summary', '4 paredes' in ct and '2 medidas' in ct and '3.5 × 4 m' in ct, ct)
    chk('title count', 'Mis machotes (1)' in pg.inner_text('#dlg'))
    chk('pushed to cloud', len(cloud_keys(pg))==1 and m['items'][0].get('cloud')==1, cloud_keys(pg))
    fr=json.loads(m['items'][0]['json'])
    chk('fragment shape', fr['ppm']==75 and len(fr['walls'])==4 and len(fr['dims'])==2 and len(fr['nodes'])==4 and fr['w']>262 and fr['h']>300, {k:fr[k] for k in ('ppm','w','h')})
    xs=[n['x'] for n in fr['nodes'].values()]
    chk('fragment is relative to its own corner', min(xs)<40 and min(xs)>0, min(xs))
    ed.shot('mac_03_saved')
    pg.fill('#dlg .vname','cuarto 3.5X4');
    chk('same name -> Reemplazar', pg.inner_text('#dlg .vrow .bt')=='Reemplazar')
    pg.fill('#dlg .vname','')

    # ---- poner el machote en el plano ----
    pg.click('#dlg .vi.mc .bt:has-text("Poner en el plano")'); pg.wait_for_timeout(300)
    chk('dialog closed after Poner', pg.is_hidden('#dlg'))
    s3=S(pg)
    chk('another room added (8 walls over base)', len(s3['walls'])==nW0+8 and len(s3['dims'])==nD0+4, (len(s3['walls']),len(s3['dims'])))
    old_ids={w['id'] for w in s1['walls']}
    nw=[w for w in s3['walls'] if w['id'] not in old_ids]
    chk('new ids', len(nw)==4 and not ({w['id'] for w in nw}&old_ids))
    chk('same real size', sorted(round(wlen(s3,w),1) for w in nw)==[262.5,262.5,300.0,300.0], sorted(round(wlen(s3,w),1) for w in nw))
    nn={w['a'] for w in nw}|{w['b'] for w in nw}
    chk('own nodes (not shared)', len(nn)==4 and not (nn&({w['a'] for w in s1['walls']}|{w['b'] for w in s1['walls']})))
    g=G(pg)
    chk('placed pieces selected (6)', g['ms'] and len(g['ms']['items'])==6, g['ms'])
    cx=sum(s3['nodes'][n]['x'] for n in nn)/4; cy=sum(s3['nodes'][n]['y'] for n in nn)/4
    v=g['view']
    chk('placed near the view center (kept inside the paper)', abs(cx-v['cx'])<=15 and abs(cy-min(v['cy'],(s3.get('ph') or 1100)-10-fr['h']/2))<=25, (cx,cy,v['cx'],v['cy'],s3.get('ph')))
    chk('toast', 'puesto' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.click('#toast button'); pg.wait_for_timeout(150)
    chk('Deshacer removes the placed machote', len(S(pg)['walls'])==nW0+4)
    pg.keyboard.press('Control+y'); pg.wait_for_timeout(120)

    # ---- escala distinta: el tamaño real se mantiene ----
    sc=S(pg); sc['ppm']=60
    pg.evaluate("window.__plano.load(%s)"%json.dumps(json.dumps(sc)))
    pg.wait_for_timeout(100)
    before={w['id'] for w in S(pg)['walls']}
    mid=mc(pg)['items'][0]['id']
    ok=pg.evaluate("window.__plano.macPut(%s)"%json.dumps(mid)); pg.wait_for_timeout(200)
    s4=S(pg); nw4=[w for w in s4['walls'] if w['id'] not in before]
    chk('ppm 60: placed ok', ok and len(nw4)==4)
    chk('ppm 60: 3.5 m = 210 and 4 m = 240 units', sorted(round(wlen(s4,w),1) for w in nw4)==[210.0,210.0,240.0,240.0], sorted(round(wlen(s4,w),1) for w in nw4))

    # ---- machote de todo el plano (nada elegido), con título excluido ----
    pg.evaluate("window.__plano.load(%s)"%json.dumps(json.dumps(base))); pg.wait_for_timeout(100)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    r=pg.evaluate("window.__plano.macCapture()")
    chk('capture all ok', r['ok'] and r['src']=='all', r.get('msg'))
    f=r['frag']
    chk('capture all counts', len(f['walls'])==14 and len(f['wins'])==5 and len(f['syms'])==18 and len(f['dims'])==7, {k:len(f[k]) for k in ('walls','wins','syms','dims')})
    nchrome=sum(1 for t in base['txts'] if t.get('ch'))
    chk('chrome texts (title, notes, signature) excluded', len(f['txts'])==len(base['txts'])-nchrome and nchrome>=3 and all(not t.get('ch') for t in f['txts']), (len(f['txts']),len(base['txts']),nchrome))
    allx=[n['x']-5.5 for n in f['nodes'].values()]+[q['x']-17 for q in f['syms']]+[d[k] for d in f['dims'] for k in ('x1','x2')]
    ally=[n['y']-5.5 for n in f['nodes'].values()]+[q['y']-17 for q in f['syms']]+[d[k] for d in f['dims'] for k in ('y1','y2')]
    chk('fragment is in its own frame (nothing negative, nodes inside w x h)', min(allx)>=-1 and min(ally)>=-1 and max(n['x'] for n in f['nodes'].values())<=f['w'] and max(n['y'] for n in f['nodes'].values())<=f['h'], (min(allx),min(ally),f['w'],f['h']))
    open_mac(pg)
    pg.fill('#dlg .vname','Casa completa'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(250)
    chk('2 machotes now', len(mc(pg)['items'])==2 and 'Mis machotes (2)' in pg.inner_text('#dlg'))
    names=pg.eval_on_selector_all('#dlg .vi.mc b','els=>els.map(e=>e.textContent)')
    chk('newest first', names==['Casa completa','Cuarto 3.5x4'], names)
    # ---- plano nuevo con este ----
    S_before=S(pg)
    recarga(pg, lambda: pg.locator('#dlg .vi.mc:has-text("Casa completa") .bt:has-text("Plano nuevo con este")').click())
    chk('dialog closed', pg.is_hidden('#dlg'))
    s5=S(pg)
    chk('new plan has the pieces', len(s5['walls'])==14 and len(s5['wins'])==5 and len(s5['syms'])==18 and len(s5['dims'])==7, (len(s5['walls']),len(s5['wins']),len(s5['syms'])))
    ch=[t for t in s5['txts'] if t.get('ch')]
    chk('new plan has the title + subtitle only as chrome', len(ch)==2 and ch[0]['s']=='Plano eléctrico' and datetime.date.today().strftime('%d/%m/%Y') in ch[1]['s'], [t['s'] for t in ch])
    p1=json.loads(pg.evaluate("localStorage.getItem('plano-editor-v1')"))
    chk('the previous plan stays saved as it was (plan 1), this one is plan 2', len(p1['walls'])==len(S_before['walls']) and len(p1['syms'])==len(S_before['syms']) and pg.evaluate("sessionStorage.getItem('plano-editor-casilla')")=='2', (len(p1['walls']),len(S_before['walls']),len(p1['syms']),len(S_before['syms']),pg.evaluate("sessionStorage.getItem('plano-editor-casilla')")))
    chk('toast Plano nuevo', 'Plano nuevo con' in pg.inner_text('#toast') and 'quedó guardado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    # fits the sheet
    xs=[n['x'] for n in s5['nodes'].values()]; ys=[n['y'] for n in s5['nodes'].values()]
    chk('inside the sheet', min(xs)>=10 and max(xs)<=840 and min(ys)>=10 and max(ys)<=1090, (min(xs),max(xs),min(ys),max(ys)))
    ed.shot('mac_04_newplan')
    # ---- Plano nuevo en blanco desde el menú (se abre aparte: no pide confirmar) ----
    menu_open(pg)
    recarga(pg, lambda: pg.click('#menu button:has-text("Plano nuevo en blanco")'))
    s6=S(pg)
    chk('blank plan: no walls/symbols/dims', not s6['walls'] and not s6['syms'] and not s6['dims'] and not s6['wins'], (len(s6['walls']),len(s6['syms'])))
    chk('blank plan: title + subtitle', len(s6['txts'])==2 and all(t.get('ch') for t in s6['txts']))
    chk('blank plan keeps scale', s6['ppm']==S_before['ppm'])
    vw=G(pg)['view']
    chk('view shows the sheet', vw['k']<0.6 and abs(vw['cx']-425)<30, vw)
    chk('toast Plano nuevo en blanco', 'Plano nuevo en blanco (plano 3' in pg.inner_text('#toast') and 'quedó guardado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    chk('toast explains how to start', 'Machotes y cuartos' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ed.shot('mac_05_blank')
    # blank plan: Lista and Medidas do not break
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segMed'); pg.wait_for_timeout(200)
    mt=pg.inner_text('#measPage')
    chk('Medidas on blank plan', 'Ninguna' in mt or 'no hay' in mt.lower() or 'vacío' in mt.lower(), mt[:300])
    pg.click('#tabPlan'); pg.wait_for_timeout(150)
    # make a room on the blank plan and save as machote, ensure everything chains
    open_mac(pg)
    pg.fill('.mcroom input >> nth=0','2.5'); pg.fill('.mcroom input >> nth=1','2.5'); pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(250)
    s7=S(pg)
    chk('room on blank plan', len(s7['walls'])==4)
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    chk('Atrás removes the room; before that there is only the new blank plan', len(S(pg)['walls'])==0 and pg.is_disabled('#bUndo'))

    # ---- borrar (confirmar) ----
    pg.evaluate("window.__plano.load(%s)"%json.dumps(json.dumps(base))); pg.wait_for_timeout(100)
    # la nube de mentira se vacía al recargar (la de verdad no): se le devuelve lo que ya tenía
    pg.evaluate("()=>{JSON.parse(localStorage.getItem('plano-editor-v1-machotes')).items.forEach(it=>{window.__dbdocs['machotes/'+it.id]={v:1,id:it.id,name:it.name,at:it.at,n:it.n,json:it.json}})}")
    chk('the cloud still only keeps plan 1 as the plan', 'plan/main' not in pg.evaluate("Object.keys(window.__dbdocs)"))
    open_mac(pg)
    pg.locator('#dlg .vi.mc >> nth=0').locator('.bt.red').click(); pg.wait_for_timeout(80)
    chk('delete arms first', 'Toca otra vez' in pg.inner_text('#dlg') and len(mc(pg)['items'])==2)
    pg.locator('#dlg .vi.mc >> nth=0').locator('.bt.red').click(); pg.wait_for_timeout(250)
    m=mc(pg)
    chk('deleted', len(m['items'])==1 and m['items'][0]['name']=='Cuarto 3.5x4' and 'Machote borrado' in pg.inner_text('#dlg'), [x['name'] for x in m['items']])
    chk('cloud doc removed', len(cloud_keys(pg))==1, cloud_keys(pg))
    chk('tombstone cleaned after cloud delete', m['gone']==[], m['gone'])

    # ---- reemplazar con el mismo nombre ----
    pg.evaluate("window.__plano.load(%s)"%json.dumps(json.dumps(base))); pg.wait_for_timeout(100)
    pg.fill('#dlg .vname','cuarto 3.5X4'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(250)
    m=mc(pg)
    chk('replace keeps one item', len(m['items'])==1 and m['items'][0]['name']=='cuarto 3.5X4' and 'reemplazado' in pg.inner_text('#dlg'), ([x['name'] for x in m['items']],pg.inner_text('#dlg')[-200:]))
    chk('replace: cloud has exactly one', len(cloud_keys(pg))==1, cloud_keys(pg))
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(80)

    # ---- guardar con nombre vacío ----
    open_mac(pg)
    pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(80)
    chk('empty name -> message', 'Escribe un nombre' in pg.inner_text('#dlg'))
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(80)

    # ---- persistencia tras recargar ----
    pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_timeout(1000)      # (sin esa espera, Chromium sin cabeza a veces pierde lo último guardado)
    m=mc(pg)
    chk('machote survives a reload', len(m['items'])==1 and m['items'][0]['name']=='cuarto 3.5X4', [x['name'] for x in m['items']])

    # ---- un machote dañado no rompe nada ----
    pg.evaluate("""()=>{const k='plano-editor-v1-machotes';const r=JSON.parse(localStorage.getItem(k));r.items.push({id:'mbad',name:'Roto',at:1,n:0,json:'{}'});localStorage.setItem(k,JSON.stringify(r))}""")
    pg.wait_for_timeout(1500)   # Chromium a veces pierde lo guardado si se recarga al instante
    pg.reload(); pg.wait_for_timeout(1000)
    open_mac(pg)
    chk('damaged one is listed with a warning', 'dañado' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-400:])
    bad=pg.locator('#dlg .vi.mc:has-text("Roto")')
    chk('damaged one has no Poner button', bad.locator('.bt:has-text("Poner")').count()==0 and bad.locator('.bt.red').count()==1)
    chk('good one still works', pg.locator('#dlg .vi.mc:has-text("cuarto 3.5X4") .bt:has-text("Poner")').count()==1)
    bad.locator('.bt.red').click(); pg.wait_for_timeout(60); bad.locator('.bt.red').click(); pg.wait_for_timeout(200)
    chk('damaged one deleted', all(x['id']!='mbad' for x in mc(pg)['items']))
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(80)

    # ---- con una herramienta de poner activa, al insertar pasa a Mover ----
    ed.tool('t120'); pg.wait_for_timeout(60)
    open_mac(pg)
    pg.locator('#dlg .vi.mc .bt:has-text("Poner")').first.click(); pg.wait_for_timeout(300)
    chk('tool is Mover after placing', G(pg)['tool']=='select', G(pg)['tool'])

    # ---- límite de 30 ----
    pg.evaluate("window.__plano.load(%s)"%json.dumps(json.dumps(base))); pg.wait_for_timeout(100)
    pg.keyboard.press('Escape')
    res=[pg.evaluate("window.__plano.macSave(%s)"%json.dumps('m%d'%i)) for i in range(35)]
    okn=sum(1 for r in res if r['ok'])
    chk('limit of 30 machotes', len(mc(pg)['items'])==30 and okn==29, (len(mc(pg)['items']),okn))
    last=res[-1]
    chk('limit message', not last['ok'] and 'Ya hay 30' in last['msg'], last)

    chk('no page errors', not ed.errs, ed.errs[:3])
    ed.close()

print('FALLAS:', fails if fails else 'ninguna')
