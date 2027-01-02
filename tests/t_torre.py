import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Vista «Torre»: los niveles uno encima de otro en isométrico, y el sótano abajo en todas las cuentas de niveles.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

servir()
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    w = lambda ms=600: pg.wait_for_timeout(ms)
    api = pg.evaluate
    svg = lambda: api("(()=>{var s=document.querySelector('#sdg .casapg svg');return s?{n:s.querySelectorAll('polygon').length,h:s.innerHTML.length,t:[...s.querySelectorAll('text')].map(t=>t.textContent)}:null})()")
    chips = lambda: pg.locator('#sdg .casachips button').all_inner_texts()

    # la casa de ejemplo ya no tiene sótano: para probarlo se carga la de antes (cuatro niveles)
    import os
    api("s=>window.__plano.load(s)", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'datos', 'casa_con_sotano.json'), encoding='utf-8').read()); w(900)
    api("window.__plano.goHoja(0)"); w()

    # ---- el sótano es el nivel de abajo aunque su hoja sea la última ----
    L = api("window.__plano.nivLuz()")
    ok('la luz del sótano baja desde la planta baja', L[0]['de'] == 1 and L[0]['sube'] and L[1]['tab'] > 0, L[:2])
    api("window.__plano.openNiveles()"); w()
    ys = dict((t, y) for t, y in api("[...document.querySelectorAll('#dlg svg text')].map(t=>[t.textContent,+t.getAttribute('y')])") if t in ('Sótano', 'Planta baja', 'Tercer piso'))
    ok('«Entre niveles» dibuja el sótano abajo', ys['Sótano'] > ys['Planta baja'] > ys['Tercer piso'], ys)
    ok('y dice que a él los circuitos bajan', 'circuitos bajan desde Planta baja' in pg.inner_text('#dlg'))
    api("document.getElementById('dlg').hidden=true")

    # ---- la torre ----
    T = api("window.__plano.torre({q:'casa'})")
    ok('torre de toda la casa con los cuatro pisos, y en el PDF', T['pisos'] == 4 and T['h'] > 1200 and T['paginas'] == 9, T)
    G = api("window.__plano.torre({q:'gradas'})")
    ok('torre solo de las gradas', G and G['q'] == 'gradas' and G['h'] < T['h'], G)
    api("window.__plano.openCasa('torre')"); w(900)
    a = svg()
    pos = api("(()=>{var o={};document.querySelectorAll('#sdg .casapg svg text').forEach(t=>{if(/^(Sótano|Planta baja|Tercer piso)$/.test(t.textContent))o[t.textContent]=+t.getAttribute('y')});return o})()")
    ok('los nombres van de abajo hacia arriba', pos.get('Sótano', 0) > pos.get('Planta baja', 0) > pos.get('Tercer piso', 0) > 0, pos)
    ok('tiene las tres opciones', 'Toda la casa' in chips() and 'Solo las gradas' in chips(), chips())
    pg.click('#sdg button:has-text("Girar")'); w()
    b = svg(); ok('girar cambia el dibujo', b and b['h'] != a['h'])
    pg.click('#sdg .casabar button:has-text("Muebles")'); w()
    c = svg(); ok('sin muebles hay menos piezas', c['n'] < b['n'], (c['n'], b['n']))
    pg.click('#sdg .casabar button:has-text("Muebles")'); w(300)
    pg.click('#sdg .casachips button:has-text("Solo las gradas")'); w()
    d = svg(); ok('solo las gradas dibuja menos', d and 0 < d['n'] < a['n'], d and d['n'])
    pg.screenshot(path='shots/torre.png')
    pg.click('#sdg .sdh button.sdx'); w()

    # ---- entrar desde el ambiente y desde «Gradas y vano», y regresar ----
    ids = {r.get('n'): r['id'] for r in e.S()['rooms']}
    api("window.__plano.goHoja(1)"); w()
    ids = {r.get('n'): r['id'] for r in e.S()['rooms']}
    api("(i)=>window.__plano.ambOpen(i,'3d')", ids['Escalera']); w()
    pg.click('#sdg button.ambtorre'); w()
    ok('desde el ambiente de gradas abre la torre de las gradas', svg() is not None and 'Solo «Escalera»' in chips() and api("window.__plano.torre().q") == 'gradas', chips())
    pg.click('#sdg .sdh button.sdx'); w()
    ok('y «←» regresa al ambiente', pg.locator('#sdg button.ambtorre').count() == 1)
    pg.click('#sdg .sdh button.sdx'); w()
    gid = None
    for i in range(3):
        api("window.__plano.goHoja(%d)" % i); w(300)
        g = [o['id'] for o in e.S()['objs'] if o['t'] == 'gra']
        if g: gid = g[0]; break
    ok('el plano de ejemplo tiene gradas', gid is not None)
    if gid:
        api("(i)=>window.__plano.grOpen(i)", gid); w()
        pg.click('#sdg button.grtorre'); w()
        ok('desde «Gradas y vano» también', svg() is not None and api("window.__plano.torre().q") == 'gradas')
    ok('sin errores', not e.errs, e.errs[:3])
    e.close()
print('FALLOS:', len(fails))
