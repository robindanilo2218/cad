import sys, json, os, io, zipfile; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

MOCK = """
(function(){window.__shares=[];
Object.defineProperty(navigator,'share',{configurable:true,writable:true,value:async function(o){window.__shares.push({url:o.url||null,title:o.title||null,files:(o.files||[]).map(f=>({name:f.name,type:f.type}))})}});
Object.defineProperty(navigator,'canShare',{configurable:true,writable:true,value:function(){return true}});})();
"""
os.makedirs('/tmp/ex', exist_ok=True)
U = servir()

def abre_dlg(pg, opcion=None):
    pg.evaluate("window.__plano.dockSet(false)"); pg.wait_for_timeout(300)
    pg.click('#bMenu'); pg.wait_for_timeout(120); pg.click('#menu button:has-text("Compartir")'); pg.wait_for_timeout(200)
    if opcion: pg.click('#dlg .cpo[data-o="%s"]' % opcion); pg.wait_for_timeout(700)

def nueva(p, extra=None, **kw):
    e = Ed(p, **kw)
    e.pg.add_init_script(MOCK)
    if extra: e.pg.add_init_script(extra)
    return e

def cuenta(e):
    S = e.S(); return (len(S['walls']), len(S['syms']), len(S.get('rooms', [])), len(S.get('hojas', [])))

with sync_playwright() as p:
    # ---------- el que manda: la casa de ejemplo ----------
    a = nueva(p, croquis=False, cal=True); a.ctx.grant_permissions(['clipboard-read', 'clipboard-write']); a.open(1200)
    pg = a.pg
    base = cuenta(a)
    abre_dlg(pg)
    opts = pg.eval_on_selector_all('#dlg .cpo', 'els=>els.map(x=>x.dataset.o)')
    ok('Compartir trae PDF, lista, enlace y copia', opts == ['pdf', 'lista', 'enlace', 'copia'], opts)
    pg.click('#dlg .cpo[data-o="enlace"]'); pg.wait_for_timeout(1500)
    link = pg.input_value('textarea.cpl')
    ok('arma el enlace del sitio con el plano adentro', link.startswith('https://plano.crgm.systems/#p=') and link.endswith('&fin=1'), link[:60])
    ok('cabe de sobra en un mensaje de WhatsApp', 500 < len(link) < 60000, len(link))
    print('  largo del enlace de la casa de ejemplo:', len(link))
    a.shot('enlace_compartir')
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    sh = pg.evaluate("window.__shares")
    ok('«Compartir» manda la dirección, sin archivos', len(sh) == 1 and sh[0]['url'] == link and sh[0]['files'] == [], sh and sh[0]['url'][:40])
    pg.click('#cpCopy'); pg.wait_for_timeout(300)
    ok('«Copiar enlace» lo deja en el portapapeles', pg.evaluate("navigator.clipboard.readText()") == link and 'Enlace copiado' in pg.inner_text('#cpMsg'), pg.inner_text('#cpMsg'))

    # «Copia del plano»: Guardar .zip
    pg.click('#dlg .cpo[data-o="copia"]'); pg.wait_for_timeout(300)
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    f = pg.evaluate("window.__shares[1].files[0]")
    ok('en Chrome la copia se comparte como .txt (ahí .json y .zip no se dejan)', f['name'].endswith('.txt') and f['type'] == 'text/plain', f)
    pg.evaluate("window.__saved.length=0")
    pg.click('#cpZip'); pg.wait_for_timeout(1200)
    sv = pg.evaluate("window.__saved")
    ok('«Guardar .zip» baja un .zip con la fecha en el nombre', len(sv) == 1 and sv[0]['filename'].endswith('.zip'), sv and sv[0]['filename'])
    zbytes = bytes(sv[0]['bytes'])
    z = zipfile.ZipFile(io.BytesIO(zbytes))
    ok('el .zip está bueno (lo abre cualquier programa)', z.testzip() is None and len(z.namelist()) == 1 and z.namelist()[0].endswith('.json'), z.namelist())
    env = json.loads(z.read(z.namelist()[0]))
    ok('adentro va el plano completo', env['tipo'] == 'plano-electrico' and len(env['plano']['walls']) == base[0])
    ok('y va comprimido de verdad', len(zbytes) < z.infolist()[0].file_size / 3, (len(zbytes), z.infolist()[0].file_size))
    print('  .zip: %d KB (el .json: %d KB)' % (len(zbytes) // 1024, z.infolist()[0].file_size // 1024))
    open('/tmp/ex/enl_app.zip', 'wb').write(zbytes)
    pg.click('#dlg .acts button:has-text("Cerrar")')
    ok('sin errores de consola (quien manda)', not a.errs, a.errs[:3]); a.close()

    # ---------- el que recibe, primera vez: toca el enlace ----------
    local = U + link[link.index('#'):]
    b = nueva(p, croquis=False, cal=True, tour=True)
    b.pg.goto(local); b.pg.wait_for_timeout(2500)
    ok('al tocar el enlace se abre ese plano', cuenta(b) == base, (cuenta(b), base))
    ok('y la dirección queda limpia (recargar no lo abre dos veces)', b.pg.evaluate("location.hash") == '', b.pg.evaluate("location.hash")[:20])
    ok('sin «Primeros pasos» encima del plano que vino a ver', b.pg.evaluate("document.getElementById('dlg').hidden"), b.pg.evaluate("(document.querySelector('#dlg h3')||{}).textContent"))
    b.pg.reload(); b.pg.wait_for_timeout(1500)
    ok('después de recargar sigue ahí', cuenta(b) == base, cuenta(b))
    b.shot('enlace_abierto')
    ok('sin errores de consola (quien recibe)', not b.errs, b.errs[:3]); b.close()

    # ---------- el que recibe y ya tenía su plano ----------
    PROPIO = {"v": 1, "seq": 50, "ppm": 78.74, "nodes": {}, "walls": [], "wins": [], "syms": [{'id': 's1', 't': 'luz', 'x': 300, 'y': 300, 'on': 1, 'tg': [14, -13, 'start']}], "txts": [], "dims": [], "cj": {"ob": "Lo mio", "vc": 1}}
    c = nueva(p, croquis=False, cal=True); c.open(900)
    c.pg.evaluate("(s)=>window.__plano.cambiar(s)", PROPIO); c.pg.wait_for_timeout(500)
    c.pg.goto(local); c.pg.wait_for_timeout(3500)
    ok('con un plano propio abierto, el del enlace se abre aparte', cuenta(c) == base and c.pg.evaluate("window.__plano.slot().n") == 2, (cuenta(c), c.pg.evaluate("window.__plano.slot().n")))
    mio = c.pg.evaluate("JSON.parse(localStorage.getItem('plano-editor-v1'))")
    ok('y el propio queda guardado', mio and mio.get('cj', {}).get('ob') == 'Lo mio', mio and mio.get('cj'))
    c.pg.goto(local); c.pg.wait_for_timeout(3000)
    llaves = c.pg.evaluate("Object.keys(localStorage).filter(k=>/^plano-editor-v1(-p\\d)?$/.test(k))")
    ok('tocar el mismo enlace otra vez no hace otra copia', len(llaves) == 2 and c.pg.evaluate("window.__plano.slot().n") == 2, llaves)
    ok('sin errores de consola (segundo plano)', not c.errs, c.errs[:3]); c.close()

    # ---------- pegar el enlace en «Abrir» ----------
    d = nueva(p, croquis=False, cal=True); d.open(900); pg = d.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(400)
    pg.evaluate("window.__plano.dockSet(false)"); pg.wait_for_timeout(300)
    def pegar(txt):
        pg.click('#bMenu'); pg.click('#menu button:has-text("Guardar y abrir")'); pg.wait_for_timeout(200)
        pg.click('#dlg .arseg button:nth-child(2)')
        pg.wait_for_timeout(300)
        pg.click('#dlg details.ardet summary'); pg.wait_for_timeout(150)
        pg.fill('#dlg details.ardet textarea', txt); pg.click('#dlg details.ardet button:has-text("Abrir copia")'); pg.wait_for_timeout(1800)
    pegar(link[:len(link) // 2])
    m = pg.evaluate("(document.getElementById('arMsg')||{}).textContent||''")
    ok('un enlace cortado no abre basura: avisa', 'incompleto' in m, m)
    pg.click('#dlg .acts button:has-text("Cerrar")'); pg.wait_for_timeout(200)
    pegar('Mira la casa: ' + link + ' cuando puedas')
    ok('pegando el mensaje completo de WhatsApp también abre', cuenta(d) == base, (cuenta(d), base))
    ok('sin errores de consola (pegar)', not d.errs, d.errs[:3]); d.close()

    # ---------- abrir el .zip (el de la app y uno hecho con otro programa) ----------
    z2 = zipfile.ZipFile('/tmp/ex/enl_otro.zip', 'w', zipfile.ZIP_DEFLATED)
    z2.writestr('__MACOSX/._casa.json', 'basura'); z2.writestr('Casa nueva/', ''); z2.writestr('Casa nueva/casa.json', json.dumps(env)); z2.close()
    open('/tmp/ex/enl_roto.zip', 'wb').write(zbytes[:len(zbytes) // 2])
    import shutil; shutil.copy('/tmp/ex/enl_app.zip', '/tmp/ex/enl_ext.cadx')
    for nombre, ruta in (('el .zip de la app', '/tmp/ex/enl_app.zip'), ('un .zip con carpeta hecho en otro programa', '/tmp/ex/enl_otro.zip'), ('el mismo renombrado a .cadx', '/tmp/ex/enl_ext.cadx'), ('un .zip cortado', '/tmp/ex/enl_roto.zip')):
        g = nueva(p, croquis=False, cal=True); g.open(900); pg = g.pg
        pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(400)
        pg.evaluate("window.__plano.buscar('Abrir un plano de un archivo')"); pg.wait_for_timeout(300)
        with pg.expect_file_chooser() as fc: pg.get_by_text('Abrir un plano de un archivo', exact=False).first.click()
        fc.value.set_files(ruta); pg.wait_for_timeout(2000)
        if 'cortado' in nombre:
            t = pg.evaluate("document.getElementById('toast').textContent")
            ok(nombre + ': lo dice y no toca nada', 'incompleto' in t and cuenta(g)[0] == 0, t)
        else:
            ok('se abre ' + nombre, cuenta(g) == base, (cuenta(g), base))
        ok('sin errores de consola (' + nombre + ')', not g.errs, g.errs[:3]); g.close()

print('FALLOS:', len(fails))
