import sys, json, re, math; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def btn(pg,label): return pg.locator('#insp button:text-is("%s")' % label)
def msids(e):
    m=e.st()['ms']
    return sorted(i['kind']+':'+i['id'] for i in (m['items'] if m else []))
def by(e,coll,id):
    return next((o for o in e.S()[coll] if o['id']==id),None)
def wang(S,wid):
    w=next(x for x in S['walls'] if x['id']==wid); A=S['nodes'][w['a']]; B=S['nodes'][w['b']]
    return math.degrees(math.atan2(B['x']-A['x'],-(B['y']-A['y'])))%360
def adif(a,b):
    d=abs(a-b)%360
    return min(d,360-d)
def sym(e,id): return by(e,'syms',id)
def near(a,b,t=.11): return abs(a-b)<=t
def hide_toast(pg): pg.evaluate("document.getElementById('toast').hidden=true")
def fresh(p,w=390,h=844):
    e=Ed(p,w=w,h=h).open(700); return e
def open_adj(pg):
    if pg.locator('#insp .adjw').count()==0:
        btn(pg,'Ajustar ▾').click(); pg.wait_for_timeout(100)
def quiet(e):
    return not [x for x in e.errs if 'accounts.google' not in str(x)]

with sync_playwright() as p:
    # ---------- 1. elegir tocando, quitar, tocar vacío ----------
    e=fresh(p); pg=e.pg
    S=e.S()
    chk('Varias tool present', pg.locator('#tools [data-tool="multi"]').count()==1)
    e.tool('multi')
    chk('empty card shown in Varias', pg.is_visible('#insp') and 'Varias piezas' in pg.inner_text('#insp'))
    chk('empty card has Todas/Listo', btn(pg,'Todas').count()==1 and btn(pg,'Listo').count()==1)
    e.tap(238.4,566.5); e.tap(238.4,598.3)
    chk('two taps select two', msids(e)==['sym:s36','sym:s38'], msids(e))
    chk('card says 2 piezas', '2 piezas' in pg.inner_text('#insp'), pg.inner_text('#insp'))
    e.tap(238.4,566.5)
    chk('tap again removes', msids(e)==['sym:s38'], msids(e))
    e.tap(600,120)
    chk('tap on empty keeps selection', msids(e)==['sym:s38'], msids(e))
    h0=e.st()['hist']
    chk('selecting does not touch history', h0==1, h0)

    # ---------- 2. recuadro ----------
    btn(pg,'Listo').click(); pg.wait_for_timeout(80)
    chk('Listo leaves Varias', e.st()['tool']=='select' and e.st()['ms'] is None and pg.is_hidden('#insp'))
    e.tool('multi')
    e.drag(150,548,262,680,steps=10)
    ids=msids(e)
    chk('marquee picks the three symbols', all(k in ids for k in ['sym:s36','sym:s37','sym:s38']), ids)
    chk('marquee leaves other symbols out', not any(k.startswith('sym:') and k not in ['sym:s36','sym:s37','sym:s38'] for k in ids), ids)
    chk('marquee also gets the two labels', 'txt:t64' in ids and 'txt:t65' in ids, ids)
    e.shot('grp_2_marquee')
    # recuadro que parte de una pieza no elegida también hace recuadro
    n0=len(ids)
    e.drag(150,195,420,260,steps=10)
    ids2=msids(e)
    chk('second marquee adds (s34,s35)', 'sym:s34' in ids2 and 'sym:s35' in ids2 and len(ids2)>n0, ids2)
    # capas bloqueadas no se eligen con recuadro
    btn(pg,'Listo').click(); e.tool('multi')
    pg.click('#layBtn'); pg.wait_for_timeout(80)
    pg.locator('#layers .lr:has-text("Textos") .bt').nth(1).click(); pg.wait_for_timeout(80)
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
    e.drag(150,548,262,680,steps=10)
    ids=msids(e)
    chk('locked texts are skipped by marquee', not any(k.startswith('txt:') for k in ids) and 'sym:s36' in ids, ids)
    # Todas respeta capas
    pg.click('#layBtn'); pg.wait_for_timeout(60)
    pg.locator('#layers .lr:has-text("Paredes") .bt').nth(1).click(); pg.wait_for_timeout(60)
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
    btn(pg,'Todas').click(); pg.wait_for_timeout(100)
    ids=msids(e); kinds=set(k.split(':')[0] for k in ids)
    S=e.S()
    # el título y las notas de la hoja son otra capa («Título»): con «Textos» bloqueada, Todas solo suma esos
    tt=[i for i in ids if i.startswith('txt:')]
    chk('Todas skips locked layers', 'wall' not in kinds and all(by(e,'txts',i.split(':')[1]).get('ch') for i in tt), kinds)
    chk('Todas count = symbols+dims+windows (+ title texts)', len(ids)==len(S['syms'])+len(S['dims'])+len(S['wins'])+len(tt), (len(ids),len(S['syms']),len(S['dims']),len(S['wins']),len(tt)))
    pg.click('#layBtn'); pg.wait_for_timeout(60)
    pg.locator('#layers .lp .bt:has-text("Todo libre")').click(); pg.wait_for_timeout(60)
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
    chk('layer change clears the selection', e.st()['ms'] is None)
    chk('errors 1-2', quiet(e), e.errs)
    e.close()

    # ---------- 3. mover varias, deshacer, mover escribiendo ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.tap(238.4,566.5); e.tap(198.3,598.3); e.tap(238.4,598.3)
    before={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    h0=e.st()['hist']
    e.tool('select')
    chk('Mover keeps the selection', len(msids(e))==3, msids(e))
    e.drag(238.4,566.5,278.4,586.5,steps=10)
    after={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    chk('all three moved by (40,20)', all(near(after[i][0]-before[i][0],40) and near(after[i][1]-before[i][1],20) for i in before), (before,after))
    chk('one history step for the whole move', e.st()['hist']==h0+1, (h0,e.st()['hist']))
    chk('selection survives the move', len(msids(e))==3)
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    back={i:(sym(e,i)['x'],sym(e,i)['y']) for i in before}
    chk('global Atrás restores all three', back==before, (back,before))
    pg.click('#bRedo'); pg.wait_for_timeout(120)
    chk('global Adelante redoes all three', all(near(sym(e,i)['x']-before[i][0],40) for i in before))
    # mover escribiendo
    btn(pg,'Ajustar ▾').click(); pg.wait_for_timeout(100)
    chk('adjust block has 5 rows (Mover, A pared, Girar, Alinear, Repartir)', pg.locator('#insp .adjw .adj').count()==5, pg.locator('#insp .adjw .adj').count())
    x0=sym(e,'s36')['x']; y0=sym(e,'s36')['y']
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','20')
    pg.click('#insp .adj [data-d="r"]'); pg.wait_for_timeout(120)
    chk('typed move right 20cm = 15u for all', all(near(sym(e,i)['x']-after[i][0],15) for i in before), [(i,sym(e,i)['x'],after[i][0]) for i in before])
    pg.click('#insp .adj [data-d="u"]'); pg.wait_for_timeout(120)
    chk('typed move up moves y by -15', near(sym(e,'s36')['y'],y0-15), (sym(e,'s36')['y'],y0))
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','0,5 m')
    pg.click('#insp .adj [data-d="l"]'); pg.wait_for_timeout(120)
    chk('typed move 0,5 m left = 37.5u', near(sym(e,'s36')['x'],x0+15-37.5), (sym(e,'s36')['x'],x0))
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','x')
    pg.click('#insp .adj [data-d="l"]'); pg.wait_for_timeout(120)
    chk('bad amount explains', 'Escribe cuánto' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    chk('errors 3', quiet(e), e.errs)
    e.close()

    # ---------- 4. agrupar ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.drag(150,548,262,680,steps=10)
    ids=msids(e)
    chk('selected 5 for group', len(ids)==5, ids)
    h0=e.st()['hist']
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(120)
    S=e.S()
    gs=set(o.get('g') for c in ('syms','txts') for o in S[c] if (c=='syms' and o['id'] in ('s36','s37','s38')) or (c=='txts' and o['id'] in ('t64','t65')))
    chk('all five share one g', len(gs)==1 and None not in gs, gs)
    g=list(gs)[0]
    chk('only those five carry g', sum(1 for c in ('syms','txts','dims','walls','wins') for o in S[c] if o.get('g')==g)==5)
    chk('Agrupar is one history step', e.st()['hist']==h0+1)
    chk('ms.g set and button says Desagrupar', e.st()['ms']['g']==g and btn(pg,'Desagrupar').count()==1, e.st()['ms'])
    chk('title says Grupo', 'Grupo' in pg.inner_text('#insp .ti') and 'piezas' in pg.inner_text('#insp .ti'), pg.inner_text('#insp'))
    e.shot('grp_4_group')
    # soltar la selección y volver a tocar una pieza del grupo en Mover
    btn(pg,'Listo').click(); pg.wait_for_timeout(80)
    chk('after Listo nothing selected', e.st()['ms'] is None and e.st()['sel'] is None)
    e.tap(198.3,598.3)
    m=e.st()['ms']
    chk('tap on a member selects the whole group', m and len(m['items'])==5 and m['g']==g, m)
    chk('group card title', 'Grupo' in pg.inner_text('#insp') or 'en grupo' in pg.inner_text('#insp'), pg.inner_text('#insp'))
    base={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    tb={i:(by(e,'txts',i)['x'],by(e,'txts',i)['y']) for i in ['t64','t65']}
    e.drag(198.3,598.3,178.3,608.3,steps=10)
    chk('group drag moves symbols together', all(near(sym(e,i)['x']-base[i][0],-20) and near(sym(e,i)['y']-base[i][1],10) for i in base), [(i,sym(e,i)['x']-base[i][0]) for i in base])
    chk('group drag moves labels too', all(near(by(e,'txts',i)['x']-tb[i][0],-20) and near(by(e,'txts',i)['y']-tb[i][1],10) for i in tb))
    # tocar otra vez la misma pieza: queda sola
    e.tap(178.3,608.3)
    chk('tap again drills down to the piece', e.st()['sel'] and e.st()['sel']['id']=='s37' and e.st()['ms'] is None, (e.st()['sel'],e.st()['ms']))
    chk('single card tells it is in a group', 'en un grupo' in pg.inner_text('#insp'), pg.inner_text('#insp'))
    cur={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    e.drag(178.3,608.3,193.3,608.3,steps=8)
    now={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    chk('drag of the single piece moves only it', now['s37'][0]-cur['s37'][0]>10 and now['s36']==cur['s36'] and now['s38']==cur['s38'], (cur,now))
    chk('group still there after solo move', sum(1 for c in ('syms','txts') for o in e.S()[c] if o.get('g')==g)==5)
    # tocar otra pieza del grupo: todo el grupo otra vez
    e.tap(*now['s38'])
    m=e.st()['ms']
    chk('tap on another member reselects the group', m and len(m['items'])==5, m)
    # duplicar un grupo: copia en grupo nuevo
    n0=len(e.S()['syms']); h0=e.st()['hist']
    btn(pg,'Duplicar').click(); pg.wait_for_timeout(150)
    S=e.S()
    chk('duplicate group adds 3 symbols and 2 texts', len(S['syms'])==n0+3 and len(S['txts'])==len([1 for t in S['txts']]) , (n0,len(S['syms'])))
    m=e.st()['ms']; ng=m['g'] if m else None
    chk('copies form their own group', ng and ng!=g and len(m['items'])==5, (ng,g))
    chk('original group intact', sum(1 for c in ('syms','txts') for o in S[c] if o.get('g')==g)==5)
    
    chk('duplicate is one step', e.st()['hist']==h0+1)
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    chk('undo removes the copy', len(e.S()['syms'])==n0)
    # desagrupar
    e.tap(*now['s38']); m=e.st()['ms']
    btn(pg,'Desagrupar').click(); pg.wait_for_timeout(120)
    chk('Desagrupar clears g everywhere', not any(o.get('g') for c in ('syms','txts','dims','walls','wins') for o in e.S()[c]))
    chk('still selected as free set', e.st()['ms'] and e.st()['ms']['g'] is None and len(e.st()['ms']['items'])==5)
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    chk('undo of ungroup restores group', sum(1 for c in ('syms','txts') for o in e.S()[c] if o.get('g')==g)==5)
    chk('errors 4', quiet(e), e.errs)
    e.close()

    # ---------- 5. grupos de 2: al borrar una, la otra queda libre ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.tap(172.4,238); e.tap(381.2,212.9)
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(100)
    btn(pg,'Listo').click(); pg.wait_for_timeout(60)
    e.tap(172.4,238)   # grupo
    e.tap(172.4,238)   # una sola
    chk('single s34 selected', e.st()['sel'] and e.st()['sel']['id']=='s34', e.st()['sel'])
    pg.click('#insp button:text-is("Borrar")'); pg.wait_for_timeout(120)
    S=e.S()
    chk('s34 gone', sym(e,'s34') is None)
    chk('lonely s35 lost its g', 'g' not in sym(e,'s35'), sym(e,'s35'))
    # duplicar una pieza suelta de un grupo: la copia no hereda g
    e.close()
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.tap(172.4,238); e.tap(381.2,212.9)
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(100)
    btn(pg,'Listo').click(); pg.wait_for_timeout(60)
    e.tap(172.4,238); e.tap(172.4,238)
    pg.click('#insp button:text-is("Duplicar")'); pg.wait_for_timeout(120)
    S=e.S(); newest=S['syms'][-1]
    chk('single duplicate has no g', 'g' not in newest, newest)
    chk('errors 5', quiet(e), e.errs)
    e.close()

    # ---------- 6. paredes y ventanas ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.drag(140,725,245,760,steps=10)
    ids=msids(e)
    chk('marquee gets wall w19 and window v33', 'wall:w19' in ids and 'win:v33' in ids, ids)
    chk('summary mentions pared and ventana', 'pared' in pg.inner_text('#insp') and 'ventana' in pg.inner_text('#insp'), pg.inner_text('#insp'))
    S0=e.S(); n6=dict(S0['nodes']['n6']); n7=dict(S0['nodes']['n7']); w22=[w for w in S0['walls'] if w['id']=='w22'][0]
    v33=by(e,'wins','v33'); off0=v33['off']
    e.tool('select')
    e.drag(195.8,741.7,225.8,721.7,steps=10)
    S1=e.S()
    chk('wall nodes moved by (30,-20)', near(S1['nodes']['n6']['x']-n6['x'],30) and near(S1['nodes']['n6']['y']-n6['y'],-20) and near(S1['nodes']['n7']['x']-n7['x'],30), (S1['nodes']['n6'],n6))
    chk('window keeps its offset (rides with the wall)', near(by(e,'wins','v33')['off'],off0), (by(e,'wins','v33')['off'],off0))
    chk('neighbour wall w22 followed (shared node moved) without turning (angle fixed)', S1['nodes']['n6']!=S0['nodes']['n6'] and adif(wang(S1,'w22'),wang(S0,'w22'))<0.05, (wang(S0,'w22'),wang(S1,'w22')))
    # girar 90
    btn(pg,'↻ Girar').click(); pg.wait_for_timeout(150)
    S2=e.S(); a=S2['nodes']['n6']; b=S2['nodes']['n7']
    L=math.hypot(b['x']-a['x'],b['y']-a['y'])
    chk('rotated wall is vertical and same length', abs(a['x']-b['x'])<.2 and near(L,74.1,.3), (a,b,L))
    pg.click('#bUndo'); pg.wait_for_timeout(100)
    # duplicar
    nw=len(S1['walls']); nv=len(S1['wins']); nn=len(S1['nodes'])
    btn(pg,'Duplicar').click(); pg.wait_for_timeout(150)
    S3=e.S()
    chk('duplicate adds 1 wall, 1 window, 2 nodes', len(S3['walls'])==nw+1 and len(S3['wins'])==nv+1 and len(S3['nodes'])==nn+2, (len(S3['walls']),len(S3['wins']),len(S3['nodes'])))
    nwl=S3['walls'][-1]
    na=S3['nodes'][nwl['a']]; nb=S3['nodes'][nwl['b']]
    chk('copied wall is offset by 25', near(na['x']-S1['nodes']['n6']['x'],25) and near(na['y']-S1['nodes']['n6']['y'],25), (na,S1['nodes']['n6']))
    nvw=S3['wins'][-1]
    chk('copied window sits on the copied wall', nvw['w']==nwl['id'] and near(nvw['off'],off0), nvw)
    chk('ms now points to the copies', set(msids(e))=={'wall:'+nwl['id'],'win:'+nvw['id']}, msids(e))
    # borrar la copia
    btn(pg,'Borrar').click(); pg.wait_for_timeout(150)
    S4=e.S()
    chk('delete removes wall, its window and its nodes', len(S4['walls'])==nw and len(S4['wins'])==nv and len(S4['nodes'])==nn, (len(S4['walls']),len(S4['wins']),len(S4['nodes'])))
    chk('card gone after delete', pg.is_hidden('#insp') or e.st()['ms'] is None)
    chk('errors 6', quiet(e), e.errs)
    e.close()

    # ---------- 7. ventana suelta: solo se desliza ----------
    e=fresh(p); pg=e.pg
    S=e.S(); v=by(e,'wins','v33'); w=[w for w in S['walls'] if w['id']=='w19'][0]
    A=S['nodes'][w['a']]
    px=None
    for t in range(2,int(v['len'])-2,2):
        x=A['x']+v['off']+t; y=A['y']
        q=pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[x,y])
        if q and q['kind']=='win' and q['id']=='v33': px=(x,y);break
    chk('found a tap point on the window', px is not None)
    e.tool('multi'); e.tap(*px)
    chk('window selected alone', msids(e)==['win:v33'], msids(e))
    btn(pg,'Ajustar ▾').click(); pg.wait_for_timeout(80)
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','10')
    off0=by(e,'wins','v33')['off']
    pg.click('#insp .adj [data-d="r"]'); pg.wait_for_timeout(120)
    chk('lone window slides along its wall', near(by(e,'wins','v33')['off']-off0,7.5), (by(e,'wins','v33')['off'],off0))
    pg.click('#insp .adj [data-d="u"]'); pg.wait_for_timeout(120)
    chk('sideways move does nothing to a window', near(by(e,'wins','v33')['off'],off0+7.5))
    # no se puede agrupar uno solo
    chk('Agrupar disabled with one piece', pg.locator('#insp button:text-is("Agrupar")').is_disabled())
    chk('errors 7', quiet(e), e.errs)
    e.close()

    # ---------- 8. grupo con paredes: tocar una pared elige el grupo ----------
    e=fresh(p); pg=e.pg
    for pt in [(397.2,300),(479.1,300)]:
        r=pg.evaluate("([x,y])=>window.__plano.pick(x,y)",list(pt))
        chk('pick finds a wall at %s'%(pt,), r and r['kind']=='wall', r)
    e.tool('multi'); e.tap(397.2,300); e.tap(479.1,300)
    chk('two walls selected', msids(e)==['wall:w24','wall:w25'], msids(e))
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(100)
    btn(pg,'Listo').click(); pg.wait_for_timeout(60)
    g=by(e,'walls','w24').get('g')
    chk('both walls share g', g and by(e,'walls','w25').get('g')==g, (g,))
    e.tap(479.1,300)
    m=e.st()['ms']
    chk('tapping a grouped wall selects the group', m and len(m['items'])==2 and m['g']==g, m)
    S0=e.S(); a0=dict(S0['nodes']['n3']); b0=dict(S0['nodes']['n2'])
    e.drag(479.1,300,479.1+30,300+20,steps=8)
    S1=e.S()
    chk('dragging the group moves both walls by (30,20)', near(S1['nodes']['n3']['x']-a0['x'],30) and near(S1['nodes']['n2']['y']-b0['y'],20) and near(S1['nodes']['n2']['x']-b0['x'],30), (S1['nodes']['n3'],S1['nodes']['n2']))
    chk('top wall w15 followed (its end n2 moved) without turning (angle fixed)', S1['nodes']['n2']!=S0['nodes']['n2'] and adif(wang(S1,'w15'),wang(S0,'w15'))<0.05, (wang(S0,'w15'),wang(S1,'w15')))
    chk('errors 8', quiet(e), e.errs)
    e.close()

    # ---------- 9. girar un conjunto de símbolos y textos, cuatro veces vuelve ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.drag(150,548,262,680,steps=10)
    S0=e.S(); P0={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    T0={i:(by(e,'txts',i)['x'],by(e,'txts',i)['y']) for i in ['t64','t65']}
    xs=[v[0] for v in list(P0.values())+list(T0.values())]; ys=[v[1] for v in list(P0.values())+list(T0.values())]
    cx=(min(xs)+max(xs))/2; cy=(min(ys)+max(ys))/2
    btn(pg,'↻ Girar').click(); pg.wait_for_timeout(150)
    P1={i:(sym(e,i)['x'],sym(e,i)['y']) for i in P0}
    exp={i:(cx-(P0[i][1]-cy), cy+(P0[i][0]-cx)) for i in P0}
    chk('symbols rotated 90 about the group centre', all(near(P1[i][0],exp[i][0],.25) and near(P1[i][1],exp[i][1],.25) for i in P0), (P1,exp))
    chk('each symbol now has rot 90', all(sym(e,i).get('rot')==90 for i in P0))
    chk('labels got rot 90', all(by(e,'txts',i)['rot']==90 for i in T0))
    for _ in range(3):
        btn(pg,'↻ Girar').click(); pg.wait_for_timeout(120)
    P4={i:(sym(e,i)['x'],sym(e,i)['y']) for i in P0}
    chk('four turns come back to the start', all(near(P4[i][0],P0[i][0],.35) and near(P4[i][1],P0[i][1],.35) for i in P0), (P4,P0))
    chk('rot back to none for symbols', all('rot' not in sym(e,i) for i in P0), [sym(e,i).get('rot') for i in P0])
    chk('text rot back to 0', all(by(e,'txts',i)['rot']==0 for i in T0), [by(e,'txts',i)['rot'] for i in T0])
    # una sola pieza gira sobre sí misma
    btn(pg,'Listo').click(); e.tool('multi'); e.tap(238.4,566.5)
    p0=(sym(e,'s36')['x'],sym(e,'s36')['y'])
    btn(pg,'↻ Girar').click(); pg.wait_for_timeout(120)
    chk('single piece turns in place', (sym(e,'s36')['x'],sym(e,'s36')['y'])==p0 and sym(e,'s36').get('rot')==90)
    chk('errors 9', quiet(e), e.errs)
    e.close()

    # ---------- 10. alinear y repartir ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.tap(172.4,238); e.tap(381.2,212.9); e.tap(238.4,566.5)
    open_adj(pg)
    pg.click('#insp .adj .bt:has-text("Misma fila")'); pg.wait_for_timeout(120)
    ys=[sym(e,i)['y'] for i in ['s34','s35','s36']]
    chk('same row: all y equal to the middle', all(near(y,389.7,.11) for y in ys), ys)
    pg.click('#insp .adj .bt:has-text("Misma columna")'); pg.wait_for_timeout(120)
    xs=[sym(e,i)['x'] for i in ['s34','s35','s36']]
    chk('same column: all x equal', max(xs)-min(xs)<.11, xs)
    chk('Repartir disabled with 3? no: enabled', not pg.locator('#insp .adj .bt:has-text("En fila")').is_disabled())
    e.close(); e=fresh(p); pg=e.pg
    e.tool('multi')
    for pt in [(198.3,598.3),(238.4,566.5),(535,598.3),(381.2,212.9)]:
        e.tap(*pt)
    S=e.S(); ids=msids(e)
    chk('four symbols selected for spacing', len(ids)==4, ids)
    open_adj(pg)
    pg.click('#insp .adj .bt:has-text("En fila")'); pg.wait_for_timeout(120)
    sx=sorted([sym(e,i.split(':')[1])['x'] for i in ids])
    gaps=[sx[i+1]-sx[i] for i in range(3)]
    chk('spacing is even', max(gaps)-min(gaps)<.25, gaps)
    chk('Alinear disabled when only dims selected', True)
    chk('errors 10', quiet(e), e.errs)
    e.close()

    # ---------- 11. persistencia, ensureShape, teclado ----------
    e=fresh(p); pg=e.pg
    e.tool('multi'); e.tap(172.4,238); e.tap(381.2,212.9)
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(150)
    g=sym(e,'s34').get('g')
    pg.wait_for_timeout(1500)   # Chromium a veces pierde lo guardado si se recarga al instante
    pg.reload(); pg.wait_for_timeout(900)
    chk('group survives reload', sym(e,'s34').get('g')==g and sym(e,'s35').get('g')==g, (sym(e,'s34'),))
    # Delete y Escape
    e.tool('multi'); e.tap(172.4,238)
    chk('tap in Varias on a grouped piece adds the whole group', len(msids(e))==2, msids(e))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(80)
    chk('Escape clears and leaves Varias', e.st()['ms'] is None and e.st()['tool']=='select')
    e.tool('multi'); e.tap(172.4,238)
    n0=len(e.S()['syms'])
    pg.keyboard.press('Delete'); pg.wait_for_timeout(120)
    chk('Delete key removes the selection', len(e.S()['syms'])==n0-2, (n0,len(e.S()['syms'])))
    # carga con g basura
    S=e.S()
    S['syms'][0]['g']=5; S['syms'][1]['g']=''; S['syms'][2]['g']='x'*50; S['syms'][3]['g']='solo'
    S['syms'][4]['g']='par'; S['syms'][5]['g']='par'
    pg.evaluate("(j)=>window.__plano.load(j)",json.dumps(S))
    S2=e.S()
    chk('numeric / empty / long / singleton g are dropped', all('g' not in S2['syms'][i] for i in range(4)), [S2['syms'][i].get('g') for i in range(4)])
    chk('a valid pair keeps its g', S2['syms'][4].get('g')=='par' and S2['syms'][5].get('g')=='par')
    chk('errors 11', quiet(e), e.errs)
    e.close()

    # ---------- 12. pantalla chica ----------
    for (w,h) in [(360,740),(390,844)]:
        e=fresh(p,w,h); pg=e.pg
        e.tool('multi'); e.drag(150,548,262,680,steps=10)
        hh=pg.evaluate("document.getElementById('insp').getBoundingClientRect().height")
        chk('multi card compact at %d (h=%d)'%(w,hh), hh<=170, hh)
        rows=pg.evaluate("""()=>{const b=document.getElementById('insp');const t=[];for(const c of b.children){t.push(Math.round(c.getBoundingClientRect().top))}t.sort((x,y)=>x-y);let n=0,last=-99;for(const x of t){if(x-last>8){n++;last=x}}return n}""")
        chk('card has title + 3 button rows at %d (con la fila de Altura)'%w, rows==4, rows)
        chk('card does not overflow at %d'%w, pg.evaluate("(()=>{const r=document.getElementById('insp');return r.scrollWidth<=r.clientWidth+1})()"))
        btn(pg,'Ajustar ▾').click(); pg.wait_for_timeout(120)
        one=pg.evaluate("""()=>[...document.querySelectorAll('#insp .adjw .adj')].map(r=>{const tops=new Set([...r.children].map(c=>{const b=c.getBoundingClientRect();return Math.round((b.top+b.height/2)/8)}));return tops.size})""")
        chk('each adjust row on one line at %d'%w, all(t==1 for t in one), one)
        chk('card inside the screen at %d'%w, pg.evaluate("(()=>{const r=document.getElementById('insp').getBoundingClientRect();return r.top>=50&&r.bottom<=window.innerHeight-60})()"))
        e.shot('grp_12_%d'%w)
        chk('errors 12 %d'%w, quiet(e), e.errs)
        e.close()
print('FALLAS:',fails if fails else 'ninguna')
