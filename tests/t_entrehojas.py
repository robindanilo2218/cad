import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# Piezas compartidas entre hojas: una pieza (símbolo, texto o mueble) se ve también en otras hojas sin duplicarse
fails=[]
def chk(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def toast(pg): return pg.inner_text('#toast') if pg.is_visible('#toast') else ''
def hide_toast(pg): pg.evaluate("document.getElementById('toast').hidden=true")
def goto(pg,j): pg.evaluate("j=>window.__plano.goHoja(j)", j); pg.wait_for_timeout(350)
def symw(pg): return pg.evaluate("window.__plano.symw()")
def ghost(pg,i):
    w=[q for q in symw(pg) if q['id']==i]
    return w[0] if w else None
def gcount(pg): return pg.evaluate("document.querySelectorAll('#gDyn g[opacity=\"0.5\"]').length")
def sel(pg,s): pg.evaluate("s=>window.__plano.selOne(s)", s); pg.wait_for_timeout(300)
def btn(pg): return pg.locator('#insp .bt:has-text("En otras hojas")')
def click_bt(pg,label):
    return pg.evaluate("l=>{const b=[...document.querySelectorAll('#insp .bt')].find(x=>[x.textContent,x.getAttribute('aria-label')||''].some(s=>s.trim().indexOf(l)===0));if(b){b.click();return true}return false}", label)
def dlg_tog(pg,i): return pg.locator('#dlg .hshrows .tg').nth(i)
def listo(pg): pg.click('#dlg .acts .bt:has-text("Listo")'); pg.wait_for_timeout(150)
def centra(pg,x,y,k=1.2): pg.evaluate("([x,y,k])=>window.__plano.setView(x,y,k)",[x,y,k]); pg.wait_for_timeout(250)
def compartir(pg,tog):
    """abre «En otras hojas» de lo elegido y enciende/apaga la opción número tog"""
    assert click_bt(pg,'En otras hojas'), 'no hay botón'
    pg.wait_for_timeout(200)
    dlg_tog(pg,tog).click(); pg.wait_for_timeout(250)
    listo(pg)
def sh_of(S,kind,i):
    for o in S.get(kind) or []:
        if o['id']==i: return o.get('sh')
    for k,H in enumerate(S.get('hojas') or []):
        if k==S['cur']: continue
        for o in H.get(kind) or []:
            if o['id']==i: return o.get('sh')
    return None
def all_sh(S):
    out=[]
    for k in ('syms','txts','objs'):
        for o in S.get(k) or []:
            if o.get('sh') is not None: out.append((S['cur'],k,o['id'],o['sh']))
    for i,H in enumerate(S.get('hojas') or []):
        if i==S['cur']: continue
        for k in ('syms','txts','objs'):
            for o in H.get(k) or []:
                if o.get('sh') is not None: out.append((i,k,o['id'],o['sh']))
    return out
def lay_toggle(pg,name,which): pg.locator('#layers .lr:has-text("%s") .bt' % name).nth(which).click(); pg.wait_for_timeout(200)

with sync_playwright() as p:
    e=Ed(p,w=390,h=844,croquis=False).open(900); pg=e.pg
    pg.evaluate("document.getElementById('dlg').hidden=true")
    S=e.S()
    nH=len(S['hojas']); H=[h['id'] for h in S['hojas']]; HN=[h['n'] for h in S['hojas']]
    chk('el plano de ejemplo trae varias hojas', nH>=4 and S['cur']==0, (nH, S.get('cur')))
    s0=S['syms'][0]
    # ---------- 1. el botón y el cuadro ----------
    sel(pg,'sym:'+s0['id'])
    chk('la tarjeta del símbolo ofrece «En otras hojas» (sin cifra todavía)', btn(pg).count()==1 and btn(pg).inner_text().strip()=='En otras hojas', btn(pg).count())
    base_items=pg.evaluate("JSON.stringify(window.__plano.listTotales())")
    goto(pg,2); g0=gcount(pg); tx0=pg.evaluate("window.__plano.sheetTexts(2).texts.length"); goto(pg,0)
    sel(pg,'sym:'+s0['id'])
    click_bt(pg,'En otras hojas'); pg.wait_for_timeout(250)
    chk('se abre el cuadro con una opción por cada otra hoja', pg.is_visible('#dlg') and pg.locator('#dlg .hshrows .tg').count()==nH-1, pg.locator('#dlg .hshrows .tg').count())
    chk('con los nombres de las hojas', [dlg_tog(pg,i).inner_text().strip() for i in range(nH-1)]==HN[1:], [dlg_tog(pg,i).inner_text().strip() for i in range(nH-1)])
    chk('el cuadro explica que no se cuenta doble', 'no se cuenta doble' in pg.inner_text('#dlg'))
    dlg_tog(pg,1).click(); pg.wait_for_timeout(250)   # la tercera hoja
    chk('la pieza guarda en qué hoja también se ve', sh_of(e.S(),'syms',s0['id'])==[H[2]], sh_of(e.S(),'syms',s0['id']))
    chk('el interruptor se queda encendido con su mismo nombre', dlg_tog(pg,1).get_attribute('aria-pressed')=='true' and dlg_tog(pg,0).get_attribute('aria-pressed')=='false' and dlg_tog(pg,1).inner_text().strip()==HN[2])
    listo(pg)
    sel(pg,'sym:'+s0['id'])
    chk('el botón ahora dice cuántas hojas (1)', 'En otras hojas · 1' in btn(pg).inner_text(), btn(pg).inner_text())
    chk('la lista de materiales no cambia (una sola pieza)', pg.evaluate("JSON.stringify(window.__plano.listTotales())")==base_items)
    # ---------- 2. se ve en la otra hoja ----------
    goto(pg,2)
    S2=e.S()
    chk('en la otra hoja no es una pieza suya', not any(o['id']==s0['id'] for o in S2['syms']))
    chk('pero se dibuja ahí (referencia)', ghost(pg,s0['id']) is not None)
    chk('sin repetir el id en el dibujo', pg.evaluate("document.querySelectorAll('[data-sy=\"%s\"]').length" % s0['id'])==0)
    chk('la referencia sale tenue en pantalla', gcount(pg)>g0, (gcount(pg),g0))
    tx1=pg.evaluate("window.__plano.sheetTexts(2).texts.length")
    chk('en el PDF de esa hoja sale normal y con su etiqueta', tx1>tx0, (tx1,tx0))
    chk('la lista no cuenta dos veces', pg.evaluate("JSON.stringify(window.__plano.listTotales())")==base_items)
    gw=ghost(pg,s0['id']); centra(pg,gw['x'],gw['y'],1.4); e.shot('entrehojas_ref')
    # ---------- 3. si se mueve en su hoja, la referencia la sigue ----------
    goto(pg,0)
    S=e.S(); sy=[o for o in S['syms'] if o['id']==s0['id']][0]; sy['x']=sy['x']+40
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(300)
    goto(pg,2)
    S2=e.S(); k=(S2['ppm'] or 1)/((S2['hojas'][0].get('ppm') or S2['ppm'] or 1))
    gw2=ghost(pg,s0['id'])
    chk('la referencia sigue a la pieza cuando se mueve', gw2 is not None and abs(gw2['x']-(s0['x']+40)*k)<0.6 and abs(gw2['y']-s0['y']*k)<0.6, (gw2,s0['x'],s0['y'],k))
    chk('tras cargar el plano sigue compartida', sh_of(e.S(),'syms',s0['id'])==[H[2]])
    # ---------- 4. capas: se oculta como cualquier símbolo ----------
    pg.evaluate("document.getElementById('layBtn').click()"); pg.wait_for_timeout(250)
    hid=None
    for nm in ('Símbolos','Cajas'):
        lay_toggle(pg,nm,0)
        if ghost(pg,s0['id']) is None: hid=nm; break
        lay_toggle(pg,nm,0)
    chk('con su capa oculta la referencia no se dibuja', hid is not None, hid)
    if hid: lay_toggle(pg,hid,0)
    chk('al soltar la capa vuelve', ghost(pg,s0['id']) is not None)
    pg.evaluate("document.getElementById('layers').hidden=true"); pg.wait_for_timeout(150)
    # ---------- 5. quitar lo compartido ----------
    goto(pg,0); sel(pg,'sym:'+s0['id'])
    compartir(pg,1)
    chk('al apagar ya no guarda «sh»', sh_of(e.S(),'syms',s0['id']) is None, sh_of(e.S(),'syms',s0['id']))
    goto(pg,2)
    chk('y la otra hoja ya no la dibuja', ghost(pg,s0['id']) is None and gcount(pg)==g0, (gcount(pg),g0))
    goto(pg,0)
    # ---------- 6. varias piezas a la vez (símbolos y texto) ----------
    S=e.S(); a,b=S['syms'][1],S['syms'][2]
    t={'id':'t_nota','x':150,'y':150,'s':'Nota compartida','sz':17,'an':'start','col':'ink','hand':0,'rot':0,'ch':0,'ul':0,'jit':.7}
    S['txts'].append(t); pg.evaluate("j=>window.__plano.load(j)", json.dumps(S)); pg.wait_for_timeout(300)
    def cnt(i,s): return sum(1 for q in pg.evaluate("i=>window.__plano.sheetTexts(i).texts",i) if q['s']==s)
    c0=cnt(1,t['s'])
    pg.evaluate("k=>window.__plano.selMulti(k)", ['sym:'+a['id'],'sym:'+b['id'],'txt:'+t['id']]); pg.wait_for_timeout(250)
    chk('con varias elegidas también sale el botón', btn(pg).count()==1, btn(pg).count())
    compartir(pg,0)
    S=e.S()
    chk('las tres quedan compartidas con esa hoja', all(sh_of(S,k_,i)==[H[1]] for k_,i in (('syms',a['id']),('syms',b['id']),('txts',t['id']))), [sh_of(S,'syms',a['id']),sh_of(S,'syms',b['id']),sh_of(S,'txts',t['id'])])
    chk('la lista sigue igual con las tres compartidas', pg.evaluate("JSON.stringify(window.__plano.listTotales())")==base_items)
    goto(pg,1)
    chk('en esa hoja se dibujan los dos símbolos', ghost(pg,a['id']) is not None and ghost(pg,b['id']) is not None)
    chk('y el texto sale una vez más en el PDF de esa hoja', cnt(1,t['s'])==c0+1, (cnt(1,t['s']),c0))
    goto(pg,0)
    # ---------- 7. un mueble (gradas) ----------
    oid=pg.evaluate("window.__plano.objAdd('gra',260,260)"); pg.wait_for_timeout(200)
    sel(pg,'obj:'+oid)
    chk('la tarjeta del mueble también lo ofrece', btn(pg).count()==1, btn(pg).count())
    goto(pg,3); g3=gcount(pg); goto(pg,0)
    sel(pg,'obj:'+oid); compartir(pg,2)
    chk('el mueble guarda su hoja', sh_of(e.S(),'objs',oid)==[H[3]], sh_of(e.S(),'objs',oid))
    goto(pg,3)
    chk('y se dibuja en la otra hoja', gcount(pg)>g3, (gcount(pg),g3))
    chk('sin ser un mueble de esa hoja', not any(o['id']==oid for o in (e.S().get('objs') or [])))
    goto(pg,0)
    # ---------- 8. deshacer y rehacer guardan lo compartido ----------
    sel(pg,'sym:'+s0['id']); compartir(pg,0)
    chk('compartir otra pieza', sh_of(e.S(),'syms',s0['id'])==[H[1]], sh_of(e.S(),'syms',s0['id']))
    pg.evaluate("document.getElementById('bUndo').click()"); pg.wait_for_timeout(250)
    chk('Deshacer la quita', sh_of(e.S(),'syms',s0['id']) is None, sh_of(e.S(),'syms',s0['id']))
    pg.evaluate("document.getElementById('bRedo').click()"); pg.wait_for_timeout(250)
    chk('Rehacer la pone otra vez', sh_of(e.S(),'syms',s0['id'])==[H[1]], sh_of(e.S(),'syms',s0['id']))
    # ---------- 9. las copias no comparten ----------
    sel(pg,'sym:'+s0['id'])
    n0=len(e.S()['syms'])
    chk('la tarjeta tiene el botón Duplicar', click_bt(pg,'Duplicar')); pg.wait_for_timeout(300)
    S=e.S()
    chk('duplicar una pieza compartida da una pieza que no comparte', len(S['syms'])==n0+1 and not S['syms'][-1].get('sh') and sh_of(S,'syms',s0['id'])==[H[1]], (n0,len(S['syms']),S['syms'][-1],sh_of(S,'syms',s0['id'])))
    pg.evaluate("document.getElementById('bUndo').click()"); pg.wait_for_timeout(250)
    cur_sh=len(all_sh(e.S()))
    chk('la hoja de partida tiene piezas compartidas', cur_sh>=5, cur_sh)
    pg.evaluate("window.__plano.addHoja(true)"); pg.wait_for_timeout(350)
    Sc=e.S()
    chk('la hoja copiada no trae nada compartido', not [x for x in all_sh(Sc) if x[0]==Sc['cur']] and Sc['cur']==1, (Sc['cur'],[x for x in all_sh(Sc) if x[0]==Sc['cur']][:2]))
    chk('y la hoja de partida sigue igual', len([x for x in all_sh(Sc) if x[0]==0])==cur_sh)
    pg.evaluate("window.__plano.removeHoja()"); pg.wait_for_timeout(350)
    goto(pg,0)
    chk('al borrar la copia queda el mismo plano', len(e.S()['hojas'])==nH and len(all_sh(e.S()))==cur_sh, (len(e.S()['hojas']),len(all_sh(e.S()))))
    # ---------- 10. borrar una hoja limpia lo que la nombraba ----------
    n_before=len([x for x in all_sh(e.S()) if H[1] in x[3]])
    goto(pg,1); pg.evaluate("window.__plano.removeHoja()"); pg.wait_for_timeout(350)
    S=e.S()
    refs=[x for x in all_sh(S) if H[1] in x[3]]
    chk('al borrar una hoja se quitan las referencias a ella', n_before>=4 and not refs, (n_before,refs[:2]))
    chk('y lo que apunta a otras hojas queda', sh_of(S,'objs',oid)==[H[3]] if S['cur']==0 else True)
    # ---------- 11. limpieza de un archivo con datos raros ----------
    goto(pg,0)
    S=e.S(); ids=[h['id'] for h in S['hojas']]
    pj=json.loads(json.dumps(S))
    pj['syms'][3]['sh']=['nada', ids[0], ids[1], ids[1], 5, None]
    pj['syms'][4]['sh']='texto'
    pj['syms'][5]['sh']=[]
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(pj)); pg.wait_for_timeout(350)
    S2=e.S()
    chk('«sh» queda con hojas que existen, distintas de la propia y sin repetir', S2['syms'][3].get('sh')==[ids[1]], S2['syms'][3].get('sh'))
    chk('lo que no es una lista se quita', 'sh' not in S2['syms'][4] and 'sh' not in S2['syms'][5], (S2['syms'][4].get('sh'),S2['syms'][5].get('sh')))
    # ---------- 12. tocar la referencia (en una hoja en blanco, sin nada encima) ----------
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(350)
    nb=e.S()['cur']
    blank_n=e.S()['hojas'][nb]['n']
    goto(pg,0); sel(pg,'sym:'+s0['id'])
    # la hoja en blanco va justo después de la actual: es la primera de las otras
    compartir(pg,0)
    sel(pg,'obj:'+oid); compartir(pg,0)
    chk('lo elegido quedó compartido con la hoja en blanco', e.S()['hojas'][nb]['id'] in (sh_of(e.S(),'syms',s0['id']) or []) and e.S()['hojas'][nb]['id'] in (sh_of(e.S(),'objs',oid) or []))
    goto(pg,nb)
    gw=ghost(pg,s0['id'])
    chk('en la hoja en blanco se ven las dos referencias', gw is not None and gcount(pg)>=2, (gw,gcount(pg)))
    centra(pg,gw['x'],gw['y'],1.4); hide_toast(pg)
    e.tap(gw['x'],gw['y']); pg.wait_for_timeout(250)
    chk('tocar el símbolo avisa de qué hoja viene', 'viene de' in toast(pg) and HN[0] in toast(pg), toast(pg))
    chk('y no se elige aquí', e.st()['sel'] is None, e.st()['sel'])
    pg.locator('#toast button').first.click(); pg.wait_for_timeout(400)
    chk('«Ir» lleva a su hoja y la deja elegida', e.S()['cur']==0 and e.st()['sel'] is not None and e.st()['sel']['id']==s0['id'], (e.S()['cur'], e.st()['sel']))
    goto(pg,nb); centra(pg,260,260,1.0); hide_toast(pg)
    e.tap(260,260); pg.wait_for_timeout(250)
    chk('tocar el mueble de referencia también avisa y no lo elige', 'viene de' in toast(pg) and e.st()['sel'] is None, (toast(pg), e.st()['sel']))
    e.shot('entrehojas_blank')
    # lo que no se ve no se toca: con la capa de muebles oculta ya no avisa
    pg.evaluate("document.getElementById('layBtn').click()"); pg.wait_for_timeout(250)
    lay_toggle(pg,'Muebles',0); hide_toast(pg)
    e.tap(260,260); pg.wait_for_timeout(250)
    chk('con la capa «Muebles» oculta la referencia no se toca', 'viene de' not in toast(pg), toast(pg))
    lay_toggle(pg,'Muebles',0)
    pg.evaluate("document.getElementById('layers').hidden=true")
    # ---------- 13. varias hojas a la vez (carrete): la de al lado también las muestra y se refresca ----------
    goto(pg,0)
    pg.evaluate("document.querySelectorAll('#hojas .vc')[1].click()"); pg.wait_for_timeout(700)
    mi=pg.evaluate("window.__plano.mosInfo()")
    def mcount(): return pg.evaluate("document.querySelectorAll('#gDyn .mosg g[opacity=\"0.5\"]').length")
    def mhtml(): return pg.evaluate("(()=>{const g=document.querySelector('#gDyn .mosg');if(!g)return '';const s=g.innerHTML;let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return s.length+':'+h})()")
    chk('con «2» se ven dos hojas: la de trabajo y la hoja en blanco', mi['on'] and mi['win']==[0,nb], mi)
    m1=mcount()
    chk('la hoja de al lado muestra las referencias (símbolo y mueble)', m1>=2, m1)
    sel(pg,'sym:'+s0['id']); compartir(pg,0)      # la apaga
    m2=mcount()
    chk('al dejar de compartir el símbolo, la hoja de al lado lo quita sin tocarla', m2<m1, (m1,m2))
    sel(pg,'sym:'+s0['id']); compartir(pg,0)      # la vuelve a encender
    m3=mcount()
    chk('y al volver a compartir, vuelve', m3==m1, (m3,m1))
    S=e.S(); sy=[o for o in S['syms'] if o['id']==s0['id']][0]; hA=mhtml(); sy['x']=sy['x']+60
    pg.evaluate("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(600)
    chk('si la pieza se mueve en su hoja, la de al lado se vuelve a dibujar', mhtml()!=hA and mcount()==m1)
    e.shot('entrehojas_carrete')
    errs=[x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x)]
    chk('sin errores de la página (plano de ejemplo)', not errs, errs[:3])
    e.close()
    # ---------- 13. un plano de una sola hoja no ofrece nada ----------
    e2=Ed(p,w=390,h=844,croquis=True).open(800); pg2=e2.pg
    S=e2.S()
    chk('el croquis tiene una sola hoja', not S.get('hojas') or len(S['hojas'])<2, S.get('hojas') and len(S['hojas']))
    sel(pg2,'sym:'+S['syms'][0]['id'])
    chk('y la tarjeta no ofrece «En otras hojas»', btn(pg2).count()==0, btn(pg2).count())
    errs2=[x for x in e2.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x)]
    chk('sin errores de la página (croquis)', not errs2, errs2[:3])
    e2.close()
print('FALLAS:', fails if fails else 'ninguna')
print('FIN')
sys.exit(1 if fails else 0)
