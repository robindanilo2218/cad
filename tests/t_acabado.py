"""Capas y acabados de cada cara de las paredes de block: ventana, cuentas, Lista, cotizaciones y PDF."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=True, croquis=False, cal=True).open(900)        # la casa de ejemplo
    pg = e.pg
    co = lambda t: pg.evaluate('t=>window.__plano.cotObra(t)', t)
    lin = lambda q, k: next((l['q'] for l in q['lin'] if l['k'] == k), 0)
    ac = lambda: pg.evaluate('window.__plano.acab()')
    sh = pg.locator('#sdg')
    def toca(nombre): sh.get_by_role('button', name=nombre, exact=True).first.click(); pg.wait_for_timeout(350)
    def seg(grupo, opcion): sh.get_by_role('group', name=grupo).get_by_role('button', name=opcion).first.click(); pg.wait_for_timeout(350)

    ok('el ejemplo trae azulejo en los baños y en la pared de la cocina', lin(co('piso'), 'azu') > 30 and any(c['fin'] == {'t': 'az', 'h': 1.5} for x in ac() for c in (x['p'], x['m'])), lin(co('piso'), 'azu'))
    # para probar desde cero se le quitan los acabados propios a todas las paredes, en todos los niveles
    S = e.S()
    for h in [S] + [x for i, x in enumerate(S.get('hojas') or []) if i != S.get('cur', 0)]:
        for w_ in h.get('walls') or []: w_.pop('ac', None)
    pg.evaluate('s=>window.__plano.load(s)', json.dumps(S)); pg.wait_for_timeout(700)
    a0 = co('alb'); p0 = co('pint'); blk = lin(a0, 'lev')
    ok('de entrada todo va con repello y cernido en las dos caras', blk > 0 and abs(lin(a0, 'rep') - 2 * blk) < .1 and abs(lin(a0, 'cer') - 2 * blk) < .1 and lin(a0, 'ali') == 0 and lin(co('piso'), 'azu') == 0, a0['lin'])
    P = ac()
    ok('cada pared de block con sus dos caras nombradas', len(P) > 5 and all(q['p']['name'] != q['m']['name'] for q in P), [(q['p']['name'], q['m']['name']) for q in P][:4])
    ok('hay caras de adentro y de afuera', any(q['p']['kind'] == 'out' or q['m']['kind'] == 'out' for q in P) and any(q['p']['kind'] == 'in' and q['m']['kind'] == 'in' for q in P))

    # ---------- la ventana: una pared larga entre adentro y afuera
    w = max((q for q in P if {q['p']['kind'], q['m']['kind']} == {'in', 'out'}), key=lambda q: q['area'])
    pg.evaluate('id=>window.__plano.acabOpen(id)', w['id']); pg.wait_for_timeout(600)
    ok('abre con el dibujo de capas y los materiales', sh.locator('svg.mcapas').count() == 1 and 'Materiales de esta pared' in sh.inner_text() and 'Repello' in sh.locator('svg.mcapas').inner_html())
    pg.screenshot(path='/tmp/ver/acab1.png')
    adentro = 'p' if w['p']['kind'] == 'in' else 'm'
    ok('empieza por la cara de adentro', sh.get_by_role('group', name='Cara que ves').locator('button.on').inner_text().strip() == w[adentro]['name'], w[adentro]['name'])
    seg('Acabado', 'Azulejo'); q = [x for x in ac() if x['id'] == w['id']][0]
    az = q[adentro]['a']['azu']
    ok('azulejo: sale su área solo en esa cara', az > 0 and q[adentro]['fin']['t'] == 'az' and q['m' if adentro == 'p' else 'p']['fin']['t'] == 'rc' and q['ac'] == {adentro: {'t': 'az'}}, q)
    ok('el piso cotiza el azulejo y baja la pintura y el cernido', abs(lin(co('piso'), 'azu') - az) < .1 and lin(co('pint'), 'int') < lin(p0, 'int') and lin(co('alb'), 'cer') < 2 * blk - az + .2, (az, lin(co('piso'), 'azu')))
    ok('lo dice en la pared', 'distinta' in sh.inner_text() and 'Azulejo para pared' in sh.inner_text())
    pg.screenshot(path='/tmp/ver/acab2.png', full_page=False)
    i = sh.get_by_label('Alto del azulejo', exact=False).first; v = float(i.input_value().replace(',', '.')); i.fill(str(round(v * 2 / 3))); i.press('Enter'); pg.wait_for_timeout(350)   # en la unidad del plano
    q = [x for x in ac() if x['id'] == w['id']][0]
    ok('el alto del azulejo cambia el área', 1.1 < q[adentro]['fin']['h'] < 1.3 and q[adentro]['a']['azu'] < az, (v, q[adentro]))
    seg('Acabado', 'Visto'); toca('Pintar esta cara'); q = [x for x in ac() if x['id'] == w['id']][0]
    ok('block visto sin pintar: ni repello ni pintura en esa cara', q[adentro]['a']['rep'] == 0 and q[adentro]['a']['pint'] == 0 and lin(co('alb'), 'rep') < 2 * blk - 1, q[adentro])
    ok('el repello ya no dice «las dos caras»', any(l['k'] == 'rep' and 'dos caras' not in l['d'] for l in co('alb')['lin']))
    toca('Poner este acabado en todas las caras de adentro de la casa'); P2 = ac()
    dentro = [c for x in P2 for c in (x['p'], x['m']) if c['kind'] == 'in']
    fuera = [c for x in P2 for c in (x['p'], x['m']) if c['kind'] == 'out']
    ok('«usar en todas las caras de adentro»', all(c['fin'] == {'t': 'v', 'np': 1} for c in dentro) and all(c['fin']['t'] == 'rc' for c in fuera) and all(not x['ac'] for x in P2), (dentro[:2], fuera[:2]))
    ok('la pintura de adentro queda en cero de block y la de afuera igual', lin(co('pint'), 'ext') == lin(p0, 'ext') and lin(co('pint'), 'int') < lin(p0, 'int') * .5, (lin(co('pint'), 'int'), lin(p0, 'int')))
    seg('Acabado', 'Alisado'); toca('Pintar esta cara'); toca('Poner este acabado en todas las caras de adentro de la casa')
    a3 = co('alb')
    ok('alisado adentro: su renglón, y cernido solo afuera', lin(a3, 'ali') > 1 and lin(a3, 'cer') > 1 and abs(lin(a3, 'ali') + lin(a3, 'cer') - 2 * blk) < .2 and any(m['k'] == 'alis' for m in a3['mats']), (lin(a3, 'ali'), lin(a3, 'cer'), blk))
    toca('Poner el block, el repello, el cernido, el azulejo y la pintura en la Lista de materiales')
    rows = pg.evaluate('window.__plano.obraBOM()'); ds = ' | '.join(r['d'] for r in rows)
    ok('la Lista trae block y acabados', 'Cemento para el repello' in ds and 'Alisado preparado' in ds and 'Cernido preparado' in ds and 'Pintura' in ds, ds)
    toca('Un PDF con las dos caras de esta pared y sus materiales'); pg.wait_for_function('window.__saved && window.__saved.length>0', timeout=40000)
    toca('Un PDF con el cuadro de acabados y una hoja por pared'); pg.wait_for_function('window.__saved.length>1', timeout=120000)
    noms = pg.evaluate('window.__saved.map(f=>f.filename)')
    ok('salen los dos PDF', any('Capas' in n or 'capas' in n for n in noms) and any('cabados' in n for n in noms), noms)
    S = e.S()
    ok('se guarda con el plano', S['par']['acab']['i']['t'] == 'ra', S['par'].get('acab'))
    ok('sin errores', not e.errs, e.errs[:3])
    e.b.close()
print('FAIL=%d' % len(fails))
