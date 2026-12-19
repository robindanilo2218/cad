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
    ok('arriba, el último botón es «Guardar y abrir» (ya no el menú largo ⋯)', ids == 'dtU,dtR,dtH,dtL,dtA' and 'Guardar y abrir' in lab and api("!document.getElementById('dtM')"), (ids, lab))
    ok('y no hay forma de abrir el menú largo en la barra mínima (el botón ⋯ de siempre está escondido)', api("document.getElementById('bMenu').offsetParent===null"), R('#bMenu'))
    labs = api("(()=>{window.__plano.dockLevel(2,'eng');return [].map.call(document.querySelectorAll('#dockStrip .db'),b=>b.textContent.trim())})()")
    ok('el engranaje no repite lo de «Guardar y abrir»', not any(w in l for l in labs for w in ['Compartir', 'PDF', 'Versiones']), labs)
    api("window.__plano.dockLevel(0)")

    # ---------- la ventana ----------
    abrir()
    ok('abre una sola ventana «Guardar y abrir»', dlg_open() and title() == 'Guardar y abrir', title())
    tabs = api("[].map.call(document.querySelectorAll('#dlg .arseg button'),b=>b.textContent+':'+b.getAttribute('aria-selected')).join()")
    ok('con dos pestañas: Guardar (la primera, elegida) y Abrir', tabs == 'Guardar:true,Abrir:false', tabs)
    ok('Guardar trae versión con nombre, archivo .json y PDF/imprimir/mandar', secs() == ['Una versión con nombre', 'Un archivo (.json)', 'PDF, imprimir y mandar'], secs())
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
    ok('«Guardar archivo» baja el .json del plano', len(sv) == 1 and sv[0]['filename'].startswith('Plano electrico ') and sv[0]['filename'].endswith('.json') and env.get('tipo') == 'plano-electrico' and len(env['plano']['syms']) == n_casa, [x['filename'] for x in sv])
    ok('y avisa que la copia quedó guardada', 'Copia guardada' in msg(), msg())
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
    ok('la pestaña Abrir trae archivo, versiones y empezar de nuevo', secs() == ['Un archivo (.json)', 'Versiones guardadas', 'Empezar de nuevo'], secs())
    cards = api("[].map.call(document.querySelectorAll('#dlg .vi b'),b=>b.textContent)")
    ok('la versión está en la lista (una sola, reemplazada; queda con el último nombre escrito)', cards == ['Original'], cards)
    e.shot('archivo_abrir')
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(250)
    api("t=>window.__plano.load(t)", json.dumps(PLAN)); pg.wait_for_timeout(300)
    ok('cambié el plano (2 símbolos)', nsyms() == 2, nsyms())
    abrir()
    ok('la ventana se acuerda de la última pestaña', api("document.querySelector('#dlg .arseg button.on').dataset.t") == 'a')
    pg.click('#dlg .vi .bt:has-text("Abrir")'); pg.wait_for_timeout(500)
    ok('«Abrir» la versión devuelve el plano guardado y cierra la ventana', nsyms() == n_casa and not dlg_open() and 'Original' in toast(), (nsyms(), toast()))

    # borrar versión (dos toques) y respaldo automático
    abrir(); tab('a')
    ok('después de abrir, aparece el «Respaldo automático»', 'Respaldo automático' in secs(), secs())
    pg.click('#dlg .vi:has(b:text-is("Original")) .bt.red'); pg.wait_for_timeout(200)
    ok('borrar pide un segundo toque', 'otra vez' in pg.inner_text('#dlg .vi:has(b:text-is("Original")) .bt.red'))
    pg.click('#dlg .vi:has(b:text-is("Original")) .bt.red'); pg.wait_for_timeout(300)
    cards = api("[].map.call(document.querySelectorAll('#dlg .vi b'),b=>b.textContent)")
    ok('al segundo toque se borra la versión (queda solo el respaldo automático)', 'Original' not in cards and len(cards) == 1 and 'versión' in msg().lower(), (cards, msg()))

    # abrir un archivo
    with pg.expect_file_chooser() as fc:
        pg.click('#dlg label.filebtn')
    fc.value.set_files(BAD_FILE); pg.wait_for_timeout(500)
    ok('un archivo que no es un plano da un aviso y la ventana sigue abierta', dlg_open() and len(msg()) > 10 and nsyms() == n_casa, (msg(), nsyms()))
    with pg.expect_file_chooser() as fc:
        pg.click('#dlg label.filebtn')
    fc.value.set_files(OK_FILE); pg.wait_for_timeout(700)
    ok('«Elegir archivo» abre el plano del .json y cierra la ventana', nsyms() == 2 and not dlg_open() and 'Plano abierto' in toast(), (nsyms(), toast()))

    # pegar texto
    api("window.__plano.load(t)", json.dumps(PLAN)) if False else None
    abrir(); tab('a')
    pg.click('#dlg details.ardet summary'); pg.wait_for_timeout(150)
    pg.fill('#dlg details.ardet textarea', 'esto no es una copia'); pg.click('#dlg details.ardet .bt'); pg.wait_for_timeout(300)
    ok('un texto que no es una copia da un aviso', dlg_open() and len(msg()) > 10, msg())
    pg.fill('#dlg details.ardet textarea', ENV.replace('"s1"', '"z1"').replace('"s2"', '"z2"')); pg.click('#dlg details.ardet .bt'); pg.wait_for_timeout(500)
    ok('pegando el texto de una copia se abre ese plano', not dlg_open() and 'Plano abierto' in toast(), toast())

    # empezar de nuevo
    abrir(); tab('a')
    pg.click('#dlg .bt:has-text("Plano de ejemplo")'); pg.wait_for_timeout(200)
    ok('«Plano de ejemplo» pide un segundo toque antes de reemplazar', dlg_open() and 'confirmar' in pg.inner_text('#dlg .acts.l .bt >> nth=-1') and nsyms() == 2, nsyms())
    pg.click('#dlg .bt:has-text("confirmar")'); pg.wait_for_timeout(500)
    ok('al confirmar vuelve el plano de ejemplo', nsyms() == n_casa and not dlg_open() and 'ejemplo' in toast(), (nsyms(), toast()))
    abrir(); tab('a')
    pg.click('#dlg .bt:has-text("Plano en blanco")'); pg.wait_for_timeout(200)
    pg.click('#dlg .bt:has-text("confirmar")'); pg.wait_for_timeout(500)
    S = e.S()
    ok('«Plano en blanco» deja el plano vacío y dice dónde empezar en la barra mínima', len(S['syms']) == 0 and len(S['walls']) == 0 and 'Obra civil' in toast(), (len(S['syms']), toast()))
    pg.click('#bUndo') if False else None

    # ---------- con las barras de siempre sigue en el menú ----------
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(400)
    pg.click('#bMenu'); pg.wait_for_timeout(150)
    first = api("(document.querySelector('#menu button')||{}).textContent")
    ok('en el menú de siempre, «Guardar y abrir…» es lo primero', first == 'Guardar y abrir…', first)
    pg.click('#menu button:has-text("Guardar y abrir")'); pg.wait_for_timeout(400)
    ok('y abre la misma ventana', dlg_open() and title() == 'Guardar y abrir', title())
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
