import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
RECT="""(id)=>{const e=document.getElementById(id);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();if(!r.width)return null;return [r.left,r.top,r.right,r.bottom]}"""
def inter(a,b):
    if not a or not b: return False
    return not (a[2]<=b[0] or b[2]<=a[0] or a[3]<=b[1] or b[3]<=a[1])
with sync_playwright() as p:
    for (w,h) in [(360,740),(390,844),(412,915)]:
        e=Ed(p,w=w,h=h).open(700); pg=e.pg
        lay=pg.evaluate(RECT,'layBtn')
        e.tool('t120'); pg.wait_for_timeout(120)
        hint=pg.evaluate(RECT,'hint')
        chk('hint visible %d'%w, hint is not None)
        chk('hint does not touch Capas %d'%w, not inter(hint,lay), (hint,lay))
        e.tool('select'); pg.wait_for_timeout(80)
        # texto seleccionado + foco en el campo → la tarjeta sube
        tp=None
        for t in e.S()['txts']:
            for dx in range(0,60,3):
                for dy in (-4,-2,0,2,4):
                    q=pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[t['x']+dx,t['y']+dy])
                    if q and q['kind']=='txt' and q['id']==t['id']: tp=(t['x']+dx,t['y']+dy);break
                if tp:break
            if tp:break
        e.tap(*tp); pg.wait_for_timeout(100)
        pg.click('#insp input[type=text]'); pg.wait_for_timeout(250)
        cls=pg.evaluate("document.getElementById('insp').className")
        card=pg.evaluate(RECT,'insp')
        chk('card goes to top when typing %d'%w, 'top' in cls, cls)
        chk('top card does not cover Capas %d'%w, not inter(card,lay), (card,lay))
        chk('Capas still tappable %d'%w, pg.evaluate("([x,y])=>{const el=document.elementFromPoint(x,y);return !!el&&(el.id==='layBtn'||!!el.closest('#layBtn'))}",[(lay[0]+lay[2])/2,(lay[1]+lay[3])/2]))
        e.shot('lay2_top_%d'%w)
        pg.keyboard.press('Escape'); pg.evaluate("document.activeElement&&document.activeElement.blur()"); pg.wait_for_timeout(300)
        # panel de capas dentro de la pantalla
        pg.click('#layBtn'); pg.wait_for_timeout(120)
        pan=pg.evaluate(RECT,'layers')
        chk('panel inside screen %d'%w, pan and pan[0]>=0 and pan[2]<=w and pan[3]<=h-70, pan)
        e.shot('lay2_panel_%d'%w)
        chk('no errors %d'%w, not [q for q in e.errs if 'accounts.google' not in str(q)], e.errs)
        e.close()
print('FALLAS:',fails if fails else 'ninguna')
