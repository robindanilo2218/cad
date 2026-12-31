import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# Capas propias: crear, nombrar, capa activa (lo nuevo va en ella), meter piezas y grupos, ocultar, bloquear, «Solo», borrar y que se guarde
fails=[]
def chk(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def pick(pg,x,y,any_=False): return pg.evaluate("([x,y,a])=>window.__plano.pick(x,y,a)",[x,y,any_])
def cp(pg): return pg.evaluate("window.__plano.capas()")
def toast(pg): return pg.inner_text('#toast') if pg.is_visible('#toast') else ''
def hide_toast(pg): pg.evaluate("document.getElementById('toast').hidden=true")
def abre(pg):
    if pg.is_hidden('#layers'):
        pg.click('#layBtn'); pg.wait_for_timeout(100)
def cierra(pg):
    if pg.is_visible('#layers'):
        pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
def box(pg,i): return pg.locator('#layers .lyr[data-y="%s"]' % i)
def sym(S,i): return next(o for o in S['syms'] if o['id']==i)
def n_dyn(pg): return pg.evaluate("document.querySelectorAll('#gDyn *').length")
def libre(e,pg):
    v=e.st()['view']
    for r in range(0,300,30):
        for dx,dy in ([(0,0)] if r==0 else [(r,0),(-r,0),(0,r),(0,-r),(r,r),(-r,-r),(r,-r),(-r,r)]):
            x=v['cx']+dx; y=v['cy']+dy
            if not any(pick(pg,x+ox,y+oy,True) for ox in (-26,0,26) for oy in (-26,0,26)): return x,y
    return None
def reload(pg):
    pg.wait_for_timeout(1300)   # el plano y las marcas se guardan solos
    pg.reload(); pg.wait_for_timeout(1000)

with sync_playwright() as p:
    e=Ed(p,w=390,h=844).open(700); pg=e.pg
    S=e.S()
    ids=['s36','s37','s38']
    pos={i:(sym(S,i)['x'],sym(S,i)['y']) for i in ids}
    otro=next(o for o in S['syms'] if o['id'] not in ids and o['t'] in ('t120','luz','sw'))
    # ---------- 1. sin capas: solo la explicación y el botón ----------
    abre(pg)
    chk('«Mis capas» sale siempre, con su explicación', pg.locator('#layers .lsec:text-is("Mis capas")').count()==1 and 'junta piezas y grupos' in pg.inner_text('#layers'), pg.inner_text('#layers')[:200])
    chk('sin capas: solo el botón «+ Capa nueva»', pg.locator('#layers .lyadd').count()==1 and pg.locator('#layers .lyr').count()==0)
    C=cp(pg)
    chk('sin capas: nada guardado en el plano', C['lyr']==[] and C['lyg']=={} and C['act']=='' and not C['any'] and 'lyr' not in e.S(), C)
    chk('sin capa activa no sale la etiqueta de arriba', pg.is_hidden('#layAct'))
    chk('y no hay cifra en el botón Capas', pg.is_hidden('#layBtn b'))
    e.shot('capasy_vacio')
    # ---------- 2. crear y nombrar ----------
    pg.click('#layers .lyadd'); pg.wait_for_timeout(150)
    C=cp(pg); id1=C['lyr'][0]['id']
    chk('«+ Capa nueva» crea «Capa 1»', len(C['lyr'])==1 and C['lyr'][0]['n']=='Capa 1' and id1.startswith('y'), C['lyr'])
    chk('avisa que se creó', 'Capa 1' in toast(pg) and 'creada' in toast(pg), toast(pg))
    chk('salen «Sin capa» y «Capa 1», con su punto, nombre, Aquí, Oculta, Bloqueada, Solo y Borrar',
        pg.locator('#layers .lyr').count()==2 and box(pg,'').count()==1 and box(pg,id1).count()==1
        and box(pg,id1).locator('.lyd').count()==1 and box(pg,id1).locator('input.lyn').count()==1 and box(pg,id1).locator('.lyhere').count()==1
        and box(pg,id1).locator('.tg').count()==2 and box(pg,id1).locator('.lyso').count()==1 and box(pg,id1).locator('.lydel').count()==1
        and box(pg,'').locator('.lydel').count()==0 and box(pg,'').locator('input.lyn').count()==0)
    chk('crear una capa no la activa ni la oculta', cp(pg)['act']=='' and not cp(pg)['any'] and pg.is_hidden('#layAct'))
    pg.click('#layers .lyadd'); pg.wait_for_timeout(150)
    C=cp(pg); id2=C['lyr'][1]['id']
    chk('la segunda se llama «Capa 2» y tiene otro id', C['lyr'][1]['n']=='Capa 2' and id2!=id1, C['lyr'])
    pg.fill('#layers .lyr[data-y="%s"] .lyn' % id1, '  Existente  '); pg.press('#layers .lyr[data-y="%s"] .lyn' % id1, 'Enter'); pg.wait_for_timeout(150)
    chk('renombrar: queda «Existente» sin espacios de sobra', cp(pg)['lyr'][0]['n']=='Existente', cp(pg)['lyr'])
    hide_toast(pg)
    pg.fill('#layers .lyr[data-y="%s"] .lyn' % id2, 'EXISTENTE'); pg.press('#layers .lyr[data-y="%s"] .lyn' % id2, 'Enter'); pg.wait_for_timeout(150)
    chk('no deja dos capas con el mismo nombre (aunque cambien las mayúsculas)', cp(pg)['lyr'][1]['n']=='Capa 2' and 'Ya hay una capa' in toast(pg), (cp(pg)['lyr'], toast(pg)))
    chk('y el cuadro vuelve a mostrar el nombre bueno', pg.input_value('#layers .lyr[data-y="%s"] .lyn' % id2)=='Capa 2')
    pg.fill('#layers .lyr[data-y="%s"] .lyn' % id2, 'Nuevo'); pg.press('#layers .lyr[data-y="%s"] .lyn' % id2, 'Enter'); pg.wait_for_timeout(150)
    chk('la segunda queda «Nuevo»', [x['n'] for x in cp(pg)['lyr']]==['Existente','Nuevo'], cp(pg)['lyr'])
    pg.fill('#layers .lyr[data-y="%s"] .lyn' % id2, '   '); pg.press('#layers .lyr[data-y="%s"] .lyn' % id2, 'Enter'); pg.wait_for_timeout(150)
    chk('un nombre vacío no cambia nada', cp(pg)['lyr'][1]['n']=='Nuevo' and pg.input_value('#layers .lyr[data-y="%s"] .lyn' % id2)=='Nuevo')
    e.shot('capasy_dos_capas')
    # ---------- 3. capa activa: lo nuevo va en ella ----------
    box(pg,id1).locator('.lyd').click(); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('el punto activa la capa', C['act']==id1 and box(pg,id1).get_attribute('class').find('act')>=0 and box(pg,id1).locator('.lyd').get_attribute('aria-pressed')=='true' and box(pg,'').locator('.lyd').get_attribute('aria-pressed')=='false', C['act'])
    chk('avisa cuál es la capa activa', 'Existente' in toast(pg) and 'activa' in toast(pg), toast(pg))
    chk('arriba sale la etiqueta «Capa: Existente»', pg.is_visible('#layAct') and 'Existente' in pg.inner_text('#layAct') and pg.locator('#layAct .lyx').count()==1, pg.inner_text('#layAct') if pg.is_visible('#layAct') else '(oculta)')
    chk('la explicación dice dónde va lo nuevo', 'Dibujas en «Existente»' in pg.inner_text('#layers'), pg.inner_text('#layers')[:300])
    e.shot('capasy_activa')
    cierra(pg); hide_toast(pg)
    chk('con el panel cerrado la etiqueta sigue a la vista', pg.is_visible('#layAct'))
    xy=libre(e,pg)
    chk('hay un lugar libre para dibujar', xy is not None, xy)
    n0=len(e.S()['syms'])
    e.tool('t120'); e.tap(*xy); pg.wait_for_timeout(150)
    S=e.S(); nuevo=S['syms'][-1]
    chk('se puso una toma nueva', len(S['syms'])==n0+1 and nuevo['t']=='t120', (len(S['syms']),n0))
    chk('la toma nueva quedó en la capa activa', nuevo.get('ly')==id1 and cp(pg)['eff'].get(nuevo['id'])==id1, nuevo)
    chk('lo que ya estaba no se toca', sum(1 for o in S['syms'] if o.get('ly'))==1 and not any(o.get('ly') for o in S['txts']+S['walls']+S['dims']+S['wins']))
    # una pared nueva también
    xy2=libre(e,pg); e.tool('wall')
    e.drag(xy2[0]-20,xy2[1]+40,xy2[0]+40,xy2[1]+40); pg.wait_for_timeout(150)
    S=e.S()
    pn=[w for w in S['walls'] if w.get('ly')]
    chk('una pared nueva también va en la capa activa', len(pn)==1 and pn[0]['ly']==id1, [w.get('ly') for w in S['walls']])
    e.tool('select')
    # deshacer y rehacer no mueven nada de capa
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    S=e.S()
    chk('deshacer quita la pared (y no cambia las demás)', not any(w.get('ly') for w in S['walls']) and sum(1 for o in S['syms'] if o.get('ly'))==1)
    pg.click('#bRedo'); pg.wait_for_timeout(150)
    S=e.S()
    chk('rehacer la deja en su capa y nada más se etiqueta', sum(1 for w in S['walls'] if w.get('ly')==id1)==1 and sum(1 for o in S['syms'] if o.get('ly'))==1 and sum(1 for o in S['txts']+S['dims']+S['wins'] if o.get('ly'))==0)
    hide_toast(pg)
    # lo que no se dibuja (mover) no se etiqueta
    a=sym(S,otro['id']); e.tool('select'); e.drag(a['x'],a['y'],a['x']+30,a['y']+30); pg.wait_for_timeout(150)
    chk('mover una pieza que ya estaba no le pone capa', not sym(e.S(),otro['id']).get('ly'), sym(e.S(),otro['id']))
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    # abrir otro plano no etiqueta lo que trae
    pj=e.S(); pg.evaluate("t=>window.__plano.load(t)", json.dumps(pj)); pg.wait_for_timeout(200)
    chk('abrir un plano no etiqueta lo abierto', sum(1 for o in e.S()['syms'] if o.get('ly'))==1)
    # ---------- 4. meter piezas y grupos ----------
    pg.evaluate("k=>window.__plano.selMulti(k)", ['sym:'+i for i in ids]); pg.wait_for_timeout(150)
    pg.click('#insp .bt:has-text("Agrupar")'); pg.wait_for_timeout(150)
    g=e.st()['ms']['g']
    chk('tres piezas agrupadas', bool(g), g)
    hide_toast(pg)
    abre(pg)
    chk('con algo elegido, «Aquí» se puede tocar', not box(pg,id1).locator('.lyhere').is_disabled())
    box(pg,id1).locator('.lyhere').click(); pg.wait_for_timeout(200)
    C=cp(pg)
    chk('el grupo entero queda en la capa', C['lyg']=={g:id1} and all(C['eff'].get(i)==id1 for i in ids), (C['lyg'], C['eff']))
    chk('y las piezas del grupo no llevan capa suelta', not any(sym(e.S(),i).get('ly') for i in ids))
    chk('el aviso dice cuántas y que el grupo va entero', '3 piezas' in toast(pg) and 'Existente' in toast(pg) and 'grupo va entero' in toast(pg), toast(pg))
    chk('la fila cuenta el grupo y las piezas', '1 grupo' in box(pg,id1).locator('.lys').inner_text() and '5 piezas' in box(pg,id1).locator('.lys').inner_text(), box(pg,id1).locator('.lys').inner_text())
    chk('«Sin capa» cuenta el resto', 'piezas' in box(pg,'').locator('.lys').inner_text())
    # elegir sin tener nada: «Aquí» queda apagado
    chk('sin nada elegido «Aquí» está apagado', box(pg,id1).locator('.lyhere').is_disabled() and box(pg,id2).locator('.lyhere').is_disabled())
    # con el panel abierto, al elegir una pieza se enciende
    a=sym(e.S(),otro['id']); pg.evaluate("s=>window.__plano.selOne(s)", 'sym:'+otro['id']); pg.wait_for_timeout(150)
    chk('con el panel abierto, al elegir una pieza «Aquí» se enciende', not box(pg,id2).locator('.lyhere').is_disabled())
    box(pg,id2).locator('.lyhere').click(); pg.wait_for_timeout(200)
    chk('una pieza suelta lleva su propia capa', sym(e.S(),otro['id']).get('ly')==id2 and cp(pg)['eff'].get(otro['id'])==id2, sym(e.S(),otro['id']))
    # la capa del grupo manda sobre la de una pieza suelta
    S=e.S(); pj=json.loads(json.dumps(S)); sym(pj,ids[0])['ly']=id2
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(pj)); pg.wait_for_timeout(200)
    chk('la capa del grupo manda sobre la de la pieza', cp(pg)['eff'].get(ids[0])==id1)
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(200)
    # sacar de la capa
    pg.evaluate("s=>window.__plano.selOne(s)", 'sym:'+otro['id']); pg.wait_for_timeout(120)
    box(pg,'').locator('.lyhere').click(); pg.wait_for_timeout(200)
    chk('«Aquí» en «Sin capa» la saca de la capa', not sym(e.S(),otro['id']).get('ly'), sym(e.S(),otro['id']))
    # ---------- 4b. las copias quedan en la capa del original (no en la activa) ----------
    cierra(pg); hide_toast(pg)
    abre(pg); box(pg,id2).locator('.lyd').click(); pg.wait_for_timeout(150); cierra(pg); hide_toast(pg)
    chk('la capa activa ahora es «Nuevo»', cp(pg)['act']==id2)
    def dup(sels):
        pg.evaluate("k=>window.__plano.selMulti(k)", sels) if len(sels)>1 else pg.evaluate("s=>window.__plano.selOne(s)", sels[0])
        pg.wait_for_timeout(120)
        n0={k:len(e.S()[k]) for k in ('syms','walls','wins')}
        pg.click('#insp .bt:text-is("Duplicar")'); pg.wait_for_timeout(200)
        return n0
    n0=dup(['sym:'+nuevo['id']]); S2=e.S()
    cop=S2['syms'][-1]
    chk('duplicar una pieza de «Existente» deja la copia en «Existente» (no en la activa)', len(S2['syms'])==n0['syms']+1 and cop['id']!=nuevo['id'] and cop.get('ly')==id1, cop)
    pg.click('#bUndo'); pg.wait_for_timeout(150); hide_toast(pg)
    n0=dup(['sym:'+otro['id']]); S2=e.S(); cop=S2['syms'][-1]
    chk('duplicar una pieza sin capa la deja sin capa (no toma la activa)', len(S2['syms'])==n0['syms']+1 and cop['id']!=otro['id'] and not cop.get('ly'), cop)
    pg.click('#bUndo'); pg.wait_for_timeout(150); hide_toast(pg)
    n0=dup(['sym:'+i for i in ids]); S2=e.S(); C=cp(pg)
    chk('duplicar el grupo: la copia es otro grupo y queda en la misma capa', len(S2['syms'])==n0['syms']+3 and len(C['lyg'])==2 and sorted(C['lyg'].values())==[id1,id1] and all(C['eff'].get(o['id'])==id1 for o in S2['syms'][-3:]), (C['lyg'], [C['eff'].get(o['id']) for o in S2['syms'][-3:]]))
    pg.click('#bUndo'); pg.wait_for_timeout(150); hide_toast(pg)
    chk('y al deshacer vuelve a quedar un solo grupo en la capa', cp(pg)['lyg']=={g:id1} and len(e.S()['syms'])==n0['syms'])
    pw=next(w for w in e.S()['walls'] if w.get('ly')==id1)
    n0=dup(['wall:'+pw['id']]); S2=e.S()
    chk('duplicar una pared deja la copia en la capa del original', len(S2['walls'])==n0['walls']+1 and S2['walls'][-1].get('ly')==id1 and sum(1 for w in S2['walls'] if w.get('ly')==id1)==2, [w.get('ly') for w in S2['walls']])
    pg.click('#bUndo'); pg.wait_for_timeout(150); hide_toast(pg)
    e.tool('select'); pg.evaluate("window.__plano.selMulti([])")
    abre(pg)
    # ---------- 5. ocultar y bloquear ----------
    hide_toast(pg)
    box(pg,id2).locator('.lyd').click(); pg.wait_for_timeout(150)   # la activa pasa a «Nuevo»: «Existente» queda libre para ocultarla
    chk('ahora la activa es «Nuevo»', cp(pg)['act']==id2 and 'Nuevo' in pg.inner_text('#layAct'))
    cierra(pg)
    visibles0=n_dyn(pg); sh0=pg.evaluate("window.__plano.sheetTexts(0).texts.length")
    abre(pg)
    box(pg,id1).locator('.tg:has-text("Oculta")').click(); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('«Oculta» se guarda con el nombre de la capa', C['flags']['lyr'].get(id1)=={'n':'Existente','h':1,'l':0} and C['any'], C['flags'])
    chk('y la cifra de Capas sube a 1', pg.inner_text('#layBtn b')=='1', pg.inner_text('#layBtn'))
    chk('el interruptor sigue llamándose «Oculta» y va de color', box(pg,id1).locator('.tg:has-text("Oculta")').get_attribute('aria-pressed')=='true' and 'on' in box(pg,id1).locator('.tg:has-text("Oculta")').get_attribute('class'))
    chk('lo oculto ya no se puede tocar (ni con «any»)', all(not pick(pg,*pos[i],True) or pick(pg,*pos[i],True)['id']!=i for i in ids), [pick(pg,*pos[i],True) for i in ids])
    xn=(nuevo['x'],nuevo['y']); q=pick(pg,*xn,True)
    chk('la toma nueva de esa capa tampoco', not q or q['id']!=nuevo['id'], q)
    chk('lo que no está en la capa se toca igual', (pick(pg,otro['x'],otro['y']) or {}).get('id')==otro['id'], pick(pg,otro['x'],otro['y']))
    cierra(pg)
    chk('se dibuja menos en pantalla', n_dyn(pg)<visibles0, (n_dyn(pg),visibles0))
    chk('pero la hoja del PDF queda igual', pg.evaluate("window.__plano.sheetTexts(0).texts.length")==sh0)
    abre(pg)
    box(pg,id1).locator('.tg:has-text("Oculta")').click(); pg.wait_for_timeout(150)
    chk('al soltarla vuelve todo', not cp(pg)['any'] and cp(pg)['flags']['lyr']=={} and n_dyn(pg)>=visibles0 and pg.is_hidden('#layBtn b'), cp(pg)['flags'])
    chk('y se puede tocar otra vez', (pick(pg,*pos[ids[1]]) or {}).get('id')==ids[1])
    # bloquear
    box(pg,id1).locator('.tg:has-text("Bloqueada")').click(); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('«Bloqueada» se guarda', C['flags']['lyr'].get(id1)=={'n':'Existente','h':0,'l':1}, C['flags'])
    q=pick(pg,*pos[ids[1]],False); qa=pick(pg,*pos[ids[1]],True)
    chk('bloqueada no se elige, pero con «any» sí se encuentra', (not q or q['id']!=ids[1]) and qa and qa['id']==ids[1], (q,qa))
    cierra(pg); hide_toast(pg)
    e.tool('select'); e.tap(*xn); pg.wait_for_timeout(150)
    chk('tocar algo bloqueado avisa de la capa', 'La capa «Existente» está bloqueada' in toast(pg), toast(pg))
    chk('y no se elige', e.st()['sel'] is None and not e.st()['ms'], e.st()['sel'])
    abre(pg)
    box(pg,id1).locator('.tg:has-text("Bloqueada")').click(); pg.wait_for_timeout(150)
    chk('al soltarla se elige normal', not cp(pg)['any'] and (pick(pg,*pos[ids[1]]) or {}).get('id')==ids[1])
    # un grupo dentro de una capa oculta se puede elegir desde Grupos: la capa se suelta
    box(pg,id1).locator('.tg:has-text("Oculta")').click(); pg.wait_for_timeout(150)   # «Nuevo» es la activa, así que «Existente» se puede ocultar
    cierra(pg); hide_toast(pg)
    e.tool('multi'); pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(60)
    pg.locator('#insp button:text-is("Grupos")').click(); pg.wait_for_timeout(150)
    fila=pg.locator('#dlg .vi[data-g="%s"]' % g)
    chk('Grupos dice la capa del grupo y que está oculta', 'capa oculta' in fila.inner_text() and '«Existente»' in fila.inner_text(), fila.inner_text())
    fila.locator('button:text-is("Elegir")').click(); pg.wait_for_timeout(250)
    ms=e.st()['ms']
    chk('Elegir suelta la capa y elige el grupo', not cp(pg)['any'] and ms and len(ms['items'])==3, (cp(pg)['flags'], ms))
    chk('y avisa que la capa se activó', 'Capa «Existente» activada' in toast(pg), toast(pg))
    pg.evaluate("window.__plano.selMulti([])"); e.tool('select'); hide_toast(pg)
    abre(pg)
    # ---------- 6. la capa activa nunca queda oculta ni bloqueada ----------
    hide_toast(pg)
    box(pg,id2).locator('.tg:has-text("Oculta")').click(); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('ocultar la activa pasa la activa a «Sin capa»', C['act']=='' and C['flags']['lyr'].get(id2,{}).get('h')==1 and pg.is_hidden('#layAct'), C)
    box(pg,id2).locator('.lyd').click(); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('activar una capa oculta la suelta', C['act']==id2 and C['flags']['lyr']=={} and not C['any'], C)
    # ---------- 7. «Solo» y «Todo libre» ----------
    box(pg,id1).locator('.lyso').click(); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('«Solo» oculta las demás (y «Sin capa») y deja activa esta', C['act']==id1 and C['flags']['lyr'].get(id2)=={'n':'Nuevo','h':1,'l':0} and C['flags']['lyr0'].get('h')==1 and id1 not in C['flags']['lyr'], C['flags'])
    chk('con «Solo» lo de afuera no se toca', not pick(pg,otro['x'],otro['y'],True) or pick(pg,otro['x'],otro['y'],True)['id']!=otro['id'])
    chk('y lo de la capa sí', (pick(pg,*pos[ids[1]]) or {}).get('id')==ids[1])
    chk('la cifra cuenta «Nuevo» y «Sin capa»', pg.inner_text('#layBtn b')=='2', pg.inner_text('#layBtn'))
    e.shot('capasy_solo')
    pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(150)
    C=cp(pg)
    chk('«Todo libre» muestra todas las capas otra vez', C['flags']['lyr']=={} and C['flags']['lyr0']=={} and not C['any'] and pg.is_hidden('#layBtn b'), C['flags'])
    chk('y deja las capas y la activa como estaban', len(C['lyr'])==2 and C['act']==id1)
    chk('lo de afuera se toca otra vez', (pick(pg,otro['x'],otro['y']) or {}).get('id')==otro['id'])
    # ---------- 8. se recuerda al recargar ----------
    box(pg,id2).locator('.tg:has-text("Bloqueada")').click(); pg.wait_for_timeout(120)
    cierra(pg)
    reload(pg)
    C=cp(pg)
    chk('tras recargar siguen las capas, la activa y lo bloqueado', [x['n'] for x in C['lyr']]==['Existente','Nuevo'] and C['act']==id1 and C['flags']['lyr'].get(id2)=={'n':'Nuevo','h':0,'l':1} and C['lyg']=={g:id1}, C)
    chk('tras recargar sigue la etiqueta de arriba y la cifra', pg.is_visible('#layAct') and 'Existente' in pg.inner_text('#layAct') and pg.inner_text('#layBtn b')=='1')
    # otro plano con el mismo id pero otro nombre: la marca no vale
    raw=json.loads(C['stored']); raw['lyr'][id2]['n']='Otro nombre'; raw['act']['n']='Otro'
    key=pg.evaluate("Object.keys(localStorage).filter(function(k){return /-capas$/.test(k)})[0]")
    pg.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,json.dumps(raw)])
    pg.wait_for_timeout(900)   # Chromium a veces pierde lo guardado si se recarga al instante
    pg.reload(); pg.wait_for_timeout(1000)
    C=cp(pg)
    chk('nombre distinto: no vale ni lo bloqueado ni la activa', not C['any'] and C['act']=='' and pg.is_hidden('#layAct') and pg.is_hidden('#layBtn b'), C)
    pg.evaluate("([k])=>localStorage.setItem(k,JSON.stringify({lock:{},hide:{},grp:{},lyr:{x:5,y1:{n:3},y2:null,[%s]:{n:'Nuevo',h:1}},lyr0:7,act:{i:3,n:'a'}}))" % json.dumps(id2),[key])
    pg.wait_for_timeout(900)
    pg.reload(); pg.wait_for_timeout(1000)
    C=cp(pg)
    chk('marcas dañadas: solo se queda la buena', list(C['flags']['lyr'].keys())==[id2] and C['act']=='' and C['flags']['lyr0']=={}, C['flags'])
    pg.evaluate("([k])=>localStorage.removeItem(k)",[key])
    pg.wait_for_timeout(900)
    pg.reload(); pg.wait_for_timeout(1000)
    chk('sin nada guardado todo queda libre', not cp(pg)['any'] and cp(pg)['act']=='')
    # ---------- 9. borrar una capa ----------
    abre(pg)
    box(pg,id1).locator('.lyd').click(); pg.wait_for_timeout(120)
    box(pg,id2).locator('.lydel').click(); pg.wait_for_timeout(200)
    C=cp(pg)
    chk('borrar «Nuevo» la quita y deja las demás', [x['n'] for x in C['lyr']]==['Existente'] and box(pg,id2).count()==0 and C['act']==id1, C['lyr'])
    chk('el aviso ofrece Deshacer', 'borrada' in toast(pg) and pg.locator('#toast .bt, #toast button').count()>=1, toast(pg))
    pg.locator('#toast button').first.click(); pg.wait_for_timeout(200)
    chk('Deshacer la trae de vuelta', [x['n'] for x in cp(pg)['lyr']]==['Existente','Nuevo'], cp(pg)['lyr'])
    abre(pg)
    box(pg,id1).locator('.lydel').click(); pg.wait_for_timeout(200)
    C=cp(pg); S=e.S()
    chk('borrar «Existente» suelta sus grupos y piezas (quedan sin capa)', C['lyg']=={} and not any(o.get('ly')==id1 for k in ('syms','txts','dims','walls','wins') for o in S[k]) and [x['n'] for x in C['lyr']]==['Nuevo'], (C['lyg'], C['lyr']))
    chk('y la piezas del grupo siguen agrupadas', all(sym(S,i).get('g')==g for i in ids))
    chk('ya no hay capa activa ni etiqueta', C['act']=='' and pg.is_hidden('#layAct'))
    pg.locator('#toast button').first.click(); pg.wait_for_timeout(200)
    chk('Deshacer devuelve la capa con su grupo', cp(pg)['lyg']=={g:id1} and cp(pg)['eff'].get(ids[0])==id1, cp(pg)['lyg'])
    # ---------- 11. un plano con datos dañados se limpia ----------
    S=e.S(); pj=json.loads(json.dumps(S))
    pj['lyr']=[{'id':'y1','n':'Buena'},{'id':'y1','n':'Repetida'},{'id':'y2','n':'  '},{'id':3,'n':'x'},'x',{'id':'y4','n':'N'*80}]
    pj['lyg']={g:'y1','otro':'y1',ids[0]:'y9'}
    sym(pj,ids[0])['ly']='y77'; sym(pj,ids[1])['ly']='y1'
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(pj)); pg.wait_for_timeout(250)
    S2=e.S()
    chk('la limpieza deja solo capas con id y nombre válidos y sin repetir', [x['id'] for x in S2.get('lyr',[])]==['y1','y4'] and S2['lyr'][1]['n']==('N'*30), S2.get('lyr'))
    chk('se quitan los grupos que no existen y las capas que no existen', S2.get('lyg')=={g:'y1'} and not sym(S2,ids[0]).get('ly') and sym(S2,ids[1]).get('ly')=='y1', (S2.get('lyg'), sym(S2,ids[0]).get('ly')))
    pj2=json.loads(json.dumps(S2)); pj2['lyr']=[]
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(pj2)); pg.wait_for_timeout(250)
    S3=e.S()
    chk('sin capas se borran las marcas de piezas y de grupos', 'lyr' not in S3 and 'lyg' not in S3 and not any(o.get('ly') for o in S3['syms']))
    # ---------- 12. una hoja nueva o copiada no toma la capa activa ----------
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(S))   # el plano de antes (con sus dos capas y el grupo)
    pg.wait_for_timeout(250)
    abre(pg)
    box(pg,id2).locator('.lyd').click(); pg.wait_for_timeout(150); cierra(pg); hide_toast(pg)
    cuenta=lambda: sum(1 for k in ('syms','txts','dims','walls','wins') for o in e.S()[k] if o.get('ly')==id2)
    c0=cuenta()
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(250)
    chk('lo que trae una hoja nueva no se etiqueta con la capa activa', c0==0 and cuenta()==0 and len(e.S()['txts'])>0, (c0,cuenta(),len(e.S()['txts'])))
    pg.evaluate("window.__plano.addHoja(true)"); pg.wait_for_timeout(250)
    chk('una hoja copiada tampoco', cuenta()==c0, (cuenta(),c0))
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(200)
    # ---------- 13. sin errores de página ----------
    errs=[x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x)]
    chk('sin errores de la página', not errs, errs[:3])
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
print('FIN')
sys.exit(1 if fails else 0)
