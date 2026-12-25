# Machotes de fábrica: cada uno se pone en un plano en blanco y «Revisar» no debe hallar nada más que lo propio de un cuarto suelto
from common import *
def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
BLANK = {"v":1,"seq":1,"ppm":75,"nodes":{},"walls":[],"wins":[],"syms":[],"txts":[],"dims":[],"extras":[],"ticks":{},"par":{"m":6,"mar":10},"listNotes":""}
CASOS = [('bano',1.8,2.4,{'tubos':1}), ('bano',1.5,2.05,{'tubos':1,'ducha':1}), ('bano',2.4,3,{}),
         ('cocina',3,2.8,{'tubos':1}), ('cocina',2.4,2.2,{'estufa':1}), ('cocina',4,3.2,{'tubos':1}),
         ('dorm',3.2,3.5,{}), ('dorm',2.6,2.8,{'ac':1,'tv':1}), ('dorm',4,4,{'ac':1}),
         ('sala',4,5.5,{'tv':1}), ('sala',3,4,{'tv':1,'ac':1}), ('lavan',1.8,2,{'tubos':1}), ('lavan',1.6,1.6,{'sec':1}), ('lavan',2.4,2,{'sec':1,'tubos':1})]
# un cuarto suelto da a la calle por todos lados: la luz de afuera y el tablero no son del machote
DE_SUELTO = {'tab', 'entrada', 'ext'}
with sync_playwright() as p:
    e = Ed(p).open(900); pg = e.pg
    for i,(t,w,l,o) in enumerate(CASOS):
        pg.evaluate('(s)=>window.__plano.load(s)', BLANK)
        r = pg.evaluate('([t,w,l,o])=>window.__plano.fabPon(t,w,l,o)', [t,w,l,o])
        S = e.S(); iss = pg.evaluate('window.__plano.revisar()')
        malos = [(q['c'], q['t']) for q in iss if q['sev'] == 1 and q['c'] not in DE_SUELTO]
        ok(r is True and not malos and S.get('rooms') and len(S['wins']) >= 2,
           '%s %s×%s %s: %d símbolos, %d muebles, %d tubos %s' % (t, w, l, o, len(S['syms']), len(S.get('objs', [])), len(S.get('pipes', [])), malos or ''))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
        pg.screenshot(path='shots/fab_%02d.png' % i)
    pg.evaluate('(s)=>window.__plano.load(s)', BLANK)
    pg.evaluate("window.__plano.fabPon('dorm',3.2,3.5,{})")
    pg.evaluate("window.__plano.fabTablero(25)")
    S = e.S(); ts = sorted(s['t'] for s in S['syms'])
    ok('tab' in ts and 'med' in ts and S['par']['ad'] == 25, 'tablero y medidor, acometida a 25 m')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150); pg.screenshot(path='shots/fab_tab.png')
    ok('muy chico' in pg.evaluate("window.__plano.fabArma('bano',1,1,{}).msg").lower(), 'avisa si es muy chico')
    print('errores', [x for x in e.errs if 'accounts.google' not in x[1]][:5])
    e.close()
