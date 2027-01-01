# Las escalas del escalímetro: lo nuevo sale a 1:50 y lo guardado a 1:52 o 1:36 pasa a 1:50 sin cambiar medidas
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
servir()

bien = [0, 0]
def chk(n, c, x=''):
    bien[0 if c else 1] += 1
    print(('OK   ' if c else 'FAIL ') + n + ('' if c or x == '' else ' ' + str(x)))

CAL = [20, 25, 50, 75, 100, 125, 200, 250, 300, 400, 500, 750, 1000]
def N(ppm): return 3937 / ppm
def es50(ppm): return abs(N(ppm) - 50) < .01

def hojas(S):
    if 'hojas' not in S: return [S]
    return [S if i == S.get('cur', 0) else h for i, h in enumerate(S['hojas'])]
def ppm_de(S, h): return h.get('ppm', S['ppm']) if h is not S else S['ppm']
def paredes_m(S):
    out = []
    for h in hojas(S):
        p = ppm_de(S, h)
        for w in h.get('walls', []):
            a, b = h['nodes'][w['a']], h['nodes'][w['b']]
            out.append(math.hypot(b['x'] - a['x'], b['y'] - a['y']) / p)
    return out
def dentro(S):
    mal = []
    for h in hojas(S):
        W, H = h.get('pw', 850), h.get('ph', 1100)
        for n in h.get('nodes', {}).values():
            if not (0 <= n['x'] <= W and 0 <= n['y'] <= H): mal.append((n, W, H))
    return mal

EJ = None
with sync_playwright() as p:
    # ---- el ejemplo, tal como sale la primera vez ----
    for movil in (True, False):
        donde = 'teléfono' if movil else 'ordenador'
        e = Ed(p, movil, w=390 if movil else 1366, h=844 if movil else 820, croquis=False, cal=True).open(1100); pg = e.pg
        S = e.S()
        orig = json.loads(pg.evaluate("window.__plano.ejemploCrudo()"))
        chk(donde + ': el ejemplo sale a 1:50 en todos sus niveles', all(es50(ppm_de(S, h)) for h in hojas(S)), [round(N(ppm_de(S, h)), 1) for h in hojas(S)])
        a, b = paredes_m(orig), paredes_m(S)
        chk(donde + ': las paredes miden lo mismo que antes (menos de 1 mm)', len(a) == len(b) and max(abs(x - y) for x, y in zip(a, b)) < .001, (len(a), len(b)))
        chk(donde + ': nada se sale del papel', not dentro(S), dentro(S)[:3])
        n0 = [(h['nodes'][k]['x'], h['nodes'][k]['y']) for h in hojas(S)[:2] for k in sorted(h['nodes'])[:1]]
        t = pg.evaluate("window.__plano.terrInfo().txt")
        chk(donde + ': la hoja impresa dice a qué escala está', 'hoja 1 de 4 · escala 1:50' in t, [x for x in t if 'hoja' in x])
        chk(donde + ': sin errores', not e.errs, e.errs[:3])
        e.b.close()

    # ---- un plano guardado a 1:52: pasa a 1:50, «Deshacer» lo devuelve y no vuelve a cambiarlo ----
    PLAN = {"v": 1, "seq": 50, "ppm": 75, "nodes": {"n1": {"x": 150, "y": 200}, "n2": {"x": 450, "y": 200}, "n3": {"x": 450, "y": 425}, "n4": {"x": 150, "y": 425}},
            "walls": [{"id": "w1", "a": "n1", "b": "n2"}, {"id": "w2", "a": "n2", "b": "n3"}, {"id": "w3", "a": "n3", "b": "n4"}, {"id": "w4", "a": "n4", "b": "n1"}],
            "wins": [{"id": "v1", "w": "w1", "off": 75, "len": 90}], "syms": [{"id": "s1", "t": "luz", "x": 300, "y": 312}], "txts": [], "dims": [], "extras": [], "ticks": {}, "par": {}}
    e = Ed(p, True, croquis=False, cal=True)
    e.ctx.add_init_script("if(!sessionStorage.getItem('puesto')){sessionStorage.setItem('puesto','1');localStorage.setItem('plano-editor-v1',%s)}" % json.dumps(json.dumps(PLAN)))
    e.open(1100)
    pg = e.pg
    S = e.S()
    chk('guardado a 1:52: al abrirlo queda a 1:50', es50(S['ppm']), S['ppm'])
    chk('4 m de pared siguen siendo 4 m', abs(paredes_m(S)[0] - 4.0) < .001, paredes_m(S)[:1])
    chk('la ventana mide lo mismo', abs(S['wins'][0]['len'] / S['ppm'] - 1.2) < .001)
    chk('avisa y ofrece deshacer', 'escalímetro' in pg.inner_text('body') and pg.locator('text=Deshacer').first.is_visible())
    pg.locator('#toast button').click(); pg.wait_for_timeout(500)
    S = e.S()
    chk('«Deshacer» lo devuelve a 1:52', S['ppm'] == 75 and S.get('escv') == 1, (S['ppm'], S.get('escv')))
    pg.reload(); pg.wait_for_timeout(1200)
    chk('y al volver a abrir se queda como lo dejaste', e.S()['ppm'] == 75, e.S()['ppm'])
    chk('sin errores', not e.errs, e.errs[:3])
    e.b.close()

    # ---- el cambio de escala no es un cambio de la persona: una copia más nueva en la nube se trae, no se pisa ----
    NUBE = json.loads(json.dumps(PLAN)); NUBE['syms'].append({"id": "s2", "t": "t120", "x": 400, "y": 400, "on": 1})
    for movil in (True,):
        e = Ed(p, movil, croquis=False, cal=True)
        e.ctx.add_init_script("if(!sessionStorage.getItem('puesto')){sessionStorage.setItem('puesto','1');localStorage.setItem('plano-editor-v1',%s);localStorage.setItem('plano-editor-v1-at','1000')}" % json.dumps(json.dumps(PLAN)))
        e.ctx.add_init_script("window.__dbdocs={'plan/main':{json:%s,at:2000}}" % json.dumps(json.dumps(NUBE)))
        e.open(1600); pg = e.pg
        S = e.S()
        chk('nube más nueva: se trae la de la nube, ya a 1:50', len(S['syms']) == 2 and es50(S['ppm']), (len(S['syms']), S['ppm']))
        nube = json.loads(pg.evaluate("window.__dbdocs['plan/main'].json"))
        chk('y no se pisa con la de este aparato', len(nube['syms']) == 2 and pg.evaluate("window.__dbWrites") == 0, (len(nube['syms']), pg.evaluate("window.__dbWrites")))
        chk('sin errores', not e.errs, e.errs[:3])
        e.b.close()
    e = Ed(p, True, croquis=False, cal=True)
    e.ctx.add_init_script("if(!sessionStorage.getItem('puesto')){sessionStorage.setItem('puesto','1');localStorage.setItem('plano-editor-v1',%s);localStorage.setItem('plano-editor-v1-at','3000')}" % json.dumps(json.dumps(PLAN)))
    e.ctx.add_init_script("window.__dbdocs={'plan/main':{json:%s,at:2000}}" % json.dumps(json.dumps(NUBE)))
    e.open(2200); pg = e.pg
    nube = json.loads(pg.evaluate("window.__dbdocs['plan/main'].json"))
    chk('este aparato más nuevo: queda el suyo a 1:50 y la nube se pone al día', len(e.S()['syms']) == 1 and es50(e.S()['ppm']) and len(nube['syms']) == 1 and es50(nube['ppm']), (len(e.S()['syms']), len(nube['syms']), nube['ppm']))
    e.b.close()

    # ---- abrir un archivo viejo con otro plano abierto: se abre aparte, ya a 1:50, y el aviso lo dice ----
    e = Ed(p, False, w=1366, h=820, croquis=False, cal=True).open(1100); pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(400)
    pg.evaluate("j=>{const S=JSON.parse(window.__plano.state());S.syms.push({id:'z1',t:'luz',x:300,y:300,on:1});window.__plano.cambiar(JSON.stringify(S))}", None); pg.wait_for_timeout(500)
    open('out/viejo_175.json', 'w').write(json.dumps({"tipo": "plano-electrico", "version": 1, "plano": PLAN}))
    with pg.expect_file_chooser() as fc:
        pg.click('#bMenu'); pg.click('#menu button:has-text("Abrir plano de un archivo")')
    fc.value.set_files('out/viejo_175.json'); pg.wait_for_timeout(2600)
    S = e.S(); t = pg.inner_text('#toast')
    chk('el archivo viejo abre a 1:50', es50(S['ppm']) and abs(paredes_m(S)[0] - 4.0) < .001, S['ppm'])
    chk('y el aviso de la casilla dice que pasó a 1:50', 'quedó guardado' in t and 'Pasó a 1:50' in t, t)
    chk('sin errores', not e.errs, e.errs[:3])
    e.b.close()

    # ---- plano nuevo, las escalas que se ofrecen y una escrita a mano ----
    e = Ed(p, True, cal=True).open(900); pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(400)
    chk('un plano en blanco sale a 1:50', es50(e.S()['ppm']), e.S()['ppm'])
    pg.evaluate("window.__plano.openHojas()"); pg.wait_for_timeout(400)
    t = pg.inner_text('#dlg')
    chk('dice con qué lado del escalímetro se mide', 'Ahora: 1:50. Imprime al 100 % y mide con el lado 1:50 del escalímetro' in t, t[-700:])
    chips = pg.eval_on_selector_all('#dlg button[aria-label^="Escala 1:"]', 'b=>b.map(x=>x.textContent)')
    chk('ofrece 1:20, 25, 50, 75, 100, 125, 200, 250 y 500', chips == ['1:20', '1:25', '1:50', '1:75', '1:100', '1:125', '1:200', '1:250', '1:500'], chips)
    inp = pg.locator('#dlg input[aria-label="Otra escala: 1 a cuánto"]'); inp.fill('60'); inp.press('Enter'); pg.wait_for_timeout(500)
    chk('una escala escrita a mano se respeta', abs(N(e.S()['ppm']) - 60) < .01, e.S()['ppm'])
    pg.evaluate("window.__plano.openHojas()"); pg.wait_for_timeout(400)
    chk('y avisa que esa no está en el escalímetro', 'Ahora: 1:60. Esa no viene en el escalímetro' in pg.inner_text('#dlg'))
    pg.reload(); pg.wait_for_timeout(1200)
    chk('al volver a abrir sigue a 1:60', abs(N(e.S()['ppm']) - 60) < .01, e.S()['ppm'])
    chk('sin errores', not e.errs, e.errs[:3])
    e.b.close()

print('t_escal: %d bien, %d fallas' % tuple(bien))
