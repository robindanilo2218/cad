import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def grid_info(pg):
    return pg.evaluate("""()=>{
      const p=document.querySelector('#gDyn path.grid');
      const d=p?p.getAttribute('d'):'';
      const v=(d.match(/V/g)||[]).length, h=(d.match(/H/g)||[]).length;
      const tx=[...document.querySelectorAll('#gDyn text')].filter(t=>t.style.fill==='rgb(167, 175, 189)'||t.style.fill==='#a7afbd');
      return {has:!!p,v:v,h:h,cols:tx.filter(t=>/^[A-Z]+$/.test(t.textContent)).map(t=>t.textContent),rows:tx.filter(t=>/^\\d+$/.test(t.textContent)).map(t=>+t.textContent)}
    }""")

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    ok('el botón «Cuadrícula» está junto al zoom', pg.locator('#zGrid').count() == 1 and pg.locator('#zGrid').is_visible())
    ok('de entrada no hay cuadrícula', not grid_info(pg)['has'] and 'on' not in (pg.get_attribute('#zGrid', 'class') or ''))

    # 1 m
    pg.click('#zGrid'); pg.wait_for_timeout(250)
    g = grid_info(pg)
    ok('primer toque: cada 1 m (75 px)', pg.evaluate("window.__plano.grid()")['gm'] == 1 and pg.evaluate("window.__plano.grid()")['gs'] == 75)
    ok('11 líneas verticales y 14 horizontales en una carta', g['v'] == 11 and g['h'] == 14, g)
    ok('columnas A a L (12)', g['cols'] == list('ABCDEFGHIJKL'), g['cols'])
    ok('filas 1 a 15', g['rows'] == list(range(1, 16)), g['rows'])
    ok('el botón se ve encendido y avisa lo que hizo', 'on' in (pg.get_attribute('#zGrid', 'class') or '') and 'Cuadrícula cada 1 m' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    e.shot('cuadricula_1m')
    # 0.5 m
    pg.click('#zGrid'); pg.wait_for_timeout(250)
    g = grid_info(pg)
    ok('segundo toque: cada 0.5 m', pg.evaluate("window.__plano.grid()")['gm'] == 0.5 and g['v'] == 22 and g['h'] == 29, g)
    ok('columnas A a W (23) y filas 1 a 30', g['cols'] == [chr(65 + i) for i in range(23)] and g['rows'] == list(range(1, 31)), (g['cols'][-3:], g['rows'][-3:]))
    e.shot('cuadricula_medio')
    # 2 m
    pg.click('#zGrid'); pg.wait_for_timeout(250)
    g = grid_info(pg)
    ok('tercer toque: cada 2 m (150 px)', pg.evaluate("window.__plano.grid()")['gm'] == 2 and g['v'] == 5 and g['h'] == 7, g)
    ok('columnas A a F y filas 1 a 8', g['cols'] == list('ABCDEF') and g['rows'] == list(range(1, 9)), g)
    # nada
    pg.click('#zGrid'); pg.wait_for_timeout(250)
    ok('cuarto toque: se quita', pg.evaluate("window.__plano.grid()")['gm'] is None and not grid_info(pg)['has'] and 'quitada' in pg.inner_text('#toast'))

    # nombres de columna como hoja de cálculo
    cols = pg.evaluate("[0,25,26,27,51,52,701,702,703].map(window.__plano.grCol)")
    ok('A, Z, AA, AB, AZ, BA, ZZ, AAA, AAB', cols == ['A', 'Z', 'AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA', 'AAB'], cols)

    # Ajustes
    pg.click('#bMenu'); pg.wait_for_timeout(100); pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)
    ok('Ajustes tiene la cuadrícula con 0.5, 1, 2 y 5 m', all(('Cuadrícula de apoyo' in pg.inner_text('#dlg'), pg.locator('#dlg button', has_text=re.compile('^'+re.escape(t)+'$')).count() >= 1) for t in ['0.5 m', '1 m', '2 m', '5 m']))
    pg.locator('#dlg button', has_text=re.compile('^5 m$')).first.click(); pg.wait_for_timeout(250)
    g = grid_info(pg)
    ok('5 m: 2 líneas verticales y 2 horizontales y columnas A a C', pg.evaluate("window.__plano.grid()")['gm'] == 5 and g['v'] == 2 and g['h'] == 2 and g['cols'] == list('ABC'), g)
    ok('con una cuadrícula puesta salen las opciones de letras y de PDF', 'Letras (A, B, C…)' in pg.inner_text('#dlg') and 'La cuadrícula en el PDF' in pg.inner_text('#dlg'))
    pg.locator('#dlg button', has_text='Sin ellos').first.click(); pg.wait_for_timeout(250)
    g = grid_info(pg)
    ok('sin letras ni números: solo las líneas', g['has'] and not g['cols'] and not g['rows'] and pg.evaluate("window.__plano.grid()")['gl'] == 0, g)
    pg.locator('#dlg button', has_text='Con letras y números').first.click(); pg.wait_for_timeout(250)
    ok('con letras y números otra vez (no se guarda lo de siempre)', pg.evaluate("window.__plano.grid()")['gl'] is None and grid_info(pg)['cols'] == list('ABC'))

    # PDF
    pg.locator('#dlg button', has_text='Listo').first.click(); pg.wait_for_timeout(100)
    t0 = pg.evaluate("window.__plano.sheetTexts(0)")
    ok('por defecto la cuadrícula no sale en el PDF', not [t for t in t0['texts'] if t.get('fill') == '#a7afbd'], [t['s'] for t in t0['texts'] if t.get('fill') == '#a7afbd'][:5])
    pg.click('#bMenu'); pg.wait_for_timeout(100); pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)
    pg.locator('#dlg button', has_text='Sí sale').first.click(); pg.wait_for_timeout(250)
    pg.locator('#dlg button', has_text='Listo').first.click(); pg.wait_for_timeout(100)
    t1 = pg.evaluate("window.__plano.sheetTexts(0)")
    gt = [t['s'] for t in t1['texts'] if t.get('fill') == '#a7afbd']
    ok('con «Sí sale», las letras y números van al PDF (A, B, C y 1, 2, 3)', gt[:3] == ['A', 'B', 'C'] and '1' in gt and '3' in gt, gt)
    S = json.loads(pg.evaluate("window.__plano.state()"))
    ok('lo guardado en el plano: gm=5, gp=1', S['par'].get('gm') == 5 and S['par'].get('gp') == 1, S['par'])
    S['par']['gm'] = 0.001; S['par']['gl'] = 7; S['par']['gp'] = 0
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    P = e.S()['par']
    ok('al abrir se limpian los valores malos', 'gm' not in P and 'gl' not in P and 'gp' not in P, P)

    # pies
    S = json.loads(pg.evaluate("window.__plano.state()")); S['par']['un'] = 'ft'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    pg.click('#zGrid'); pg.wait_for_timeout(250)
    ok('en pies el primer toque es de 2 ft', abs(pg.evaluate("window.__plano.grid()")['gm'] - .6096) < 1e-6 and 'cada 2 ft' in pg.inner_text('#toast'), pg.inner_text('#toast'))

    # a una escala muy chica no se dibuja y avisa
    S = json.loads(pg.evaluate("window.__plano.state()")); S['par'].pop('un', None); S['par']['gm'] = .5; S['ppm'] = 10
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    ok('a 10 px por metro la cuadrícula de 0.5 m (5 px) no se dibuja', not grid_info(pg)['has'])
    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
