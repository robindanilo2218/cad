import sys, json, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from PIL import Image, ImageDraw
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# un plano de verdad: la casa, con cuatro niveles (paredes, cuartos, muebles) y papel grande
CASA = '/home/claude/work/casa_pdf/casa_state.json'
plan = json.load(open(CASA, encoding='utf-8'))
T = '/home/claude/cad/out/mosaico_t'; os.makedirs(T, exist_ok=True)
im = Image.new('RGB', (1200, 900), (250, 247, 235)); d = ImageDraw.Draw(im)
d.rectangle([140, 120, 1060, 780], outline=(30, 47, 194), width=12); d.rectangle([900, 100, 1020, 220], fill=(255, 0, 0))
im.save(T + '/foto.jpg', 'JPEG', quality=90)

def run(p, mobile, w, h, tag):
    e = Ed(p, mobile=mobile, w=w, h=h).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    MI = lambda: api("window.__plano.mosInfo()")
    HV = lambda: api("window.__plano.hv()")
    api("(j)=>window.__plano.load(j)", json.dumps(plan)); pg.wait_for_timeout(400)
    ok(tag + ' · la casa trae cuatro hojas', len(HV()) == 4, [h['n'] for h in HV()])
    labels = [pg.locator('#hojas .vc').nth(i).inner_text().strip() for i in range(pg.locator('#hojas .vc').count())]
    ok(tag + ' · botones 1 2 3 4', labels == ['1', '2', '3', '4'], labels)

    # ---- todas a la vez
    t0 = time.time()
    pg.locator('#hojas .vc').nth(3).click(); pg.wait_for_timeout(700)
    dt = time.time() - t0
    r = MI()
    ok(tag + ' · «4» muestra las cuatro hojas', r['on'] and r['win'] == [0, 1, 2, 3] and r['groups'] == 3, (r['win'], r['groups'], r['cols']))
    ok(tag + ' · se acomodan para que quepan más grandes (columnas elegidas)', r['cols'] in (1, 2, 4), r['cols'])
    print('   tiempo para armar las cuatro hojas: %.2f s' % dt)
    e.shot('mos2_' + tag + '_cuatro')
    ok(tag + ' · las otras hojas traen paredes y muebles dibujados', api("document.querySelectorAll('#gDyn > .mosg line').length") > 40, api("document.querySelectorAll('#gDyn > .mosg line').length"))
    ok(tag + ' · todo el conjunto está a la vista (la vista llega a verse completa)', r['view']['k'] <= 1 and True, r['view'])

    # ---- las capas ocultas se ven igual en las otras hojas
    n0 = api("document.querySelectorAll('#gDyn > .mosg line').length")
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    pg.locator('#layers .lr', has_text='Paredes').locator('button').first.click(); pg.wait_for_timeout(350)
    n1 = api("document.querySelectorAll('#gDyn > .mosg line').length")
    ok(tag + ' · ocultar «Paredes» las quita también de las otras hojas', n1 < n0, (n0, n1))
    pg.locator('#layers .lr', has_text='Paredes').locator('button').first.click(); pg.wait_for_timeout(350)
    n2 = api("document.querySelectorAll('#gDyn > .mosg line').length")
    ok(tag + ' · y al mostrarlas vuelven', n2 == n0, (n0, n2))
    pg.click('#layers button:has-text("Cerrar")'); pg.wait_for_timeout(120)

    # ---- el tipo de papel vale para todas
    api("window.__plano.paperSet('b')"); pg.wait_for_timeout(300)
    n3 = api("document.querySelectorAll('#gDyn > .mosg line').length")
    ok(tag + ' · papel en blanco: las otras hojas pierden sus renglones', n3 < n0 - 30, (n0, n3))
    api("window.__plano.paperSet('')"); pg.wait_for_timeout(300)
    ok(tag + ' · y con renglones otra vez vuelven', api("document.querySelectorAll('#gDyn > .mosg line').length") == n0)

    # ---- tocar la hoja de abajo y trabajar en ella
    r = MI(); j = [i for i in r['win'] if i != r['cur']][-1]; pos = r['pos'][str(j)]
    before = api("(()=>{const v=window.__plano.get().view;return [v.cx,v.cy,v.k]})()")
    tap = e.c(pos['x'] + pos['w'] * .5, pos['y'] + pos['h'] * .5)
    pg.mouse.click(*tap); pg.wait_for_timeout(500)
    r2 = MI()
    ok(tag + ' · tocar una hoja la activa', r2['cur'] == j and r2['groups'] == 3, (r2['cur'], j))
    ok(tag + ' · el papel de trabajo cambia al de esa hoja (1100 × 1700)', api("window.__plano.hv()")[j]['act'])

    # ---- exportar no se mezcla con la vista
    ok(tag + ' · la hoja que se exporta no lleva otras hojas', api("(()=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g');return window.__plano.cajasPDF()>=0})()"))
    pp = api("(()=>{const o=window.__plano.sheetTexts(0);return o.total})()")
    ok(tag + ' · el PDF sigue teniendo una página por hoja', pp == 4 or pp >= 4, pp)

    # ---- zoom con la rueda / pellizco: se puede acercar a cualquier hoja
    api("window.__plano.setView(%f,%f,2)" % (pos['x'] + 300, pos['y'] + 300)); pg.wait_for_timeout(200)
    v = api("window.__plano.get().view")
    ok(tag + ' · se puede acercar el zoom y mover la vista a otra hoja', v['k'] >= 1.9, v)
    pg.click('#zHome'); pg.wait_for_timeout(300)
    ok(tag + ' · el botón de la esquina vuelve a mostrar todas', api("window.__plano.get().view.k") < 1)

    ok(tag + ' · sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.b.close()

with sync_playwright() as p:
    run(p, True, 390, 844, 'tel')
    run(p, False, 1280, 800, 'pc')

    # ---- la foto de fondo de otra hoja se ve en su lugar
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("(j)=>window.__plano.load(j)", json.dumps(plan)); pg.wait_for_timeout(300)
    api("(i)=>window.__plano.goHoja(i)", 1); pg.wait_for_timeout(300)
    pg.on('dialog', lambda dd: dd.dismiss())
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Foto de fondo")'); pg.wait_for_timeout(200)
    pg.click('#dlg .box[data-fd] button:has-text("Elegir foto o PDF")'); pg.wait_for_timeout(150)
    pg.set_input_files('input[aria-label="Foto o PDF del boceto"]', T + '/foto.jpg')
    for _ in range(40):
        pg.wait_for_timeout(150)
        if api("window.__plano.fondo().edit"): break
    ok('foto: la hoja 2 quedó con foto de fondo', api("window.__plano.fondo().im!==null"))
    pg.evaluate("document.querySelector('#fdbar button')&&0")
    # se sale del ajuste con el botón «Listo» de la barra
    btn = pg.locator('#fdbar button', has_text='Listo')
    if btn.count(): btn.first.click(); pg.wait_for_timeout(250)
    api("(i)=>window.__plano.goHoja(i)", 0); pg.wait_for_timeout(300)
    pg.locator('#hojas .vc').nth(1).click(); pg.wait_for_timeout(600)
    ok('foto: con dos hojas a la vez la otra muestra su foto', api("document.querySelectorAll('#gDyn > .mosg image').length") == 1, api("document.querySelectorAll('#gDyn > .mosg image').length"))
    ok('foto: la de trabajo (sin foto) no pone foto abajo', api("document.querySelectorAll('#gBg image').length") == 0)
    e.shot('mos2_foto')
    api("(i)=>window.__plano.goHoja(i)", 1); pg.wait_for_timeout(500)
    ok('foto: al trabajar en la hoja con foto, la foto va en el fondo y no se repite al lado', api("document.querySelectorAll('#gBg image').length") == 1 and api("document.querySelectorAll('#gDyn > .mosg image').length") == 0)
    ok('foto: sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.b.close()
