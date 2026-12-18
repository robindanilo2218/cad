import sys, json, subprocess, math; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
PFX = dict(ac='AC',vent='VT',ext='EX',ducha='DU',cal='CA',bomba='BO',est='ES',sw2='SD',sw3='SC',gfci='TG',tv='TV',dat='DT',apl='LP',ref='RE',emerg='LE',lin='LL',timb='TM',caja='CP',med='ME')
ORDER = list(PFX.keys())
SAL = [t for t in ORDER if t not in ('tv','dat','timb','caja','med')]
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(900)
    pg = e.pg
    ok('AC button exists in the tool bar', pg.locator('#tools [data-tool="ac"]').count()==1)
    ok('Más button exists', pg.locator('#tools [data-tool="mas"]').count()==1)
    r = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    spots = []
    for y in range(150, 1180, 55):
        for x in range(140, 1300, 70):
            cx_, cy_ = e.c(x, y)
            if not (r[0]+25<cx_<r[0]+r[2]-25 and r[1]+60<cy_<r[1]+r[3]-60): continue
            pts = [(x+dx, y+dy) for dx in (-26,0,26) for dy in (-26,0,26)]
            if all(pg.evaluate("(a)=>!window.__plano.pick(a[0],a[1],true)", list(q)) for q in pts): spots.append((x,y))
    print('free spots', len(spots))
    ok('enough free spots', len(spots)>=22, len(spots))
    base = len(e.S()['syms'])
    # AC from the toolbar
    e.tool('ac'); e.tap(*spots[0])
    S = e.S(); ac = [s for s in S['syms'] if s['t']=='ac']
    ok('AC placed from the bar', len(ac)==1, len(ac))
    ok('toast says AC1 agregado', 'AC1 agregado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    # palette
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(120)
    ok('palette opens with 28 symbols (22 + the 6 de motores y granja; with the registry boxes) + the gradas y muebles', pg.locator('#dlg .pb:not([data-obj]):not([data-tpl])').count()==28 and pg.locator('#dlg .pb[data-obj]').count()>=20, (pg.locator('#dlg .pb:not([data-obj]):not([data-tpl])').count(), pg.locator('#dlg .pb[data-obj]').count()))
    ok('palette also brings the 15 muebles con despiece and the water/drain symbols', pg.locator('#dlg .pb[data-tpl]').count()==15 and pg.locator('#dlg .pb[data-obj^="h-"]').count()==16, (pg.locator('#dlg .pb[data-tpl]').count(), pg.locator('#dlg .pb[data-obj^="h-"]').count()))
    names = [pg.locator('#dlg .pb').nth(i).inner_text().strip() for i in range(pg.locator('#dlg .pb').count())]
    print(names)
    ok('palette has group titles (6 de símbolos + «Gradas y muebles» con los suyos)', pg.locator('#dlg .sec').count()>=7 and 'Gradas y muebles' in pg.inner_text('#dlg'), pg.locator('#dlg .sec').count())
    e.shot('symx_palette')
    pg.click('#dlg .pb[data-sym="vent"]'); pg.wait_for_timeout(100)
    ok('dialog closes and tool is vent', e.st()['tool']=='vent' and pg.evaluate("document.getElementById('dlg').hidden"), e.st()['tool'])
    mas = pg.inner_text('#tools [data-tool="mas"]'); cls = pg.get_attribute('#tools [data-tool="mas"]','class')
    ok('Más button shows the chosen symbol and is on', 'Ventil' in mas and 'on' in cls.split(), (mas, cls))
    ok('hint says what to do', 'ventilador de techo' in pg.inner_text('#hint'), pg.inner_text('#hint'))
    e.tap(*spots[1])
    i = 2
    for t in ORDER:
        if t in ('ac','vent'): continue
        pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(60)
        pg.click('#dlg .pb[data-sym="%s"]' % t); pg.wait_for_timeout(40)
        e.tap(*spots[i]); i += 1
    e.tool('select')
    S = e.S()
    ok('19 new symbols placed', len(S['syms'])==base+19, len(S['syms'])-base)
    ok('every type once', all(len([s for s in S['syms'] if s['t']==t])==1 for t in ORDER))
    B = pg.evaluate("window.__plano.bom()")
    rows = {r['k']:r for sec in B['sections'] for r in sec['rows']}
    ok('numbering prefixes', all(rows[t]['r']==PFX[t]+'1' for t in ORDER), {t:rows[t]['r'] for t in ORDER if rows[t]['r']!=PFX[t]+'1'})
    ok('salidas = 16 + 14', B['salidas']==30, B['salidas'])
    ok('badge shows salidas', pg.inner_text('#badge').strip()=='30', pg.inner_text('#badge'))
    ok('cajaR = 13 + 7 especiales', rows['cajaR']['q']=='20' and '7 especiales' in rows['cajaR']['r'], rows['cajaR'])
    ok('cajaC = 5 equipos', rows['cajaC']['q']=='5', rows['cajaC'])
    ok('cajaO = 3 + 5', rows['cajaO']['q']=='8', rows['cajaO'])
    ok('placas especiales = 5', rows['plX']['q']=='5', rows.get('plX'))
    m = S['par']['m']; mar = 1+S['par']['mar']/100
    rutas = 30+3
    ok('tubo uses salidas + baja tensión', rows['tubo']['q']=='~%d' % math.ceil(rutas*m*mar/2-1e-9), rows['tubo'])
    up10 = lambda x: math.ceil(x/10-1e-9)*10
    ok('cable #12 (10 tomas + gfci + bomba)', rows['c12']['q']=='~%d m' % up10(12*m*3*mar), rows['c12'])
    ok('cable #14 (3 luces + 3 sw + 8 extras)', rows['c14']['q']=='~%d m' % up10(14*m*3*mar), rows['c14'])
    ok('cable #10 (ac, ducha, calentador)', rows['c10']['q']=='~%d m' % up10(3*m*3*mar) and '240 V: dos fases' in rows['c10']['d'], rows['c10'])
    ok('cable #8 estufa', rows['c8']['q']=='~%d m' % up10(1*m*3*mar), rows.get('c8'))
    ok('coaxial, utp, timbre', all(k in rows for k in ('rg6','utp','tim')), [k for k in ('rg6','utp','tim') if k not in rows])
    sub = [sec for sec in B['sections'] if sec['k']=='C'][0]['sub']
    print(sub)
    ok('breakers suggested include equipos', '2 polos 30 A (240 V y equipos)' in sub and '2 polos 40 A (estufa)' in sub and '20 A (bomba)' in sub and '15 A (luces)' in sub, sub)
    ok('total line mentions especiales', '8 especiales' in B['total'] or 'especiales' in B['total'], B['total'])
    # inspector
    acid = [s for s in S['syms'] if s['t']=='ac'][0]['id']
    pg.evaluate("(id)=>window.__plano.selone('sym',id)", acid); pg.wait_for_timeout(100)
    opts = pg.evaluate("[...document.querySelectorAll('#insp select option')].map(o=>o.textContent)")
    ok('type select lists base + new types', len(opts)==33 and 'Aire acondicionado' in opts, len(opts))
    ok('card title is AC1', pg.inner_text('#insp .ti span').strip()=='AC1', pg.inner_text('#insp .ti span'))
    pg.click('#insp button:has-text("Girar")'); pg.wait_for_timeout(80)
    ok('rotate 90', [s for s in e.S()['syms'] if s['id']==acid][0].get('rot')==90)
    pg.select_option('#insp select', 'ext'); pg.wait_for_timeout(100)
    ok('type can change', [s for s in e.S()['syms'] if s['id']==acid][0]['t']=='ext')
    pg.select_option('#insp select', 'ac'); pg.wait_for_timeout(100)
    pg.click('#insp button:has-text("Tachar")'); pg.wait_for_timeout(100)
    B2 = pg.evaluate("window.__plano.bom()"); rows2 = {r['k']:r for sec in B2['sections'] for r in sec['rows']}
    ok('crossed-out AC is not counted', 'ac' not in rows2 and B2['salidas']==29, (B2['salidas'], 'ac' in rows2))
    pg.click('#insp button:has-text("Contar")'); pg.wait_for_timeout(100)
    ok('counted again', 'ac' in {r['k'] for sec in pg.evaluate("window.__plano.bom()")['sections'] for r in sec['rows']})
    # duplicate keeps the type
    pg.click('#insp button:has-text("Duplicar")'); pg.wait_for_timeout(100)
    ok('duplicate is another AC (AC2)', len([s for s in e.S()['syms'] if s['t']=='ac'])==2)
    pg.click('#insp button:has-text("Borrar")'); pg.wait_for_timeout(100)
    ok('delete works', len([s for s in e.S()['syms'] if s['t']=='ac'])==1)
    # measures + DXF
    M = pg.evaluate("window.__plano.meas()")
    ok('measures lists all symbols', len(M['syms'])==len(e.S()['syms']), len(M['syms']))
    dxf = pg.evaluate("window.__plano.dxf('m')")
    open('/tmp/symx.dxf','w',newline='').write(dxf)
    import ezdxf
    doc = ezdxf.readfile('/tmp/symx.dxf'); msp = doc.modelspace()
    ok('DXF has the EQUIPOS layer', 'EQUIPOS' in doc.layers)
    from collections import Counter
    cnt = Counter((x.dxftype(), x.dxf.layer) for x in msp)
    ok('EQUIPOS layer has drawn shapes', cnt[('LINE','EQUIPOS')]>0 and cnt[('CIRCLE','EQUIPOS')]>0 and cnt[('TEXT','EQUIPOS')]>0, {k:v for k,v in cnt.items() if k[1]=='EQUIPOS'})
    labs = [x.dxf.text for x in msp if x.dxftype()=='TEXT']
    ok('DXF labels include AC1 and VT1 and ME1', all(l in labs for l in ('AC1','VT1','ME1')), [l for l in ('AC1','VT1','ME1') if l not in labs])
    # persistence round trip through JSON
    st = pg.evaluate("window.__plano.state()")
    pg.evaluate("(j)=>window.__plano.load(j)", st); pg.wait_for_timeout(100)
    ok('plan with new symbols loads back', len(e.S()['syms'])==len(json.loads(st)['syms']))
    bad = json.loads(st); bad['syms'].append({'id':'sZZ','t':'zzz','x':100,'y':100,'on':1})
    pg.evaluate("(j)=>window.__plano.load(j)", bad); pg.wait_for_timeout(100)
    ok('unknown symbol type is dropped', not any(s['t']=='zzz' for s in e.S()['syms']))
    # machote with new types
    pg.evaluate("(ids)=>window.__plano.selmulti(ids.map(i=>({kind:'sym',id:i})))", [s['id'] for s in e.S()['syms'] if s['t'] in ('ac','vent')]); pg.wait_for_timeout(80)
    r = pg.evaluate("(()=>{const x=window.__plano.macSave('aire');return x})()")
    mid = pg.evaluate("window.__plano.mac().items[0].id")
    ok('machote saved with new types', r and r.get('ok'), r)
    pg.evaluate("(id)=>window.__plano.macPut(id)", mid); pg.wait_for_timeout(150)
    ok('machote placed: AC2 and VT2 exist', len([s for s in e.S()['syms'] if s['t']=='ac'])==2 and len([s for s in e.S()['syms'] if s['t']=='vent'])==2)
    # print: legend with many rows
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    pg.pdf(path='out/symx.pdf', prefer_css_page_size=True, print_background=True)
    print('errs', e.errs)
    ok('no console errors', not e.errs, e.errs)
    e.close()
txt = subprocess.run(['pdftotext','-f','1','-l','1','-layout','out/symx.pdf','-'],capture_output=True,text=True).stdout
ok('legend text in the PDF', 'Aire acondicionado' in txt and 'Leyenda' in txt, txt[-400:])
subprocess.run(['pdftoppm','-r','110','-f','1','-l','1','-png','out/symx.pdf','shots/symx_page'])
