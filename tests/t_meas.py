import sys, json, zipfile, io, math, os; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def near(a,b,t=.011): return abs(a-b)<=t
def quiet(e): return not [x for x in e.errs if 'accounts.google' not in str(x)]
with sync_playwright() as p:
    e=Ed(p,w=390,h=844).open(700); pg=e.pg
    # --- abrir Lista > Medidas
    pg.click('#tabList'); pg.wait_for_timeout(200)
    chk('Lista shows materials first', pg.is_visible('#listPage') and pg.is_hidden('#measPage'))
    chk('segmented control visible', pg.is_visible('#segMat') and pg.is_visible('#segMed'))
    pg.click('#segMed'); pg.wait_for_timeout(250)
    chk('Medidas page visible', pg.is_visible('#measPage') and pg.is_hidden('#listPage'))
    chk('seg Medidas is on', 'on' in (pg.get_attribute('#segMed','class') or ''))
    D=pg.evaluate("window.__plano.meas()")
    chk('14 walls, 5 windows, 18 symbols, 7 dims', (len(D['walls']),len(D['wins']),len(D['syms']),len(D['dims']))==(14,5,18,7), (len(D['walls']),len(D['wins']),len(D['syms']),len(D['dims'])))
    xs=[w[k] for w in D['walls'] for k in ('x1','x2')]; ys=[w[k] for w in D['walls'] for k in ('y1','y2')]
    chk('origin at lower-left: min x = 0 and min y = 0', near(min(xs),0) and near(min(ys),0), (min(xs),min(ys)))
    chk('W and H match the extents', near(max(xs),D['W']) and near(max(ys),D['H']), (max(xs),D['W'],max(ys),D['H']))
    w15=[w for w in D['walls'] if w['id']=='w15'][0]
    chk('w15 length (397.2-156)/75', near(w15['L'],241.2/75,.002), w15['L'])
    chk('w15 is horizontal, De is the left end', w15['horiz'] and w15['x1']<w15['x2'] and near(w15['y1'],w15['y2']), w15)
    v29=[v for v in D['wins'] if v['id']=='v29'][0]
    chk('v29 desde/ancho/resto', near(v29['desde'],75.1/75,.002) and near(v29['ancho'],125.1/75,.002) and near(v29['resto'],241.2/75-75.1/75-125.1/75,.003), v29)
    chk('windows are labeled V1..V5', [v['lab'] for v in D['wins']]==['V1','V2','V3','V4','V5'], [v['lab'] for v in D['wins']])
    chk('walls are labeled P1..P14', [w['lab'] for w in D['walls']]==['P%d'%i for i in range(1,15)])
    t1=[s for s in D['syms'] if s['id']=='s34'][0]
    chk('symbol s34 coords', near(t1['x'],(172.4-156)/75,.003) and near(t1['y'],(D['H']-(238-182)/75),.003), t1)
    chk('symbol s34 has nearest wall and distance', t1['wall'].startswith('P') and t1['dist'] is not None and t1['dist']<1.5, t1)
    # --- tablas en pantalla
    tabs=pg.locator('#measPage table.mt')
    chk('4 tables in screen', tabs.count()==4, tabs.count())
    counts=[tabs.nth(i).locator('tbody tr').count() for i in range(4)]
    chk('rows 14/5/18/7', counts==[14,5,18,7], counts)
    chk('table walls first cell is P1', tabs.nth(0).locator('tbody tr').nth(0).locator('td').nth(0).inner_text()=='P1')
    chk('mini plan is drawn with numbers', pg.locator('#measPage svg.mini text').count()>=18+14+5, pg.locator('#measPage svg.mini text').count())
    chk('summary says size', 'Ocupa' in pg.inner_text('#measPage .msum'), pg.inner_text('#measPage .msum'))
    e.shot('meas_1_top')
    # --- unidades
    cell=lambda: tabs.nth(0).locator('tbody tr').nth(0).locator('td').nth(3).inner_text()
    tabs=pg.locator('#measPage table.mt')
    m_txt=cell()
    pg.click('#measPage .useg .bt:has-text("cm")'); pg.wait_for_timeout(200)
    tabs=pg.locator('#measPage table.mt'); c_txt=cell()
    pg.click('#measPage .useg .bt:has-text("mm")'); pg.wait_for_timeout(200)
    tabs=pg.locator('#measPage table.mt'); mm_txt=cell()
    chk('units change the numbers', (m_txt,c_txt,mm_txt)==('3.22','321.6','3216'), (m_txt,c_txt,mm_txt))
    pg.click('#measPage .useg .bt:has-text("m")'); pg.wait_for_timeout(200)
    pg.click('#measPage .useg .bt:text-is("m")'); pg.wait_for_timeout(200)
    # --- copiar tablas
    pg.click('#measPage .macts .bt:has-text("Copiar tablas")'); pg.wait_for_timeout(400)
    msg=pg.inner_text('#measPage .mmsg')
    chk('copy tables says something', ('copiad' in msg.lower()) or ('copiar' in msg.lower()), msg)
    # --- CSV
    csv=pg.evaluate("window.__plano.csv()")
    chk('csv has sections', 'Paredes (14)' in csv and 'Ventanas y puertas (5)' in csv and 'Símbolos (18)' in csv and 'Cotas del croquis (7)' in csv)
    chk('csv header row for walls is flat', 'Pared,De X,De Y,A X,A Y,Largo' in csv)
    chk('csv uses CRLF', '\r\n' in csv)
    pg.click('#measPage .macts .bt:has-text("Guardar CSV")'); pg.wait_for_timeout(300)
    sv=pg.evaluate("window.__saved")
    chk('csv save call', sv and sv[-1]['filename']=='Medidas para dibujar.csv' and isinstance(sv[-1]['bytes'],str) and sv[-1]['bytes'].startswith('﻿'), sv[-1]['filename'] if sv else None)
    # --- DXF
    dxf=pg.evaluate("window.__plano.dxf('m')")
    open('/tmp/plano_m.dxf','w',newline='').write(dxf)
    chk('dxf starts as R12', dxf.startswith('  0\r\nSECTION\r\n  2\r\nHEADER') and 'AC1009' in dxf and dxf.rstrip().endswith('EOF'))
    chk('dxf is pure ASCII', all(ord(c)<128 for c in dxf))
    pg.click('#measPage .macts .bt:has-text("Guardar DXF")'); pg.wait_for_timeout(500)
    sv=pg.evaluate("window.__saved")
    z=sv[-1]
    chk('dxf save goes into a zip', z['filename']=='Plano para CAD en metros.zip' and isinstance(z['bytes'],list), z['filename'])
    raw=bytes(z['bytes']); open('/tmp/plano_cad.zip','wb').write(raw)
    zf=zipfile.ZipFile(io.BytesIO(raw))
    chk('zip is valid', zf.testzip() is None)
    chk('zip has the 3 files', sorted(zf.namelist())==['Leeme.txt','Medidas.csv','Plano.dxf'], zf.namelist())
    chk('zip dxf equals generated dxf', zf.read('Plano.dxf').decode('ascii')==dxf)
    chk('zip csv has BOM and sections', zf.read('Medidas.csv').startswith(b'\xef\xbb\xbf') and b'Paredes (14)' in zf.read('Medidas.csv'))
    print('leeme:', zf.read('Leeme.txt').decode('utf-8')[:200].replace('\r\n',' | '))
    msg=pg.inner_text('#measPage .mmsg')
    chk('save message', 'Guardado' in msg, msg)
    # --- DXF con ezdxf
    import ezdxf
    from collections import Counter
    doc=ezdxf.readfile('/tmp/plano_m.dxf')
    aud=doc.audit()
    chk('ezdxf audit: no errors', len(aud.errors)==0, [str(x) for x in aud.errors][:5])
    msp=doc.modelspace()
    cnt=Counter((x.dxftype(),x.dxf.layer) for x in msp)
    print(sorted(cnt.items()))
    chk('14 wall lines', cnt[('LINE','PAREDES_EJE')]==14, cnt[('LINE','PAREDES_EJE')])
    chk('20 window lines', cnt[('LINE','VENTANAS')]==20, cnt[('LINE','VENTANAS')])
    chk('layers exist', all(n in doc.layers for n in ['PAREDES_EJE','VENTANAS','TOMAS','LUCES','INTERRUPTORES','TABLERO','TACHADOS','COTAS','TEXTOS','NUMEROS','ORIGEN']))
    chk('outlet circles = 10 on + 0 here', cnt[('CIRCLE','TOMAS')]==10, cnt[('CIRCLE','TOMAS')])
    chk('2 crossed-out symbols on TACHADOS (2 circles)', cnt[('CIRCLE','TACHADOS')]==2, cnt[('CIRCLE','TACHADOS')])
    chk('3 lights', cnt[('CIRCLE','LUCES')]==3)
    wl=[x for x in msp if x.dxftype()=='LINE' and x.dxf.layer=='PAREDES_EJE']
    wx=[v for x in wl for v in (x.dxf.start.x,x.dxf.end.x)]; wy=[v for x in wl for v in (x.dxf.start.y,x.dxf.end.y)]
    chk('dxf wall extents equal W and H', near(max(wx),D['W'],.001) and near(max(wy),D['H'],.001) and near(min(wx),0,.001) and near(min(wy),0,.001), (max(wx),D['W'],max(wy),D['H']))
    texts=[x.dxf.text for x in msp if x.dxftype()=='TEXT']
    chk('labels T1 and L1 in dxf', 'T1' in texts and 'L1' in texts and 'P1' in texts and 'V1' in texts, texts[:12])
    chk('dimension texts in dxf', '1.8 m' in texts and '40 cm' in texts, texts)
    chk('title and notes not in dxf', 'Plano eléctrico' not in ''.join(texts) and 'RGM Inc.' not in texts)
    # alineación de textos centrados
    cen=[x for x in msp if x.dxftype()=='TEXT' and x.dxf.get('halign',0)==1]
    chk('centered texts have halign', len(cen)>10, len(cen))
    # vertical text rotated (1.2 m label rot -90 -> +90 in CAD)
    rot=[x for x in msp if x.dxftype()=='TEXT' and abs(x.dxf.get('rotation',0)-90)<.01 and x.dxf.layer=='TEXTOS']
    chk('rotated plan text is +90 in CAD (was -90 in SVG)', len(rot)>=1, len(rot))
    # --- unidades en el DXF
    dxf_cm=pg.evaluate("window.__plano.dxf('cm')"); open('/tmp/plano_cm.dxf','w',newline='').write(dxf_cm)
    doc2=ezdxf.readfile('/tmp/plano_cm.dxf'); wl2=[x for x in doc2.modelspace() if x.dxftype()=='LINE' and x.dxf.layer=='PAREDES_EJE']
    chk('cm dxf is 100x', near(max(v for x in wl2 for v in (x.dxf.start.x,x.dxf.end.x)),D['W']*100,.01))
    # texto con acentos y comillas raras
    st=json.loads(pg.evaluate("window.__plano.state()")); st['txts'].append({'id':'t9001','x':300,'y':300,'s':'Baño é – 50% «x»','sz':17,'an':'start','col':'ink','hand':0,'rot':0,'ch':0,'ul':0,'jit':.7})
    pg.evaluate("(j)=>window.__plano.load(j)",json.dumps(st))
    dxf3=pg.evaluate("window.__plano.dxf('m')"); open('/tmp/plano_acc.dxf','w',newline='').write(dxf3)
    chk('accents are escaped, file stays ASCII', all(ord(c)<128 for c in dxf3) and '\\U+00F1' in dxf3, '')
    doc3=ezdxf.readfile('/tmp/plano_acc.dxf')
    from ezdxf.lldxf.encoding import decode_dxf_unicode
    t3=[decode_dxf_unicode(x.dxf.text) for x in doc3.modelspace() if x.dxftype()=='TEXT' and 'Ba' in x.dxf.text]
    print('decoded text:',t3)
    chk('ezdxf decodes the accent text', t3 and 'ñ' in t3[0] and 'é' in t3[0], t3)
    # --- números sobre el plano
    pg.click('#tabPlan'); pg.wait_for_timeout(200)
    n0=pg.locator('#svg rect[rx="5"]').count()
    pg.click('#layBtn'); pg.wait_for_timeout(100)
    pg.click('#layers .lr:has-text("Números") .bt'); pg.wait_for_timeout(150)
    n1=pg.locator('#svg rect[rx="5"]').count()
    chk('numbers off by default, 19 tags when on', n0==0 and n1==19, (n0,n1))
    pg.click('#layers .lr:has-text("Números") .bt'); pg.wait_for_timeout(150)
    chk('numbers can be turned off again', pg.locator('#svg rect[rx="5"]').count()==0)
    # pdf no lleva números
    chk('export does not include number tags', 'rx="5"' not in pg.evaluate("(()=>{window.__plano.buildPrint();return document.getElementById('printRoot').innerHTML})()"))
    # --- plano vacío
    blank=json.loads(pg.evaluate("window.__plano.state()")); 
    for k in ('walls','wins','syms','txts','dims'): blank[k]=[]
    blank['nodes']={}
    pg.evaluate("(j)=>window.__plano.load(j)",json.dumps(blank))
    pg.click('#tabList'); pg.wait_for_timeout(200)
    pg.click('#segMed'); pg.wait_for_timeout(200)
    chk('empty plan: tables say none', pg.locator('#measPage .mnone').count()==4, pg.locator('#measPage .mnone').count())
    pg.click('#measPage .macts .bt:has-text("Guardar DXF")'); pg.wait_for_timeout(300)
    chk('empty plan: DXF refuses politely', 'nada' in pg.inner_text('#measPage .mmsg'), pg.inner_text('#measPage .mmsg'))
    chk('errors', quiet(e), e.errs)
    e.close()
    # --- pantallas chicas
    for (w,h) in [(360,740),(412,915)]:
        e=Ed(p,w=w,h=h).open(700); pg=e.pg
        pg.click('#tabList'); pg.click('#segMed'); pg.wait_for_timeout(300)
        ov=pg.evaluate("(()=>{const v=document.getElementById('viewList');return [v.scrollWidth,v.clientWidth]})()")
        chk('no horizontal overflow of the list view at %d'%w, ov[0]<=ov[1]+1, ov)
        pw=pg.evaluate("(()=>{const r=document.getElementById('measPage').getBoundingClientRect();return [r.left,r.right,window.innerWidth]})()")
        chk('page fits the screen at %d'%w, pw[0]>=0 and pw[1]<=pw[2]+.5, pw)
        bt=pg.evaluate("[...document.querySelectorAll('#measPage .macts .bt')].map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),Math.round(r.top)]})")
        chk('3 action buttons inside the screen at %d'%w, all(x[1]<=w for x in bt), bt)
        e.shot('meas_w%d'%w)
        chk('errors %d'%w, quiet(e), e.errs)
        e.close()
print('FALLAS:',fails if fails else 'ninguna')
