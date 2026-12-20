"""La tienda donde compras cada herraje o tornillo: San Miguel, CELASA u otra. Se guarda por nombre, sale en «Para comprar», en el texto
para WhatsApp y en el PDF, y suma por tienda. Solo lo nuevo."""
import sys, json, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    P = lambda js, arg=None: pg.evaluate("(a)=>{var P=window.__plano;" + js + "}", arg)
    over = lambda: pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
    P("P.blank();P.matResetAll()"); pg.wait_for_timeout(150)

    # ---------- 1) lo que se guarda
    ok('T1 las tiendas de partida son San Miguel, CELASA, Novex, EPA y Cemaco', P("return P.matTiendas()") == ['Maderas San Miguel', 'CELASA', 'Novex', 'EPA', 'Cemaco'])
    TC = 'Tornillo confirmat 7 × 50'
    P("P.matHwSetStore(a,'  celasa  ')", TC)
    ok('T2 «celasa» se guarda con la escritura de la tienda que ya existe (CELASA)', P("return P.matHwStore({n:a})", TC) == 'CELASA' and P("return P.matHwStoreOwn(a)", TC) is True)
    P("P.matHwSetStore('x1',' novex ');P.matHwSetStore('x2','EPA');P.matHwSetStore('x3','cEmAcO')")
    ok('T2b novex, epa y cemaco se guardan como Novex, EPA y Cemaco', P("return ['x1','x2','x3'].map(function(n){return P.matHwStore({n:n})})") == ['Novex', 'EPA', 'Cemaco'] and P("return P.matTiendas().length") == 5)
    P("P.matHwSetStore('x1','');P.matHwSetStore('x2','');P.matHwSetStore('x3','')")
    P("P.matHwSetStore(a,'Ferretería   La Bendición de Dios, zona 1 de Morales')", 'Jaladeras')
    s = P("return P.matHwStore({n:a})", 'Jaladeras')
    ok('T3 una tienda nueva queda en la lista, con un solo espacio entre palabras y de 30 letras como mucho', s == 'Ferretería La Bendición de Dio' and len(s) == 30 and s in P("return P.matTiendas()"), s)
    ok('T4 la tienda es por nombre del herraje: otro sin precio ni tienda queda sin tienda y los demás no se tocan', P("return P.matHwStore({n:a})", 'Ménsula rara') == '' and P("return P.matHwStoreOwn(a)", 'Bisagras') is False)
    ok('T5 sin tienda escrita y con precio de la biblioteca, la tienda es San Miguel (pero no cuenta como escrita)', P("return [P.matHwStore({n:'Bisagras'}),P.matHwStoreOwn('Bisagras')]") == ['Maderas San Miguel', False])
    P("P.matHwSet(a,3)", 'Tornillo suelto')
    ok('T6 un precio que escribiste sin tienda no es de San Miguel: queda sin tienda', P("return [P.matHwStore({n:'Tornillo suelto'}),P.matHwStoreOwn('Tornillo suelto')]") == ['', False])
    P("P.matHwSetStore(a,'')", 'Jaladeras')
    ok('T7 vaciar la casilla borra la tienda', P("return P.matHwStoreOwn(a)", 'Jaladeras') is False and 'Ferretería' not in ' '.join(P("return P.matTiendas()")))
    # guardado, exportar, importar y borrar
    pg.reload(); pg.wait_for_timeout(900)
    ok('T8 la tienda queda guardada en el aparato (sigue al recargar)', P("return P.matHwStore({n:a})", TC) == 'CELASA')
    ex = P("return P.matExport()")
    ok('T9 el archivo de materiales trae las tiendas (hl)', json.loads(ex).get('hl', {}).get(TC.lower()) == 'CELASA', ex[-120:])
    P("P.matResetAll()")
    ok('T10 «Borrar mis cambios» también las borra', P("return P.matHwStoreOwn(a)", TC) is False and P("return P.matEdited()") == 0)
    ok('T11 importar el archivo las devuelve', P("return P.matImport(a)", ex) == '' and P("return P.matHwStore({n:'%s'})" % TC) == 'CELASA')
    bad = P("return P.matImport(a)", json.dumps({'materiales': 1, 'hl': {'x': 7, 'tornillo': '  ', 'tuerca': ' epa ', '': 'nada'}}))
    ok('T12 un archivo con tiendas mal escritas no rompe nada, solo deja las buenas y «epa» queda EPA', bad == '' and P("return [P.matHwStoreOwn('tornillo'),P.matHwStore({n:'tuerca'})]") == [False, 'EPA'])
    P("P.matResetAll()")

    # ---------- 2) «Para comprar», el texto y el PDF
    DZ = "var r=P.dzRun(P.simTemplate('gabinete_bajo').despiece,600,580,860,null),g=P.dzGroups([{lab:'',res:r}],3,0);"
    B0 = P(DZ + "var b=P.dzBuy(g);return {s:P.dzBuyStores(b),lines:P.dzBuyTxt(b)}")
    ok('T13 sin tiendas escritas todo sigue como antes: sin sufijos y sin la línea «Por tienda»', B0['s'] == '' and not any('Por tienda' in l or ' · CELASA' in l for l in B0['lines']), B0['lines'][-3:])
    P("P.matHwSet(a,0.5);P.matHwSetStore(a,'CELASA');P.matHwSet('Jaladeras',12);P.matHwSet('Patas niveladoras',8);P.matHwSetStore('Patas niveladoras','Ferretería Norte')", TC)
    B1 = P(DZ + "var b=P.dzBuy(g);return {s:P.dzBuyStores(b),lines:P.dzBuyTxt(b),buy:b.lines.filter(function(l){return l.k==='hw'}).map(function(l){return{s:l.s.split(' — ')[0],t:l.t,st:l.st,sx:l.sx}}),txt:P.dzText('Prueba',g)}")
    hw = {x['s']: x for x in B1['buy']}
    ok('T14 cada línea de herraje sabe su tienda y si la escribiste', hw[TC]['st'] == 'CELASA' and hw[TC]['sx'] == 1 and hw['Bisagras']['st'] == 'Maderas San Miguel' and hw['Bisagras']['sx'] == 0 and hw['Jaladeras']['st'] == '' and hw['Jaladeras']['sx'] == 0, B1['buy'])
    ok('T15 «Para comprar» pone la tienda que escribiste al final de la línea (15 × Q0.50 = Q7.50 · CELASA) y deja las demás como estaban',
       any(l.endswith('15 × Q0.50 = Q7.50 · CELASA') for l in B1['lines']) and any(l.endswith('4 × Q8 = Q32 · Ferretería Norte') for l in B1['lines']) and any(l.endswith('Bisagras — 2 pza — 2 × Q15 = Q30') for l in B1['lines']) and any(l.endswith('Jaladeras — 1 pza — Q12') for l in B1['lines']), B1['lines'])
    ok('T16 «Por tienda» suma lo de cada una: lo mayor primero y «Sin tienda» al final', B1['s'].startswith('Por tienda: Maderas San Miguel Q') and ' · Ferretería Norte Q32 · CELASA Q7.50 · Sin tienda Q12' in B1['s'], B1['s'])
    ok('T17 el texto para WhatsApp trae las dos cosas', B1['txt'].count('Por tienda:') == 1 and '· CELASA' in B1['txt'] and B1['txt'].index('Por tienda') > B1['txt'].index('Total aproximado'), B1['txt'][-420:])
    P("P.matHwSet(a,0.5);P.matHwSetStore(a,'')", TC)
    B2 = P(DZ + "var b=P.dzBuy(g);return P.dzBuyStores(b)")
    ok('T18 con una sola tienda escrita (Ferretería Norte) y lo demás de San Miguel y sin tienda, la línea sigue', 'Ferretería Norte' in B2)
    P("P.matHwSetStore('Patas niveladoras','')")
    ok('T19 sin tiendas escritas ya no sale', P(DZ + "return P.dzBuyStores(P.dzBuy(g))") == '')
    # el PDF y la hoja impresa
    P("P.matHwSetStore(a,'CELASA')", TC)
    pg.evaluate("(g)=>{}", 0)
    pg.evaluate("window.print=function(){}")
    pg.evaluate("""()=>{var P=window.__plano,r=P.dzRun(P.simTemplate('gabinete_bajo').despiece,600,580,860,null);window.G0=P.dzGroups([{lab:'',res:r}],3,0);P.dzpPrint(window.G0,'Cocina',function(m,b){})}""")
    pg.wait_for_timeout(250)
    T = pg.evaluate("[...document.querySelectorAll('#printRoot .sheet')].map(s=>[...s.querySelectorAll('svg text')].map(t=>t.textContent))")
    allt = ' | '.join(' | '.join(x) for x in T)
    ok('T20 la hoja impresa dice la tienda en la línea y trae «Por tienda»', '· CELASA' in allt and 'Por tienda:' in allt, [x for x in allt.split(' | ') if 'CELASA' in x or 'Por tienda' in x])
    info = pg.evaluate("""()=>window.__plano.dzpBlob(window.G0,'Cocina',null).then(function(b){return b.arrayBuffer().then(function(ab){var u=new Uint8Array(ab),s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return {b64:btoa(s)}})})""")
    import base64
    raw = base64.b64decode(info['b64'])
    hexs = re.findall(rb'<([0-9a-f]+)> Tj', raw)
    txt = ' | '.join(bytes.fromhex(h.decode()).decode('latin-1') for h in hexs)
    ok('T21 el PDF también (texto buscable)', 'CELASA' in txt and 'Por tienda' in txt, [x for x in txt.split(' | ') if 'CELASA' in x or 'Por tienda' in x][:3])

    # ---------- 3) la pantalla del despiece, en el celular
    P("P.matResetAll();P.blank()"); pg.wait_for_timeout(200)
    P("P.filaPut('gabinete_bajo',[60,60])"); pg.wait_for_timeout(250)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(500)
    tn = pg.locator('#sdg input[aria-label^="Tienda de"]')
    names = tn.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
    ok('T22 cada herraje y cada tornillo trae su casilla «Tienda» junto al precio', len(names) >= 5 and any('Bisagras' in n for n in names) and any('confirmat' in n for n in names) and any('tornillo' in n.lower() for n in names), names)
    ok('T23 la casilla ofrece las tiendas conocidas (lista)', pg.evaluate("[...document.querySelectorAll('#mtiendas option')].map(o=>o.value)") == ['Maderas San Miguel', 'CELASA', 'Novex', 'EPA', 'Cemaco'])
    ok('T24 los herrajes con precio de la biblioteca muestran su tienda como sugerencia (no escrita)', pg.locator('#sdg input[aria-label="Tienda de «Bisagras»"]').get_attribute('placeholder') == 'Maderas San Miguel' and pg.locator('#sdg input[aria-label="Tienda de «Bisagras»"]').input_value() == '')
    def setp(nom, v):
        sel = '#sdg input[aria-label^="Precio de «%s"]' % nom
        pg.fill(sel, v); pg.dispatch_event(sel, 'change'); pg.wait_for_timeout(150)
    def sets(nom, v):
        sel = '#sdg input[aria-label^="Tienda de «%s"]' % nom
        pg.fill(sel, v); pg.dispatch_event(sel, 'change'); pg.wait_for_timeout(150)
    setp('Tornillo confirmat', '0.5'); sets('Tornillo confirmat', 'celasa')
    setp('Jaladeras', '12')
    tx = pg.inner_text('#sdg')
    ok('T25 al escribir precio y tienda, «Para comprar» lo muestra (· CELASA) y suma por tienda', '× Q0.50 = Q15 · CELASA' in tx and 'Por tienda: Maderas San Miguel' in tx and 'CELASA Q15' in tx, tx[tx.find('Para comprar'):][:520])
    ok('T26 la casilla queda con «CELASA» (la escritura canónica) después de dibujar de nuevo', pg.locator('#sdg input[aria-label^="Tienda de «Tornillo confirmat"]').input_value() == 'CELASA')
    sets('Jaladeras', 'novex')
    tx = pg.inner_text('#sdg')
    ok('T26b «novex» queda como Novex en la casilla, en la línea de «Para comprar» y en el total por tienda', pg.locator('#sdg input[aria-label^="Tienda de «Jaladeras"]').input_value() == 'Novex' and '= Q24 · Novex' in tx and 'Novex Q24' in tx, tx[tx.find('Por tienda'):][:160])
    ok('T27 la pantalla no se ensancha y la casilla no queda fuera', over() and pg.evaluate("[...document.querySelectorAll('#sdg input.mtt')].every(i=>{var r=i.getBoundingClientRect();return r.left>=0&&r.right<=window.innerWidth})"))
    ok('T28 la nota explica que se guarda por nombre y suma por tienda', 'suma por tienda' in tx and 'CELASA' in tx)
    e.shot('tienda_herrajes')
    # al cambiar de plano o recargar, sigue
    pg.reload(); pg.wait_for_timeout(900)
    v29 = P("return [P.matHwStore({n:'%s'}),P.matHwPrice({n:'%s'}),P.matHwStore({n:'Jaladeras'}),Object.keys(P.matStore?P.matStore().hl:{})]" % (TC, TC))
    ok('T29 recargar la página no pierde la tienda ni el precio', v29[:3] == ['CELASA', 0.5, 'Novex'], v29)
    ok('T30 sin errores de página', not errs, errs[:3])
    P("P.matResetAll()")
    e.close()
