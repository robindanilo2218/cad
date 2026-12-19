import sys, os, json, time, shutil, threading, tempfile, subprocess, http.server, socketserver
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from PIL import Image

fails = []
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name + (' ' + str(extra)[:400] if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# ---------- 1) archivos ----------
subprocess.run([sys.executable, os.path.join(ROOT, 'build.py')], check=True, capture_output=True)
subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), '--artifact'], check=True, capture_output=True)
site = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
art = open(os.path.join(ROOT, 'out', 'artifact.html'), encoding='utf-8').read()
man = json.load(open(os.path.join(ROOT, 'manifest.webmanifest'), encoding='utf-8'))
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()

chk('manifest: name, short_name, start_url, standalone',
    man.get('name') and man.get('short_name') and man.get('start_url') == './' and man.get('display') == 'standalone', man)
chk('manifest: colors', man.get('theme_color', '').startswith('#') and man.get('background_color', '').startswith('#'))
sizes = {}
for ic in man['icons']:
    f = os.path.join(ROOT, ic['src'])
    ok_file = os.path.exists(f)
    w, h = Image.open(f).size if ok_file else (0, 0)
    sizes[(ic['sizes'], ic.get('purpose'))] = (w, h)
    chk('icon %s exists and is %s' % (ic['src'], ic['sizes']), ok_file and '%dx%d' % (w, h) == ic['sizes'], (w, h))
chk('manifest has 192 and 512 "any" icons + a maskable one',
    ('192x192', 'any') in sizes and ('512x512', 'any') in sizes and ('512x512', 'maskable') in sizes, list(sizes))
at = Image.open(os.path.join(ROOT, 'icons/apple-touch-icon.png'))
chk('apple-touch-icon is 180x180 and opaque (no alpha)', at.size == (180, 180) and at.mode == 'RGB', (at.size, at.mode))
for tag in ('rel="manifest"', 'rel="apple-touch-icon"', 'name="theme-color"', 'rel="icon"', 'serviceWorker'):
    chk('site build has ' + tag, tag in site)
for tag in ('rel="manifest"', 'rel="apple-touch-icon"', 'serviceWorker', 'sw.js'):
    chk('Claude/artifact build does NOT have ' + tag, tag not in art)
chk('sw.js has a version and no leftover markers', '@@' not in sw and 'var VERSION = "' in sw and len(sw.split('var VERSION = "')[1].split('"')[0]) == 10)
# la página no carga nada de afuera: solo el espacio de nombres del SVG y el enlace de «WhatsApp» del cuadro Compartir
# (un enlace común, que el navegador abre solo cuando la persona lo toca)
chk('no http(s) addresses in the site page except the SVG namespace and the WhatsApp share link',
    [u for u in __import__('re').findall(r'https?://[^"\' )<]+', site) if u not in ('http://www.w3.org/2000/svg', 'https://wa.me/?text=')] == [])

# ---------- 2) un servidor de prueba (como GitHub Pages: copia del navegador por 10 minutos) ----------
tmp = tempfile.mkdtemp(prefix='plano_site_')
for f in ('index.html', 'sw.js', 'manifest.webmanifest'):
    shutil.copy(os.path.join(ROOT, f), tmp)
shutil.copytree(os.path.join(ROOT, 'icons'), os.path.join(tmp, 'icons'))
STATE = {'delay': 0.0, 'hits': 0}

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=tmp, **k)
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):
            STATE['hits'] += 1
            if STATE['delay']: time.sleep(STATE['delay'])
        super().do_GET()
    def log_message(self, *a): pass

class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
srv = S(('127.0.0.1', 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/' % srv.server_address[1]

def read(f): return open(os.path.join(tmp, f), encoding='utf-8').read()
def write(f, s): open(os.path.join(tmp, f), 'w', encoding='utf-8').write(s)

with sync_playwright() as p:
    kw = {'args': ['--no-sandbox']}
    if CHROME: kw['executable_path'] = CHROME
    b = p.chromium.launch(**kw)
    ctx = b.new_context(viewport={'width': 390, 'height': 740}, has_touch=True, is_mobile=True)
    # barra de siempre (el menú ⋯ a la vista): esta prueba abre el menú «Instalar en este aparato»
    ctx.add_init_script('try{var pk="plano-editor-v1-pantalla",po=JSON.parse(localStorage.getItem(pk)||"{}");if(po.dock==null){po.dock=0;localStorage.setItem(pk,JSON.stringify(po))}}catch(e){}')
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(1500)

    # ---------- 3) service worker y caché ----------
    pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_timeout(500)
    ctl = False
    for _ in range(30):
        ctl = pg.evaluate("!!navigator.serviceWorker.controller")
        if ctl: break
        pg.wait_for_timeout(200)
    chk('service worker registered and controlling the page', ctl)
    keys = pg.evaluate("caches.keys()")
    chk('one cache named plano-<version>', len(keys) == 1 and keys[0].startswith('plano-'), keys)
    urls = pg.evaluate("caches.open(%s).then(c=>c.keys()).then(r=>r.map(x=>new URL(x.url).pathname))" % json.dumps(keys[0] if keys else 'x'))
    need = ['/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png']
    chk('cache holds the page, manifest and icons', all(n in urls for n in need), urls)

    # ---------- 4) ¿Chrome lo ve instalable? ----------
    cdp = ctx.new_cdp_session(pg)
    try:
        r = cdp.send('Page.getInstallabilityErrors')
        errs_inst = [x['errorId'] for x in r.get('installabilityErrors', []) if x['errorId'] != 'in-incognito']
        chk('Chrome installability: no errors (besides the test profile being incognito)', errs_inst == [], r)
    except Exception as ex:
        chk('Chrome installability check could run', False, ex)
    try:
        m = cdp.send('Page.getAppManifest')
        chk('Chrome reads the manifest without errors', not m.get('errors') and m.get('url', '').endswith('manifest.webmanifest'), m.get('errors'))
    except Exception as ex:
        chk('Chrome manifest read could run', False, ex)

    # perfil normal (no incógnito): ahí Chrome debe decir «instalable» sin ningún reparo
    prof = tempfile.mkdtemp(prefix='plano_prof_')
    pc = p.chromium.launch_persistent_context(prof, headless=True, viewport={'width': 390, 'height': 740},
                                              has_touch=True, is_mobile=True, **kw)
    pp = pc.new_page(); pp.goto(BASE); pp.wait_for_timeout(1500)
    try:
        r2 = pc.new_cdp_session(pp).send('Page.getInstallabilityErrors')
        chk('Chrome (normal profile) says installable: zero installability errors', r2.get('installabilityErrors') == [], r2)
    except Exception as ex:
        chk('Chrome installability check (normal profile) could run', False, ex)
    pc.close(); shutil.rmtree(prof, ignore_errors=True)

    # ---------- 5) botón «Instalar en este aparato» ----------
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    chk('menu has «Instalar en este aparato»', pg.locator('#menu button:has-text("Instalar en este aparato")').count() == 1)
    pg.click('#menu button:has-text("Instalar en este aparato")'); pg.wait_for_timeout(150)
    dlg = pg.inner_text('#dlg')
    chk('no browser prompt yet → a how-to dialog opens', 'Instalar en este aparato' in dlg and 'menú del navegador' in dlg, dlg[:200])
    pg.click('#dlg .bt:has-text("Entendido")'); pg.wait_for_timeout(100)
    # si el navegador ofrece instalar (beforeinstallprompt), el botón lo usa
    pg.evaluate("""()=>{const ev=new Event('beforeinstallprompt',{cancelable:true});ev.prompt=()=>{window.__prompted=(window.__prompted||0)+1;return Promise.resolve()};window.dispatchEvent(ev)}""")
    pg.click('#bMenu'); pg.click('#menu button:has-text("Instalar en este aparato")'); pg.wait_for_timeout(150)
    chk('with beforeinstallprompt: the button shows the browser prompt (no dialog)',
        pg.evaluate("window.__prompted")==1 and pg.locator('#dlg .box').count()==0 or pg.evaluate("document.getElementById('dlg').hidden"), pg.evaluate("window.__prompted"))

    # ---------- 6) sin internet ----------
    ctx.set_offline(True)
    pg.reload(); pg.wait_for_timeout(1500)
    st = pg.evaluate("({b:window.__booted===true,n:document.querySelectorAll('#stage svg *').length,a:document.querySelectorAll('[role=alert]').length})")
    chk('offline: the page opens and draws the plan', st['b'] and st['n'] > 50 and st['a'] == 0, st)
    pg2 = ctx.new_page(); pg2.goto(BASE); pg2.wait_for_timeout(1200)
    chk('offline: a brand new tab also opens', pg2.evaluate("window.__booted===true"))
    ic = pg2.evaluate("fetch('icons/icon-192.png').then(r=>r.ok)")
    chk('offline: icons are served from the cache', ic is True, ic)
    pg2.close()
    ctx.set_offline(False)

    # ---------- 7) con internet siempre llega la versión nueva ----------
    write('index.html', read('index.html').replace('</body>', '<!--marca-v2--></body>'))
    pg.reload(); pg.wait_for_timeout(1500)
    chk('online: reload gets the NEW page (network first, not a stale copy)', pg.evaluate("document.documentElement.outerHTML.includes('marca-v2')"))
    pg.wait_for_timeout(800)
    ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1200)
    chk('offline right after: the new page was saved', pg.evaluate("document.documentElement.outerHTML.includes('marca-v2')"))
    ctx.set_offline(False)

    # ---------- 8) señal muy mala: a los 4 s abre la copia y se actualiza por detrás ----------
    write('index.html', read('index.html').replace('marca-v2', 'marca-v3'))
    STATE['delay'] = 7.0
    t0 = time.time(); pg.reload(wait_until='domcontentloaded'); dt = time.time() - t0
    pg.wait_for_timeout(500)
    chk('slow network: opened in ~4 s from the saved copy (%.1f s)' % dt, 3.0 <= dt <= 6.5, dt)
    chk('slow network: the page shown is the saved one (v2)', pg.evaluate("document.documentElement.outerHTML.includes('marca-v2')"))
    pg.wait_for_timeout(5000)    # la red termina de contestar y se guarda la copia nueva
    STATE['delay'] = 0
    pg.reload(); pg.wait_for_timeout(1500)
    chk('after the slow answer arrives, the next open shows v3', pg.evaluate("document.documentElement.outerHTML.includes('marca-v3')"))

    # ---------- 9) service worker nuevo: se instala y borra la caché vieja ----------
    old_keys = pg.evaluate("caches.keys()")
    write('sw.js', read('sw.js').replace('var VERSION = "', 'var VERSION = "zz'))
    pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")
    new_keys = old_keys
    for _ in range(30):
        pg.wait_for_timeout(300)
        new_keys = pg.evaluate("caches.keys()")
        if new_keys != old_keys and len(new_keys) == 1: break
    chk('new service worker version replaces the old cache', len(new_keys) == 1 and new_keys != old_keys and 'zz' in new_keys[0], (old_keys, new_keys))
    chk('no page errors during all that', not errs, errs[:3])
    ctx.close()

    # ---------- 10) variantes ----------
    # dentro de Claude (existe window.claude): sin botón de instalar
    e = Ed(p, mobile=True, stub=True, w=390, h=740).open(900)
    e.pg.click('#bMenu'); e.pg.wait_for_timeout(100)
    chk('inside Claude: no «Instalar» item', e.pg.locator('#menu button:has-text("Instalar")').count() == 0)
    e.close()
    # ya instalada (modo app): sin botón
    e = Ed(p, mobile=True, stub=False, w=390, h=740)
    e.pg.add_init_script("var _mm=window.matchMedia.bind(window);window.matchMedia=function(q){var r=_mm(q);return /display-mode:\\s*standalone/.test(q)?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:r}")
    e.open(900)
    e.pg.click('#bMenu'); e.pg.wait_for_timeout(100)
    chk('already installed (standalone): no «Instalar» item', e.pg.locator('#menu button:has-text("Instalar")').count() == 0)
    e.close()
    # iPhone: explica Compartir → Añadir a pantalla de inicio
    b2 = p.chromium.launch(**kw)
    c2 = b2.new_context(viewport={'width': 390, 'height': 740}, has_touch=True, is_mobile=True,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')
    c2.add_init_script('try{var pk="plano-editor-v1-pantalla",po=JSON.parse(localStorage.getItem(pk)||"{}");if(po.dock==null){po.dock=0;localStorage.setItem(pk,JSON.stringify(po))}}catch(e){}')
    p2 = c2.new_page(); errs_file = []
    p2.on('pageerror', lambda e: errs_file.append(str(e)))
    p2.on('console', lambda m: errs_file.append(m.text) if m.type == 'error' else None)
    p2.goto('file://' + os.path.join(ROOT, 'index.html')); p2.wait_for_timeout(900)
    p2.click('#bMenu'); p2.click('#menu button:has-text("Instalar en este aparato")'); p2.wait_for_timeout(150)
    t = p2.inner_text('#dlg')
    chk('iPhone: the dialog explains Compartir → Añadir a pantalla de inicio', 'Compartir' in t and 'Añadir a pantalla de inicio' in t, t[:200])
    chk('iPhone: the dialog warns that the installed app saves apart from Safari', 'aparte de Safari' in t and 'Copia del plano' in t, t[:400])
    p2.screenshot(path=os.path.join(ROOT, 'shots', 'pwa_ios_dialog.png'))
    regs = p2.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length,e=>'blocked')")
    chk('opened as a loose file: no service worker registered', regs in (0, 'blocked'), regs)
    chk('opened as a loose file: no page errors (the guard keeps register() from running)', not errs_file, errs_file[:3])
    b2.close()
    b.close()

srv.shutdown(); shutil.rmtree(tmp, ignore_errors=True)
print('\nFALLAS:', fails if fails else 'ninguna')
sys.exit(1 if fails else 0)
