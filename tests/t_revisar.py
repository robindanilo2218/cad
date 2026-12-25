import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n+(' '+str(x) if x!='' else ''))

# tres cuartos en fila: sala (4x3), baño (2x3) y cocina (3x3); puerta de la sala hacia afuera
xs=[100,500,700,1000]
nodes={}
for i,x in enumerate(xs): nodes['a%d'%i]={"x":x,"y":100}; nodes['b%d'%i]={"x":x,"y":400}
walls=[]
for i in range(3): walls+= [{"id":"t%d"%i,"a":"a%d"%i,"b":"a%d"%(i+1)},{"id":"u%d"%i,"a":"b%d"%i,"b":"b%d"%(i+1)}]
for i in range(4): walls.append({"id":"v%d"%i,"a":"a%d"%i,"b":"b%d"%i})
def plan(syms=(), objs=(), wins=None, rv=None):
    S={"v":1,"seq":500,"ppm":100,"nodes":nodes,"walls":walls,"txts":[],"dims":[],"syms":list(syms),"objs":list(objs),
       "wins":wins if wins is not None else [{"id":"d1","w":"u0","off":150,"len":90,"k":"d"}],
       "rooms":[{"id":"r1","n":"Sala","x":300,"y":250},{"id":"r2","n":"Baño","x":600,"y":250},{"id":"r3","n":"Cocina","x":850,"y":250}]}
    if rv: S["rv"]=rv
    return S
def s(i,t,x,y): return {"id":i,"t":t,"x":x,"y":y,"on":1}
with sync_playwright() as p:
    e=Ed(p,mobile=True,croquis=False,w=390,h=844,stub=False).open(1200)
    pg=e.pg
    load=lambda pl: (pg.evaluate("t=>window.__plano.load(t)",json.dumps(pl)), pg.wait_for_timeout(150))
    rv=lambda: pg.evaluate("window.__plano.revisar()")
    cats=lambda L: sorted(set(o['c'] for o in L))
    def has(L,c,txt=''): return any(o['c']==c and txt in o['t'] for o in L)
    load(plan())
    L=rv()
    ok('sin piezas: falta luz en los tres', sum(1 for o in L if o['c']=='luz')==3, [o['t'] for o in L if o['c']=='luz'])
    ok('sala y cocina sin tomas en la pared', has(L,'pared','Sala') and has(L,'pared','Cocina') and not has(L,'pared','Baño'))
    ok('puerta hacia afuera sin luz', has(L,'entrada','Sala'))
    ok('sin tablero (solo si hay piezas)', not has(L,'tab'))
    # baño con toma normal y lavamanos, cocina con gabinete sin tomas
    load(plan([s('tb','tab',115,200),s('t1','t120',515,200),s('l1','luz',300,250),s('sw1','sw',115,120)],
              [{"id":"lv","t":"lava","x":680,"y":130,"w":55,"h":45},{"id":"g1","t":"gab","x":850,"y":130,"w":240,"h":60}]))
    L=rv()
    ok('toma del baño debe ser GFCI', has(L,'gfci','Baño'), [o['t'] for o in L if o['c']=='gfci'])
    ok('falta toma junto al lavamanos', has(L,'lava'))
    ok('cubierta sin toma', has(L,'cub','Cocina'))
    ok('la sala con interruptor no avisa de interruptor', not has(L,'sw','Sala'))
    ok('sin luz: baño y cocina', sorted(o['t'].split('«')[1][:4] for o in L if o['c']=='luz')==['Baño','Coci'])
    n=pg.evaluate("window.__plano.rvTodo()"); pg.wait_for_timeout(200)
    L=rv()
    ok('arreglar todo deja cero obligatorios', not [o for o in L if o['sev']==1], (n,[o['t'] for o in L]))
    S=e.S()
    ok('la toma del baño quedó GFCI', [q['t'] for q in S['syms'] if q['id']=='t1']==['gfci'])
    nuevos=[q for q in S['syms'] if q['id'] not in ('tb','t1','l1','sw1')]
    ok('puso luces, interruptores, tomas y la luz de afuera', {'luz','sw','t120','gfci','apl'} <= set(q['t'] for q in nuevos), sorted(q['t'] for q in nuevos))
    ok('interruptores nuevos enlazados', bool(S.get('links')), S.get('links'))
    ok('las de la cubierta a 1.1 m', any(q['t']=='gfci' and q.get('ah')==1.1 for q in nuevos))
    pg.click('#bUndo') if pg.is_visible('#bUndo') else pg.click('#dtU'); pg.wait_for_timeout(200)
    ok('deshacer quita todo lo arreglado de una vez', len(e.S()['syms'])==4, len(e.S()['syms']))
    # omitir se guarda con el plano
    L=rv(); k=[o for o in L if o['c']=='gfci'][0]['k']
    pg.click('#dtRv'); pg.wait_for_timeout(300)
    pg.click('#dlg .rvit:has-text("Baño"):has-text("GFCI") button:has-text("Omitir")'); pg.wait_for_timeout(200)
    ok('omitir lo quita y queda guardado', k not in [o['k'] for o in rv()] and k in e.S().get('rv',{}).get('om',{}))
    ok('botón para mostrar omitidos', pg.locator('#dlg button:has-text("Mostrar 1 omitido")').count()==1)
    pg.click('#dlg .rvit >> nth=0 >> button:has-text("Ir")'); pg.wait_for_timeout(300)
    ok('«Ir» abre la barra de recorrido', pg.is_visible('#rvBar') and ' de ' in pg.inner_text('#rvBar'))
    t0=pg.inner_text('#rvBar'); pg.click('#rvBar button:has-text("Siguiente")'); pg.wait_for_timeout(300)
    ok('«Siguiente» pasa al otro aviso', pg.inner_text('#rvBar')!=t0)
    pg.click('#rvBar button:has-text("✕")'); ok('✕ cierra la barra', not pg.is_visible('#rvBar'))
    ok('el número del botón coincide', pg.evaluate("document.querySelector('#dtRv b').textContent")==str(sum(1 for o in rv() if o['sev']==1)))
    ok('sin errores', not e.errs, e.errs[:3])
    e.close()
