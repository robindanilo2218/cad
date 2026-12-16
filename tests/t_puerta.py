import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.011): return a is not None and abs(a - b) <= t

def cuarto(base):
    S = copy.deepcopy(base)
    S['nodes'] = {'n1': {'x': 200, 'y': 200}, 'n2': {'x': 500, 'y': 200}, 'n3': {'x': 500, 'y': 450}, 'n4': {'x': 200, 'y': 450}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['wins'] = []; S['syms'] = []; S['txts'] = []; S['dims'] = []
    return S

def wins(e): return e.S()['wins']

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    pg.evaluate("(s)=>window.__plano.load(s)", cuarto(base)); pg.wait_for_timeout(300)

    # ---- la herramienta
    ok('hay un botón «Puerta» en la barra de herramientas', pg.locator('#tools [data-tool="door"]').count() == 1)
    ok('el botón «Puerta» está junto a «Ventana»', pg.evaluate("""()=>{const b=[...document.querySelectorAll('#tools .tl')].map(x=>x.dataset.tool);return b.indexOf('door')===b.indexOf('win')+1}"""))
    e.tool('door')
    ok('al elegirla sale la ayuda «Toca una pared…puerta»', 'puerta' in pg.inner_text('#hint').lower(), pg.inner_text('#hint'))
    e.tap(350, 200); pg.wait_for_timeout(200)
    w = wins(e)
    ok('tocar la pared pone una puerta', len(w) == 1 and w[0].get('k') == 'd', w)
    ok('ancho de siempre 0.9 m (a 75 px/m = 67.5 → 70)', len(w) == 1 and near(w[0]['len'], 70, 5), w[0]['len'] if w else None)
    ok('la puerta queda elegida y la barra dice «Puerta»', 'Puerta' in pg.inner_text('#insp .ti'), pg.inner_text('#insp .ti'))
    ok('la barra tiene el tipo «Puerta»', pg.locator('#insp select.tipo').first.input_value() == 'd')
    ok('hay botones «Abre al otro lado» y «Bisagra al otro lado»', pg.locator('#insp button', has_text='Abre al otro lado').count() == 1 and pg.locator('#insp button', has_text='Bisagra al otro lado').count() == 1)
    ok('una puerta no tiene antepecho', pg.locator('#insp label.f', has_text='Antepecho').count() == 0)
    ok('el alto de siempre de la puerta es 2.1', pg.locator('#insp input[aria-label^="Alto de la abertura"]').first.input_value() in ('2.1', '2.10'), pg.locator('#insp input[aria-label^="Alto de la abertura"]').first.input_value())
    e.shot('puerta_1')

    # ---- se dibuja con hoja y arco
    n_arc = pg.evaluate("""()=>document.querySelectorAll('#gWorld path[stroke-dasharray="4 3"], svg path[stroke-dasharray="4 3"]').length""")
    ok('se dibuja el arco de la puerta', n_arc >= 1, n_arc)
    ok('la pared queda abierta donde está la puerta (la máscara la corta)', pg.evaluate("""()=>{const m=document.querySelector('svg mask');return !!m&&m.querySelectorAll('line').length>=5}"""))

    # ---- de qué lado abre
    sd0 = w[0].get('sd')
    pg.click('#insp button:has-text("Abre al otro lado")'); pg.wait_for_timeout(200)
    w = wins(e)
    ok('«Abre al otro lado» cambia el lado', w[0].get('sd') != sd0, (sd0, w[0].get('sd')))
    pg.click('#insp button:has-text("Abre al otro lado")'); pg.wait_for_timeout(200)
    ok('y otra vez lo regresa', wins(e)[0].get('sd') == sd0)
    pg.click('#insp button:has-text("Bisagra al otro lado")'); pg.wait_for_timeout(200)
    ok('«Bisagra al otro lado» pasa la bisagra al otro extremo', wins(e)[0].get('hg') == 1, wins(e)[0])

    # ---- el alto
    ca = pg.locator('#insp input[aria-label^="Alto de la abertura"]').first
    ca.fill('2.4'); ca.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('escribir 2.4 guarda el alto', near(wins(e)[0].get('al'), 2.4), wins(e)[0])
    ca = pg.locator('#insp input[aria-label^="Alto de la abertura"]').first
    ca.fill('2.1'); ca.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('volver al alto de siempre borra el campo', wins(e)[0].get('al') is None, wins(e)[0])

    # ---- cambiar el tipo
    sel = pg.locator('#insp select.tipo').first
    sel.select_option('v'); pg.wait_for_timeout(250)
    w = wins(e)
    ok('pasar a «Ventana» quita el tipo, el lado y la bisagra', w[0].get('k') is None and w[0].get('sd') is None and w[0].get('hg') is None, w[0])
    ok('una ventana sí tiene antepecho (0.9 de siempre)', pg.locator('#insp label.f', has_text='Antepecho').count() == 1 and pg.locator('#insp input[aria-label^="Altura del antepecho"]').first.input_value() in ('0.9', '0.90'))
    an = pg.locator('#insp input[aria-label^="Altura del antepecho"]').first
    an.fill('1.1'); an.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('el antepecho se guarda', near(wins(e)[0].get('an'), 1.1), wins(e)[0])
    pg.locator('#insp select.tipo').first.select_option('f'); pg.wait_for_timeout(250)
    ok('«Ventana fija»: k = f y conserva el antepecho', wins(e)[0].get('k') == 'f' and near(wins(e)[0].get('an'), 1.1), wins(e)[0])
    pg.locator('#insp select.tipo').first.select_option('c'); pg.wait_for_timeout(250)
    ok('«Puerta corrediza»: k = c y sin antepecho', wins(e)[0].get('k') == 'c' and wins(e)[0].get('an') is None, wins(e)[0])
    pg.locator('#insp select.tipo').first.select_option('h'); pg.wait_for_timeout(250)
    ok('«Hueco sin puerta»: k = h', wins(e)[0].get('k') == 'h', wins(e)[0])
    pg.locator('#insp select.tipo').first.select_option('d'); pg.wait_for_timeout(250)
    ok('de vuelta a «Puerta»: k = d', wins(e)[0].get('k') == 'd')

    # ---- la ventana de siempre no cambió
    e.tool('win'); e.tap(500, 330); pg.wait_for_timeout(200)
    w = wins(e)
    ok('la herramienta «Ventana» pone una ventana común (sin k)', len(w) == 2 and w[1].get('k') is None, w[-1])
    ok('con el ancho de siempre (0.9 m)', near(w[1]['len'], 70, 5), w[1]['len'])

    # ---- números D y V, lista y leyenda
    pg.click('#tabList'); pg.wait_for_timeout(250); pg.click('#segMed'); pg.wait_for_timeout(300)
    t = pg.inner_text('#viewList')
    ok('la lista de medidas separa «Ventanas y puertas (2)»', 'Ventanas y puertas (2)' in t, t[:300])
    ok('la puerta es D1 y la ventana V1', 'D1' in t and 'V1' in t)
    i = t.find('Ventanas y puertas (2)')
    fila = [l for l in t[i:i + 600].split('\n') if l.strip().startswith('D1')]
    ok('la fila de D1 dice Puerta y su alto 2.1', bool(fila) and 'Puerta' in fila[0] and '2.1' in fila[0], fila or t[i:i + 300].replace('\n', ' | '))
    pg.click('#tabPlan'); pg.wait_for_timeout(250)
    txt = pg.evaluate("()=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g');return ''}")
    svgtxt = pg.evaluate("""()=>[...document.querySelectorAll('svg text')].map(t=>t.textContent).join('|')""")
    ok('la leyenda de la hoja tiene «Puerta» y «Ventana»', 'Puerta' in svgtxt and 'Ventana' in svgtxt, svgtxt[-200:])

    # ---- guardar y abrir: los campos nuevos se conservan
    S1 = e.S()
    pg.evaluate("(s)=>window.__plano.load(s)", S1); pg.wait_for_timeout(250)
    S2 = e.S()
    ok('guardar y abrir conserva tipo, lado y bisagra', S1['wins'] == S2['wins'], (S1['wins'], S2['wins']))
    bad = copy.deepcopy(S1); bad['wins'][0].update({'k': 'zzz', 'al': 'x', 'an': -4, 'sd': 7, 'hg': 'a'})
    pg.evaluate("(s)=>window.__plano.load(s)", bad); pg.wait_for_timeout(250)
    w = e.S()['wins'][0]
    ok('un plano con datos raros se limpia (tipo raro → ventana, números raros fuera)', w.get('k') is None and w.get('al') is None and w.get('an') is None and w.get('sd') is None and w.get('hg') is None, w)

    # ---- deshacer
    pg.evaluate("(s)=>window.__plano.load(s)", S1); pg.wait_for_timeout(250)
    e.tool('select')
    pg.evaluate("window.__plano.selone('win','%s')" % S1['wins'][0]['id']); pg.wait_for_timeout(200)
    pg.locator('#insp select.tipo').first.select_option('c'); pg.wait_for_timeout(250)
    ok('cambiar el tipo se puede deshacer', wins(e)[0].get('k') == 'c')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(250)
    ok('y deshace', wins(e)[0].get('k') == 'd', wins(e)[0])

    # ---- copiar una pared se lleva la puerta
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
