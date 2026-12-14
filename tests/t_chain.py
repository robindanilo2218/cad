import sys, json, io, zipfile
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
import ezdxf
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)
def S(pg): return pg.evaluate("JSON.parse(window.__plano.state())")

with sync_playwright() as p:
    ed=Ed(p).open(900); pg=ed.pg
    # plano en blanco -> cuarto 3 x 4 -> ventana, toma, luz, interruptor -> medidas -> DXF
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(200)
    s=S(pg)
    xs=[n['x'] for n in s['nodes'].values()]; ys=[n['y'] for n in s['nodes'].values()]
    x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    ed.tool('win'); ed.tap((x0+x1)/2,y0); pg.wait_for_timeout(100)
    ed.tool('t120'); ed.tap(x0+40,y0+120); pg.wait_for_timeout(80)
    ed.tool('luz'); ed.tap((x0+x1)/2,(y0+y1)/2); pg.wait_for_timeout(80)
    ed.tool('sw'); ed.tap(x1-30,y1-60); pg.wait_for_timeout(80)
    ed.tool('select')
    s=S(pg)
    chk('room + window + 3 symbols', len(s['walls'])==4 and len(s['wins'])==1 and len(s['syms'])==3, (len(s['walls']),len(s['wins']),len(s['syms'])))
    M=pg.evaluate("window.__plano.meas()")
    L=sorted(round(w['L'],2) if 'L' in w else round(w.get('len',0),2) for w in M['walls'])
    print('wall keys:',list(M['walls'][0].keys()))
    chk('4 walls: 3,3,4,4 m', L==[3.0,3.0,4.0,4.0], L)
    chk('window listed', len(M['wins'])==1)
    chk('3 symbols listed', len(M['syms'])==3)
    dd=M['dims']
    chk('2 dims with written == drawn', len(dd)==2 and all(abs((d.get('drawn') or 0)-(d.get('written') or -1))<0.011 for d in dd), dd)
    chk('size 3 x 4 (+ wall thickness aside)', abs(M['W']-3)<0.01 and abs(M['H']-4)<0.01, (M['W'],M['H']))
    # DXF
    dxf=pg.evaluate("window.__plano.dxf('m')")
    open('/tmp/chain.dxf','w',newline='').write(dxf)
    doc=ezdxf.readfile('/tmp/chain.dxf'); aud=doc.audit()
    chk('ezdxf audit clean', not aud.errors, [str(e) for e in aud.errors][:3])
    msp=doc.modelspace()
    lines=[e for e in msp if e.dxftype()=='LINE' and e.dxf.layer=='PAREDES_EJE']
    ext=[(min(min(e.dxf.start.x,e.dxf.end.x) for e in lines),max(max(e.dxf.start.x,e.dxf.end.x) for e in lines)),(min(min(e.dxf.start.y,e.dxf.end.y) for e in lines),max(max(e.dxf.start.y,e.dxf.end.y) for e in lines))]
    chk('wall extents 3 x 4 m from (0,0)', ext[0]==(0.0,3.0) and ext[1]==(0.0,4.0), ext)
    chk('window rectangle in the DXF', len([e for e in msp if e.dxf.layer=='VENTANAS'])>=4)
    chk('one outlet, one light, one switch', len([e for e in msp if e.dxftype()=='CIRCLE' and e.dxf.layer=='TOMAS'])==1 and len([e for e in msp if e.dxftype()=='CIRCLE' and e.dxf.layer=='LUCES'])==1 and len([e for e in msp if e.dxftype()=='CIRCLE' and e.dxf.layer=='INTERRUPTORES'])==1)
    # el machote de ese cuarto equipado se guarda y se vuelve a poner en otro plano en blanco
    pg.keyboard.press('Escape')
    r=pg.evaluate("window.__plano.macSave('Cuarto equipado')")
    chk('equipped room saved (whole plan)', r['ok'] and r['cap']['counts']['wall']==4 and r['cap']['counts']['sym']==3 and r['cap']['counts']['win']==1, r.get('msg') or r['cap']['counts'])
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(250)
    mid=pg.evaluate("window.__plano.mac().items[0].id")
    pg.evaluate("window.__plano.macPut(%s)"%json.dumps(mid)); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.macPut(%s)"%json.dumps(mid)); pg.wait_for_timeout(200)
    s=S(pg)
    chk('placed twice: 8 walls, 2 windows, 6 symbols', len(s['walls'])==8 and len(s['wins'])==2 and len(s['syms'])==6, (len(s['walls']),len(s['wins']),len(s['syms'])))
    M=pg.evaluate("window.__plano.meas()")
    chk('Medidas sees both rooms', len(M['walls'])==8 and len(M['wins'])==2 and len(M['syms'])==6)
    # la segunda copia no cae exactamente encima de la primera
    ns=sorted((round(n['x'],1),round(n['y'],1)) for n in s['nodes'].values())
    chk('second copy is offset, not stacked', len(set(ns))==8, ns)
    # lo mismo con Armar cuarto dos veces seguidas
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(150)
    s2=S(pg)
    ns2=sorted((round(n['x'],1),round(n['y'],1)) for n in s2['nodes'].values())
    chk('two rooms in a row are not stacked', len(s2['walls'])==8 and len(set(ns2))==8, ns2)
    pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(150)
    s3=S(pg)
    ns3=sorted((round(n['x'],1),round(n['y'],1)) for n in s3['nodes'].values())
    xs3=[n['x'] for n in s3['nodes'].values()]; ys3=[n['y'] for n in s3['nodes'].values()]
    chk('four rooms: all corners distinct and inside the sheet', len(s3['walls'])==16 and len(set(ns3))==16 and min(xs3)>=10 and max(xs3)<=840 and min(ys3)>=10 and max(ys3)<=1090, (len(set(ns3)),min(xs3),max(xs3)))
    ed.shot('chain_four_rooms')
    ed.shot('chain_two_rooms')
    z=pg.evaluate("window.__plano.dxf('cm')")
    chk('cm DXF builds', 'AC1009' in z)
    chk('no page errors', not ed.errs, ed.errs[:3])
    ed.close()
print('FALLAS:', fails if fails else 'ninguna')
