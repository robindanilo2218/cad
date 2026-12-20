import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# Capas propias: un grupo con nombre se oculta o se bloquea como una capa (solo en pantalla, solo en este aparato)
fails=[]
def chk(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def btn(pg,label): return pg.locator('#insp button:text-is("%s")' % label)
def pick(pg,x,y,any_=False): return pg.evaluate("([x,y,a])=>window.__plano.pick(x,y,a)",[x,y,any_])
def gl(pg): return pg.evaluate("window.__plano.grpLayers()")
def n_txt(pg): return pg.evaluate("document.querySelectorAll('#gDyn text').length")
def n_all(pg): return pg.evaluate("document.querySelectorAll('#gDyn *').length")
def n_dim(pg): return pg.evaluate("document.querySelectorAll('#gDyn g[opacity=\"0.4\"]').length")
def hide_toast(pg): pg.evaluate("document.getElementById('toast').hidden=true")
def sym(S,id): return next(o for o in S['syms'] if o['id']==id)
def abre_capas(pg):
    if pg.is_hidden('#layers'):
        pg.click('#layBtn'); pg.wait_for_timeout(100)
def cierra_capas(pg):
    if pg.is_visible('#layers'):
        pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
def fila(pg,nombre): return pg.locator('#layers .lr[data-g]:has-text("%s")' % nombre)
def quiet(e): return not [x for x in e.errs if 'accounts.google' not in str(x)]
def print_texts(pg):
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(250)
    return pg.evaluate("document.querySelectorAll('#printRoot text').length")

with sync_playwright() as p:
    e=Ed(p,w=390,h=844).open(700); pg=e.pg
    S=e.S()
    ids=['s36','s37','s38']
    pos=[(sym(S,i)['x'],sym(S,i)['y']) for i in ids]
    # ---------- 1. sin grupos con nombre el panel solo da la pista ----------
    abre_capas(pg)
    chk('sin grupos: no hay filas de grupos', pg.locator('#layers .lr[data-g]').count()==0)
    chk('sin grupos: el panel queda como siempre (sin pistas de más)', 'ponle nombre' not in pg.inner_text('#layers').lower() and pg.locator('#layers .lsec:text-is("Mis grupos")').count()==0)
    cierra_capas(pg)
    # un grupo SIN nombre tampoco sale
    e.tool('multi'); e.drag(150,548,262,680,steps=10)
    chk('cinco piezas elegidas', len(e.st()['ms']['items'])==5 if e.st()['ms'] else False, e.st()['ms'])
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(120)
    g=e.st()['ms']['g']
    chk('grupo creado', bool(g), g)
    abre_capas(pg)
    chk('grupo sin nombre: no sale como capa', pg.locator('#layers .lr[data-g]').count()==0)
    chk('grupo sin nombre: la pista dice cómo', 'ponle nombre a un grupo' in pg.inner_text('#layers').lower(), pg.inner_text('#layers'))
    cierra_capas(pg)
    # ---------- 2. con nombre sale una fila ----------
    pg.locator('#insp .hb button:text-is("Nombre")').click(); pg.wait_for_timeout(100)
    chk('el cuadro de nombre avisa de las capas', 'Capas' in pg.inner_text('#dlg'), pg.inner_text('#dlg'))
    pg.fill('#dlg input[aria-label="Nombre del grupo"]','Cocina'); pg.click('#dlg button:text-is("Guardar")'); pg.wait_for_timeout(120)
    # con la tarjeta de la pieza elegida abierta y poca altura, el panel no queda debajo de ella: se desplaza por dentro
    pg.set_viewport_size({'width':390,'height':620}); pg.wait_for_timeout(300)
    abre_capas(pg)
    r=pg.evaluate("(()=>{var a=document.getElementById('layers'),b=document.getElementById('insp');var ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();return {pb:ra.bottom,it:rb.top,sh:a.scrollHeight,ch:a.clientHeight,vis:!b.hidden}})()")
    chk('la tarjeta de la pieza está a la vista', r['vis'], r)
    chk('el panel termina arriba de la tarjeta de la pieza', r['pb']<=r['it']+1, r)
    chk('y se desplaza por dentro porque no cabe', r['sh']>r['ch'], r)
    e.shot('capasprop_poca_altura')
    cierra_capas(pg)
    pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(300)
    btn(pg,'Listo').click(); pg.wait_for_timeout(80)
    abre_capas(pg)
    chk('aparece la fila Cocina', fila(pg,'Cocina').count()==1)
    chk('con sus dos botones', fila(pg,'Cocina').locator('.bt').count()==2 and 'Oculto' in fila(pg,'Cocina').inner_text() and 'Bloqueado' in fila(pg,'Cocina').inner_text(), fila(pg,'Cocina').inner_text())
    chk('hay una etiqueta Mis grupos', pg.locator('#layers .lsec:text-is("Mis grupos")').count()==1)
    chk('sin marcas todavía', gl(pg)['flags']=={} and gl(pg)['count']==0, gl(pg))
    e.shot('capasprop_panel')
    n_txt0=n_txt(pg); n_all0=n_all(pg); n_dim0=n_dim(pg)
    sh0=pg.evaluate("window.__plano.sheetTexts(0).texts.length")
    pr0=print_texts(pg)
    abre_capas(pg)
    # ---------- 3. ocultar ----------
    fila(pg,'Cocina').locator('.bt').nth(0).click(); pg.wait_for_timeout(150)
    G=gl(pg)
    chk('marca de oculto con su nombre', G['flags'].get(g)=={'n':'Cocina','h':1,'l':0}, G['flags'])
    chk('cuenta 1 y activo ese grupo', G['count']==1 and G['active']==[g], G)
    chk('la cifra del botón es 1', pg.inner_text('#layBtn b')=='1', pg.inner_text('#layBtn'))
    chk('el interruptor «Oculto» queda encendido', fila(pg,'Cocina').locator('.bt').nth(0).get_attribute('aria-pressed')=='true' and 'on' in (fila(pg,'Cocina').locator('.bt').nth(0).get_attribute('class') or '').split(), fila(pg,'Cocina').inner_text())
    chk('ya no se dibujan sus textos', n_txt(pg)<n_txt0, (n_txt0,n_txt(pg)))
    chk('ni sus símbolos', n_all(pg)<n_all0, (n_all0,n_all(pg)))
    cierra_capas(pg)
    for i,(x,y) in zip(ids,pos):
        r=pick(pg,x,y,True)
        chk('oculto: %s no se puede tocar (ni con any)'%i, not (r and r['id']==i), r)
    chk('el PDF sale completo (mismos textos)', pg.evaluate("window.__plano.sheetTexts(0).texts.length")==sh0)
    chk('la vista de impresión sale completa', print_texts(pg)==pr0, (pr0,))
    chk('no cambia el plano (mismos símbolos)', len(e.S()['syms'])==len(S['syms']))
    # un recuadro sobre el grupo oculto no toma nada
    e.tool('multi'); e.drag(150,548,262,680,steps=10)
    m=e.st()['ms']
    chk('recuadro sobre lo oculto: no elige sus piezas', (not m) or not any(i['id'] in ids for i in m['items']), m)
    e.tool('select')
    # elegir el grupo y ocultarlo desde Capas quita la elección
    abre_capas(pg)
    fila(pg,'Cocina').locator('.bt').nth(0).click(); pg.wait_for_timeout(120)       # mostrar
    chk('mostrar: sin marcas', gl(pg)['flags']=={} and gl(pg)['count']==0, gl(pg))
    chk('mostrar: el interruptor se apaga y conserva su nombre', fila(pg,'Cocina').locator('.bt').nth(0).get_attribute('aria-pressed')=='false' and 'Oculto' in fila(pg,'Cocina').inner_text())
    chk('mostrar: vuelve el dibujo', n_txt(pg)==n_txt0 and n_all(pg)==n_all0, (n_txt(pg),n_txt0,n_all(pg),n_all0))
    chk('mostrar: la cifra desaparece', pg.is_hidden('#layBtn b'))
    cierra_capas(pg)
    r=pick(pg,*pos[0]); chk('mostrar: otra vez se toca', r and r['id']==ids[0], r)
    e.tap(*pos[0]); pg.wait_for_timeout(100)
    m=e.st()['ms']
    chk('tocar una pieza elige todo el grupo', m and len(m['items'])==5 and m['g']==g, m)
    abre_capas(pg)
    fila(pg,'Cocina').locator('.bt').nth(0).click(); pg.wait_for_timeout(120)
    chk('ocultar el grupo elegido quita la elección', e.st()['ms'] is None and e.st()['sel'] is None, e.st()['ms'])
    chk('y se cierra el inspector', pg.is_hidden('#insp'))
    fila(pg,'Cocina').locator('.bt').nth(0).click(); pg.wait_for_timeout(120)       # mostrar
    cierra_capas(pg)
    # ---------- 4. bloquear ----------
    abre_capas(pg)
    fila(pg,'Cocina').locator('.bt').nth(1).click(); pg.wait_for_timeout(150)
    G=gl(pg)
    chk('marca de bloqueado', G['flags'].get(g)=={'n':'Cocina','h':0,'l':1}, G['flags'])
    chk('el interruptor «Bloqueado» queda encendido', fila(pg,'Cocina').locator('.bt').nth(1).get_attribute('aria-pressed')=='true')
    chk('se ve tenue', n_dim(pg)>n_dim0, (n_dim0,n_dim(pg)))
    chk('sigue dibujado (mismos textos)', n_txt(pg)==n_txt0, (n_txt(pg),n_txt0))
    e.shot('capasprop_bloqueado')
    cierra_capas(pg)
    for i,(x,y) in zip(ids,pos):
        r=pick(pg,x,y)
        chk('bloqueado: %s no se elige'%i, not (r and r['id']==i), r)
        r=pick(pg,x,y,True)
        chk('bloqueado: %s sí se halla con any'%i, r and r['id']==i, r)
    hide_toast(pg)
    # un punto de una pieza bloqueada donde no haya nada más debajo
    libre=None
    for (x,y) in pos:
        for dx in (0,-5,5,-9,9):
            for dy in (0,-5,5,-9,9):
                if pick(pg,x+dx,y+dy) is None and pick(pg,x+dx,y+dy,True) is not None:
                    libre=(x+dx,y+dy); break
            if libre: break
        if libre: break
    chk('hay un punto libre sobre una pieza bloqueada', libre is not None)
    e.tap(*libre); pg.wait_for_timeout(120)
    chk('tocarlo no lo elige', e.st()['sel'] is None and e.st()['ms'] is None, (e.st()['sel'],e.st()['ms']))
    chk('y avisa que el grupo está bloqueado', 'grupo «Cocina»' in pg.inner_text('#toast') and 'bloqueado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    e.tool('multi'); e.drag(150,548,262,680,steps=10)
    m=e.st()['ms']
    chk('recuadro: no toma lo bloqueado', (not m) or not any(i['id'] in ids for i in m['items']), m)
    # «Todas» deja afuera el grupo bloqueado
    total=sum(len(S[c]) for c in ('syms','txts','dims','wins','walls'))
    pg.evaluate("window.__plano.selmulti([])")
    pg.locator('#insp button:text-is("Todas")').click(); pg.wait_for_timeout(120)
    m=e.st()['ms']
    chk('Todas: todo menos las 5 del grupo', m and len(m['items'])==total-5, (m and len(m['items']), total-5))
    e.tool('select')
    # arrastrar el grupo bloqueado mueve el plano (no lo mueve a él)
    a0=sym(e.S(),ids[0])
    e.drag(pos[0][0],pos[0][1],pos[0][0]+40,pos[0][1]+30,steps=6)
    a1=sym(e.S(),ids[0])
    chk('arrastrar lo bloqueado no lo mueve', a0['x']==a1['x'] and a0['y']==a1['y'], (a0,a1))
    # ---------- 5. cambiar el nombre: las marcas siguen al grupo ----------
    e.tool('multi'); pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(60)
    chk('Varias muestra el botón Grupos', pg.locator('#insp button:text-is("Grupos")').count()==1)
    pg.locator('#insp button:text-is("Grupos")').click(); pg.wait_for_timeout(120)
    row=pg.locator('#dlg .vi[data-g="%s"]'%g)
    chk('la lista de grupos lo marca bloqueado', 'bloqueado' in row.inner_text(), row.inner_text())
    row.locator('button:text-is("Nombre")').click(); pg.wait_for_timeout(100)
    pg.fill('#dlg input[aria-label="Nombre del grupo"]','Cocina 2'); pg.click('#dlg button:text-is("Guardar")'); pg.wait_for_timeout(150)
    chk('renombrar conserva el bloqueo', gl(pg)['flags'].get(g)=={'n':'Cocina 2','h':0,'l':1}, gl(pg)['flags'])
    chk('sigue sin poderse tocar', not (pick(pg,*pos[1]) and pick(pg,*pos[1])['id']==ids[1]))
    chk('al guardar el nombre vuelve la lista de grupos', pg.is_visible('#dlg') and 'Cocina 2' in pg.inner_text('#dlg'), pg.inner_text('#dlg'))
    pg.click('#dlg button:text-is("Cerrar")'); pg.wait_for_timeout(60)
    abre_capas(pg)
    chk('la fila lleva el nombre nuevo', fila(pg,'Cocina 2').count()==1 and fila(pg,'Cocina 2').locator('.bt').nth(1).get_attribute('aria-pressed')=='true')
    cierra_capas(pg)
    # ---------- 6. «Elegir» desde Grupos lo suelta ----------
    pg.locator('#insp button:text-is("Grupos")').click(); pg.wait_for_timeout(120)
    hide_toast(pg)
    pg.locator('#dlg .vi[data-g="%s"] button:text-is("Elegir")'%g).click(); pg.wait_for_timeout(200)
    chk('Elegir suelta el bloqueo', gl(pg)['flags']=={}, gl(pg)['flags'])
    chk('y avisa que se activó', 'activado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    m=e.st()['ms']
    chk('y deja elegidas las 5 piezas', m and len(m['items'])==5, m)
    btn(pg,'Listo').click(); pg.wait_for_timeout(80)
    # ---------- 7. se recuerda al recargar ----------
    abre_capas(pg)
    fila(pg,'Cocina 2').locator('.bt').nth(1).click(); pg.wait_for_timeout(120)
    cierra_capas(pg)
    pg.wait_for_timeout(1200)   # el plano se guarda solo
    pg.reload(); pg.wait_for_timeout(1000)
    G=gl(pg)
    chk('tras recargar siguen las marcas', G['flags'].get(g)=={'n':'Cocina 2','h':0,'l':1} and G['count']==1, G)
    chk('tras recargar sigue el nombre del grupo', e.S().get('gn',{}).get(g)=='Cocina 2', e.S().get('gn'))
    chk('tras recargar la cifra es 1', pg.inner_text('#layBtn b')=='1')
    chk('tras recargar sigue bloqueado', not (pick(pg,*pos[0]) and pick(pg,*pos[0])['id']==ids[0]))
    # ---------- 8. otro plano con el mismo id pero otro nombre: no se aplica ----------
    raw=json.loads(G['stored']); raw['grp'][g]['n']='Otro nombre'
    key=pg.evaluate("Object.keys(localStorage).filter(function(k){return /-capas$/.test(k)})[0]")
    pg.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,json.dumps(raw)])
    pg.reload(); pg.wait_for_timeout(1000)
    G=gl(pg)
    chk('nombre distinto: la marca no vale', G['active']==[] and G['count']==0, G)
    chk('nombre distinto: se toca como siempre', pick(pg,*pos[0]) and pick(pg,*pos[0])['id']==ids[0])
    chk('nombre distinto: sin cifra', pg.is_hidden('#layBtn b'))
    # marcas dañadas en el almacenamiento no rompen nada
    pg.evaluate("([k])=>localStorage.setItem(k,JSON.stringify({lock:{},hide:{},grp:{x:5,g1:{n:3},g2:null,g3:{n:'a',h:1}}}))",[key])
    pg.reload(); pg.wait_for_timeout(1000)
    G=gl(pg)
    chk('marcas dañadas: solo se queda la válida', list(G['flags'].keys())==['g3'], G['flags'])
    # ---------- 9. «Solo textos» no las toca; «Todo libre» las suelta ----------
    abre_capas(pg)
    fila(pg,'Cocina 2').locator('.bt').nth(1).click(); pg.wait_for_timeout(120)
    chk('se vuelve a bloquear', gl(pg)['flags'].get(g,{}).get('l')==1, gl(pg)['flags'])
    pg.click('#layers .lp .bt:has-text("Solo textos")'); pg.wait_for_timeout(120)
    chk('«Solo textos» deja los grupos como están', gl(pg)['flags'].get(g,{}).get('l')==1, gl(pg)['flags'])
    pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(120)
    chk('«Todo libre» suelta los grupos', gl(pg)['flags']=={} and gl(pg)['count']==0, gl(pg))
    chk('y quita la cifra', pg.is_hidden('#layBtn b'))
    cierra_capas(pg)
    # ---------- 10. soltar el grupo borra su marca ----------
    abre_capas(pg)
    fila(pg,'Cocina 2').locator('.bt').nth(0).click(); pg.wait_for_timeout(120)
    chk('oculto otra vez', gl(pg)['flags'].get(g,{}).get('h')==1)
    cierra_capas(pg)
    e.tool('multi'); pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(60)
    pg.locator('#insp button:text-is("Grupos")').click(); pg.wait_for_timeout(120)
    pg.locator('#dlg .vi[data-g="%s"] button:text-is("Soltar")'%g).click(); pg.wait_for_timeout(200)
    chk('soltar el grupo borra la marca', gl(pg)['flags']=={}, gl(pg)['flags'])
    chk('y las piezas reaparecen', n_txt(pg)==n_txt0, (n_txt(pg),n_txt0))
    pg.click('#dlg button:text-is("Cerrar")'); pg.wait_for_timeout(60)
    r=pick(pg,*pos[0]); chk('y se pueden tocar', r and r['id']==ids[0], r)
    # ---------- 11. con varias hojas cada grupo vive en su hoja ----------
    e.tool('multi'); pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(60)
    e.drag(150,548,262,680,steps=10)
    btn(pg,'Agrupar').click(); pg.wait_for_timeout(120)
    g2=e.st()['ms']['g']
    pg.locator('#insp .hb button:text-is("Nombre")').click(); pg.wait_for_timeout(100)
    pg.fill('#dlg input[aria-label="Nombre del grupo"]','Baño'); pg.click('#dlg button:text-is("Guardar")'); pg.wait_for_timeout(120)
    btn(pg,'Listo').click(); pg.wait_for_timeout(80)
    abre_capas(pg); fila(pg,'Baño').locator('.bt').nth(1).click(); pg.wait_for_timeout(120); cierra_capas(pg)
    chk('hoja 1: grupo Baño bloqueado', gl(pg)['count']==1 and gl(pg)['flags'].get(g2,{}).get('l')==1, gl(pg))
    pg.click('#hojas .ht.add'); pg.wait_for_timeout(300)
    abre_capas(pg)
    chk('hoja 2: no sale el grupo de la hoja 1', pg.locator('#layers .lr[data-g]').count()==0)
    cierra_capas(pg)
    chk('hoja 2: la cifra no cuenta lo de otra hoja', gl(pg)['count']==0 and pg.is_hidden('#layBtn b'), gl(pg))
    pg.locator('#hojas .ht').nth(0).click(); pg.wait_for_timeout(300)
    chk('hoja 1 otra vez: sigue bloqueado con su cifra', gl(pg)['count']==1 and pg.inner_text('#layBtn b')=='1', gl(pg))
    r=pick(pg,*pos[0]); chk('hoja 1 otra vez: no se elige', not (r and r['id']==ids[0]), r)
    abre_capas(pg)
    chk('hoja 1 otra vez: la fila Baño está', fila(pg,'Baño').count()==1 and fila(pg,'Baño').locator('.bt').nth(1).get_attribute('aria-pressed')=='true')
    cierra_capas(pg)
    e.shot('capasprop_hojas')
    chk('sin errores de consola', quiet(e), e.errs)
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
print('FIN')
