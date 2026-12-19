import sys, json
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)

def menu_item(pg, text):
    pg.click('#bMenu'); pg.wait_for_timeout(80)
    pg.click('#menu button:has-text("%s")' % text); pg.wait_for_timeout(120)

def vers(pg): return pg.evaluate("window.__plano.vers()")
def cloud_keys(pg): return sorted(k for k in pg.evaluate("Object.keys(window.__dbdocs)") if k.startswith('versiones/'))

with sync_playwright() as p:
    ed=Ed(p).open(900); pg=ed.pg
    menu_item(pg,'Versiones guardadas')
    chk('dialog open', pg.is_visible('#dlg .box'))
    chk('empty message', 'Todavía no hay versiones' in pg.inner_text('#dlg'))
    ed.shot('ver_00_empty')
    orig=ed.S()
    # guardar "original"
    pg.fill('#dlg .vname','original'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(250)
    chk('card original', pg.locator('#dlg .vi').count()==1 and 'original' in pg.inner_text('#dlg .vi'), pg.inner_text('#dlg'))
    chk('card shows salidas', '16 salidas' in pg.inner_text('#dlg .vi'), pg.inner_text('#dlg .vi'))
    chk('saved msg', 'Versión guardada' in pg.inner_text('#dlg .msg'))
    chk('stored locally', len(vers(pg)['items'])==1)
    chk('pushed to cloud', len(cloud_keys(pg))==1, cloud_keys(pg))
    chk('cloud item flagged', vers(pg)['items'][0].get('cloud')==1)
    # cerrar y cambiar el plano
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(80)
    chk('dialog closed', pg.is_hidden('#dlg'))
    n0=len(orig['syms'])
    s0=orig['syms'][0]
    ed.tap(s0['x'],s0['y']); pg.keyboard.press('Delete'); pg.wait_for_timeout(120)
    changed=ed.S(); chk('plan changed', len(changed['syms'])==n0-1)
    menu_item(pg,'Versiones guardadas')
    pg.fill('#dlg .vname','con cambios'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(250)
    names=pg.eval_on_selector_all('#dlg .vi b','els=>els.map(e=>e.textContent)')
    chk('two cards newest first', names[:2]==['con cambios','original'], names)
    ed.shot('ver_01_two')
    # abrir "original"
    pg.locator('#dlg .vi:has-text("original") .bt:has-text("Abrir")').click(); pg.wait_for_timeout(250)
    chk('dialog closed after open', pg.is_hidden('#dlg'))
    now=ed.S(); chk('original restored', len(now['syms'])==n0 and json.dumps(now['syms'],sort_keys=True)==json.dumps(orig['syms'],sort_keys=True))
    chk('toast with Deshacer', 'abierta' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    au=[x for x in vers(pg)['items'] if x['id']=='auto']
    chk('auto slot created', len(au)==1)
    chk('auto slot holds the changed plan', au and len(json.loads(au[0]['json'])['syms'])==n0-1)
    chk('auto slot in cloud', 'versiones/auto' in cloud_keys(pg), cloud_keys(pg))
    # Deshacer
    pg.click('#toast button'); pg.wait_for_timeout(200)
    back=ed.S(); chk('undo returns to changed plan', len(back['syms'])==n0-1)
    # abrir el respaldo automático desde el diálogo
    menu_item(pg,'Versiones guardadas')
    chk('auto section shown', 'Respaldo automático' in pg.inner_text('#dlg'))
    ed.shot('ver_02_auto')
    # reemplazar mismo nombre (otra mayúscula)
    before_ids=[x['id'] for x in vers(pg)['items'] if not x['auto']]
    pg.fill('#dlg .vname','CON CAMBIOS'); 
    chk('button says Reemplazar', pg.inner_text('#dlg .vrow .bt').strip()=='Reemplazar', pg.inner_text('#dlg .vrow .bt'))
    pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(250)
    named=[x for x in vers(pg)['items'] if not x['auto']]
    chk('replace keeps 2 named', len(named)==2, [x['name'] for x in named])
    chk('replace shows message', 'reemplazada' in pg.inner_text('#dlg .msg'), pg.inner_text('#dlg .msg'))
    ck=cloud_keys(pg)
    old_id=[i for i in before_ids if i not in [x['id'] for x in named]]
    chk('old doc removed from cloud', len(old_id)==1 and ('versiones/'+old_id[0]) not in ck, (old_id,ck))
    chk('no stale tombstones', vers(pg)['gone']==[], vers(pg)['gone'])
    # borrar con doble toque
    pg.locator('#dlg .vi:has-text("original") .bt:has-text("Borrar")').click(); pg.wait_for_timeout(80)
    chk('first tap arms', pg.locator('#dlg .vi:has-text("original")').count()==1 and 'otra vez' in pg.inner_text('#dlg .vi:has-text("original")'))
    pg.locator('#dlg .vi:has-text("original") .bt.red').click(); pg.wait_for_timeout(250)
    chk('deleted', pg.locator('#dlg .vi:has-text("original")').count()==0)
    chk('deleted from cloud', len([k for k in cloud_keys(pg) if k!='versiones/auto'])==1, cloud_keys(pg))
    # volver al plano de ejemplo también guarda respaldo
    pg.click('#dlg .acts .bt:has-text("Cerrar")'); pg.wait_for_timeout(80)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Volver al plano de ejemplo")'); pg.wait_for_timeout(60)
    pg.click('#menu button:has-text("Toca otra vez")'); pg.wait_for_timeout(250)
    au=[x for x in vers(pg)['items'] if x['id']=='auto']
    chk('reset saved auto backup', len(au)==1 and len(json.loads(au[0]['json'])['syms'])==n0-1)
    # el input no se desborda en 360px
    chk('no page errors', not [e for e in ed.errs if 'accounts.google' not in e[1]], ed.errs)
    ed.close()

    # --- sincronización: lo de la nube llega, lo local sin nube se sube
    ed=Ed(p,stub=False); pg=ed.pg
    pg.goto(URL); pg.wait_for_timeout(700)
    menu_item(pg,'Versiones guardadas')
    pg.fill('#dlg .vname','solo local'); pg.click('#dlg .vrow .bt'); pg.wait_for_timeout(200)
    chk('saved without cloud', len(vers(pg)['items'])==1 and vers(pg)['items'][0]['cloud']==0)
    planjson=pg.evaluate("window.__plano.state()")
    # (se cierra la primera pestaña: la nube es del plano 1, y una segunda pestaña abierta a la vez sería el plano 2, sin nube)
    import time
    pg.wait_for_timeout(1500)           # (headless: lo último guardado tarda en llegar al disco; si se cierra la única pestaña antes, se pierde)
    pg.close(); time.sleep(0.6)         # y se le da un momento al navegador para soltar la casilla 1
    # segunda página, mismo contexto (mismo localStorage), con nube que ya tiene una versión
    ed.ctx.add_init_script("window.__dbdocs={'versiones/vcloud1':%s};" % json.dumps({'v':1,'id':'vcloud1','name':'desde la nube','at':1700000000000,'n':5,'json':planjson,'auto':0}))
    ed.ctx.add_init_script(STUB)
    pg2=ed.ctx.new_page(); pg2.goto(URL); pg2.wait_for_timeout(1200)
    v2=pg2.evaluate("window.__plano.vers()")
    ids=sorted(x['id'] for x in v2['items'])
    chk('cloud version merged', 'vcloud1' in ids, ids)
    chk('local version kept', any(x['name']=='solo local' for x in v2['items']))
    ck=sorted(k for k in pg2.evaluate("Object.keys(window.__dbdocs)") if k.startswith('versiones/'))
    chk('local-only pushed to cloud', len(ck)==2, ck)
    chk('all flagged cloud', all(x['cloud']==1 for x in v2['items']), [(x['name'],x['cloud']) for x in v2['items']])
    # abrir la de la nube
    menu_item(pg2,'Versiones guardadas')
    pg2.locator('#dlg .vi:has-text("desde la nube") .bt:has-text("Abrir")').click(); pg2.wait_for_timeout(250)
    chk('open cloud version ok', pg2.is_hidden('#dlg'))
    # borrado sin nube: queda tombstone y no resucita
    pg2.evaluate("window.__dbFailDelete=true")
    menu_item(pg2,'Versiones guardadas')
    pg2.locator('#dlg .vi:has-text("desde la nube") .bt:has-text("Borrar")').click(); pg2.wait_for_timeout(60)
    pg2.locator('#dlg .vi:has-text("desde la nube") .bt.red').click(); pg2.wait_for_timeout(250)
    chk('tombstone kept when cloud delete fails', 'vcloud1' in pg2.evaluate("window.__plano.vers().gone"), pg2.evaluate("window.__plano.vers().gone"))
    chk('page errors', not [e for e in ed.errs if 'accounts.google' not in e[1]], ed.errs)
    ed.close()
print('FALLAS:',fails if fails else 'ninguna')
