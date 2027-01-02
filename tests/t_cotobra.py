"""Cotizaciones por oficio (albañilería, tabla yeso, piso, pintura, techo, muebles, plomería, puertas, diseño) y el resumen."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
r2 = lambda x: round(x + 1e-9, 2)

with sync_playwright() as p:
    e = Ed(p, mobile=True, croquis=False, cal=True).open(900)        # la casa de ejemplo
    pg = e.pg
    co = lambda t: pg.evaluate('t=>window.__plano.cotObra(t)', t)
    box = pg.locator('#dlg .cqbox')
    def tab(n): box.locator('.cotabs button', has_text=n).click(); pg.wait_for_timeout(300)
    def chk(lab): box.get_by_label(lab, exact=True).first.click(); pg.wait_for_timeout(300)
    def pon(lab, v):
        i = box.get_by_label(lab, exact=True).first; i.fill(v); i.dispatch_event('change'); pg.wait_for_timeout(250)
    def total(): return box.locator('.cqgran').inner_text()

    pg.evaluate("document.getElementById('bCot').click()"); pg.wait_for_timeout(300)      # el botón «Cotización para el cliente»
    tabs = box.locator('.cotabs button').all_inner_texts()
    ok('una pestaña por oficio y el resumen', len(tabs) == 11 and tabs[0] == 'Electricidad' and tabs[-1] == 'Resumen', tabs)

    # ---------- albañilería
    tab('Albañilería'); a = co('alb')
    on = [l for l in a['lin'] if l['on']]
    ok('trae levantado, repello y cernido marcados; columnas y cimiento sin marcar', [l['k'] for l in on] == ['lev', 'rep', 'cer'] and any(l['k'] == 'cim' and not l['on'] for l in a['lin']), [(l['k'], l['on']) for l in a['lin']])
    ok('mano de obra = cantidad × precio de lo marcado', a['sMO'] > 0 and abs(a['sMO'] - sum(r2(l['q'] * l['p']) for l in on)) < .02, (a['sMO'], on))
    ok('con block, cemento y arena en materiales', {'blk', 'cem', 'are'} <= {m['k'] for m in a['mats']} and abs(a['total'] - a['sMO'] - a['sMat']) < .02, a['mats'])
    cem = lambda q: [m for m in q['mats'] if m['k'] == 'cem'][0]['q']
    chk('Incluir Repello (las dos caras)'); b = co('alb')
    ok('quitar un renglón quita su mano de obra y sus materiales', b['sMO'] < a['sMO'] and cem(b) < cem(a) and b['g']['alb']['off'] == {'rep': 1}, (b['sMO'], cem(b), b['g']))
    pon('Cantidad de Levantado de block', '100'); b = co('alb')
    lev = [l for l in b['lin'] if l['k'] == 'lev'][0]
    ok('la cantidad del plano se puede cambiar a mano', lev['q'] == 100 and abs(lev['t'] - 100 * lev['p']) < .01, lev)
    pon('Precio de Levantado de block', '80'); b = co('alb')
    ok('tu precio manda sobre el de referencia', [l for l in b['lin'] if l['k'] == 'lev'][0]['t'] == 8000, b['lin'][0])
    box.get_by_role('button', name='Agregar un trabajo').click(); pg.wait_for_timeout(300)
    box.get_by_label('Trabajo: qué es').fill('Banqueta'); pon('Trabajo: cantidad', '2'); pon('Trabajo: precio', '150'); c = co('alb')
    ok('un renglón agregado a mano suma', abs(c['sMO'] - b['sMO'] - 300) < .01 and any(m['d'] == 'Banqueta' for m in c['mo']), (b['sMO'], c['sMO']))
    ok('el total de la ventana es el de la cuenta', ('{:,.2f}'.format(c['total'])) in total(), (total(), c['total']))
    box.get_by_role('button', name='Los compra el cliente').click(); pg.wait_for_timeout(300); d = co('alb')
    ok('si los materiales los compra el cliente solo se cobra la mano de obra', abs(d['total'] - d['sMO'] - d['sOt']) < .01 and 'los compra usted' in d['texto'], (d['total'], d['sMO'], d['texto']))
    box.get_by_role('button', name='Ver el PDF').click(); pg.wait_for_selector('#dlg img.cqpag', timeout=30000)
    ok('sale el PDF de esa cotización', box.locator('img.cqpag').count() >= 1)
    box.get_by_role('button', name='Guardar PDF').click(); pg.wait_for_timeout(300)
    nom = pg.evaluate('window.__saved[window.__saved.length-1].filename')
    ok('con el oficio en el nombre del archivo', 'albanileria' in nom and nom.endswith('.pdf'), nom)

    # ---------- tabla yeso: los cielos se marcan por cuarto
    tab('Tabla yeso'); y = co('yeso')
    cielos = [l for l in y['lin'] if l['k'].startswith('cie:')]
    ok('ofrece el cielo de cada cuarto', len(cielos) >= 3, y['lin'])
    if cielos:
        chk('Incluir ' + cielos[0]['d']); y2 = co('yeso')
        ok('al marcar un cielo salen sus planchas y su mano de obra', y2['sMO'] > y['sMO'] and any(m['k'] == 'yp' and m['q'] > 0 for m in y2['mats']), (y2['sMO'], y2['mats']))

    # ---------- los demás oficios dan cifras con la casa de ejemplo
    tab('Techo y estructura'); t = co('techo')
    lam = [l for l in t['lin'] if l['k'].startswith('lam:')]
    ok('sin techo definido, los renglones salen sin marcar y se dice por qué', t['sMO'] == 0 and lam and not lam[0]['on'] and 'aún no defines el techo' in box.inner_text(), (t['sMO'], t['lin']))
    chk('Incluir ' + lam[0]['d']); t = co('techo')
    ok('al marcarlo salen láminas y mano de obra', t['sMO'] > 0 and any(m['k'].startswith('lam:') and m['q'] > 0 for m in t['mats']), (t['sMO'], t['mats']))
    for k, n in (('piso', 'Piso cerámico'), ('pint', 'Pintura'), ('mueb', 'Muebles'), ('plom', 'Plomería'), ('pyv', 'Puertas y ventanas'), ('dis', 'Diseño y planos')):
        tab(n); q = co(k)
        ok('%s: mano de obra del plano' % n, q['sMO'] > 0 and n.lower() in q['desc'].lower(), (q['sMO'], q['desc'], len(q['lin'])))
    d = co('piso')['desc']
    ok('la descripción suma los cuartos en un solo renglón', d.count('de piso cerámico') == 1, d)

    # ---------- niveles de precio
    tab('Pintura'); m = co('pint')['sMO']
    box.locator('.coniv button', has_text='Alto').click(); pg.wait_for_timeout(300)
    ok('«Alto» cambia los precios de ese oficio', co('pint')['sMO'] > m, (m, co('pint')['sMO']))

    # ---------- resumen
    tab('Resumen'); s = co('res'); on = [g for g in s['todos'] if g['on']]
    ok('el resumen suma lo marcado', len(on) >= 8 and abs(s['total'] - sum(g['total'] for g in on)) < .05, (s['total'], [(g['t'], g['total'], g['on']) for g in s['todos']]))
    chk('Incluir Pintura'); s2 = co('res')
    ok('y se puede quitar un oficio', abs(s['total'] - s2['total'] - co('pint')['total']) < .05, (s['total'], s2['total']))

    # ---------- lo marcado y agregado se queda en el plano
    st = pg.evaluate('window.__plano.state()')
    pg.evaluate('t=>window.__plano.load(t)', st); pg.wait_for_timeout(400)
    g = co('alb')['g']
    ok('al volver a abrir el plano siguen sus cotizaciones', g.get('alb', {}).get('mat') == 'cli' and g['alb']['q'] == {'lev': 100} and g['alb']['x'][0]['d'] == 'Banqueta' and g.get('res', {}).get('off') == {'pint': 1}, g)
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.b.close()
print('FAIL=%d' % len(fails))
