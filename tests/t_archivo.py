import sys, json, re, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def sym(i, t, x, y):
    return {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
PLAN = {"v": 1, "seq": 200, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": [sym(1, 't120', 300, 300), sym(2, 'luz', 420, 300)], "txts": [], "dims": []}
os.makedirs('/tmp/ex', exist_ok=True)
OK_FILE = '/tmp/ex/arch_plan.json'; BAD_FILE = '/tmp/ex/arch_malo.json'
ENV = json.dumps({'tipo': 'plano-electrico', 'version': 1, 'plano': PLAN})
open(OK_FILE, 'w').write(ENV); open(BAD_FILE, 'w').write('hola, esto no es un plano')

servir()
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def R(sel):
        return api("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,d:c.display}}", sel)
    def dlg_open(): return api("!document.getElementById('dlg').hidden")
    def title(): return api("(document.querySelector('#dlg h3')||{}).textContent||''")
    def msg(): return api("(document.getElementById('arMsg')||{}).textContent||''")
    def toast(): return api("document.getElementById('toast').textContent||''")
    def nsyms(): return len(e.S()['syms'])
    def secs(): return api("[].map.call(document.querySelectorAll('#dlg .sec'),x=>x.textContent)")
    def tab(t): pg.click('#dlg .arseg button[data-t=%s]' % t); pg.wait_for_timeout(250)
    def abrir(): pg.click('#dtA'); pg.wait_for_timeout(450)

    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(400)
    n_casa = nsyms()

    # ---------- el botón de arriba a la derecha ----------
    ids = api("[].map.call(document.querySelectorAll('#dockT .dt'),b=>b.id).join()")
    lab = api("document.getElementById('dtA').getAttribute('aria-label')")
    ok('arriba está «Guardar y abrir» (ya no el menú largo ⋯)', ids == 'dtU,dtR,dtHa,dtH,dtHs,dtC,dtL,dtRv,dtA,dtB' and 'Guardar y abrir' in lab and api("!document.getElementById('dtM')"), (ids, lab))
    ok('y no hay forma de abrir el menú largo en la barra mínima (el botón ⋯ de siempre está escondido)', api("document.getElementById('bMenu').offsetParent===null"), R('#bMenu'))
    labs = api("(()=>{window.__plano.dockLevel(2,'eng');return [].map.call(document.querySelectorAll('#dockStrip .db'),b=>b.textContent.trim())})()")
    ok('el engranaje no repite lo de «Guardar y abrir»', not any(w in l for l in labs for w in ['Compartir', 'PDF', 'Versiones']), labs)
    api("window.__plano.dockLevel(0)")

    # ---------- la ventana ----------
    abrir()
    ok('abre una sola ventana «Guardar y abrir»', dlg_open() and title() == 'Guardar y abrir', title())
    tabs = api("[].map.call(document.querySelectorAll('#dlg .arseg button'),b=>b.textContent+':'+b.getAttribute('aria-selected')).join()")
    ok('con dos pestañas: Guardar (la primera, elegida) y Abrir', tabs == 'Guardar:true,Abrir:false', tabs)
    ok('Guardar trae versión con nombre, archivo .json y PDF/imprimir/mandar', secs() == ['Una versión con nombre', 'Un archivo (.json o .zip)', 'PDF, imprimir y mandar'], secs())
    e.shot('archivo_guardar')
    r = R('#dlg .box'); ok('cabe en la pantalla del celular', r['t'] >= 0 and r['b'] <= 844 and r['l'] >= 0 and r['r'] <= 390, r)

    # versión con nombre
    pg.fill('#dlg input.vname', 'original'); pg.wait_for_timeout(100)
    pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(300)
    ok('guarda la versión «original» y avisa dónde abrirla', 'Versión guardada' in msg() and 'Abrir' in msg() and api("document.querySelector('#dlg input.vname').value") == '', msg())
    pg.fill('#dlg input.vname', 'Original'); pg.wait_for_timeout(100)
    ok('con el mismo nombre el botón dice «Reemplazar»', pg.inner_text('#dlg .vrow .bt').strip() == 'Reemplazar', pg.inner_text('#dlg .vrow .bt'))
    pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(300)
    ok('y reemplaza la versión', 'reemplazada' in msg(), msg())
    pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(200)
    ok('sin nombre no guarda y lo dice', 'nombre' in msg().lower(), msg())

    # archivo .json
    pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(400)
    sv = api("window.__saved")
    env = json.loads(bytes(sv[0]['bytes']).decode('utf-8') if isinstance(sv[0]['bytes'], list) else sv[0]['bytes']) if sv else {}
    ok('«Guardar archivo» baja el .json del plano, con la obra que ya trae (Casa RdGregorio) en el nombre', len(sv) == 1 and re.fullmatch(r'plano_electrico_casa_rdgregorio_\d{12}\.json', sv[0]['filename']) is not None and env.get('tipo') == 'plano-electrico' and len(env['plano']['syms']) == n_casa, [x['filename'] for x in sv])
    ok('y avisa que la copia quedó guardada', 'Copia guardada' in msg(), msg())

    # el nombre del proyecto: va en el nombre del archivo (plano_electrico_proyecto_aaaammddhhmm.json) y es la «Obra» del cajetín
    ok('en «Un archivo» hay un campo «Nombre del proyecto» (con la obra que ya tenga el plano) y dice cómo se va a llamar', api("!!document.querySelector('#dlg input.arobra')") and api("document.querySelector('#dlg input.arobra').value") == 'Casa RdGregorio' and re.fullmatch(r'Se guarda como: plano_electrico_casa_rdgregorio_\d{12}\.json', api("document.querySelector('#dlg .arnm').textContent")) is not None, api("document.querySelector('#dlg .arnm').textContent"))
    ok('el campo está en la misma sección del botón «Guardar archivo» (arriba de los botones)', api("(()=>{const i=document.querySelector('#dlg input.arobra'),b=[].find.call(document.querySelectorAll('#dlg .bt'),x=>x.textContent==='Guardar archivo');return !!i&&!!b&&i.getBoundingClientRect().bottom<=b.getBoundingClientRect().top+1})()"))
    pg.fill('#dlg input.arobra', 'Casa Pérez Nº 1 / 2'); pg.wait_for_timeout(120)
    prevt = api("document.querySelector('#dlg .arnm').textContent")
    ok('al escribir, la línea de abajo muestra el nombre del archivo: minúsculas, sin acentos ni rarezas, con guiones bajos', re.fullmatch(r'Se guarda como: plano_electrico_casa_perez_n_1_2_\d{12}\.json', prevt) is not None, prevt)
    pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(400)
    sv = api("window.__saved")
    env2 = json.loads(bytes(sv[1]['bytes']).decode('utf-8') if isinstance(sv[1]['bytes'], list) else sv[1]['bytes']) if len(sv) > 1 else {}
    ok('«Guardar archivo» baja plano_electrico_casa_perez_n_1_2_<fecha y hora>.json', len(sv) == 2 and re.fullmatch(r'plano_electrico_casa_perez_n_1_2_\d{12}\.json', sv[1]['filename']) is not None, [x['filename'] for x in sv])
    stamp = re.search(r'_(\d{12})\.json$', sv[1]['filename']).group(1) if len(sv) > 1 else '0' * 12
    nowp = api("(()=>{const d=new Date(),p=n=>(n<10?'0':'')+n;return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())})()")
    import datetime as _dt
    dif = abs((_dt.datetime.strptime(nowp, '%Y%m%d%H%M') - _dt.datetime.strptime(stamp, '%Y%m%d%H%M')).total_seconds())
    ok('la fecha y la hora del nombre son las de ahora (año, mes, día, hora y minuto)', dif <= 120, (stamp, nowp))
    ok('el proyecto queda guardado en el plano como «Obra» (también va dentro del archivo)', e.S().get('cj', {}).get('ob') == 'Casa Pérez Nº 1 / 2' and env2.get('plano', {}).get('cj', {}).get('ob') == 'Casa Pérez Nº 1 / 2', (e.S().get('cj'), env2.get('plano', {}).get('cj')))
    pg.fill('#dlg input.arobra', 'Otro proyecto'); pg.wait_for_timeout(100)
    pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(400)
    sv = api("window.__saved")
    ok('sin salir del campo, al tocar «Guardar archivo» usa lo que escribiste (el último cambio no se pierde)', len(sv) == 3 and re.fullmatch(r'plano_electrico_otro_proyecto_\d{12}\.json', sv[2]['filename']) is not None and e.S().get('cj', {}).get('ob') == 'Otro proyecto', [x['filename'] for x in sv])
    pg.fill('#dlg input.arobra', '   '); pg.wait_for_timeout(100)
    pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(400)
    sv = api("window.__saved")
    ok('con el campo vacío vuelve a plano_electrico_<fecha y hora>.json y no deja una obra vacía', len(sv) == 4 and re.fullmatch(r'plano_electrico_\d{12}\.json', sv[3]['filename']) is not None and 'ob' not in e.S().get('cj', {}), ([x['filename'] for x in sv], e.S().get('cj')))
    pg.fill('#dlg input.arobra', 'Casa Pérez'); pg.wait_for_timeout(100); pg.press('#dlg input.arobra', 'Enter'); pg.wait_for_timeout(300)
    pg.click('#dlg .arseg button[data-t=a]'); pg.wait_for_timeout(200); pg.click('#dlg .arseg button[data-t=g]'); pg.wait_for_timeout(250)
    ok('al volver a «Guardar» el campo recuerda el proyecto', api("document.querySelector('#dlg input.arobra').value") == 'Casa Pérez', api("document.querySelector('#dlg input.arobra').value"))
    ok('y es el mismo «Obra» del cajetín (se escribe en un lado y sale en el otro)', e.S().get('cj', {}).get('ob') == 'Casa Pérez', e.S().get('cj'))
    r = R('#dlg .box'); ok('con el campo nuevo la ventana sigue cabiendo en la pantalla del celular', r['t'] >= 0 and r['b'] <= 844 and r['l'] >= 0 and r['r'] <= 390, r)
    e.shot('archivo_guardar_proyecto')
    pg.click('#dlg .bt:has-text("Copiar texto")'); pg.wait_for_timeout(500)
    shown = api("(()=>{const t=document.querySelector('#dlg textarea.sm');return !t.hidden&&t.value.indexOf('plano-electrico')>0})()")
    ok('«Copiar texto» copia (o muestra el texto para copiarlo a mano)', 'copiado' in msg() or shown, msg())

    # mandar: compartir e imprimir
    pg.click('#dlg .bt:has-text("Compartir")'); pg.wait_for_timeout(700)
    ok('«Compartir…» abre la ventana de compartir', title() == 'Compartir', title())
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(300)
    abrir()
    pg.click('#dlg .bt:has-text("Vista previa e imprimir")'); pg.wait_for_timeout(900)
    ok('«Vista previa e imprimir…» abre la vista previa', title() == 'Vista previa de impresión', title())
    pg.click('#dlg .vpa .bt:has-text("Cerrar")'); pg.wait_for_timeout(300)

    # ---------- Abrir ----------
    abrir(); tab('a')
    ok('la pestaña Abrir separa: abierto ahora, nuevo, guardados y archivo', secs() == ['Abierto ahora', 'Nuevo desde cero', 'Guardados en este navegador (0)', 'Desde un archivo (.json o .zip)'], secs())
    ok('lo abierto va en su tarjeta verde, sin botón «Abrir»', 'Abierto aquí' in pg.inner_text('#dlg .vi.este') and pg.locator('#dlg .vi.este button:text-is("Abrir")').count() == 0, pg.inner_text('#dlg .vi.este'))
    cards = api("[].map.call(document.querySelectorAll('#dlg .vlist .vi b'),b=>b.textContent)")
    ok('la versión está en la lista (una sola, reemplazada; queda con el último nombre escrito)', cards == ['Original'], cards)
    e.shot('archivo_abrir')
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(250)
    api("t=>window.__plano.load(t)", json.dumps(PLAN)); pg.wait_for_timeout(300)
    ok('cambié el plano (2 símbolos)', nsyms() == 2, nsyms())
    abrir()
    ok('la ventana se acuerda de la última pestaña', api("document.querySelector('#dlg .arseg button.on').dataset.t") == 'a')
    pg.click('#dlg .vlist .vi .bt:has-text("Abrir")'); pg.wait_for_timeout(500)
    ok('«Abrir» la versión devuelve el plano guardado y cierra la ventana', nsyms() == n_casa and not dlg_open() and 'Original' in toast(), (nsyms(), toast()))

    # borrar versión (dos toques) y respaldo automático
    abrir(); tab('a')
    ok('después de abrir, aparece el «Respaldo automático»', 'Respaldo automático' in secs(), secs())
    pg.click('#dlg .vi:has(b:text-is("Original")) .bt.red'); pg.wait_for_timeout(200)
    ok('borrar pide un segundo toque', 'otra vez' in pg.inner_text('#dlg .vi:has(b:text-is("Original")) .bt.red'))
    pg.click('#dlg .vi:has(b:text-is("Original")) .bt.red'); pg.wait_for_timeout(300)
    cards = api("[].map.call(document.querySelectorAll('#dlg .vlist .vi b'),b=>b.textContent)")
    ok('al segundo toque se borra la versión (queda solo el respaldo automático)', 'Original' not in cards and len(cards) == 1 and 'versión' in msg().lower(), (cards, msg()))

    # abrir un archivo
    with pg.expect_file_chooser() as fc:
        pg.click('#dlg label.filebtn')
    fc.value.set_files(BAD_FILE); pg.wait_for_timeout(500)
    ok('un archivo que no es un plano da un aviso y la ventana sigue abierta', dlg_open() and len(msg()) > 10 and nsyms() == n_casa, (msg(), nsyms()))
    with pg.expect_file_chooser() as fc:
        pg.click('#dlg label.filebtn')
    recarga(pg, lambda: fc.value.set_files(OK_FILE))
    ok('«Elegir archivo» abre el .json aparte (plano 2): el de antes no se pisa', nsyms() == 2 and not dlg_open() and 'Archivo abierto como plano 2' in toast() and len(json.loads(api("localStorage.getItem('plano-editor-v1')"))['syms']) == n_casa, (nsyms(), toast()))

    # pegar texto
    api("window.__plano.load(t)", json.dumps(PLAN)) if False else None
    abrir(); tab('a')
    pg.click('#dlg details.ardet summary'); pg.wait_for_timeout(150)
    pg.fill('#dlg details.ardet textarea', 'esto no es una copia'); pg.click('#dlg details.ardet .bt'); pg.wait_for_timeout(300)
    ok('un texto que no es una copia da un aviso', dlg_open() and len(msg()) > 10, msg())
    pg.fill('#dlg details.ardet textarea', ENV.replace('"s1"', '"z1"').replace('"s2"', '"z2"')); recarga(pg, lambda: pg.click('#dlg details.ardet .bt'))
    ok('pegando el texto de una copia se abre ese plano (aparte, plano 3)', not dlg_open() and 'Archivo abierto como plano 3' in toast() and nsyms() == 2, toast())

    # empezar de nuevo
    abrir(); tab('a')
    recarga(pg, lambda: pg.click('#dlg .bt:has-text("Con el ejemplo")'))
    ok('«Con el ejemplo» lo abre aparte, sin pedir confirmar (no pisa nada)', nsyms() == n_casa and not dlg_open() and 'ejemplo se abrió aparte' in toast(), (nsyms(), toast()))
    abrir(); tab('a')
    recarga(pg, lambda: pg.click('#dlg .bt:has-text("Plano en blanco")'))
    S = e.S()
    ok('«+ Plano en blanco» abre uno vacío aparte y lo dice', len(S['syms']) == 0 and len(S['walls']) == 0 and 'Plano nuevo en blanco' in toast(), (len(S['syms']), toast()))
    abrir(); tab('a')
    ok('y los otros planos salen en «Guardados en este navegador», con botón «Abrir»', 'Guardados en este navegador (4)' in secs() and pg.locator('#planosList .vi.pl button:text-is("Abrir")').count() == 4, secs())
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(250)
    pg.click('#bUndo') if False else None

    # ---------- con las barras de siempre sigue en el menú ----------
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(400)
    pg.click('#bMenu'); pg.wait_for_timeout(150)
    first = api("[].slice.call(document.querySelectorAll('#menu button'),0,2).map(b=>b.textContent).join(' | ')")
    ok('en el menú de siempre, «Guardar y abrir…» va arriba, junto al buscador', first == 'Buscar una función… | Guardar y abrir…', first)
    pg.click('#menu button:has-text("Guardar y abrir")'); pg.wait_for_timeout(400)
    ok('y abre la misma ventana', dlg_open() and title() == 'Guardar y abrir', title())
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
