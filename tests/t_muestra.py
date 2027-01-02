import sys, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

NAN_JS = "sel=>[...document.querySelectorAll(sel+' svg *')].some(e=>[...e.attributes].some(a=>/NaN|undefined/.test(a.value)))"

with sync_playwright() as p:
    e = Ed(p, mobile=True, croquis=False, muestra=True).open(900); pg = e.pg
    hv = [v['n'] for v in pg.evaluate("window.__plano.hv()")]
    ok('cinco hojas', hv == ['Planta baja', 'Segundo piso', 'Tercer piso', 'Baño · Tercer piso', 'Sótano'], hv)
    rv = [(x['sev'], x['t']) for x in pg.evaluate("window.__plano.revisar()")]
    ok('Revisar solo deja el aviso de la pastilla GFCI', len(rv) == 1 and 'GFCI' in rv[0][1], rv)

    # en el celular, con el plano entero, no salen las flechas que lo enredan
    ids = [s['id'] for s in e.S()['syms']]
    n = sum(1 for i in ids if pg.evaluate("i=>window.__plano.snLead(i)", i))
    ok('sin flechas en el plano entero (celular)', n == 0, n)

    # la lista de capas no queda debajo de la barra de abajo
    pg.evaluate("document.getElementById('dtC').click()"); pg.wait_for_timeout(400)
    r = pg.evaluate("[document.getElementById('layers').getBoundingClientRect().bottom, document.getElementById('dock').getBoundingClientRect().top]")
    ok('la lista de capas termina arriba de la barra', r[0] <= r[1] + 1, r)
    pg.evaluate("document.getElementById('dtC').click()"); pg.wait_for_timeout(200)

    # lo que trae cada piso
    S = {}
    for i in (0, 1, 2, 4):
        pg.evaluate("i=>window.__plano.goHoja(i)", i); pg.wait_for_timeout(200)
        S[i] = e.S()
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(200)
    sinhumo = [i for i in S if not any(s['t'] == 'humo' for s in S[i]['syms'])]
    ok('alarma de humo en cada piso', not sinhumo, sinhumo)
    ok('dos portones en la cochera', sum(1 for w in S[0]['wins'] if w.get('k') == 'g') == 2)
    ok('cama alta (loft)', any('cama_alta' in str(o.get('t')) for o in S[2]['objs']))
    sot = json.dumps(S[4], ensure_ascii=False)
    ok('sótano con tablero, suavizador y bomba de achique', all(k in sot for k in ('"tab"', 'h-suavizador', 'h-achique')), [k for k in ('"tab"', 'h-suavizador', 'h-achique') if k not in sot])

    # las vistas de la casa completa
    for v in ('pisos', 'torre', 'fach', 'corte'):
        pg.evaluate("v=>window.__plano.openCasa(v)", v); pg.wait_for_timeout(700)
        t = pg.inner_text('#sdg')
        ok('Casa · %s se dibuja' % v, pg.locator('#sdg svg').count() > 0 and not pg.evaluate(NAN_JS, '#sdg') and 'NaN' not in t)
        if v == 'pisos':
            ok('el techo de la cochera va aparte', 'aparte: Cochera' in t)
        pg.evaluate("window.__plano.sdClose()"); pg.wait_for_timeout(250)

    # plan de obra: las medidas de los ejes no se enciman
    pg.evaluate("(()=>{document.getElementById('dtA').click(); const b=t=>[...document.querySelectorAll('#dlg button')].find(x=>x.textContent.trim().startsWith(t)); b('Guardar').click(); b('Plan de obra').click()})()")
    pg.wait_for_timeout(1200)
    tx = pg.evaluate("[...document.querySelector('#sdg svg').querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,t.textContent]})")
    malas = [(a[4], b[4]) for i, a in enumerate(tx) for b in tx[i + 1:]
             if min(a[2], b[2]) - max(a[0], b[0]) > 1.5 and min(a[3], b[3]) - max(a[1], b[1]) > 4]
    ok('plano de ejes sin medidas encimadas', len(tx) > 20 and not malas, malas[:4])
    pg.evaluate("window.__plano.sdClose()"); pg.wait_for_timeout(250)

    # la lista de materiales
    pg.evaluate("document.getElementById('dtL').click()"); pg.wait_for_timeout(800)
    t = pg.inner_text('#listPage')
    ok('lista completa y sin NaN', len(t) > 3000 and 'NaN' not in t and 'undefined' not in t, len(t))
    ok('la lista lleva la alarma de humo', 'humo' in t.lower())
    pg.evaluate("document.getElementById('tabPlan').click()"); pg.wait_for_timeout(300)

    # las cotizaciones por oficio
    pg.evaluate("document.getElementById('bCot').click()"); pg.wait_for_timeout(500)
    n = pg.locator('#dlg .cotabs button').count(); malas = []
    for i in range(n):
        pg.locator('#dlg .cotabs button').nth(i).click(); pg.wait_for_timeout(250)
        t = pg.inner_text('#dlg')
        if 'NaN' in t or 'undefined' in t:
            malas.append(i)
    ok('cotizaciones por oficio sin NaN', n >= 10 and not malas, (n, malas))

    errs = [x for x in e.errs if 'accounts.google' not in str(x)]
    ok('sin errores de la página', not errs, errs[:3])
    e.b.close()
