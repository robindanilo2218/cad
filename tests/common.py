import json
from playwright.sync_api import sync_playwright
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'index.html')
# Chrome: la variable CHROME, o /usr/bin/google-chrome si existe; si no, el Chromium de Playwright
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
os.makedirs(os.path.join(ROOT, 'shots'), exist_ok=True)

STUB = """
(function(){
  window.__dbdocs = window.__dbdocs || {};
  window.__saved = [];
  window.__dbWrites = 0;
  window.claude = { use: async function(name){
    if(name==='db'){
      var mk=function(path){ return {
        get: async function(){ var v=window.__dbdocs[path]; return {exists: v!==undefined, data: function(){return v}, metadata:{fromCache:false}} },
        set: async function(o){ window.__dbWrites++; window.__dbdocs[path]=JSON.parse(JSON.stringify(o)); },
        update: async function(o){ window.__dbdocs[path]=Object.assign(window.__dbdocs[path]||{},o) },
        delete: async function(){ if(window.__dbFailDelete) throw new Error('no'); delete window.__dbdocs[path] },
        onSnapshot: function(next){ var v=window.__dbdocs[path]; setTimeout(function(){ next({exists: v!==undefined, data: function(){return v}, metadata:{fromCache:false,hasPendingWrites:false}}) }, 30); return function(){} }
      }};
      return { doc: mk, collection: function(path){ return {
        get: async function(){
          var docs=[];
          Object.keys(window.__dbdocs).forEach(function(k){
            if(k.indexOf(path+'/')===0 && k.slice(path.length+1).indexOf('/')<0){
              var v=window.__dbdocs[k]; docs.push({id:k.slice(path.length+1), exists:true, data:function(){return v}});
            }
          });
          return {docs:docs, metadata:{fromCache:false}};
        }
      }}};
    }
    if(name==='downloads') return { save: async function(o){
        var buf = o.data instanceof Blob ? Array.from(new Uint8Array(await o.data.arrayBuffer())) : o.data;
        window.__saved.push({filename:o.filename, bytes: buf});
        return {ok:true};
    }};
    return null;
  }};
})();
"""

# la app arranca con la casa de ejemplo; las pruebas que cuentan con el croquis de siempre lo piden con esta bandera
CROQUIS_JS = 'window.__planoDefault="croquis";try{if(localStorage.getItem("plano-editor-v1-simfijo")===null)localStorage.setItem("plano-editor-v1-simfijo","0");if(localStorage.getItem("plano-editor-v1-senala")===null)localStorage.setItem("plano-editor-v1-senala","0");if(localStorage.getItem("plano-editor-v1-ssdef")===null)localStorage.setItem("plano-editor-v1-ssdef","1");var pk="plano-editor-v1-pantalla",po=JSON.parse(localStorage.getItem(pk)||"{}");if(po.dock==null){po.dock=0;localStorage.setItem(pk,JSON.stringify(po))}}catch(e){}'

# las pruebas de antes cuentan con 75 px por metro (y el ejemplo a 110): sin pasar a las escalas del escalímetro (cal=True lo deja como sale)
VIEJA_JS = 'window.__escVieja=1'

FULL_JS = 'try{if(localStorage.getItem("plano-editor-v1-pantalla")===null)localStorage.setItem("plano-editor-v1-pantalla",JSON.stringify({dock:0}))}catch(e){}'

# las pruebas de siempre miran solo los precios escritos a mano: «Precios de tienda» apagado (tienda=True lo deja como sale)
PRECIOS_JS = 'try{if(localStorage.getItem("plano-editor-v1-precios")===null)localStorage.setItem("plano-editor-v1-precios",JSON.stringify({mon:"Q",lug:"",pdf:0,it:{},cat:0}))}catch(e){}'

# las pruebas no son la primera visita: sin «Primeros pasos» (tour=True los deja salir)
TOUR_JS = 'try{localStorage.setItem("plano-elec-tour","1")}catch(e){}'

def servir():
    """La app por http. Con file:// el Chromium de las pruebas a veces pierde lo guardado al recargar (y cambiar de plano recarga)"""
    global URL
    import socket, subprocess, time, sys, atexit
    sk = socket.socket(); sk.bind(('127.0.0.1', 0)); port = sk.getsockname()[1]; sk.close()
    srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    atexit.register(srv.terminate)
    for _ in range(50):
        try: socket.create_connection(('127.0.0.1', port), 0.2).close(); break
        except OSError: time.sleep(0.1)
    URL = 'http://127.0.0.1:%d/index.html' % port
    return URL

def recarga(pg, accion, ms=10000):
    """hace «accion», que cambia de plano (la página se recarga), y espera a que arranque de nuevo"""
    pg.evaluate("window.__viejo=1")
    accion()
    pg.wait_for_function("window.__booted===true && !window.__viejo", timeout=ms)
    pg.wait_for_timeout(900)

class Ed:
    def __init__(self, p, mobile=True, stub=True, storage=None, w=390, h=844, croquis=True, full=True, tour=False, tienda=False, cal=False, muestra=False):
        self.b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        kw = dict(viewport={'width':w,'height':h}, device_scale_factor=2)
        if mobile: kw.update(has_touch=True, is_mobile=True)
        self.ctx = self.b.new_context(**kw)
        if w > 600 and full: self.ctx.add_init_script(FULL_JS)      # el ordenador ahora sale con la barra mínima: las pruebas de las barras de siempre piden «Completa» (full=False la deja como sale de fábrica)
        if not tour: self.ctx.add_init_script(TOUR_JS)
        if not tienda: self.ctx.add_init_script(PRECIOS_JS)
        if not cal: self.ctx.add_init_script(VIEJA_JS)
        if croquis: self.ctx.add_init_script(CROQUIS_JS)      # en todo el contexto: también para las páginas que la prueba abra aparte
        elif not muestra: self.ctx.add_init_script('window.__planoDefault=' + json.dumps(open(os.path.join(ROOT, 'tests', 'datos', 'ejemplo_tres_pisos.json'), encoding='utf-8').read()))   # las pruebas de siempre miran el ejemplo de antes (muestra=True: el de ahora)
        self.pg = self.ctx.new_page()
        self.errs = []
        self.pg.on('console', lambda m: self.errs.append((m.type, m.text)) if m.type in ('error',) else None)
        self.pg.on('pageerror', lambda e: self.errs.append(('pageerror', str(e))))
        if stub: self.pg.add_init_script(STUB)
    def open(self, wait=700):
        self.pg.goto(URL); self.pg.wait_for_timeout(wait); return self
    def st(self): return self.pg.evaluate("window.__plano.get()")
    def S(self): return self.pg.evaluate("JSON.parse(window.__plano.state())")
    def c(self, x, y):
        return self.pg.evaluate("""([x,y])=>{const v=window.__plano.get().view;const r=document.getElementById('stage').getBoundingClientRect();return [r.left+r.width/2+(x-v.cx)*v.k, r.top+r.height/2+(y-v.cy)*v.k]}""", [x,y])
    def tap(self, x, y):
        cx, cy = self.c(x, y); self.pg.mouse.click(cx, cy); self.pg.wait_for_timeout(60)
    def drag(self, x0, y0, x1, y1, steps=8):
        a = self.c(x0,y0); b = self.c(x1,y1)
        self.pg.mouse.move(*a); self.pg.mouse.down()
        for i in range(1, steps+1):
            self.pg.mouse.move(a[0]+(b[0]-a[0])*i/steps, a[1]+(b[1]-a[1])*i/steps)
        self.pg.mouse.up(); self.pg.wait_for_timeout(80)
    def tool(self, k):
        self.pg.click('#tools [data-tool="%s"]' % k); self.pg.wait_for_timeout(40)
    def shot(self, name): self.pg.screenshot(path='shots/%s.png' % name)
    def close(self): self.b.close()
