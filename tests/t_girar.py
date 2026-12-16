import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
with sync_playwright() as p:
    for (w,h) in [(360,740),(390,844)]:
        e=Ed(p,w=w,h=h).open(700); pg=e.pg
        S=e.S()
        s=S['syms'][0]
        e.tap(s['x'],s['y']); pg.wait_for_timeout(100)
        chk('sym selected %d'%w, e.st()['sel'] and e.st()['sel']['kind']=='sym', e.st()['sel'])
        btn=pg.locator('#insp .bt:has-text("Girar")').first
        chk('loose Girar visible %d'%w, btn.is_visible())
        # sin abrir Ajustar, la tarjeta es de una o dos filas
        hcard=pg.evaluate("document.getElementById('insp').getBoundingClientRect().height")
        chk('card compact %d (h=%d)'%(w,hcard), hcard<=170, hcard)   # con la fila de Altura de las piezas
        chk('card within width %d'%w, pg.evaluate("(()=>{const r=document.getElementById('insp');return r.scrollWidth<=r.clientWidth+1})()"))
        btn.click(); pg.wait_for_timeout(100)
        sa=[x for x in e.S()['syms'] if x['id']==s['id']][0]
        chk('rotates 90 %d'%w, sa.get('rot')==90, sa.get('rot'))
        pg.locator('#insp .bt:has-text("Girar")').first.click(); pg.wait_for_timeout(100)
        sa=[x for x in e.S()['syms'] if x['id']==s['id']][0]
        chk('rotates 180 %d'%w, sa.get('rot')==180, sa.get('rot'))
        # Atrás del objeto deshace solo el último giro
        pg.locator('#insp .bt:has-text("Atrás")').first.click(); pg.wait_for_timeout(100)
        sa=[x for x in e.S()['syms'] if x['id']==s['id']][0]
        chk('piece back undoes last turn %d'%w, sa.get('rot')==90, sa.get('rot'))
        # un texto
        pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
        pg.evaluate("document.getElementById('toast').hidden=true")
        tp=None
        for t in e.S()['txts']:
            for dx in range(0,60,3):
                for dy in (-4,-2,0,2,4):
                    q=pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[t['x']+dx,t['y']+dy])
                    if q and q['kind']=='txt' and q['id']==t['id']: tp=(t['x']+dx,t['y']+dy,t);break
                if tp:break
            if tp:break
        chk('found text %d'%w, tp is not None)
        x,y,t=tp
        e.tap(x,y); pg.wait_for_timeout(100)
        chk('text selected %d'%w, e.st()['sel'] and e.st()['sel']['kind']=='txt', e.st()['sel'])
        pg.locator('#insp .bt:has-text("Girar")').first.click(); pg.wait_for_timeout(100)
        ta=[q for q in e.S()['txts'] if q['id']==t['id']][0]
        chk('text rotates 90 %d'%w, (ta.get('rot') or 0)%360 in (90,-270), ta.get('rot'))
        hcard=pg.evaluate("document.getElementById('insp').getBoundingClientRect().height")
        chk('text card compact %d (h=%d)'%(w,hcard), hcard<190, hcard)
        e.shot('girar_%d'%w)
        chk('no errors %d'%w, not [q for q in e.errs if 'accounts.google' not in str(q)], e.errs)
        e.close()
print('FALLAS:',fails if fails else 'ninguna')
