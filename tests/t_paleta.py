import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# Paleta de piezas del despiece: barra abajo del editor con tipos de pieza que se agregan ya puestas en el mueble
fails=[]
def chk(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def D(pg): return pg.evaluate("window.__plano.sdX().get().despiece")
def run(pg,an=800,fo=600,al=900):
    return pg.evaluate("""([a,f,l])=>{const D=window.__plano.sdX().get().despiece;const r=window.__plano.dzRun(D,a,f,l,null);
      return {rows:r.rows.map(x=>({n:x.n,q:x.q,l:x.l,a:x.a,e:x.e,m:x.m})),hw:r.hw.map(x=>({n:x.n,q:x.q,u:x.u})),tn:window.__plano.dzTn(r).tot,errs:r.errs}}""",[an,fo,l if False else al])
def names(pg): return [z['n'] for z in D(pg)['piezas']]
def pk(pg,g): pg.click('#sdg .pzp-b[data-g=%s]'%g); pg.wait_for_timeout(250)
def add(pg,t,wait=450):
    pg.click('#sdg .pzp-c[data-t=%s]'%t); pg.wait_for_timeout(wait)
def say(pg): return pg.evaluate("(()=>{const m=document.querySelector('#sdg .sdmsg');return m?m.textContent:''})()")
def row(res,n): return next((r for r in res['rows'] if r['n']==n),None)
def hw(res,n): return next((r for r in res['hw'] if r['n']==n),None)
def swipe(pg,sel,dy,click=False):
    return pg.evaluate("""([s,dy,ck])=>{const b=document.querySelector(s);const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const mk=(t,yy)=>new PointerEvent(t,{bubbles:true,pointerId:7,pointerType:'touch',clientX:x,clientY:yy});
      b.dispatchEvent(mk('pointerdown',y));b.dispatchEvent(mk('pointerup',y+dy));if(ck)b.click();return true}""",[sel,dy,click])

with sync_playwright() as p:
    e=Ed(p,mobile=True,w=390,h=844).open(900); pg=e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.sdNew()"); pg.wait_for_timeout(500)
    pg.click('#sdg .sdtab:has-text("Despiece")'); pg.wait_for_timeout(350)
    # ---------- 1. la barra sale cuando ya hay despiece ----------
    chk('sin despiece todavía no sale la paleta', pg.locator('#sdg .pzp').count()==0)
    pg.click('#sdg button:has-text("Empezar en blanco")'); pg.wait_for_timeout(350)
    pg.evaluate("()=>{const W=window.__plano.sdX().get();W.ancho=.8;W.fondo=.6;W.alto=.9}")
    chk('con el despiece sale la barra de la paleta', pg.locator('#sdg .pzp').count()==1)
    chk('con cinco tipos que no cambian de nombre', [pg.locator('#sdg .pzp-b').nth(i).inner_text().strip() for i in range(5)]==['Caja','Interior','Frentes','Cajones','Otras'])
    chk('la barra queda abajo, pegada al borde de la pantalla', pg.evaluate("(()=>{const r=document.querySelector('#sdg .pzp').getBoundingClientRect();return Math.abs(r.bottom-window.innerHeight)<=1})()"))
    chk('de entrada está cerrada (ninguna variante a la vista)', pg.locator('#sdg .pzp-sh').count()==0 and pg.locator('#sdg .pzp-b.on').count()==0)
    # ---------- 2. abrir y cerrar cada tipo ----------
    n_ch={'caja':11,'int':4,'fre':2,'caj':4,'otr':2}
    for g,n in n_ch.items():
        pk(pg,g)
        chk('«%s» abre sus %d variantes'%(g,n), pg.locator('#sdg .pzp-c').count()==n and pg.locator('#sdg .pzp-b.on').count()==1 and pg.get_attribute('#sdg .pzp-b[data-g=%s]'%g,'aria-pressed')=='true', pg.locator('#sdg .pzp-c').count())
    pk(pg,'otr')
    chk('tocar de nuevo el mismo tipo lo cierra', pg.locator('#sdg .pzp-sh').count()==0 and pg.locator('#sdg .pzp-b.on').count()==0)
    # ---------- 3. caja completa ----------
    pk(pg,'caja'); e.shot('paleta_abierta')
    add(pg,'cajaC')
    Dz=D(pg)
    chk('la pieza en blanco se reemplaza por las cuatro piezas de la caja', [z['n'] for z in Dz['piezas']]==['Lateral','Base','Tapa','Fondo'], [z['n'] for z in Dz['piezas']])
    chk('y se agregan lo que piden: espesor de la trasera y el MDF', [q['k'] for q in Dz['param']]==['e','ef'] and [m['k'] for m in Dz['materiales']]==['mel','mdf'], (Dz['param'],[m['k'] for m in Dz['materiales']]))
    chk('cada pieza trae su orientación y su lugar', all(z.get('o') for z in Dz['piezas']) and Dz['piezas'][0].get('x')=='i*(an-e)' and Dz['piezas'][3].get('y')=='fo-ef')
    chk('la paleta sigue abierta para seguir agregando', pg.locator('#sdg .pzp-sh').count()==1 and pg.locator('#sdg .pzp-b.on[data-g=caja]').count()==1)
    chk('el aviso dice qué se agregó', 'Agregué 4 piezas' in say(pg) and 'Caja completa' in say(pg), say(pg))
    chk('y queda arriba de la barra, no encima', pg.evaluate("(()=>{const m=document.querySelector('#sdg .sdmsg'),b=document.querySelector('#sdg .pzp');if(!m||!b)return false;return m.getBoundingClientRect().bottom<=b.getBoundingClientRect().top+1})()"))
    chk('la primera pieza nueva queda abierta para editarla', pg.locator('#sdg .dzp.open').count()==1 and 'Lateral' in pg.inner_text('#sdg .dzp.open .dzph'))
    r=run(pg)
    chk('las medidas salen de las fórmulas (lateral 2 × 900 × 597)', row(r,'Lateral') and row(r,'Lateral')['q']==2 and row(r,'Lateral')['l']==900 and row(r,'Lateral')['a']==597 and row(r,'Lateral')['e']==18, r['rows'])
    chk('la base y la tapa miden el ancho menos dos espesores', row(r,'Base')['l']==764 and row(r,'Tapa')['l']==764 and row(r,'Fondo')['e']==3 and row(r,'Fondo')['m']=='mdf', r['rows'])
    chk('no hay errores de fórmula', not r['errs'], r['errs'])
    chk('la tornillería sale sola: confirmat y clavos de trasera', r['tn'].get('conf',0)>0 and r['tn'].get('tras',0)>0, r['tn'])
    bx=pg.evaluate("(()=>{const D=window.__plano.sdX().get().despiece;const r=window.__plano.dzRun(D,800,600,900,null);const B=window.__plano.dzBoxes(r);return B&&B.bb?{n:B.boxes.length,w:Math.round(B.bb.x2-B.bb.x1),d:Math.round(B.bb.y2-B.bb.y1),h:Math.round(B.bb.z2-B.bb.z1)}:null})()")
    chk('el mueble queda armado: 5 tablas y 800 × 600 × 900', bx and bx['n']==5 and bx['w']==800 and bx['d']==600 and bx['h']==900, bx)
    chk('y «Vistas del mueble» ya no dice que falta el lugar de las piezas', 'Ninguna pieza tiene lugar' not in pg.inner_text('#sdg'))
    # ---------- 4. no se repite lo que ya estaba ----------
    add(pg,'lat')
    Dz=D(pg)
    chk('agregar otro tipo no duplica parámetros ni materiales', [q['k'] for q in Dz['param']]==['e','ef'] and len(Dz['materiales'])==2 and len(Dz['piezas'])==5, (Dz['param'],len(Dz['materiales']),len(Dz['piezas'])))
    chk('y la pieza nueva es la que queda abierta', 'Lateral' in pg.inner_text('#sdg .dzp.open .dzph') and names(pg)[-1]=='Lateral')
    # ---------- 5. puertas ----------
    pk(pg,'caja'); pk(pg,'fre')
    add(pg,'ptan')
    Dz=D(pg); r=run(pg)
    chk('«Puertas» pide su alto, su holgura y cuántas son', all(k in [q['k'] for q in Dz['param']] for k in ('h','hp','np')), [q['k'] for q in Dz['param']])
    pu=next(z for z in Dz['piezas'] if z['n']=='Puerta')
    chk('la puerta es un frente con sus bisagras', pu.get('fr')==1 and pu.get('bs') and pu.get('ct')=='g' and pu.get('cl')==2 and pu.get('ca')==2, pu)
    chk('con ancho 800 salen 2 puertas de 395.5 × 897', row(r,'Puerta')['q']==2 and abs(row(r,'Puerta')['a']-395.5)<0.01 and row(r,'Puerta')['l']==897, row(r,'Puerta'))
    chk('y sus herrajes: 4 bisagras y 2 jaladeras', hw(r,'Bisagras') and hw(r,'Bisagras')['q']==4 and hw(r,'Jaladeras') and hw(r,'Jaladeras')['q']==2, r['hw'])
    # ---------- 6. cajones (con la cantidad elegida) ----------
    pk(pg,'caj')
    add(pg,'caj4')
    Dz=D(pg); r=run(pg)
    chk('«Cajones · 4» deja la cantidad de cajones en 4', next(q for q in Dz['param'] if q['k']=='nc')['v']=='4' and all(k in [q['k'] for q in Dz['param']] for k in ('hf','ec','hc','cr')))
    chk('y agrega el tablero de la caja del cajón', 'caja' in [m['k'] for m in Dz['materiales']])
    chk('frentes, costados, frente y trasera y fondo en su cantidad', row(r,'Frente de cajón')['q']==4 and row(r,'Costado de cajón')['q']==8 and row(r,'Frente y trasera de caja')['q']==8 and row(r,'Fondo de cajón')['q']==4, r['rows'])
    chk('con correderas por cajón', hw(r,'Correderas (par)') and hw(r,'Correderas (par)')['q']==4, r['hw'])
    chk('y las jaladeras de las puertas y de los cajones se suman', hw(r,'Jaladeras') and hw(r,'Jaladeras')['q']==6, r['hw'])
    chk('sin errores de fórmula con todo junto', not r['errs'], r['errs'])
    # ---------- 7. deshacer ----------
    n0=len(D(pg)['piezas'])
    pg.evaluate("window.__plano.sdX().undo()"); pg.wait_for_timeout(500)
    Dz=D(pg)
    chk('Deshacer quita lo último que se agregó (los cajones)', len(Dz['piezas'])==n0-4 and 'nc' not in [q['k'] for q in Dz['param']], (len(Dz['piezas']),n0))
    chk('y la paleta sigue ahí', pg.locator('#sdg .pzp').count()==1)
    pg.evaluate("window.__plano.sdX().redo()"); pg.wait_for_timeout(500)
    chk('Rehacer los vuelve a poner', len(D(pg)['piezas'])==n0)
    # una cantidad nueva sobre piezas que ya están: se cambia la cantidad, no se duplican
    add(pg,'caj2')
    Dz=D(pg); r=run(pg)
    chk('«Cajones · 2» con cajones ya puestos cambia la cantidad a 2 sin duplicar piezas', next(q for q in Dz['param'] if q['k']=='nc')['v']=='2' and len(Dz['piezas'])==n0 and row(r,'Frente de cajón')['q']==2 and row(r,'Costado de cajón')['q']==4, (len(Dz['piezas']),n0,row(r,'Frente de cajón')))
    chk('y el aviso dice que ya había cajones', 'Ya había cajones' in say(pg) and 'ahora son 2' in say(pg), say(pg))
    add(pg,'caj2')
    chk('con la misma cantidad solo avisa cuántos hay', 'Ya hay 2 cajones' in say(pg) and len(D(pg)['piezas'])==n0, say(pg))
    chk('y las correderas siguen de a una por cajón', hw(run(pg),'Correderas (par)')['q']==2)
    # ---------- 8. deslizar hacia arriba o hacia abajo ----------
    pg.click('#sdg .pzp-sh .pzp-t .bt'); pg.wait_for_timeout(250)
    chk('«Cerrar» esconde la paleta', pg.locator('#sdg .pzp-sh').count()==0)
    swipe(pg,'#sdg .pzp-b[data-g=int]',-48,click=True); pg.wait_for_timeout(250)
    chk('deslizar hacia arriba sobre «Interior» lo abre', pg.locator('#sdg .pzp-b.on[data-g=int]').count()==1 and pg.locator('#sdg .pzp-c').count()==4)
    chk('y el clic que manda el navegador al soltar no lo vuelve a cerrar', pg.locator('#sdg .pzp-b.on[data-g=int]').count()==1 and pg.locator('#sdg .pzp-sh').count()==1)
    pg.wait_for_timeout(300)
    pg.click('#sdg .pzp-b[data-g=int]'); pg.wait_for_timeout(200)
    chk('un toque normal un rato después sí lo cierra', pg.locator('#sdg .pzp-sh').count()==0)
    pg.click('#sdg .pzp-b[data-g=int]'); pg.wait_for_timeout(200)
    swipe(pg,'#sdg .pzp-grip',50); pg.wait_for_timeout(250)
    chk('deslizar hacia abajo cierra la paleta', pg.locator('#sdg .pzp-sh').count()==0 and pg.locator('#sdg .pzp-b.on').count()==0)
    pg.wait_for_timeout(500)
    swipe(pg,'#sdg .pzp-grip',-50); pg.wait_for_timeout(250)
    chk('deslizar hacia arriba en la rayita la abre (en «Caja», el primero)', pg.locator('#sdg .pzp-sh').count()==1 and pg.locator('#sdg .pzp-b.on[data-g=caja]').count()==1)
    # repisas con su cantidad
    pk(pg,'int')
    add(pg,'rep3')
    Dz=D(pg); r=run(pg)
    chk('«Repisas · 3» pone 3 repisas repartidas y sus soportes', next(q for q in Dz['param'] if q['k']=='nr')['v']=='3' and row(r,'Repisa')['q']==3 and hw(r,'Soportes de repisa')['q']==12, (row(r,'Repisa'),r['hw']))
    # ---------- 9. se guarda completo ----------
    Dg=D(pg)
    cl=pg.evaluate("(()=>{const D=JSON.parse(JSON.stringify(window.__plano.sdX().get().despiece));const c=window.__plano.dzClean(D);return {n:c.piezas.length,o:c.piezas.map(z=>z.o||''),x:c.piezas[0].x||'',herr:c.herrajes.length,par:c.param.length,mat:c.materiales.length}})()")
    chk('al guardar no se pierde ninguna pieza, su lugar ni sus herrajes', cl['n']==len(Dg['piezas']) and all(cl['o']) and cl['x']=='i*(an-e)' and cl['herr']==len(Dg['herrajes']) and cl['par']==len(Dg['param']) and cl['mat']==len(Dg['materiales']), (cl,len(Dg['piezas'])))
    # ---------- 10. tope de piezas ----------
    pk(pg,'caja') if pg.locator('#sdg .pzp-b.on[data-g=caja]').count()==0 else None
    for i in range(22):
        if 'Son muchas piezas' in say(pg): break
        add(pg,'cajaC',wait=380)
    nz=len(D(pg)['piezas'])
    chk('hay tope de piezas y avisa sin romperse', nz<=80 and 'Son muchas piezas' in say(pg), (nz,say(pg)))
    e.shot('paleta_final')
    errs=[x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x)]
    chk('sin errores de la página', not errs, errs[:3])
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
print('FIN')
sys.exit(1 if fails else 0)
