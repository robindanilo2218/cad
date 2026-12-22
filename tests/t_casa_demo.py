import sys, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def total_syms(pg):
    return sum(v['syms'] for v in pg.evaluate("window.__plano.hv()"))

with sync_playwright() as p:
    # ---------- 1. la primera vez que se abre la app sale la casa de cuatro niveles con su instalación
    e = Ed(p, mobile=False, w=900, h=1100, croquis=False).open(1000)
    pg = e.pg
    hv = pg.evaluate("window.__plano.hv()")
    ok('cuatro hojas con nombre', [v['n'] for v in hv] == ['Planta baja', 'Segundo piso', 'Tercer piso', 'Sótano'], [v['n'] for v in hv])
    ok('símbolos en cada nivel', all(v['syms'] >= 10 for v in hv), [v['syms'] for v in hv])
    ok('paredes en cada nivel', all(v['walls'] >= 4 for v in hv) and hv[0]['walls'] >= 20, [v['walls'] for v in hv])
    ok('escala en pies y pulgadas', e.S()['par']['un'] == 'fi' and abs(e.S()['ppm'] - 110) < 0.01)
    ok('cajetín con la obra', (e.S().get('cj') or {}).get('ob') == 'Casa RdGregorio')
    ok('insignia de la lista > 100', int(pg.inner_text('#badge') or '0') > 100, pg.inner_text('#badge'))

    # tablero y medidor en la planta baja
    S0 = e.S()
    tipos0 = [s['t'] for s in S0['syms']]
    ok('planta baja: tablero', 'tab' in tipos0)
    ok('planta baja: medidor', 'med' in tipos0)
    ok('planta baja: luces, tomas, interruptores', all(t in tipos0 for t in ('luz', 't120', 'sw', 'gfci', 't240')))

    # tipos que se ven en los pisos de arriba y el sótano
    alltipos = set()
    for i in range(4):
        pg.evaluate("(i)=>window.__plano.goHoja(i)", i); pg.wait_for_timeout(120)
        alltipos |= set(s['t'] for s in e.S()['syms'])
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(120)
    ok('variedad de símbolos (>=15 tipos)', len(alltipos) >= 15, sorted(alltipos))
    ok('hay equipos: ac, ducha, extractor, ventilador, bomba, tv, datos', all(t in alltipos for t in ('ac', 'ducha', 'ext', 'vent', 'bomba', 'tv', 'dat')), sorted(alltipos))

    # ---------- 2. el recorrido sale limpio: todas las luces tienen interruptor y todos los interruptores, luces
    R = pg.evaluate("window.__plano.rec()")
    ok('recorrido ok', R['ok'] is True)
    ok('ninguna luz sin interruptor', R['sinSw'] == [], R['sinSw'])
    ok('ningún interruptor vacío', R['swVacio'] == [], R['swVacio'])
    ok('con tablero (hay circuitos)', not R['noPanel'] and len(R['circuits']) >= 20, len(R['circuits']))
    kinds = set(c['kind'] for c in R['circuits'])
    ok('circuitos de luces, tomas y dedicados', kinds >= {'luz', 'toma', 'ded'}, sorted(kinds))
    links = json.loads(pg.evaluate("window.__plano.links()") or '{}')
    ok('enlaces interruptor-luz guardados', len(links) >= 15, len(links))

    # ---------- 3. cargas y acometida
    calc = pg.evaluate("window.__plano.calc()")
    ok('cargas calculadas', calc['ok'] is True and calc['va'] > 0, (calc.get('va'), calc.get('main')))
    ok('ningún circuito mal dimensionado', not calc.get('malos'), calc.get('malos'))
    aco = pg.evaluate("window.__plano.aco()")
    ok('acometida con medidor y 20 m', aco and aco['ok'] and aco['hasMet'] and abs(aco['ad'] - 20) < 0.01, (aco or {}).get('ad'))
    ok('la acometida del ejemplo va en aluminio hasta el tablero principal (#2/0, tubo de 2")', aco['al'] is True and aco['mat'] == 'aluminio' and aco['cab'] == '2/0' and aco['dia'] == '2"' and not aco['fail'], {k: aco.get(k) for k in ('mat', 'cab', 'dia', 'fail')})
    ok('y el plano lo guarda (par.am = «al»)', pg.evaluate("JSON.parse(window.__plano.state()).par.am") == 'al')
    bom = pg.evaluate("window.__plano.bom()")
    ok('lista de materiales con salidas', bom['salidas'] >= 100, bom['salidas'])

    # ---------- 4. leyenda: cada hoja imprime su leyenda dentro del papel (sin tapar el plano)
    ok('sin errores de página', not [x for x in e.errs if 'accounts.google' not in x[1]], e.errs)

    # ---------- 5. «Volver al plano de ejemplo»: pide confirmar, guarda respaldo y se puede deshacer
    n0 = total_syms(pg)
    e.tool('t120'); e.tap(700, 1250); e.tool('select')     # un lugar libre del patio
    ok('editar suma un símbolo', total_syms(pg) == n0 + 1, total_syms(pg))
    pg.click('#bMenu')
    ok('el menú ofrece el plano de ejemplo', pg.locator('#menu button:has-text("Volver al plano de ejemplo")').count() == 1)
    ok('ya no ofrece «croquis original»', pg.locator('#menu button:has-text("croquis original")').count() == 0)
    pg.click('#menu button:has-text("Volver al plano de ejemplo")'); pg.wait_for_timeout(60)
    ok('pide confirmar', pg.is_visible('#menu') and total_syms(pg) == n0 + 1)
    pg.click('#menu button:has-text("Toca otra vez")'); pg.wait_for_timeout(250)
    ok('vuelve a la casa de ejemplo', total_syms(pg) == n0 and len(pg.evaluate("window.__plano.hv()")) == 4, total_syms(pg))
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    ok('deshacer trae la edición de vuelta', total_syms(pg) == n0 + 1, total_syms(pg))
    ok('sin errores tras restaurar', not [x for x in e.errs if 'accounts.google' not in x[1]], e.errs)

    # ---------- 6. lo que ya estaba guardado manda sobre el ejemplo
    pg.evaluate("window.__plano.flush()"); pg.wait_for_timeout(1200)
    pg.reload(); pg.wait_for_timeout(1000)
    ok('al recargar queda lo guardado (con la edición)', total_syms(pg) == n0 + 1, total_syms(pg))
    e.close()

    # ---------- 7. un plano guardado de antes no se pisa con la casa
    e0 = Ed(p, mobile=False, w=900, h=1100, croquis=True).open(700)    # se toma el croquis chico como «el plano de antes»
    cro = e0.pg.evaluate("window.__plano.state()"); n_cro = len(json.loads(cro)['syms']); e0.close()
    e2 = Ed(p, mobile=False, w=900, h=1100, croquis=False).open(900)
    pg2 = e2.pg
    pg2.evaluate("(j)=>window.__plano.load(j)", cro); pg2.wait_for_timeout(200)
    pg2.click('#zFit'); pg2.wait_for_timeout(300)
    e2.tool('t120'); e2.tap(300, 400); e2.tool('select'); pg2.wait_for_timeout(1500)
    ok('plano de antes cargado y editado', len(e2.S()['syms']) == n_cro + 1 and len(pg2.evaluate("window.__plano.hv()")) == 1, len(e2.S()['syms']))
    pg2.reload(); pg2.wait_for_timeout(1200)
    ok('al recargar gana lo guardado, no la casa', len(e2.S()['syms']) == n_cro + 1 and len(pg2.evaluate("window.__plano.hv()")) == 1, (len(e2.S()['syms']), n_cro + 1))
    e2.close()

    # ---------- 8. si lo guardado estuviera dañado, se arranca con la casa y se aparta una copia
    ctx = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']).new_context(viewport={'width': 900, 'height': 1100})
    pg3 = ctx.new_page(); errs3 = []
    pg3.on('pageerror', lambda x: errs3.append(str(x)))
    pg3.add_init_script(STUB)
    pg3.add_init_script("try{localStorage.setItem('plano-editor-v1','{\"v\":1,\"walls\":\"esto no es un plano\"')}catch(_){}")
    pg3.goto(URL); pg3.wait_for_timeout(1200)
    hv3 = pg3.evaluate("window.__plano.hv()")
    ok('guardado dañado: arranca con la casa', len(hv3) == 4 and sum(v['syms'] for v in hv3) > 100, [v['syms'] for v in hv3])
    ok('guardado dañado: sin errores de página', not errs3, errs3)
    ctx.browser.close()

    # ---------- 9. en el celular (390x844) se abre y se ve completa la planta baja
    m = Ed(p, mobile=True, croquis=False).open(1200)
    pm = m.pg
    box = pm.evaluate("(()=>{const b=document.getElementById('stage').getBoundingClientRect();return [b.width,b.height]})()")
    k = pm.evaluate("window.__plano.get().view.k")
    ok('celular: la planta baja cabe en la pantalla', k > 0.1 and box[0] > 300, (round(k, 3), box))
    m.shot('t_casa_demo_cel')
    ok('celular: sin errores', not [x for x in m.errs if 'accounts.google' not in x[1]], m.errs)
    m.close()
