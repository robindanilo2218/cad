import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def pick(pg,x,y,any_=False): return pg.evaluate("([x,y,a])=>window.__plano.pick(x,y,a)",[x,y,any_])
def lay(pg): return pg.evaluate("window.__plano.lay()")
def row_btn(pg,name,which):   # which: 0 ocultar, 1 bloquear
    return pg.locator('#layers .lr:has-text("%s") .bt' % name).nth(which)
def free_text_point(pg,S):
    # un texto con algún punto que, estando bloqueado, no tenga nada más debajo
    for t in S['txts']:
        for dx in range(-10,120,2):
            for dy in range(-20,8,2):
                x=t['x']+dx; y=t['y']+dy
                q=pick(pg,x,y,True)
                if q and q['kind']=='txt' and q['id']==t['id'] and pick(pg,x,y,False) is None:
                    return x,y,t
    return None

with sync_playwright() as p:
    e=Ed(p).open(900); pg=e.pg
    chk('Capas button visible', pg.is_visible('#layBtn') and 'Capas' in pg.inner_text('#layBtn'))
    chk('panel closed at start', pg.is_hidden('#layers'))
    pg.click('#layBtn'); pg.wait_for_timeout(100)
    chk('panel open', pg.is_visible('#layers'))
    rows=pg.eval_on_selector_all('#layers .ln','els=>els.map(x=>x.textContent)')
    chk('ten layers (with Cajas, Recorrido, Título, Cuartos and Muebles) + the numbers, light map and boxes rows', rows==['Símbolos','Cajas','Recorrido','Título','Textos','Medidas','Ventanas','Paredes','Cuartos','Muebles','Números P y V','Mapa de luz','Caja de cada pieza'], rows)
    e.shot('lay_00_panel')
    S=e.S()
    # bloquear textos
    row_btn(pg,'Textos',1).click(); pg.wait_for_timeout(120)
    chk('texts locked', lay(pg)['lock']['txt']==1)
    chk('button caption says Bloqueada', 'Bloqueada' in pg.inner_text('#layers .lr:has-text("Textos")'))
    chk('badge shows 1', pg.inner_text('#layBtn b')=='1', pg.inner_text('#layBtn'))
    chk('locked layer drawn dim', pg.locator('#svg g[opacity="0.4"]').count()>=1)
    fp=free_text_point(pg,S)
    chk('found free point on locked text', fp is not None)
    tx,ty,t=fp
    r=pick(pg,tx,ty); chk('text no longer picked', r is None, r)
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
    chk('panel closes with Cerrar', pg.is_hidden('#layers'))
    # tocar el texto bloqueado: no se selecciona y avisa
    pg.evaluate("document.getElementById('toast').hidden=true")
    e.tap(tx,ty); pg.wait_for_timeout(100)
    chk('locked text not selected', e.st()['sel'] is None or e.st()['sel']['kind']!='txt', e.st()['sel'])
    chk('toast explains lock', 'bloqueada' in pg.inner_text('#toast') and 'Textos' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    # alinear con un texto bloqueado como referencia
    a=[s for s in S['syms'] if abs(s['y']-t['y'])>12][-1]
    e.tap(a['x'],a['y']); pg.wait_for_timeout(80)
    chk('symbol selected for align', e.st()['sel'] and e.st()['sel']['kind']=='sym', e.st()['sel'])
    pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(80)
    pg.click('#insp .adj .bt:has-text("Misma fila")'); pg.wait_for_timeout(80)
    pg.evaluate("document.getElementById('toast').hidden=true")
    e.tap(tx,ty); pg.wait_for_timeout(120)
    sa=[s for s in e.S()['syms'] if s['id']==a['id']][0]
    chk('align to locked text works', sa['y']==t['y'], (sa['y'],t['y']))
    # ocultar textos: se dibujan menos textos, pero el PDF/vista de impresión sale completo
    pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    n_before=pg.evaluate("document.querySelectorAll('#gDyn text').length")
    pg.click('#layBtn'); pg.wait_for_timeout(80)
    row_btn(pg,'Textos',0).click(); pg.wait_for_timeout(120)
    n_hidden=pg.evaluate("document.querySelectorAll('#gDyn text').length")
    chk('hidden texts not drawn', n_hidden<n_before, (n_before,n_hidden))
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(250)
    pr_hidden=pg.evaluate("document.querySelectorAll('#printRoot text').length")
    # todo libre
    pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(120)
    l=lay(pg); chk('todo libre clears', not any(l['lock'].values()) and not any(l['hide'].values()), l)
    chk('badge hidden', pg.is_hidden('#layBtn b'))
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(250)
    pr_free=pg.evaluate("document.querySelectorAll('#printRoot text').length")
    chk('print complete even when hidden', pr_hidden==pr_free and pr_free>0, (pr_hidden,pr_free))
    n_free=pg.evaluate("document.querySelectorAll('#gDyn text').length")
    chk('texts back on screen', n_free==n_before, (n_free,n_before))
    # atajos
    S=e.S()
    pg.click('#layers .lp .bt:has-text("Solo símbolos")'); pg.wait_for_timeout(120)
    l=lay(pg); chk('solo simbolos', {k:v for k,v in l['lock'].items() if not k.startswith('tub') and k not in ('fle','ter')}=={'sym':0,'box':0,'rec':1,'tit':1,'txt':1,'dim':1,'win':1,'wall':1,'room':1,'obj':1}, l['lock'])
    chk('badge 8', pg.inner_text('#layBtn b')=='8')
    nd=S['nodes'][S['walls'][0]['a']]
    r=pick(pg,nd['x']+5,nd['y']); chk('walls cannot be picked', not (r and r['kind'] in ('wall','win','txt','dim')), r)
    s0=[s for s in S['syms'] if s['id']!=a['id']][0]
    r=pick(pg,s0['x'],s0['y']); chk('symbol still picked', r and r['kind']=='sym', r)
    pg.click('#layers .lp .bt:has-text("Solo textos")'); pg.wait_for_timeout(120)
    l=lay(pg); chk('solo textos', {k:v for k,v in l['lock'].items() if not k.startswith('tub') and k not in ('fle','ter')}=={'sym':1,'box':1,'rec':1,'tit':0,'txt':0,'dim':1,'win':1,'wall':1,'room':1,'obj':1}, l['lock'])
    r=pick(pg,s0['x'],s0['y']); chk('symbol not picked in solo textos', not (r and r['kind']=='sym'), r)
    # herramienta de poner reactiva la capa
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
    pg.evaluate("document.getElementById('toast').hidden=true")
    e.tool('t120'); pg.wait_for_timeout(120)
    chk('placing tool unlocks symbols', lay(pg)['lock']['sym']==0, lay(pg))
    chk('toast says activada', 'activada' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    e.tool('select')
    # bloquear la capa de lo seleccionado quita la selección
    pg.click('#layBtn'); pg.wait_for_timeout(60)
    pg.locator('#layers .lp .bt:has-text("Todo libre")').click(); pg.wait_for_timeout(80)
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(60)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    pg.evaluate("document.getElementById('toast').hidden=true")
    e.tap(s0['x'],s0['y']); pg.wait_for_timeout(100)
    sel=e.st()['sel']
    chk('symbol selected', sel and sel['kind']=='sym', sel)
    pg.click('#layBtn'); pg.wait_for_timeout(60)
    row_btn(pg,'Símbolos',1).click(); pg.wait_for_timeout(120)
    chk('locking selected layer deselects', e.st()['sel'] is None, e.st()['sel'])
    chk('inspector hidden', pg.is_hidden('#insp'))
    # persistencia
    row_btn(pg,'Textos',1).click(); pg.wait_for_timeout(1500)   # Chromium a veces pierde lo guardado si se recarga al instante
    pg.reload(); pg.wait_for_timeout(900)
    l=lay(pg); chk('layers remembered after reload', l['lock']['txt']==1 and l['lock']['sym']==1, l)
    chk('badge after reload', pg.inner_text('#layBtn b')=='2', pg.inner_text('#layBtn'))
    chk('no page errors', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs)
    e.close()
print('FALLAS:',fails if fails else 'ninguna')
