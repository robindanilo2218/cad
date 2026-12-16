import sys, json, subprocess, os; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))

# todos los <text> del plano en pantalla, con su caja
TXT = """(()=>{
  const svg=document.querySelector('#stage svg'); const out=[];
  svg.querySelectorAll('text').forEach(t=>{let b;try{b=t.getBBox()}catch(e){return}
    out.push({t:t.textContent,x:b.x,y:b.y,w:b.width,h:b.height})});
  return out;
})()"""
FULL = {'ob':'Casa Pérez, instalación eléctrica','ub':'Morales, Izabal','dr':'Robin','fe':'15/12/2026','rv':'A',
        'vc':1,'ve':1,'vn':1,'va':1,'ng':30}

def solapan(a,b):
    ah,bh=a['h']*.72,b['h']*.72; ay,by=a['y']+a['h']*.14,b['y']+b['h']*.14
    return not (a['x']+a['w']<=b['x']+0.5 or b['x']+b['w']<=a['x']+0.5 or ay+ah<=by+0.5 or by+bh<=ay+0.5)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1000, h=1000).open(900)
    pg = e.pg
    api = lambda js: pg.evaluate(js)
    # --- 1. sin S.cj no sale nada y el plano de antes se ve igual
    T0 = api(TXT)
    ok('sin cajetín no hay marcas ni aviso', not any(t['t'] in ('OBRA','ESTIMACIÓN','N') for t in T0))
    ok('sin cajetín el plano no guarda "cj"', 'cj' not in e.S())
    n0 = len(T0)

    # --- 2. escala gráfica: largo redondo según la escala de la hoja
    r = {k: api("window.__plano.cjEscala(%s)" % k) for k in (75, 110, 20, 300, 15, 1)}
    ok('escala 75 px/m → 2 m en 2 tramos', r[75]['L']==2 and r[75]['n']==2 and r[75]['px']==150, r[75])
    ok('escala 110 px/m → 1 m', r[110]['L']==1 and abs(r[110]['px']-110)<.01, r[110])
    ok('escala 20 px/m → 5 m en 5 tramos', r[20]['L']==5 and r[20]['n']==5, r[20])
    ok('escala 300 px/m → 0.5 m', r[300]['L']==.5 and r[300]['px']==150, r[300])
    ok('escala 15 px/m → 10 m', r[15]['L']==10 and r[15]['px']==150, r[15])
    ok('siempre cabe en 176 px (si hay un largo que quepa)', all(v['px']<=176 for k,v in r.items() if k!=1), r)

    # --- 2b. el croquis de muestra trae sus notas y su firma justo en esa esquina: se avisa y se pueden elegir
    ok('sin marcas no hay choques', api("window.__plano.cjChoques()")['n']==0)
    api("window.__plano.setCj(%s)" % json.dumps(FULL)); pg.wait_for_timeout(150)
    ch = api("window.__plano.cjChoques()")
    ok('con marcas el croquis de muestra choca con sus notas y su firma (textos)', ch['txt']>=7 and ch['sym']==0 and ch['wall']==0, ch)
    api("window.__plano.setCj({va:1})"); pg.wait_for_timeout(100)
    ch2 = api("window.__plano.cjChoques()")
    ok('solo el aviso choca con menos cosas (está más abajo)', ch2['n']<=ch['n'], (ch, ch2))
    api("window.__plano.setCj(%s)" % json.dumps(FULL)); pg.wait_for_timeout(100)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Cajetín y hoja")'); pg.wait_for_timeout(200)
    ok('la pantalla avisa que se encima', pg.is_visible('#dlg [data-choque]') and 'Ojo' in pg.inner_text('#dlg [data-choque]'), pg.inner_text('#dlg [data-choque]'))
    ok('dice cuántos textos', 'textos' in pg.inner_text('#dlg [data-choque]'))
    e.shot('cajetin_choque')
    pg.click('#dlg [data-choque] button:has-text("Elegirlos")'); pg.wait_for_timeout(250)
    ok('«Elegirlos» cierra la pantalla y elige esas piezas', (not pg.is_visible('#dlg')) and api("window.__plano.msState()") and api("window.__plano.msState()")['n']==ch['n'], api("window.__plano.msState()"))
    ok('queda en modo varias', e.st()['tool']=='multi')
    pg.click('#tools [data-tool="select"]'); pg.wait_for_timeout(100)
    api("window.__plano.setCj(null)"); pg.wait_for_timeout(100)

    # --- 3. todo encendido (en un plano en blanco: el croquis de muestra trae sus propias notas abajo a la derecha)
    api("window.__plano.blank()"); pg.wait_for_timeout(200)
    ok('el plano en blanco no trae notas', not any(t['t']=='Notas' for t in api(TXT)))
    api("window.__plano.setCj(%s)" % json.dumps(FULL)); pg.wait_for_timeout(200)
    S = e.S(); cj = S.get('cj')
    ok('se guarda S.cj limpio', cj and cj['ob']==FULL['ob'] and cj['vc']==1 and cj['ve']==1 and cj['vn']==1 and cj['va']==1 and cj['ng']==30, cj)
    T = api(TXT)
    names = [t['t'] for t in T]
    for need in ('OBRA','UBICACIÓN','DIBUJÓ','FECHA','REV.',FULL['ob'],FULL['ub'],'Robin','15/12/2026','A','ESTIMACIÓN','N','0','1','2 m'):
        ok('en la hoja está: '+need, need in names, [n for n in names if len(n)<4])
    blk = [t for t in T if t['t'] in names and t['x']>=505 and t['y']>850]
    ok('el bloque queda a la derecha de la leyenda (x ≥ 528)', min(t['x'] for t in blk) >= 527, round(min(t['x'] for t in blk),1))
    ok('el bloque no pasa del margen derecho (x ≤ 815)', max(t['x']+t['w'] for t in blk) <= 815, round(max(t['x']+t['w'] for t in blk),1))
    ok('el bloque termina arriba del borde de abajo (y ≤ 1076)', max(t['y']+t['h'] for t in blk) <= 1076, round(max(t['y']+t['h'] for t in blk),1))
    bad = [(a['t'],b['t']) for i,a in enumerate(blk) for b in blk[i+1:] if solapan(a,b)]
    ok('ningún texto del bloque se encima con otro', not bad, bad[:5])
    ley = [t for t in T if t['x']<505 and t['y']>800]
    ok('la leyenda sigue igual (hay textos a la izquierda)', any(t['t']=='Leyenda' for t in ley))
    e.shot('cajetin_pantalla')

    # --- 4. cada parte se apaga sola
    for k,txt in (('vc','OBRA'),('va','ESTIMACIÓN'),('vn','N'),('ve','2 m')):
        c = dict(FULL); del c[k]
        api("window.__plano.setCj(%s)" % json.dumps(c)); pg.wait_for_timeout(120)
        nm = [t['t'] for t in api(TXT)]
        ok('sin '+k+' ya no sale '+txt, txt not in nm, [x for x in nm if len(x)<4][:8])
        others = {'vc':'ESTIMACIÓN','va':'OBRA','vn':'OBRA','ve':'OBRA'}[k]
        ok('sin '+k+' lo demás sigue', others in nm)
    # solo escala: queda abajo, sin norte
    api("window.__plano.setCj({ve:1})"); pg.wait_for_timeout(120)
    nm = [(t['t'],round(t['y'])) for t in api(TXT) if t['x']>505 and t['y']>850]
    ok('solo la escala: 0, 1, 2 m y nada más', sorted(x[0] for x in nm)==['0','1','2 m'], nm)
    ok('solo la escala va pegada abajo (y ≈ 1054)', all(1040<=x[1]<=1062 for x in nm), nm)

    # --- 5. norte girado
    for ang in (0, 90, 180, -90):
        api("window.__plano.setCj({vn:1,ng:%d})" % ang); pg.wait_for_timeout(80)
        N = [t for t in api(TXT) if t['t']=='N' and t['x']>505]
        ok('norte %d° dibuja una N' % ang, len(N)==1, N)
        if N:
            cx = N[0]['x']+N[0]['w']/2; cy = N[0]['y']+N[0]['h']/2
            import math
            c0x = 850-36-286+31
            exp = {0:(c0x, None), 90:(c0x+23, None), 180:(c0x, None), -90:(c0x-23, None)}[ang]
            ok('  la N está del lado correcto', abs(cx-exp[0])<4, (round(cx,1),exp[0]))
    # una letra N del norte nunca se mete en el cajetín
    api("window.__plano.setCj(%s)" % json.dumps(dict(FULL, ng=180))); pg.wait_for_timeout(100)
    N = [t for t in api(TXT) if t['t']=='N' and t['x']>505][0]
    cab = [t for t in api(TXT) if t['t']=='OBRA'][0]
    ok('con el norte hacia abajo la N no toca el cajetín', N['y']+N['h'] < cab['y']-2, (N, cab))

    # --- 6. validación al abrir un plano
    base = json.loads(api("window.__plano.state()"))
    base['cj'] = {'ob':'  X  '+'z'*200,'vc':True,'va':'sí','ve':1,'ng':725.4,'zzz':1,'dr':5}
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(base)); pg.wait_for_timeout(150)
    cj = e.S().get('cj')
    ok('cj sucio se limpia: obra recortada a 60', cj and len(cj['ob'])==60 and cj['ob'].startswith('X zzz'), cj)
    ok('  marcas solo 1 (true→1, "sí"→fuera)', cj.get('vc')==1 and cj.get('ve')==1 and 'va' not in cj, cj)
    ok('  giro 725.4 → 5, sin claves de más', cj.get('ng')==5 and 'zzz' not in cj and 'dr' not in cj, cj)
    base['cj'] = {'ob':'   ','vc':0}
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(base)); pg.wait_for_timeout(120)
    ok('cj vacío se borra', 'cj' not in e.S())
    base['cj'] = 'hola'
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(base)); pg.wait_for_timeout(120)
    ok('cj que no es objeto se borra', 'cj' not in e.S())

    # --- 7. pantalla «Cajetín y hoja»
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps({k:v for k,v in base.items() if k!='cj'})); pg.wait_for_timeout(150)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    ok('el menú trae «Cajetín y hoja…»', pg.is_visible('#menu button:has-text("Cajetín y hoja")'))
    pg.click('#menu button:has-text("Cajetín y hoja")'); pg.wait_for_timeout(200)
    ok('abre la pantalla', pg.is_visible('#dlg') and 'Cajetín y hoja' in pg.inner_text('#dlg'))
    ok('empieza todo en «No»', pg.evaluate("[...document.querySelectorAll('#dlg .rpiso')].every(r=>r.children[2].classList.contains('on'))"))
    ok('la vista previa está', pg.is_visible('#dlg svg.cjp'))
    ok('en un plano vacío no avisa de choques', pg.inner_text('#dlg [data-choque]').strip()=='')
    h0 = e.st()['hi']
    pg.fill('#dlg input[aria-label="Obra"]', 'Casa Pérez'); pg.wait_for_timeout(120)
    cj = e.S().get('cj') or {}
    ok('escribir la obra enciende el cajetín', cj.get('vc')==1 and cj.get('ob')=='Casa Pérez', cj)
    import datetime
    hoy = datetime.date.today().strftime('%d/%m/%Y')
    ok('y pone la fecha de hoy sola', cj.get('fe')==hoy and pg.input_value('#dlg input[aria-label="Fecha"]')==hoy, (cj.get('fe'),hoy))
    ok('el botón «Sí» del cajetín queda marcado', pg.evaluate("document.querySelector('#dlg .rpiso[data-k=vc]').children[1].classList.contains('on')"))
    ok('la vista previa ya muestra la obra', pg.evaluate("[...document.querySelectorAll('#dlg svg.cjp text')].some(t=>t.textContent==='Casa Pérez')"))
    pg.fill('#dlg input[aria-label="Dibujó"]', 'Robin'); pg.fill('#dlg input[aria-label="Ubicación"]', 'Morales'); pg.fill('#dlg input[aria-label="Revisión"]', 'B')
    pg.click('#dlg .rpiso[data-k=ve] button:has-text("Sí")'); pg.wait_for_timeout(80)
    pg.click('#dlg .rpiso[data-k=vn] button:has-text("Sí")'); pg.wait_for_timeout(80)
    pg.fill('#dlg input[aria-label="Giro del norte en grados"]', '270'); pg.keyboard.press('Tab'); pg.wait_for_timeout(100)
    pg.click('#dlg .rpiso[data-k=va] button:has-text("Sí")'); pg.wait_for_timeout(80)
    cj = e.S().get('cj') or {}
    ok('todo quedó guardado', cj.get('dr')=='Robin' and cj.get('ub')=='Morales' and cj.get('rv')=='B' and cj.get('ve')==1 and cj.get('vn')==1 and cj.get('ng')==-90 and cj.get('va')==1, cj)
    ok('el giro 270 se guarda como -90', cj.get('ng')==-90, cj.get('ng'))
    e.shot('cajetin_dialogo')
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)
    ok('Listo cierra', not pg.is_visible('#dlg'))
    nm = [t['t'] for t in api(TXT)]
    ok('el plano muestra lo escrito', all(x in nm for x in ('Casa Pérez','Robin','Morales','B','ESTIMACIÓN','N','2 m')), [x for x in nm if len(x)<12][-12:])
    h1 = e.st()['hi']
    ok('quedó en el historial (varios pasos)', h1 > h0, (h0,h1))
    # «Atrás» deshace de a un cambio, y al final no queda nada
    for i in range(h1-h0): pg.click('#bUndo'); pg.wait_for_timeout(60)
    ok('Atrás deja el plano sin cajetín', 'cj' not in e.S(), e.S().get('cj'))
    for i in range(h1-h0): pg.click('#bRedo'); pg.wait_for_timeout(60)
    ok('Adelante lo vuelve a poner', (e.S().get('cj') or {}).get('ob')=='Casa Pérez')
    # apagar desde la pantalla
    pg.click('#bMenu'); pg.click('#menu button:has-text("Cajetín y hoja")'); pg.wait_for_timeout(150)
    pg.click('#dlg .rpiso[data-k=va] button:has-text("No")'); pg.wait_for_timeout(80)
    ok('«No» apaga el aviso y deja lo demás', 'va' not in e.S()['cj'] and e.S()['cj'].get('vc')==1)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(100)

    # --- 8. copia del plano (.json) lleva el cajetín
    env = api("window.__plano.planEnvelope()")
    if isinstance(env, str): env = json.loads(env)
    pl = env.get('plano') or {}
    ok('la copia del plano trae el cajetín', (pl.get('cj') or {}).get('ob')=='Casa Pérez', pl.get('cj'))

    # --- 9. dos hojas: el cajetín es del plano, la escala es de cada hoja
    api("window.__plano.setCj(%s)" % json.dumps(FULL)); pg.wait_for_timeout(100)
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(200)
    nm2 = [t['t'] for t in api(TXT)]
    ok('la hoja nueva lleva el mismo cajetín', 'OBRA' in nm2 and FULL['ob'] in nm2 and 'ESTIMACIÓN' in nm2)
    ok('sin errores de consola', not e.errs, e.errs)
    e.close()

# --- 9b. Machote con IA: el JSON puede traer cajetín y norte; un plano hecho con IA sale con escala y aviso
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1000, h=1000).open(900)
    pg = e.pg
    base = {'nombre':'Casa','cuartos':[{'nombre':'Sala','x':0,'y':0,'ancho':4,'largo':3}]}
    def facil(o):
        r = pg.evaluate("(t)=>window.__plano.facil(t)", json.dumps(o))
        return r, (json.loads(r['plano']).get('cj') if r.get('ok') else None)
    r, cj = facil(base)
    ok('IA sin cajetín: escala y aviso encendidos, cajetín y norte no', cj == {'ve':1,'va':1}, cj)
    r, cj = facil(dict(base, cajetin={'obra':'Casa Pérez','ubicacion':'Morales','dibujo':'Robin','fecha':'15/12/2026','rev':'A'}, norte=45))
    ok('IA con cajetín y norte', cj and cj.get('vc')==1 and cj['ob']=='Casa Pérez' and cj['ub']=='Morales' and cj['dr']=='Robin' and cj['fe']=='15/12/2026' and cj['rv']=='A' and cj.get('vn')==1 and cj['ng']==45 and cj.get('ve')==1 and cj.get('va')==1, cj)
    r, cj = facil(dict(base, **{'cajetín':{'proyecto':'X','dirección':'Y','dibujó':'Z','revisión':'2'}}))
    ok('IA: otros nombres de campos (proyecto, dirección, dibujó, revisión)', cj and cj['ob']=='X' and cj['ub']=='Y' and cj['dr']=='Z' and cj['rv']=='2', cj)
    r, cj = facil(dict(base, cajetin='hola', norte='no sé'))
    ok('IA: cajetín y norte mal escritos se saltan con aviso, el plano abre igual', r['ok'] and cj=={'ve':1,'va':1} and sum('cajetin' in a for a in r['avisos'])==1 and sum('norte' in a for a in r['avisos'])==1, (cj, r['avisos']))
    r, cj = facil(dict(base, cajetin={'obra':'  '}))
    ok('IA: cajetín vacío no enciende el cajetín', cj=={'ve':1,'va':1}, cj)
    r, cj = facil(dict(base, norte='270'))
    ok('IA: norte como texto "270" → -90', cj and cj.get('ng')==-90 and cj.get('vn')==1, cj)
    niv = {'nombre':'Obra X','niveles':[{'nombre':'Baja','cuartos':[{'nombre':'A','x':0,'y':0,'ancho':3,'largo':3}]},{'nombre':'Alta','cuartos':[{'nombre':'B','x':0,'y':0,'ancho':3,'largo':3}]}],'cajetin':{'obra':'Obra X'}}
    r, cj = facil(niv)
    ok('IA con niveles: un solo cajetín para el plano', r['ok'] and cj and cj['ob']=='Obra X' and cj.get('vc')==1, cj)
    txt = pg.evaluate("window.__plano.facilTexto()")
    ok('las instrucciones para la IA explican cajetin y norte', '"cajetin"' in txt and '"norte"' in txt and 'no inventes' in txt)
    ej = pg.evaluate("(t)=>window.__plano.facil(t)", pg.evaluate("window.__plano.facilEjemplo()"))
    cj = json.loads(ej['plano']).get('cj')
    ok('el ejemplo trae cajetín', ej['ok'] and cj and cj['ob']=='Casa de ejemplo' and cj['ub']=='Guatemala' and cj.get('vc')==1, cj)
    # al abrirlo se ve en la hoja
    pg.evaluate("(j)=>window.__plano.load(j)", ej['plano']); pg.wait_for_timeout(250)
    nm = pg.evaluate(TXT.replace('const out=[];','const out=[];'))
    nm = [t['t'] for t in nm]
    ok('el plano de la IA muestra obra, escala y aviso', 'Casa de ejemplo' in nm and 'ESTIMACIÓN' in nm and any(x.endswith(' m') and x[:1].isdigit() for x in nm), [x for x in nm if len(x)<14][-14:])
    ch = pg.evaluate("window.__plano.cjChoques()")
    ok('y no se encima con nada del plano de la IA', ch['n']==0, ch)
    e.shot('cajetin_ia')
    ok('sin errores de consola (IA)', not e.errs, e.errs)
    e.close()

# --- 10. PDF de escritorio (texto de verdad): plano y lista
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1000, h=1000).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.setCj(%s)" % json.dumps(FULL)); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(400)
    pg.pdf(path='out/cajetin.pdf', prefer_css_page_size=True, print_background=True)
    t1 = subprocess.run(['pdftotext','-f','1','-l','1','-layout','out/cajetin.pdf','-'],capture_output=True,text=True).stdout
    for need in ('OBRA','Casa Pérez','Robin','15/12/2026','ESTIMACIÓN','no es plano final','2 m','Leyenda'):
        ok('PDF hoja 1 trae: '+need, need in t1, t1[-300:])
    npg = int(subprocess.run(['pdfinfo','out/cajetin.pdf'],capture_output=True,text=True).stdout.split('Pages:')[1].split()[0])
    tl = subprocess.run(['pdftotext','-f','2','-l',str(npg),'-layout','out/cajetin.pdf','-'],capture_output=True,text=True).stdout
    ok('PDF lista trae la obra y el aviso', 'Casa Pérez' in tl and 'verificar cantidades en obra' in tl, tl[:400])
    subprocess.run(['pdftoppm','-r','80','-f','1','-l','2','-png','out/cajetin.pdf','shots/cajetin_pdf'])
    e.close()

# --- 11. PDF de la app (imagen): se genera y la hoja se ve
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.setCj(%s)" % json.dumps(FULL)); pg.wait_for_timeout(150)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Guardar PDF")')
    for i in range(60):
        pg.wait_for_timeout(500)
        if pg.evaluate("window.__saved.length")>0: break
    n = pg.evaluate("window.__saved.length")
    ok('el PDF de la app se guardó', n==1, n)
    if n:
        data = bytes(pg.evaluate("window.__saved[0]")['bytes']); open('out/cajetin_app.pdf','wb').write(data)
        subprocess.run(['pdftoppm','-r','60','-f','1','-l','1','-png','out/cajetin_app.pdf','shots/cajetin_app'])
    ok('sin errores de consola (PDF de la app)', not e.errs, e.errs)
    e.close()
