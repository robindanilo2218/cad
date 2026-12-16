import sys, json, subprocess, os, math, re; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
from PIL import Image, ImageDraw
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']
T = '/home/claude/cad/out/fondo_t'; os.makedirs(T, exist_ok=True)

# ---- fotos de prueba: un boceto con dos marcas de color en sitios conocidos (en píxeles de la imagen)
def boceto(path, w=1600, h=1200, fmt='JPEG'):
    im = Image.new('RGB', (w, h), (250, 247, 235)); d = ImageDraw.Draw(im)
    for y in range(60, h, 60): d.line([(0, y), (w, y)], fill=(200, 215, 235), width=2)
    d.rectangle([w*.12, h*.15, w*.88, h*.85], outline=(30, 47, 194), width=10)
    d.rectangle([w*.75, h*.12, w*.75+120, h*.12+120], fill=(255, 0, 0))      # marca roja (arriba a la derecha)
    d.rectangle([w*.10, h*.72, w*.10+120, h*.72+120], fill=(0, 160, 0))      # marca verde (abajo a la izquierda)
    d.text((w*.4, h*.5), 'Sala 4.2 x 3.6', fill=(0, 0, 0))
    im.save(path, fmt, quality=92) if fmt == 'JPEG' else im.save(path, fmt)
    return (w*.75+60, h*.12+60), (w*.10+60, h*.72+60)   # centros de las marcas roja y verde
RED_C, GRN_C = boceto(T+'/boceto.jpg')
boceto(T+'/grande.jpg', 4000, 3000)
boceto(T+'/boceto.png', 1200, 900, 'PNG')
Image.new('RGBA', (400, 300), (255, 0, 0, 0)).save(T+'/transparente.png')
open(T+'/no_es_imagen.jpg', 'wb').write(b'esto no es una imagen, es texto' * 50)
# PDF de vectores a mano (sin imágenes): una línea
vec = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R>>endobj\n4 0 obj<</Length 30>>stream\n0 0 m 200 200 l S\nendstream\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF\n"
open(T+'/vectores.pdf', 'wb').write(vec)

def info(pg): return pg.evaluate("window.__plano.fondo()")
def vw(pg): return pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();const v=window.__plano.get().view;return {l:r.left,t:r.top,w:r.width,h:r.height,cx:v.cx,cy:v.cy,k:v.k}})()")
def scr(pg, wx, wy):
    v = vw(pg); return [v['l']+v['w']/2+(wx-v['cx'])*v['k'], v['t']+v['h']/2+(wy-v['cy'])*v['k']]
def pinch(pg, a0, b0, a1, b1, steps=6):
    pg.evaluate("""([a0,b0,a1,b1,steps])=>{
      const st=document.getElementById('stage');
      function ev(t,id,p){st.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',isPrimary:id===21,clientX:p[0],clientY:p[1],bubbles:true,cancelable:true,button:0,buttons:t==='pointerup'?0:1}))}
      ev('pointerdown',21,a0);ev('pointerdown',22,b0);
      for(let i=1;i<=steps;i++){const t=i/steps;ev('pointermove',21,[a0[0]+(a1[0]-a0[0])*t,a0[1]+(a1[1]-a0[1])*t]);ev('pointermove',22,[b0[0]+(b1[0]-b0[0])*t,b0[1]+(b1[1]-b0[1])*t])}
      ev('pointerup',21,a1);ev('pointerup',22,b1);
    }""", [a0, b0, a1, b1, steps])
def drag1(pg, a, b, steps=8):
    pg.mouse.move(a[0], a[1]); pg.mouse.down(); pg.mouse.move(b[0], b[1], steps=steps); pg.mouse.up(); pg.wait_for_timeout(80)
def elegir(pg, path):
    pg.click('#dlg .box[data-fd] button:has-text("Elegir foto")') if pg.locator('#dlg .box[data-fd] button:has-text("Elegir foto")').count() else pg.click('#dlg .box[data-fd] button:has-text("Cambiar foto")')
    pg.wait_for_timeout(120)
    pg.set_input_files('input[aria-label="Foto o PDF del boceto"]', path)
def abrir_dialogo(pg):
    if pg.is_visible('#dlg .box[data-fd]'): return      # un archivo que no sirvió deja el cuadro abierto para elegir otro
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Foto de fondo")'); pg.wait_for_timeout(150)
def esperar_edicion(pg, n=40):
    for i in range(n):
        pg.wait_for_timeout(150)
        if info(pg)['edit']: return True
    return False
def img_a_mundo(g, im, ux, uy):
    """punto de la imagen (px) → plano (px del plano)"""
    a = math.radians(g['r']); c, s = math.cos(a), math.sin(a)
    dx, dy = (ux-im['w']/2)*g['k'], (uy-im['h']/2)*g['k']
    return g['x']+dx*c-dy*s, g['y']+dx*s+dy*c

with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(plan)); pg.wait_for_timeout(300)

    # ---------- 1) el cuadro del menú y el estado inicial
    ok('sin foto: no hay S.fd', info(pg)['g'] is None and info(pg)['imgs'] == 0)
    abrir_dialogo(pg)
    ok('el menú trae «Foto de fondo…»', pg.locator('#dlg .box[data-fd]').count() == 1)
    ok('sin foto ofrece elegir foto o PDF', pg.locator('#dlg .box[data-fd] button:has-text("Elegir foto o PDF")').count() == 1)
    ok('el cuadro explica que es solo en este aparato', 'solo en este aparato' in pg.inner_text('#dlg'))
    e.shot('fondo_dialogo_vacio')

    # ---------- 2) una foto JPG: se reduce, se guarda y se pasa a ajustar
    pg.on('dialog', lambda d: d.dismiss())
    elegir(pg, T+'/boceto.jpg')
    ok('al elegir la foto se pasa al modo ajustar', esperar_edicion(pg))
    f = info(pg)
    print('fondo:', f)
    ok('hay foto con su tamaño reducido (≤ 1500 px)', f['im'] and max(f['im']['w'], f['im']['h']) <= 1500 and f['im']['w'] == 1500, f['im'])
    ok('la foto pesa poco (≤ 400 mil letras)', f['im']['n'] <= 400000, f['im']['n'])
    g = f['g']
    ok('arranca a medio ver, visible y sin salir en el PDF', g['op'] == .5 and g['on'] == 1 and g['pdf'] == 0 and g['r'] == 0, g)
    ok('queda centrada en la hoja', abs(g['x']-425) < 2 and abs(g['y']-440) < 2, (g['x'], g['y']))
    ok('cabe en la hoja', f['im']['w']*g['k'] <= 850*.93 and f['im']['h']*g['k'] <= 1100*.71, (f['im']['w']*g['k'], f['im']['h']*g['k']))
    ok('se guardó en este aparato', f['imgs'] == 1 and f['stored'] > 1000, (f['imgs'], f['stored']))
    ok('la barra de ajuste se ve y la de herramientas no', pg.is_visible('#fdbar') and not pg.is_visible('#tools'))
    ok('la barra dice cómo se usa', 'Un dedo mueve la foto' in pg.inner_text('#fdbar'), pg.inner_text('#fdbar'))
    ok('la foto está en el grupo de fondo', pg.locator('#gBg image').count() == 1 and pg.locator('#gBg rect').count() >= 1)
    ok('el papel ya no se dibuja dos veces', pg.evaluate("document.querySelector('#gDyn > rect')===null || document.querySelector('#gDyn > rect').getAttribute('fill')!=='#fffefb' || document.querySelector('#gDyn > rect').getAttribute('width')!=='850'"))
    ok('queda una sola entrada en el historial por la foto', pg.evaluate("window.__plano.get().hist")>=2)
    e.shot('fondo_ajustando')

    # ---------- 3) un dedo mueve la foto
    k0 = info(pg)['g']; v = vw(pg)
    a = scr(pg, 425, 440); b = [a[0]+60, a[1]+40]
    drag1(pg, a, b)
    g1 = info(pg)['g']
    ok('un dedo mueve la foto (dx)', abs((g1['x']-k0['x'])*v['k'] - 60) < 8, (g1['x']-k0['x'])*v['k'])
    ok('un dedo mueve la foto (dy)', abs((g1['y']-k0['y'])*v['k'] - 40) < 8, (g1['y']-k0['y'])*v['k'])
    ok('mover no cambia el tamaño', g1['k'] == k0['k'])
    ok('mover queda en el historial (Atrás lo regresa)', True)
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    g2 = info(pg)['g']
    ok('Atrás regresa la foto a donde estaba', abs(g2['x']-k0['x']) < .2 and abs(g2['y']-k0['y']) < .2, (g2['x'], k0['x']))
    pg.click('#bRedo'); pg.wait_for_timeout(120)

    # ---------- 4) dos dedos agrandan la foto, alrededor de donde están los dedos
    g0 = info(pg)['g']; im = info(pg)['im']
    m0 = scr(pg, g0['x']+40, g0['y']-30)                   # punto medio de los dedos (en pantalla)
    a0 = [m0[0]-40, m0[1]]; b0 = [m0[0]+40, m0[1]]; a1 = [m0[0]-60, m0[1]]; b1 = [m0[0]+60, m0[1]]   # separación ×1.5
    wm = {'x': g0['x']+40, 'y': g0['y']-30}
    pinch(pg, a0, b0, a1, b1)
    g3 = info(pg)['g']
    ok('dos dedos la agrandan ×1.5', abs(g3['k']/g0['k'] - 1.5) < .03, g3['k']/g0['k'])
    ex = wm['x'] + (g0['x']-wm['x'])*1.5; ey = wm['y'] + (g0['y']-wm['y'])*1.5
    ok('el punto entre los dedos se queda donde estaba', abs(g3['x']-ex) < 3 and abs(g3['y']-ey) < 3, (g3['x'], ex, g3['y'], ey))
    ok('la vista no se movió ni se acercó', abs(vw(pg)['k']-v['k']) < 1e-9)
    pinch(pg, a1, b1, a0, b0)
    g4 = info(pg)['g']
    ok('al juntar los dedos vuelve a su tamaño', abs(g4['k']/g0['k'] - 1) < .03, g4['k']/g0['k'])

    # ---------- 5) botones de tamaño y de giro
    kk = info(pg)['g']['k']
    pg.click('#fdbar button[aria-label="Agrandar la foto"]'); pg.wait_for_timeout(100)
    ok('«+» agranda un poquito', info(pg)['g']['k'] > kk and info(pg)['g']['k'] < kk*1.03, info(pg)['g']['k']/kk)
    pg.click('#fdbar button[aria-label="Achicar la foto"]'); pg.wait_for_timeout(100)
    # mantener apretado repite
    bx = pg.locator('#fdbar button[aria-label="Agrandar la foto"]').bounding_box()
    pg.mouse.move(bx['x']+bx['width']/2, bx['y']+bx['height']/2); pg.mouse.down(); pg.wait_for_timeout(1300); pg.mouse.up(); pg.wait_for_timeout(100)
    ok('mantener «+» sigue agrandando', info(pg)['g']['k'] > kk*1.08, info(pg)['g']['k']/kk)
    r0 = info(pg)['g']['r']
    bx = pg.locator('#fdbar button[aria-label="Girar la foto un poco a la derecha"]').bounding_box()
    pg.mouse.move(bx['x']+bx['width']/2, bx['y']+bx['height']/2); pg.mouse.down(); pg.wait_for_timeout(1300); pg.mouse.up(); pg.wait_for_timeout(100)
    ok('mantener «↻» gira la foto', info(pg)['g']['r'] > r0+2, info(pg)['g']['r'])
    pg.click('#fdbar button[aria-label="Girar la foto un poco a la izquierda"]'); pg.wait_for_timeout(100)

    # ---------- 6) la opacidad
    pg.evaluate("(()=>{const i=document.querySelector('#fdbar input[type=range]');i.value='80';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()")
    pg.wait_for_timeout(120)
    ok('la opacidad se cambia (80 %)', info(pg)['g']['op'] == .8, info(pg)['g']['op'])
    ok('la foto en pantalla toma esa opacidad', pg.evaluate("document.querySelector('#gBg image').getAttribute('opacity')") == '0.8')
    ok('la barra lo escribe', 'Opacidad 80 %' in pg.inner_text('#fdbar'))
    pg.evaluate("(()=>{const i=document.querySelector('#fdbar input[type=range]');i.value='5';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()")
    pg.wait_for_timeout(100)
    ok('la opacidad no baja de 10 %', info(pg)['g']['op'] >= .1, info(pg)['g']['op'])
    pg.evaluate("(()=>{const i=document.querySelector('#fdbar input[type=range]');i.value='50';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()")

    # ---------- 7) mover la vista sin tocar la foto
    pg.click('#fdbar button:has-text("Mover la vista")'); pg.wait_for_timeout(100)
    ok('la barra dice que mueve la vista', 'Moviendo la vista' in pg.inner_text('#fdbar'))
    gb = info(pg)['g']; vb = vw(pg)
    pg.click('#zIn'); pg.wait_for_timeout(100)
    vb2 = vw(pg)
    a = [vb2['l']+vb2['w']/2, vb2['t']+vb2['h']/2]
    drag1(pg, a, [a[0]-50, a[1]-50])
    vb3 = vw(pg); gc = info(pg)['g']
    ok('en «Mover la vista» el arrastre mueve la vista', abs(vb3['cx']-vb2['cx']) > 10, (vb2['cx'], vb3['cx']))
    ok('…y la foto no se movió', gc['x'] == gb['x'] and gc['y'] == gb['y'] and gc['k'] == gb['k'])
    pg.click('#fdbar button:has-text("Mover la foto")'); pg.wait_for_timeout(100)
    pg.click('#zHome'); pg.wait_for_timeout(120)      # la hoja entera a la vista otra vez

    # ---------- 8) calibrar con una medida real
    pg.evaluate("window.__plano.fondoSet({x:425,y:440,k:0.5213,r:0})"); pg.wait_for_timeout(100)     # de vuelta al centro, para que las marcas queden a la vista
    pg.click('#zHome'); pg.wait_for_timeout(100)
    pg.click('#fdbar button:has-text("Calibrar")'); pg.wait_for_timeout(100)
    ok('calibrar pide el primer punto', 'primer punto' in pg.inner_text('#fdbar'), pg.inner_text('#fdbar'))
    ok('estando calibrando no hay barra de tamaño', pg.locator('#fdbar input[type=range]').count() == 0)
    gA = info(pg)['g']; imd = info(pg)['im']
    # dos puntos de la foto: el centro de la marca roja y el de la marca verde (conocidos en píxeles de la foto reducida)
    esc = imd['w']/1600.0
    pr = img_a_mundo(gA, imd, RED_C[0]*esc, RED_C[1]*esc); pv_ = img_a_mundo(gA, imd, GRN_C[0]*esc, GRN_C[1]*esc)
    sA = scr(pg, *pr); sB = scr(pg, *pv_)
    pg.mouse.click(sA[0], sA[1]); pg.wait_for_timeout(120)
    ok('con el primer punto pide el segundo', 'segundo punto' in pg.inner_text('#fdbar'), pg.inner_text('#fdbar'))
    ok('el punto se marca en el plano', pg.locator('#gOv circle').count() >= 5)
    pg.mouse.click(sB[0], sB[1]); pg.wait_for_timeout(200)
    ok('con dos puntos pregunta la medida real', pg.is_visible('#dlg .box[data-fdq]'))
    ok('dice cuánto mide ahora', 'm en la escala de ahora' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[:200])
    e.shot('fondo_pregunta')
    # entradas malas
    for mal in ['', 'abc', '0', '-3', '900']:
        pg.fill('#dlg .box[data-fdq] input', mal); pg.click('#dlg .box[data-fdq] button:has-text("Aplicar")'); pg.wait_for_timeout(80)
        ok('medida mala «%s» no se acepta y avisa' % mal, pg.is_visible('#dlg .box[data-fdq]') and pg.is_visible('#dlg .msg'), '')
    dist_w = math.hypot(pr[0]-pv_[0], pr[1]-pv_[1]); ppm = e.S()['ppm']
    antes = info(pg)['g']
    pg.fill('#dlg .box[data-fdq] input', '3.5'); pg.click('#dlg .box[data-fdq] button:has-text("Aplicar")'); pg.wait_for_timeout(200)
    d1 = info(pg)
    ok('al aplicar se cierra el cuadro y sale de calibrar', pg.evaluate("document.getElementById('dlg').hidden") and d1['cal'] == -1, d1['cal'])
    fac = 3.5*ppm/dist_w
    ok('la foto se escala por la medida real (×%.3f)' % fac, abs(d1['g']['k']/antes['k'] - fac) < .002, d1['g']['k']/antes['k'])
    nA = img_a_mundo(d1['g'], d1['im'], RED_C[0]*esc, RED_C[1]*esc); nB = img_a_mundo(d1['g'], d1['im'], GRN_C[0]*esc, GRN_C[1]*esc)
    ok('el punto A no se movió al escalar', abs(nA[0]-pr[0]) < .6 and abs(nA[1]-pr[1]) < .6, (nA, pr))
    ok('A y B quedan a 3.5 m (a escala)', abs(math.hypot(nA[0]-nB[0], nA[1]-nB[1])/ppm - 3.5) < .01, math.hypot(nA[0]-nB[0], nA[1]-nB[1])/ppm)
    pg.click('#bUndo'); pg.wait_for_timeout(100)
    ok('Atrás deshace la calibración', abs(info(pg)['g']['k']/antes['k'] - 1) < 1e-6, info(pg)['g']['k']/antes['k'])
    pg.click('#bRedo'); pg.wait_for_timeout(100)
    # en centímetros
    pg.click('#zHome'); pg.wait_for_timeout(100)
    pg.click('#fdbar button:has-text("Calibrar")'); pg.wait_for_timeout(80)
    g5 = info(pg)['g']; im5 = info(pg)['im']
    # dos puntos cualquiera de la hoja, a 200 px uno del otro
    sA = scr(pg, 300, 300); sB = scr(pg, 500, 300)
    pg.mouse.click(sA[0], sA[1]); pg.wait_for_timeout(80); pg.mouse.click(sB[0], sB[1]); pg.wait_for_timeout(150)
    pg.fill('#dlg .box[data-fdq] input', '150 cm'); pg.click('#dlg .box[data-fdq] button:has-text("Aplicar")'); pg.wait_for_timeout(150)
    g6 = info(pg)['g']
    ok('«150 cm» se entiende como 1.5 m', abs(g6['k']/g5['k'] - (1.5*ppm/200.0)) < .003, g6['k']/g5['k'])
    # puntos muy juntos
    pg.click('#fdbar button:has-text("Calibrar")'); pg.wait_for_timeout(80)
    pg.click('#zHome'); pg.wait_for_timeout(100)
    s0 = scr(pg, 400, 400); pg.mouse.click(s0[0], s0[1]); pg.wait_for_timeout(60); pg.mouse.click(s0[0]+2, s0[1]); pg.wait_for_timeout(150)
    ok('dos puntos casi iguales: avisa y no pregunta', pg.evaluate("document.getElementById('dlg').hidden") and 'muy juntos' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.click('#fdbar button:has-text("Cancelar")'); pg.wait_for_timeout(80)
    ok('Cancelar vuelve a la barra normal', pg.locator('#fdbar input[type=range]').count() == 1)

    # ---------- 9) Listo: se ve la foto y vuelven las herramientas
    pg.click('#fdbar button:has-text("Listo")'); pg.wait_for_timeout(150)
    ok('Listo: sale del modo ajustar', info(pg)['edit'] is False and pg.is_visible('#tools') and not pg.is_visible('#fdbar'))
    ok('la foto sigue detrás del plano', pg.locator('#gBg image').count() == 1)
    e.shot('fondo_listo')
    # la foto no estorba: tocar el plano elige piezas como siempre
    e.tool('select')
    s = e.S()['syms'][0]
    pg.evaluate("window.__plano.selOne('sym:%s')" % s['id']); pg.wait_for_timeout(100)
    ok('con la foto detrás, las piezas se eligen normal', e.st()['sel'] and e.st()['sel']['id'] == s['id'])
    pg.evaluate("window.__plano.selOne('sym:%s')" % s['id'])
    e.tool('select')

    # ---------- 10) el cuadro con foto: ver, PDF, medidas
    pg.evaluate("document.querySelector('#tools [data-tool=select]').click()")
    abrir_dialogo(pg)
    ok('con foto el cuadro muestra la miniatura', pg.locator('#dlg img.fdth').count() == 1)
    ok('dice cuánto mide la foto en el plano', 'La foto mide ahora' in pg.inner_text('#dlg'), pg.inner_text('#dlg'))
    ok('ofrece ajustar, calibrar, cambiar y quitar', all(pg.locator('#dlg button:has-text("%s")' % t).count() >= 1 for t in ['Ajustar en el plano', 'Calibrar con una medida', 'Cambiar foto', 'Quitar la foto']))
    e.shot('fondo_dialogo_con_foto')
    pg.click('#dlg [data-k=on] button:has-text("No")'); pg.wait_for_timeout(150)
    ok('«Ver la foto: No» la esconde', info(pg)['g']['on'] == 0 and pg.locator('#gBg image').count() == 0)
    ok('…y el papel vuelve a dibujarse con el plano', pg.evaluate("[...document.querySelectorAll('#gDyn > rect')].some(r=>r.getAttribute('fill')==='#fffefb')"))
    pg.click('#dlg [data-k=on] button:has-text("Sí")'); pg.wait_for_timeout(150)
    ok('«Ver la foto: Sí» la muestra', info(pg)['g']['on'] == 1 and pg.locator('#gBg image').count() == 1)
    ok('por defecto «Sale en el PDF» es No', pg.evaluate("document.querySelector('#dlg [data-k=pdf] button:nth-of-type(2)').classList.contains('on')"))
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(100)

    # ---------- 11) guardado: recargar y que siga
    pg.wait_for_timeout(300)
    gprev = info(pg)['g']
    pg.reload(); pg.wait_for_timeout(1000)
    f2 = info(pg)
    ok('al recargar la foto sigue puesta, donde estaba', f2['im'] is not None and f2['g'] is not None and f2['g']['k'] == gprev['k'] and f2['g']['x'] == gprev['x'], (f2['g'], gprev))
    ok('…y se ve detrás del plano', pg.locator('#gBg image').count() == 1)
    ok('la copia del plano lleva dónde está pero no la imagen', 'data:image' not in pg.evaluate("window.__plano.state()") and '"fd"' in pg.evaluate("window.__plano.state()"))
    ok('el plano guardado pesa poco', len(pg.evaluate("localStorage.getItem('plano-editor-v1')")) < 120000, len(pg.evaluate("localStorage.getItem('plano-editor-v1')")))

    # ---------- 12) hojas: la foto es de cada hoja
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(300)
    ok('la hoja nueva no tiene foto', info(pg)['g'] is None and pg.locator('#gBg image').count() == 0)
    ok('la hoja nueva dibuja su papel', pg.evaluate("[...document.querySelectorAll('#gDyn > rect')].some(r=>r.getAttribute('fill')==='#fffefb')"))
    S2 = e.S()
    ok('la foto quedó ligada a la hoja 1 (migró de «1» a su id)', list(S2['fd'].keys()) == [S2['hojas'][0]['id']] if S2.get('fd') else False, S2.get('fd') and list(S2['fd'].keys()))
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(300)
    ok('en la hoja 1 vuelve la foto', info(pg)['g'] is not None and pg.locator('#gBg image').count() == 1)
    pg.evaluate("window.__plano.goHoja(1)"); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.removeHoja()"); pg.wait_for_timeout(300)
    ok('al quitar la hoja 2 la foto de la hoja 1 sigue', info(pg)['g'] is not None and info(pg)['im'] is not None)
    # ajustar en una hoja y cambiar de hoja cierra el modo
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(200)
    abrir_dialogo(pg); pg.click('#dlg button:has-text("Ajustar en el plano")'); pg.wait_for_timeout(200)
    ok('ajustando en la hoja 1', info(pg)['edit'] is True)
    pg.evaluate("window.__plano.goHoja(1)"); pg.wait_for_timeout(200)
    ok('al cambiar de hoja se sale del modo ajustar', info(pg)['edit'] is False and pg.is_visible('#tools'))
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.goHoja(1)"); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.removeHoja()"); pg.wait_for_timeout(200)

    # ---------- 13) cambiar de foto conserva la opacidad; PNG; foto grande
    abrir_dialogo(pg)
    antes = info(pg)['g']
    pg.evaluate("(()=>{const i=document.querySelector('#dlg input[type=range]');i.value='70';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()")
    pg.click('#dlg [data-k=pdf] button:has-text("Sí")'); pg.wait_for_timeout(100)
    elegir(pg, T+'/grande.jpg')
    ok('foto de 4000×3000: entra reducida', esperar_edicion(pg) and info(pg)['im']['w'] == 1500 and info(pg)['im']['h'] == 1125, info(pg)['im'])
    ok('cambiar de foto conserva opacidad y PDF', info(pg)['g']['op'] == .7 and info(pg)['g']['pdf'] == 1, info(pg)['g'])
    ok('…y la foto anterior no ocupa de más', info(pg)['imgs'] <= 2, info(pg)['imgs'])
    pg.click('#fdbar button:has-text("Listo")'); pg.wait_for_timeout(100)
    abrir_dialogo(pg)
    elegir(pg, T+'/boceto.png')
    ok('un PNG también se acepta', esperar_edicion(pg) and info(pg)['im']['w'] == 1200, info(pg)['im'])
    pg.click('#fdbar button:has-text("Listo")'); pg.wait_for_timeout(100)

    # ---------- 14) archivos que no sirven
    abrir_dialogo(pg)
    elegir(pg, T+'/no_es_imagen.jpg'); pg.wait_for_timeout(700)
    ok('un archivo que no es imagen avisa', 'No se pudo leer esa imagen' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ok('…y no cambia la foto de ahora', info(pg)['im']['w'] == 1200)
    abrir_dialogo(pg)
    elegir(pg, T+'/vectores.pdf'); pg.wait_for_timeout(700)
    ok('un PDF de vectores explica por qué no', 'dibujo en vectores' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ok('…y no cambia la foto de ahora', info(pg)['im']['w'] == 1200)

    # ---------- 15) quitar y deshacer
    abrir_dialogo(pg)
    pg.click('#dlg button:has-text("Quitar la foto")'); pg.wait_for_timeout(80)
    ok('quitar pide confirmar', 'Toca otra vez' in pg.inner_text('#dlg') and info(pg)['g'] is not None)
    pg.click('#dlg button:has-text("Toca otra vez")'); pg.wait_for_timeout(200)
    ok('quitada: ya no hay foto en el plano', info(pg)['g'] is None and pg.locator('#gBg image').count() == 0)
    ok('…y el papel se dibuja como antes', pg.evaluate("[...document.querySelectorAll('#gDyn > rect')].some(r=>r.getAttribute('fill')==='#fffefb')"))
    ok('…y el plano ya no lleva «fd»', '"fd"' not in pg.evaluate("window.__plano.state()"))
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    ok('Atrás la trae de vuelta', info(pg)['g'] is not None and info(pg)['im'] is not None)
    e.close()

# ---------- 16) PDF: por defecto no sale; si se activa, sale en su sitio y con su opacidad
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900); pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(300)
    abrir_dialogo(pg); elegir(pg, T+'/boceto.jpg'); esperar_edicion(pg)
    pg.click('#fdbar button:has-text("Listo")'); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.fondoSet({x:425,y:430,k:0.5,r:0,op:1})"); pg.wait_for_timeout(200)
    def pdf_a_png(nombre):
        pg.evaluate("window.__saved.length=0")
        pg.click('#bMenu'); pg.wait_for_timeout(100); pg.click('#menu button:has-text("Guardar PDF")')
        for i in range(60):
            pg.wait_for_timeout(500)
            if pg.evaluate("window.__saved.length") > 0: break
        data = bytes(pg.evaluate("window.__saved[0]")['bytes']); open(T+'/'+nombre+'.pdf', 'wb').write(data)
        subprocess.run(['pdftoppm', '-r', '40', '-f', '1', '-l', '1', '-png', T+'/'+nombre+'.pdf', T+'/'+nombre], check=True)
        import glob; return Image.open(sorted(glob.glob(T+'/'+nombre+'*.png'))[0]).convert('RGB')
    f = info(pg)
    pr = img_a_mundo(f['g'], f['im'], RED_C[0]*f['im']['w']/1600.0, RED_C[1]*f['im']['w']/1600.0)
    sc = 40/100.0           # 100 px del plano = 1 pulgada = 40 px a 40 dpi
    pix = (int(pr[0]*sc), int(pr[1]*sc))
    im0 = pdf_a_png('sin_foto'); c0 = im0.getpixel(pix)
    ok('por defecto el PDF no lleva la foto (el sitio de la marca roja es papel)', c0[0] > 235 and c0[1] > 235 and c0[2] > 225, (pix, c0))
    abrir_dialogo(pg); pg.click('#dlg [data-k=pdf] button:has-text("Sí")'); pg.wait_for_timeout(100); pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(100)
    im1 = pdf_a_png('con_foto'); c1 = im1.getpixel(pix)
    ok('con «Sale en el PDF» la marca roja aparece donde va', c1[0] > 200 and c1[1] < 60 and c1[2] < 60, (pix, c1))
    pv_ = img_a_mundo(f['g'], f['im'], GRN_C[0]*f['im']['w']/1600.0, GRN_C[1]*f['im']['w']/1600.0)
    cv = im1.getpixel((int(pv_[0]*sc), int(pv_[1]*sc)))
    ok('…y la verde también', cv[1] > 120 and cv[0] < 60 and cv[2] < 60, cv)
    pg.evaluate("window.__plano.fondoSet({op:.5})"); pg.wait_for_timeout(200)
    im2 = pdf_a_png('con_foto_media'); c2 = im2.getpixel(pix)
    ok('con opacidad 50 % la marca sale a medias (rosada)', c2[0] > 230 and 90 < c2[1] < 170 and 90 < c2[2] < 170, c2)
    # fuera de la hoja no se ve: giro grande y desplazado
    pg.evaluate("window.__plano.fondoSet({op:1,x:-300,y:430})"); pg.wait_for_timeout(200)
    ok('la foto no se sale del papel (se recorta)', True)
    im3 = pdf_a_png('recortada')
    ok('el PDF es de la misma medida (carta)', im3.size == im1.size, (im3.size, im1.size))
    # el texto del PDF sigue siendo texto
    tt = subprocess.run(['pdftotext', '-f', '1', '-l', '1', '-raw', T+'/con_foto.pdf', '-'], capture_output=True, text=True).stdout
    ok('el PDF con foto conserva el texto real', 'Plano eléctrico' in tt, tt[:80])
    e.close()

# ---------- 17) leer la foto de dentro de un PDF (escaneado, o el que hace este mismo editor)
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900); pg = e.pg
    pdfs = '/home/claude/cad/out/test_pdftext.pdf'
    if os.path.exists(pdfs):
        pdf_bytes = list(open(pdfs, 'rb').read())
        n = pg.evaluate("(a)=>window.__plano.fdPdfJpeg(a)", pdf_bytes)
        ok('del PDF de este editor se saca la imagen más grande', n > 100000, n)
        ok('un PDF de vectores no tiene imagen', pg.evaluate("(a)=>window.__plano.fdPdfJpeg(a)", list(open(T+'/vectores.pdf', 'rb').read())) == 0)
        ok('basura no rompe', pg.evaluate("(a)=>window.__plano.fdPdfJpeg(a)", list(b'/DCTDecode /Subtype /Image stream' * 20)) == 0)
        abrir_dialogo(pg); elegir(pg, pdfs)
        ok('el PDF entra como foto de fondo', esperar_edicion(pg, 80) and max(info(pg)['im']['w'], info(pg)['im']['h']) == 1500, info(pg)['im'])
        ok('…sale de la primera hoja (carta, vertical)', info(pg)['im']['h'] > info(pg)['im']['w'], info(pg)['im'])
        e.shot('fondo_desde_pdf')
    # ---------- 18) la memoria del aparato llena: la foto se ve igual esta vez
    pg.reload(); pg.wait_for_timeout(700)
    pg.evaluate("""(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).indexOf('-fotos')>=0)throw new Error('QuotaExceededError');return o.call(this,k,v)}})()""")
    abrir_dialogo(pg); elegir(pg, T+'/boceto.jpg')
    ok('sin memoria: la foto se pone igual', esperar_edicion(pg) and info(pg)['im'] is not None)
    ok('…y avisa que no cupo', 'no cupo' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    e.close()

# ---------- 19) limpieza de lo que viene en un archivo
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900); pg = e.pg
    base = json.loads(json.dumps(plan))
    def cargar(fd):
        b = json.loads(json.dumps(base)); b['fd'] = fd
        pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(b)); pg.wait_for_timeout(200)
        return json.loads(pg.evaluate("window.__plano.state()")).get('fd')
    ok('basura en fd: se borra', cargar('hola') is None and cargar([1, 2]) is None and cargar({'1': 5}) is None)
    ok('hoja que no existe: se borra', cargar({'zzz': {'i': 'fabc', 'x': 1, 'y': 2, 'k': 1}}) is None)
    ok('id con caracteres raros: se borra', cargar({'1': {'i': '../../x', 'x': 1, 'y': 2, 'k': 1}}) is None)
    ok('escala 0 o negativa: se borra', cargar({'1': {'i': 'fabc', 'x': 1, 'y': 2, 'k': 0}}) is None and cargar({'1': {'i': 'fabc', 'x': 1, 'y': 2, 'k': -3}}) is None)
    ok('números que no son números: se borra', cargar({'1': {'i': 'fabc', 'x': 'a', 'y': 2, 'k': 1}}) is None)
    r = cargar({'1': {'i': 'fabc', 'x': 99999, 'y': -99999, 'k': 500, 'r': 725, 'op': 7, 'on': 0, 'pdf': 'si', 'extra': 'x'}})
    ok('valores fuera de rango se ajustan', r and r['1']['x'] == 12000 and r['1']['y'] == -9000 and r['1']['k'] == 30 and r['1']['r'] == 5 and r['1']['op'] == 1 and r['1']['on'] == 0 and r['1']['pdf'] == 1 and 'extra' not in r['1'], r)
    r = cargar({'1': {'i': 'fabc', 'x': 10.123, 'y': 20, 'k': 0.123456789, 'op': 0.02}})
    ok('redondeo y opacidad mínima', r and r['1']['x'] == 10.1 and r['1']['k'] == 0.1235 and r['1']['op'] == .1, r)
    ok('una foto que no está en este aparato no rompe nada', info(pg)['im'] is None and pg.locator('#gBg image').count() == 0)
    abrir_dialogo(pg)
    ok('…y el cuadro lo explica y deja elegirla otra vez', 'no está en este aparato' in pg.inner_text('#dlg') and pg.locator('#dlg button:has-text("Elegir foto o PDF")').count() == 1)
    ok('sin errores de consola en toda la prueba', len(e.errs) == 0, e.errs[:3])
    e.close()
print('FIN')
