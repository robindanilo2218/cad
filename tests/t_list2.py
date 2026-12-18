import sys, json, subprocess; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(800)
    pg = e.pg
    pg.click('#tabList'); pg.wait_for_timeout(200)
    # add extras
    for name, q in [('Abrazaderas de uña 1/2"', '40'), ('Cinta de aislar negra', '2')]:
        pg.fill('#bom .xrow input[placeholder^="Material"]', name)
        pg.fill('#bom .xrow input.xq', q)
        pg.click('#bom .xrow .add'); pg.wait_for_timeout(100)
    S = e.S(); ok('extras added', len(S['extras'])==2, S['extras'])
    ok('extra qty kept', S['extras'][0]['qty']==40)
    # stepper +
    pg.click('#bom .xrow:nth-of-type(1) button[aria-label="Más"] >> nth=0') if False else None
    btns = pg.locator('#bom .xrow button[aria-label="Más"]')
    btns.nth(1).click(); pg.wait_for_timeout(80)
    ok('stepper increments', e.S()['extras'][1]['qty']==3, e.S()['extras'][1])
    # tick a row
    pg.locator('#bom .row .ck input').first.check(); pg.wait_for_timeout(60)
    ok('tick saved', len(e.S()['ticks'])==1, e.S()['ticks'])
    # add a symbol on the plan, back to list -> counts change & tick persists
    pg.click('#tabPlan'); pg.wait_for_timeout(150)
    e.tool('t120'); e.tap(300, 330); e.tap(380, 330); e.tool('select')
    pg.click('#tabList'); pg.wait_for_timeout(200)
    q = pg.evaluate("[...document.querySelectorAll('#bom .row')].slice(0,3).map(r=>r.querySelector('.q').textContent)")
    ok('toma count updated to 12', q[0]=='12', q)
    ok('tick still there', pg.locator('#bom .row .ck input').first.is_checked())
    tot = pg.inner_text('#bom .tot'); ok('total line', '18 salidas' in tot, tot)
    # params: change m to 8
    pg.fill('#bom .par >> nth=0 >> input', '8'); pg.press('#bom .par >> nth=0 >> input','Enter'); pg.wait_for_timeout(100)
    tubo = pg.evaluate("document.querySelector('#bom [data-k=tubo] .q').textContent")
    # 18 salidas * 8 m *1.1 / 2 (tubos de 2 m) = 79.2 -> 80
    ok('tubo recomputed with 8 m', tubo in ('~80','80'), tubo)
    # notes
    pg.fill('#bom textarea', 'Ojo con la altura de las tomas\nMedir otra vez la cocina'); pg.press('#bom textarea', 'Tab'); pg.wait_for_timeout(80)
    e.shot('t_list2_a')
    # delete an extra
    pg.locator('#bom .xrow button[aria-label="Quitar"]').first.click(); pg.wait_for_timeout(80)
    ok('extra removed', len(e.S()['extras'])==1)
    # PDF with many extras => 3 pages?
    for i in range(30):
        pg.evaluate("(i)=>{const s=JSON.parse(window.__plano.state()); s.extras.push({id:'x'+i,name:'Material de prueba numero '+i+' con descripcion un poco larga para ocupar',qty:i+1}); window.__plano.load(s)}", i)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Guardar PDF")')
    for i in range(60):
        pg.wait_for_timeout(500)
        if pg.evaluate("window.__saved.length")>0: break
    sv = pg.evaluate("window.__saved[0]"); open('out/t2.pdf','wb').write(bytes(sv['bytes']))
    r = subprocess.run(['pdfinfo','out/t2.pdf'],capture_output=True,text=True); 
    print([l for l in r.stdout.splitlines() if l.startswith('Pages') or l.startswith('Page size')])
    subprocess.run(['pdftoppm','-r','50','-png','out/t2.pdf','shots/t2'])
    print('errs', e.errs)
    e.close()
