import sys, json, subprocess, os; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))

# menú de compartir del teléfono, de mentira: anota lo que recibe
MOCK = """
(function(){
  window.__shares=[]; window.__shareMode='ok'; window.__canFiles=true; window.__rejectJson=false;
  Object.defineProperty(navigator,'share',{configurable:true,writable:true,value:async function(o){
    var rec={title:o.title||null,text:o.text==null?null:o.text,files:[],act:!!(navigator.userActivation&&navigator.userActivation.isActive)};
    if(o.files)for(var i=0;i<o.files.length;i++){
      var f=o.files[i],ab=await f.arrayBuffer(),r={name:f.name,type:f.type,size:f.size,head:Array.from(new Uint8Array(ab.slice(0,5)))};
      if(f.size<400000)r.text=await f.text();
      rec.files.push(r);
    }
    window.__shares.push(rec);
    if(window.__shareMode==='abort')throw new DOMException('cerrado','AbortError');
    if(window.__shareMode==='denied')throw new DOMException('no','NotAllowedError');
  }});
  Object.defineProperty(navigator,'canShare',{configurable:true,writable:true,value:function(o){
    if(o&&o.files){
      if(!window.__canFiles)return false;
      if(window.__rejectJson&&o.files.some(function(f){return /json/.test(f.type)}))return false;
    }
    return true;
  }});
})();
"""

def abre(pg):
    pg.click('#bMenu'); pg.wait_for_timeout(120)
    pg.click('#menu button:has-text("Compartir")'); pg.wait_for_timeout(150)

def cierra(pg):
    pg.click('#dlg .acts button:has-text("Cerrar")'); pg.wait_for_timeout(100)

def listo(pg, seg=70):
    for i in range(seg*2):
        if pg.query_selector('#cpSt') and 'Listo para mandar' in pg.inner_text('#cpSt'): return True
        pg.wait_for_timeout(500)
    return False

def opcion(pg, o):
    pg.click('#dlg .cpo[data-o="%s"]' % o); pg.wait_for_timeout(150)

with sync_playwright() as p:
    e = Ed(p, mobile=True)
    e.pg.add_init_script(MOCK)
    e.ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    e.open(900)
    pg = e.pg
    api = lambda js: pg.evaluate(js)

    # ---- 1) el menú trae «Compartir…» arriba de todo y abre el cuadro
    # anota cada cambio del cuadro para ver el «Preparando…» aunque pase rápido
    api("""(()=>{window.__cpLog=[];const t=document.getElementById('dlg');new MutationObserver(()=>{const s=document.getElementById('cpSt'),b=document.getElementById('cpShare');window.__cpLog.push({st:s?s.textContent:null,dis:b?b.disabled:null})}).observe(t,{childList:true,subtree:true,attributes:true})})()""")
    pg.click('#bMenu'); pg.wait_for_timeout(120)
    items = pg.eval_on_selector_all('#menu button', 'els=>els.map(x=>x.textContent)')
    ok('«Guardar y abrir…» y «Compartir…» van al principio del menú', 'Guardar y abrir…' in items[:4] and 'Compartir…' in items[:4], items[:4])
    pg.click('#menu button:has-text("Compartir")'); pg.wait_for_timeout(150)
    ok('se abre el cuadro', pg.is_visible('#dlg') and 'Compartir' in pg.inner_text('#dlg h3'))
    opts = pg.eval_on_selector_all('#dlg .cpo', 'els=>els.map(x=>[x.dataset.o,x.getAttribute("aria-checked"),x.getAttribute("role")])')
    ok('cuatro opciones, el PDF elegido', opts == [['pdf','true','radio'],['lista','false','radio'],['enlace','false','radio'],['copia','false','radio']], opts)
    ok('el grupo está rotulado para lector de pantalla', pg.get_attribute('#dlg [role=radiogroup]', 'aria-label') == 'Qué quieres mandar')
    # ---- 2) cuando está listo se puede mandar
    ok('el PDF queda listo', listo(pg))
    lg = [x for x in api("window.__cpLog") if x['st']]
    ok('al abrir, primero dice que prepara y el botón espera', lg and 'Preparando el PDF' in lg[0]['st'] and lg[0]['dis'] is True, lg[:1])
    ok('al terminar, el botón se activa', lg[-1]['st'].startswith('Listo para mandar') and lg[-1]['dis'] is False, lg[-1:])
    st = pg.inner_text('#cpSt')
    ok('dice cuántas hojas y cuánto pesa', ('hojas' in st or 'hoja' in st) and ('KB' in st or 'MB' in st), st)
    ok('el botón Compartir se activa', pg.is_enabled('#cpShare'))
    ok('también hay «Guardar archivo»', pg.is_visible('#cpSave'))
    e.shot('compartir_pdf_listo')
    pg.click('#cpShare'); pg.wait_for_timeout(400)
    sh = api("window.__shares")
    ok('se llamó al menú del teléfono una vez', len(sh) == 1, len(sh))
    f = sh[0]['files'][0] if sh and sh[0]['files'] else {}
    ok('manda un archivo PDF con nombre bueno', f.get('name') == 'Plano electrico y lista.pdf' and f.get('type') == 'application/pdf', f.get('name'))
    ok('el archivo empieza con %PDF-', f.get('head') == [37, 80, 68, 70, 45], f.get('head'))
    ok('el menú se abrió dentro del toque (gesto del usuario)', sh and sh[0]['act'] is True, sh[0]['act'] if sh else None)
    ok('avisa «Listo.»', pg.inner_text('#cpMsg') == 'Listo.', pg.inner_text('#cpMsg'))

    # ---- 3) si el plano no cambió, no se arma de nuevo
    runs0 = api("window.__plano.cp().runs")
    cierra(pg); abre(pg)
    ok('al volver a abrir ya está listo, sin esperar', listo(pg, 3), pg.inner_text('#cpSt') if pg.query_selector('#cpSt') else '')
    ok('no armó otro PDF', api("window.__plano.cp().runs") == runs0, (runs0, api("window.__plano.cp().runs")))
    cierra(pg)
    # un cambio en el plano lo vuelve a armar
    api("""(()=>{const s=JSON.parse(window.__plano.state());s.txts.push({id:'zz1',x:300,y:300,s:'cambio',size:18});window.__plano.load(s)})()""")
    abre(pg)
    ok('con el plano cambiado arma otro PDF', listo(pg) and api("window.__plano.cp().runs") == runs0 + 1, api("window.__plano.cp().runs"))
    cierra(pg)

    # ---- 4) el nombre lleva la obra (solo letras, números, espacio y . _ -)
    api("window.__plano.setCj({ob:'Casa López #1: planta/baja',vc:1})")
    abre(pg)
    ok('PDF con obra, listo', listo(pg))
    api("window.__shares.length=0")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    nm = api("window.__shares[0].files[0].name")
    ok('el nombre lleva la obra y quita lo raro', nm == 'Plano electrico y lista - Casa López 1 planta baja.pdf', nm)
    import re
    ok('el nombre solo tiene caracteres permitidos', re.fullmatch(r"[A-Za-z0-9À-ɏ ._-]+", nm) is not None, nm)

    # ---- 5) «Guardar archivo» baja el mismo PDF
    api("window.__saved.length=0")
    pg.click('#cpSave'); pg.wait_for_timeout(500)
    sv = api("window.__saved")
    ok('guardó un archivo', len(sv) == 1, len(sv))
    if sv:
        data = bytes(sv[0]['bytes'])
        ok('es un PDF bueno', data[:5] == b'%PDF-' and sv[0]['filename'] == nm, sv[0]['filename'])
        open('out/test_compartir.pdf', 'wb').write(data)
        r = subprocess.run(['pdfinfo', 'out/test_compartir.pdf'], capture_output=True, text=True)
        ok('pdfinfo lo lee y trae hojas', 'Pages:' in r.stdout, r.stdout[:80].replace('\n', ' '))
    ok('dice «PDF guardado.»', pg.inner_text('#cpMsg') == 'PDF guardado.', pg.inner_text('#cpMsg'))

    # ---- 6) si cierra el menú sin mandar, no es error; si no lo deja abrir, avisa
    api("window.__shareMode='abort'; window.__shares.length=0")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    ok('cerrar el menú del teléfono no marca error ni deja el aviso viejo', pg.inner_text('#cpMsg') == '' and len(api("window.__shares")) == 1, pg.inner_text('#cpMsg'))
    api("window.__shareMode='denied'")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    msg = pg.inner_text('#cpMsg')
    ok('si el menú no se deja abrir, lo dice y manda a «Guardar archivo»', 'No se pudo abrir el menú' in msg and 'Guardar archivo' in msg and pg.is_visible('#cpMsg.msg.bad'), msg)
    e.shot('compartir_error_menu')
    api("window.__shareMode='ok'")
    cierra(pg)

    # ---- 7) lista de materiales en texto
    api("window.__plano.setCj({ob:'Casa Pérez',ub:'Morales, Izabal',dr:'Robin',fe:'15/12/2026',rv:'A',vc:1,va:1})")
    abre(pg); opcion(pg, 'lista')
    txt = pg.input_value('textarea.cpv')
    ok('el texto empieza con el título y la obra', txt.startswith('*Lista de materiales · Casa Pérez*'), txt[:50])
    ok('lleva ubicación, quién dibujó, fecha y revisión', 'Morales, Izabal · dibujó Robin · 15/12/2026 · rev. A' in txt)
    ok('lleva el aviso de estimación', 'ESTIMACIÓN · verificar cantidades en obra' in txt)
    ok('lleva las secciones A, B, C y D', all(('*'+k) in txt for k in ['A · Salidas', 'B · Tubo y cable', 'C · Tablero', 'D · Otros materiales']), [l for l in txt.split('\n') if l.startswith('*')])
    ok('lleva filas con viñeta y cantidad', '• ' in txt and 'Tomacorriente doble' in txt)
    ok('termina con el total', txt.rstrip().split('\n')[-1].startswith('*Total:'), txt.rstrip().split('\n')[-1])
    ok('igual a lo que da la función', txt == api("window.__plano.listaTexto()"))
    ok('en la lista no hay botones de archivo ni espera', pg.query_selector('#cpSt') is None)
    e.shot('compartir_lista')
    api("window.__shares.length=0")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    sh = api("window.__shares")
    ok('Compartir manda título y texto, sin archivos', len(sh) == 1 and sh[0]['title'] == 'Lista de materiales' and sh[0]['text'] == txt and sh[0]['files'] == [], sh and sh[0]['title'])
    pg.click('#cpCopy'); pg.wait_for_timeout(300)
    clip = api("navigator.clipboard.readText()")
    ok('«Copiar texto» deja la lista en el portapapeles', clip == txt and 'Texto copiado' in pg.inner_text('#cpMsg'), (len(clip), pg.inner_text('#cpMsg')))
    href = pg.get_attribute('#cpWa', 'href')
    from urllib.parse import unquote
    ok('el enlace de WhatsApp lleva la lista escrita', href.startswith('https://wa.me/?text=') and unquote(href[len('https://wa.me/?text='):]) == txt)
    ok('el enlace abre en otra pestaña sin pasar datos', pg.get_attribute('#cpWa', 'target') == '_blank' and 'noopener' in pg.get_attribute('#cpWa', 'rel'))

    # ---- 8) lista con precios
    cierra(pg)
    api("window.__plano.prMerge({mon:'Q',it:{t120:[{l:'Ferretería Norte',p:18.5,f:'2026-12-15'}],tubo:[{l:'Ferretería Norte',p:22,f:'2026-12-15'}]}})")
    api("window.__plano.prPdf(0)")
    abre(pg); opcion(pg, 'lista')
    ok('con precios guardados aparece «Con precios de referencia»', pg.is_visible('#dlg .cpck'))
    t0 = pg.input_value('textarea.cpv')
    ok('sin marcar no lleva precios', 'Total de referencia' not in t0 and 'Q 18.50' not in t0)
    pg.click('#dlg .cpck input'); pg.wait_for_timeout(200)
    t1 = pg.input_value('textarea.cpv')
    ok('marcado lleva el precio de cada fila y el total', 'Q 18.50' in t1 and 'Total de referencia' in t1, [l for l in t1.split('\n') if 'Q ' in l][:3])
    ok('es el mismo ajuste que el de la pestaña Precios', api("window.__plano.precios().pdf") == 1)
    e.shot('compartir_lista_precios')
    runs1 = api("window.__plano.cp().runs")
    opcion(pg, 'pdf')
    ok('con el precio cambiado, el PDF se arma otra vez', listo(pg) and api("window.__plano.cp().runs") == runs1 + 1, api("window.__plano.cp().runs"))
    cierra(pg)
    api("window.__plano.prPdf(0)")

    # ---- 9) copia del plano
    abre(pg); opcion(pg, 'copia')
    ok('la copia queda lista al instante', pg.is_enabled('#cpShare'))
    api("window.__shares.length=0")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    sh = api("window.__shares")
    f = sh[0]['files'][0] if sh and sh[0]['files'] else {}
    ok('en Chrome manda un .txt (ahí .json no se deja) con el proyecto y la fecha y hora', re.fullmatch(r'plano_electrico_casa_perez_\d{12}\.txt', f.get('name', '')) is not None and f.get('type') == 'text/plain', f.get('name'))
    env = json.loads(f.get('text', '{}') or '{}')
    ok('adentro va el plano completo', env.get('tipo') == 'plano-electrico' and 'plano' in env and env['plano'].get('cj', {}).get('ob') == 'Casa Pérez')
    api("Object.defineProperty(navigator,'userAgent',{configurable:true,get:()=>'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'})")
    opcion(pg, 'pdf'); opcion(pg, 'copia'); api("window.__shares.length=0")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    g = api("window.__shares[0].files[0]")
    ok('en iPhone manda el .json', g['name'].endswith('.json') and g['type'] == 'application/json', g['name'])
    api("window.__rejectJson=true")
    opcion(pg, 'pdf'); opcion(pg, 'copia')
    api("window.__shares.length=0")
    pg.click('#cpShare'); pg.wait_for_timeout(300)
    f = api("window.__shares[0].files[0]")
    ok('si el menú no acepta .json, manda lo mismo como .txt', f['name'].endswith('.txt') and f['type'] == 'text/plain' and json.loads(f['text'])['tipo'] == 'plano-electrico', f['name'])
    api("window.__rejectJson=false; delete navigator.userAgent")
    api("window.__saved.length=0")
    pg.click('#cpSave'); pg.wait_for_timeout(400)
    sv = api("window.__saved")
    ok('«Guardar archivo» baja el .json', len(sv) == 1 and sv[0]['filename'].endswith('.json') and 'plano-electrico' in str(sv[0]['bytes'])[:300], sv[0]['filename'] if sv else None)
    # la copia que mandó se puede volver a abrir
    ok('esa copia se abre en el editor', api("window.__plano.facil(%s).ok" % json.dumps(f['text'])) == 1)
    e.shot('compartir_copia')
    cierra(pg)

    # ---- 10) cerrar mientras arma: se corta y todo sigue funcionando (plano largo para que dé tiempo)
    e.close()
    e = Ed(p, mobile=True)
    e.pg.add_init_script(MOCK)
    e.open(900)
    pg = e.pg
    api = lambda js: pg.evaluate(js)
    for i in range(45): api("window.__plano.addHoja()")
    total = api("window.__plano.hv().length")
    abre(pg)
    pg.wait_for_timeout(120)
    ok('el PDF largo sigue armándose a los 0.2 s', pg.query_selector('#cpSt') and 'Preparando el PDF' in pg.inner_text('#cpSt') and 'hoja' in pg.inner_text('#cpSt'), pg.inner_text('#cpSt'))
    prog = pg.inner_text('#cpSt')
    cierra(pg)
    pg.wait_for_timeout(3000)
    ok('al cerrar a medias no queda nada armado', api("window.__plano.cp().has") is False, (api("window.__plano.cp()"), prog))
    api("window.__saved.length=0")
    api("window.__plano.exportPDF()")
    for i in range(80):
        pg.wait_for_timeout(500)
        if api("window.__saved.length") > 0: break
    ok('«Guardar PDF» del menú sigue funcionando después (no quedó atorado)', api("window.__saved.length") == 1)
    abre(pg)
    ok('y el cuadro vuelve a armar el PDF', listo(pg, 90))
    ok('trae una hoja por cada nivel más la lista', ('%d hojas' % (total + 1)) in pg.inner_text('#cpSt') or ('%d hojas' % (total + 2)) in pg.inner_text('#cpSt'), (total, pg.inner_text('#cpSt')))
    cierra(pg)

    # ---- 11) cambiar de opción a media espera y volver
    api("window.__plano.cpReset()")
    abre(pg); pg.wait_for_timeout(300)
    opcion(pg, 'lista'); pg.wait_for_timeout(200); opcion(pg, 'pdf')
    ok('al volver al PDF sigue y termina', listo(pg, 90))
    cierra(pg)
    # volver a abrir el cuadro mientras el PDF anterior seguía: no se pisan
    api("window.__plano.cpReset()")
    abre(pg); pg.wait_for_timeout(500); cierra(pg); abre(pg)
    ok('cerrar y abrir enseguida no deja dos armados a la vez', listo(pg, 120))
    cierra(pg)
    # un solo cambio de plano en medio: el PDF que se muestra es del plano de ahora
    r0 = api("window.__plano.cp().runs")
    api("(()=>{const s=JSON.parse(window.__plano.state());s.txts.push({id:'zz2',x:400,y:400,s:'otro cambio',size:18});window.__plano.load(s)})()")
    abre(pg)
    ok('con otro cambio vuelve a armar', listo(pg, 120) and api("window.__plano.cp().runs") == r0 + 1, (r0, api("window.__plano.cp().runs")))
    cierra(pg)

    # ---- 12) navegador sin menú de compartir (Firefox de escritorio…)
    api("delete Navigator.prototype.share; try{delete navigator.share}catch(e){}; Object.defineProperty(navigator,'share',{configurable:true,value:undefined})")
    abre(pg)
    ok('sin menú, el PDF igual se arma', listo(pg) or 'no abre el menú' in pg.inner_text('#cpSt'))
    pg.wait_for_timeout(300)
    st = pg.inner_text('#cpSt')
    ok('sin menú: avisa y deja «Compartir» apagado', 'no abre el menú de compartir' in st and pg.is_disabled('#cpShare'), st)
    ok('sin menú: «Guardar archivo» sigue', pg.is_visible('#cpSave'))
    e.shot('compartir_sin_menu')
    opcion(pg, 'lista')
    ok('sin menú: la lista deja «Copiar texto» y WhatsApp, sin «Compartir»', pg.query_selector('#cpShare') is None and pg.is_visible('#cpCopy') and pg.is_visible('#cpWa'))
    opcion(pg, 'copia')
    ok('sin menú: la copia avisa y deja guardar', pg.is_disabled('#cpShare') and 'no abre el menú' in pg.inner_text('#cpSt') and pg.is_visible('#cpSave'))
    cierra(pg)

    ok('sin errores de consola', not e.errs, e.errs[:3])
    e.close()

    # ---- 13) el menú existe pero no acepta archivos (Chrome de escritorio con PDF sí, otros no)
    e = Ed(p, mobile=False, w=1280, h=800)
    e.pg.add_init_script(MOCK)
    e.open(900)
    pg = e.pg
    api = lambda js: pg.evaluate(js)
    api("window.__canFiles=false")
    abre(pg)
    ok('escritorio: el cuadro cabe en la pantalla', pg.evaluate("(()=>{const b=document.querySelector('#dlg .box').getBoundingClientRect();return b.width<=520&&b.bottom<=innerHeight&&b.top>=0})()"))
    ok('menú sin archivos: PDF armado pero Compartir apagado', listo(pg) and pg.is_disabled('#cpShare') and 'no abre el menú de compartir archivos' in pg.inner_text('#cpSt'), pg.inner_text('#cpSt'))
    opcion(pg, 'lista')
    ok('menú sin archivos: la lista sí se comparte (es texto)', pg.is_enabled('#cpShare'))
    e.shot('compartir_escritorio')
    cierra(pg)
    ok('sin errores de consola (escritorio)', not e.errs, e.errs[:3])
    e.close()
