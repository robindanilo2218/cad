import sys, json, os, re, tempfile; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
servir()
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    # 0. ensureShape keeps the original sketch intact
    S0 = e.S()
    pg.evaluate("(()=>{const j=window.__plano.state(); window.__plano.load(j)})()")
    S1 = e.S()
    same = all(len(S0[k])==len(S1[k]) for k in ['syms','walls','wins','txts','dims']) and len(S0['nodes'])==len(S1['nodes'])
    ok('validation keeps sketch intact', same, {k:(len(S0[k]),len(S1[k])) for k in ['syms','walls','wins','txts','dims']})
    # 1. open dialog, save file
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")'); pg.wait_for_timeout(100)
    ok('dialog open', pg.is_visible('#dlg'))
    e.shot('t_backup_dlg')
    pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(300)
    sv = pg.evaluate("window.__saved")
    ok('file saved via downloads', len(sv)==1 and sv[0]['filename'].endswith('.json') and re.fullmatch(r'plano_electrico_\d{12}\.json', sv[0]['filename']) is not None, sv[0]['filename'] if sv else None)
    env = json.loads(bytes(sv[0]['bytes']).decode('utf-8') if isinstance(sv[0]['bytes'], list) else sv[0]['bytes'])
    ok('envelope fields', env['tipo']=='plano-electrico' and env['version']==1 and env['resumen']['salidas']==16 and len(env['plano']['syms'])==18, env['resumen'])
    open('out/copia_original.json','w').write(json.dumps(env))
    pg.click('#dlg .bt:has-text("Cerrar")')
    # 2. modify (add symbol), save second copy to file on disk
    e.tool('t120'); e.tap(300, 330); e.tool('select')
    ok('modified: 19 symbols', len(e.S()['syms'])==19)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")'); pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(300)
    sv = pg.evaluate("window.__saved"); env2 = json.loads(sv[1]['bytes'] if isinstance(sv[1]['bytes'], str) else bytes(sv[1]['bytes']).decode('utf-8'))
    ok('second copy has 19', len(env2['plano']['syms'])==19 and env2['resumen']['salidas']==17, env2['resumen'])
    open('out/copia_modificada.json','w').write(json.dumps(env2))
    pg.click('#dlg .bt:has-text("Cerrar")')
    # 3. reset to original
    pg.click('#bMenu'); pg.click('#menu button:has-text("Volver al plano de ejemplo")'); pg.click('#menu button:has-text("Toca otra vez")'); pg.wait_for_timeout(100)
    ok('reset: 18 symbols', len(e.S()['syms'])==18)
    # 4. load modified via file input
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")')
    recarga(pg, lambda: pg.set_input_files('#dlg input[type=file]', 'out/copia_modificada.json'))
    ok('file load restores 19 symbols', len(e.S()['syms'])==19, len(e.S()['syms']))
    ok('dialog closed after load', not pg.is_visible('#dlg'))
    ok('the file opens apart and says so', 'Archivo abierto como plano 2' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    p1 = pg.evaluate("JSON.parse(localStorage.getItem('plano-editor-v1')).syms.length")
    ok('the plan that was open stays saved untouched', p1 == 18 and pg.evaluate("window.__plano.slot().n") == 2, p1)
    # 5. paste path (envelope)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")')
    pg.fill('#dlg textarea.sm:not([readonly])', json.dumps(env2)); recarga(pg, lambda: pg.click('#dlg .bt:has-text("Abrir copia")'))
    ok('paste load works', len(e.S()['syms'])==19 and pg.evaluate("window.__plano.slot().n") == 3)
    # 6. paste bare state (old format)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")')
    pg.fill('#dlg textarea.sm:not([readonly])', json.dumps(env['plano'])); recarga(pg, lambda: pg.click('#dlg .bt:has-text("Abrir copia")'))
    ok('bare state load works', len(e.S()['syms'])==18 and pg.evaluate("window.__plano.slot().n") == 4)
    # 7. invalid text
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")')
    for bad in ['hola', '', '[]', '{"nodes":5}', '{"nodes":{},"walls":"x"}']:
        pg.fill('#dlg textarea.sm:not([readonly])', bad); pg.click('#dlg .bt:has-text("Abrir copia")'); pg.wait_for_timeout(80)
        msg = pg.inner_text('#dlg .msg')
        # el mensaje ahora dice qué falló en concreto (JSON mal escrito, vacío, no es un plano, sin paredes…)
        ok('invalid %r rejected' % bad, pg.is_visible('#dlg') and pg.is_visible('#dlg .msg.bad') and len(msg) > 15 and len(e.S()['syms'])==18, msg[:40])
    # 8. copy text path
    pg.click('#dlg .bt:has-text("Copiar texto")'); pg.wait_for_timeout(300)
    print('copy msg:', pg.inner_text('#dlg .msg'), '| textarea visible:', pg.is_visible('#dlg textarea[readonly]'))
    # 9. garbage items are dropped, not crashing
    junk = json.loads(json.dumps(env['plano']))
    junk['syms'].append({'id':'zz','t':'bombillo','x':1,'y':1}); junk['syms'].append({'id':'zy','t':'t120','x':'a','y':2}); junk['wins'].append({'id':'q','w':'nope','off':1,'len':2})
    junk['txts'].append({'id':'tt','x':1,'y':1,'s':5}); junk['walls'].append({'id':'wx','a':'n1','b':'ghost'})
    pg.fill('#dlg textarea.sm:not([readonly])', json.dumps(junk)); recarga(pg, lambda: pg.click('#dlg .bt:has-text("Abrir copia")'))
    S = e.S(); ok('junk dropped, rest kept', len(S['syms'])==18 and len(S['wins'])==5 and len(S['walls'])==14 and len(S['txts'])==30, (len(S['syms']),len(S['wins']),len(S['walls']),len(S['txts'])))
    print('errs', e.errs)
    e.close()

    # 10. corrupted localStorage does not break boot
    for label, val in [('not json','{{{'), ('array','[]'), ('string','"hola"'), ('bad nodes','{"nodes":{"a":{"x":"q"}},"walls":[{"id":"w1","a":"a","b":"b"}]}'), ('plausible but empty','{"nodes":{},"walls":[]}')]:
        e2 = Ed(p, mobile=False, w=900, h=1000)
        e2.pg.add_init_script("localStorage.setItem('plano-editor-v1', %s)" % json.dumps(val))
        e2.open(600)
        n = len(e2.S()['syms']) if e2.pg.evaluate("!!window.__plano") else -1
        ok('corrupt storage (%s) boots' % label, n>=0 and not e2.errs, (n, e2.errs[:1]))
        e2.close()
