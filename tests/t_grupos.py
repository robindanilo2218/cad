import sys, json, os, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=True).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def S(): return json.loads(api("window.__plano.state()"))
    def pieza(coll, i): return S()[coll][i]
    def btn(t): return '#insp .bt:has-text("%s")' % t
    def has(t): return pg.query_selector('#insp .bt:text-is("%s")' % t) is not None

    ej = api("window.__plano.facilEjemplo()")
    r = api("t=>window.__plano.facil(t)", ej)
    # el ejemplo ya trae «Sala» y «Cuarto» como cuartos (no como textos): añadimos dos textos sueltos para agrupar
    pl = json.loads(r['plano'])
    pl['txts'] = pl.get('txts', []) + [
        {'id': 'tg1', 'x': 150, 'y': 120, 's': 'Sala', 'sz': 14},
        {'id': 'tg2', 'x': 520, 'y': 120, 's': 'Cuarto', 'sz': 14}]
    api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(200)
    st = S()
    sala = [t['id'] for t in st['txts'] if t['s'] == 'Sala'][0]
    cuarto = [t['id'] for t in st['txts'] if t['s'] == 'Cuarto'][0]
    t1, t2, t3 = [s['id'] for s in st['syms'] if s['t'] == 't120'][:3]

    # ---- 1) la pantalla de Varias explica cómo agrupar
    pg.click('#tools [data-tool="multi"]'); pg.wait_for_timeout(200)
    txt = pg.inner_text('#insp')
    ok('Varias vacío explica «Agrupar» y ofrece la lista de grupos', 'Agrupar' in txt and has('Grupos') and has('Todas'), txt[:120].replace('\n', ' | '))
    pg.click('#tools [data-tool="select"]'); pg.wait_for_timeout(100)

    # ---- 2) agrupar textos y un símbolo
    api("k=>window.__plano.selMulti(k)", ['txt:' + sala, 'txt:' + cuarto, 'sym:' + t1]); pg.wait_for_timeout(150)
    ok('con 3 piezas elegidas sale «Agrupar» y no «Nombre»', has('Agrupar') and not has('Nombre'), pg.inner_text('#insp')[:80].replace('\n', ' | '))
    ok('el título dice cuántas piezas y qué son', '3 piezas' in pg.inner_text('#insp .ti') and '1 símbolo, 2 textos' in pg.inner_text('#insp .ti'), pg.inner_text('#insp .ti').replace('\n', ' '))
    pg.click(btn('Agrupar')); pg.wait_for_timeout(200)
    st = S()
    g = [t for t in st['txts'] if t['id'] == sala][0].get('g')
    ok('las 3 piezas comparten el mismo grupo', g and all(x.get('g') == g for x in st['txts'] if x['id'] in (sala, cuarto)) and [x for x in st['syms'] if x['id'] == t1][0].get('g') == g, g)
    ok('el aviso dice que se agruparon', 'Agrupadas' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ok('ahora ofrece Desagrupar, Nombre y Duplicar', has('Desagrupar') and has('Nombre') and has('Duplicar') and not has('Agrupar'))
    ok('sin nombre el título dice «Grupo» y cuántas piezas', 'Grupo' in pg.inner_text('#insp .ti') and '3 piezas' in pg.inner_text('#insp .ti'), pg.inner_text('#insp .ti').replace('\n', ' '))
    ok('el botón «Nombre» está en la fila del título (no agranda la barra)', pg.query_selector('#insp .ti .hb .bt:text-is("Nombre")') is not None and api("document.getElementById('insp').offsetHeight") <= 170, api("document.getElementById('insp').offsetHeight"))

    # ---- 3) ponerle nombre
    pg.click(btn('Nombre')); pg.wait_for_timeout(200)
    ok('se abre el cuadro para el nombre', pg.is_visible('#dlg input[aria-label="Nombre del grupo"]'))
    pg.fill('#dlg input[aria-label="Nombre del grupo"]', '  Cocina  '); pg.click('#dlg .bt:has-text("Guardar")'); pg.wait_for_timeout(200)
    st = S()
    ok('el nombre se guarda en el plano (sin espacios de sobra)', st.get('gn') == {g: 'Cocina'}, st.get('gn'))
    ok('el título de la barra ya dice «Cocina»', '«Cocina»' in pg.inner_text('#insp .ti') and '3 piezas' in pg.inner_text('#insp .ti'), pg.inner_text('#insp .ti').replace('\n', ' '))
    ok('el nombre va en la copia del plano', '"gn"' in api("window.__plano.planEnvelope()"))

    # ---- 4) la lista de grupos
    api("k=>window.__plano.selMulti(k)", []); pg.click('#tools [data-tool="select"]'); pg.wait_for_timeout(100)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Grupos")'); pg.wait_for_timeout(250)
    rows = pg.query_selector_all('#dlg .vi')
    rt = pg.inner_text('#dlg')
    ok('el menú trae «Grupos…» y la lista enseña el grupo con su nombre y qué lleva', len(rows) == 1 and 'Cocina' in rt and '1 símbolo, 2 textos' in rt, rt[:160].replace('\n', ' | '))
    ok('la pantalla explica cómo agrupar, sumar y sacar', all(w in rt for w in ['Varias', 'Agrupar', 'sumarle piezas', 'Sacar del grupo']))
    pg.click('#dlg .vi .bt:has-text("Elegir")'); pg.wait_for_timeout(250)
    ms = api("window.__plano.msState()")
    ok('«Elegir» deja el grupo elegido y cierra la pantalla', ms and ms['g'] == g and ms['n'] == 3 and not pg.is_visible('#dlg'), ms)
    ok('con el grupo elegido en «Mover» se puede cambiar el nombre', has('Nombre') and has('Desagrupar'))

    # ---- 5) agregar piezas al grupo
    pg.click('#tools [data-tool="multi"]'); pg.wait_for_timeout(200)
    ok('«Varias» abajo conserva el grupo elegido para sumarle piezas', pg.query_selector('#tools .tl.on[data-tool="multi"]') is not None and api("window.__plano.msState()")['n'] == 3 and api("window.__plano.msState()")['g'] == g, api("window.__plano.msState()"))
    api("k=>window.__plano.msAdd(k)", ['sym:' + t2]); pg.wait_for_timeout(150)
    ok('con una pieza suelta de más, se puede volver a Agrupar', api("window.__plano.msState()")['n'] == 4 and api("window.__plano.msState()")['g'] is None and has('Agrupar'))
    pg.click(btn('Agrupar')); pg.wait_for_timeout(200)
    st = S()
    ok('la pieza nueva entra al mismo grupo y se queda el nombre', [x for x in st['syms'] if x['id'] == t2][0].get('g') == g and st.get('gn') == {g: 'Cocina'} and 'Cocina' in pg.inner_text('#toast'), (st.get('gn'), pg.inner_text('#toast')))
    ok('sigue habiendo un solo grupo', len(set(x.get('g') for coll in ('syms', 'txts') for x in st[coll] if x.get('g'))) == 1)

    # ---- 6) sacar piezas
    api("s=>window.__plano.selOne(s)", 'sym:' + t2); pg.wait_for_timeout(150)
    ok('una pieza del grupo elegida sola ofrece «Sacar del grupo» y dice que está en un grupo', has('Sacar del grupo') and 'en un grupo' in pg.inner_text('#insp .ti'), pg.inner_text('#insp .ti').replace('\n', ' '))
    pg.click(btn('Sacar del grupo')); pg.wait_for_timeout(200)
    st = S()
    ok('queda libre y el resto sigue en el grupo con su nombre', 'g' not in [x for x in st['syms'] if x['id'] == t2][0] and [x for x in st['txts'] if x['id'] == sala][0].get('g') == g and st.get('gn') == {g: 'Cocina'})
    ok('el aviso dice de qué grupo salió y deja Deshacer', 'Cocina' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast').replace('\n', ' '))
    api("window.__plano.selOne(%s)" % json.dumps('sym:' + t2)); pg.wait_for_timeout(100)
    ok('una pieza libre no ofrece sacar', not has('Sacar del grupo'))
    # al quedar una sola pieza, el grupo se disuelve y su nombre se va
    api("s=>window.__plano.selOne(s)", 'txt:' + cuarto); pg.click(btn('Sacar del grupo')); pg.wait_for_timeout(150)
    api("s=>window.__plano.selOne(s)", 'txt:' + sala); pg.click(btn('Sacar del grupo')); pg.wait_for_timeout(150)
    st = S()
    ok('con una sola pieza el grupo desaparece, también el nombre', all('g' not in x for coll in ('syms', 'txts') for x in st[coll]) and 'gn' not in st, st.get('gn'))
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    st = S()
    ok('Atrás devuelve el grupo con su nombre', st.get('gn') == {g: 'Cocina'} and [x for x in st['txts'] if x['id'] == sala][0].get('g') == g, st.get('gn'))

    # ---- 7) duplicar un grupo copia el nombre
    # tras «Atrás» el grupo es de 2 piezas: el texto Sala y la toma T1
    api("k=>window.__plano.selMulti(k, true)", ['txt:' + sala, 'sym:' + t3]); pg.wait_for_timeout(100)
    ms = api("window.__plano.msState()")
    ok('un grupo más una pieza suelta no cuenta como el grupo entero', ms and ms['g'] is None, ms)
    api("k=>window.__plano.selMulti(k, true)", ['txt:' + sala, 'sym:' + t1]); pg.wait_for_timeout(100)
    ms = api("window.__plano.msState()")
    ok('el grupo entero sí', ms and ms['g'] == g and ms['n'] == 2, ms)
    pg.click(btn('Duplicar')); pg.wait_for_timeout(250)
    st = S()
    ng = set(x.get('g') for coll in ('syms', 'txts') for x in st[coll] if x.get('g')) - {g}
    ok('la copia del grupo lleva su propio grupo y el nombre con «(copia)»', len(ng) == 1 and st['gn'].get(list(ng)[0]) == 'Cocina (copia)', st.get('gn'))

    # ---- 8) desde la lista: cambiar el nombre y soltar
    pg.click('#bMenu'); pg.click('#menu button:has-text("Grupos")'); pg.wait_for_timeout(250)
    ok('la lista enseña los dos grupos', len(pg.query_selector_all('#dlg .vi')) == 2, pg.inner_text('#dlg')[:100].replace('\n', ' | '))
    pg.click('#dlg .vi[data-g="%s"] .bt:has-text("Nombre")' % g); pg.wait_for_timeout(200)
    pg.fill('#dlg input[aria-label="Nombre del grupo"]', 'Sala y cuarto'); pg.press('#dlg input[aria-label="Nombre del grupo"]', 'Enter'); pg.wait_for_timeout(250)
    ok('al guardar vuelve a la lista con el nombre nuevo', pg.is_visible('#dlg') and 'Sala y cuarto' in pg.inner_text('#dlg') and S()['gn'][g] == 'Sala y cuarto', pg.inner_text('#dlg')[:80].replace('\n', ' | '))
    pg.click('#dlg .vi[data-g="%s"] .bt:has-text("Soltar")' % g); pg.wait_for_timeout(250)
    st = S()
    ok('«Soltar» deja libres sus piezas y la lista se actualiza', len(pg.query_selector_all('#dlg .vi')) == 1 and all(x.get('g') != g for coll in ('syms', 'txts') for x in st[coll]) and g not in st.get('gn', {}), pg.inner_text('#dlg')[:80].replace('\n', ' | '))
    pg.click('#dlg .vi .bt:has-text("Soltar")'); pg.wait_for_timeout(200)
    ok('sin grupos la lista lo dice', 'Todavía no hay grupos' in pg.inner_text('#dlg'))
    e.shot('grupos_lista_vacia')
    pg.click('#dlg .bt:has-text("Cerrar")')

    # ---- 9) planes con nombres raros no rompen
    base = S()
    ids = [x['id'] for x in base['syms']][:6]
    for i, sid in enumerate(ids): [x for x in base['syms'] if x['id'] == sid][0]['g'] = 'g1' if i < 2 else ('g2' if i < 4 else 'g3')
    base['gn'] = {'g1': 'A', 'g2': 5, 'g3': 'x' * 100, 'nada': 'B', 'g4': ''}
    api("t=>window.__plano.load(t)", json.dumps(base)); pg.wait_for_timeout(150)
    gn = S().get('gn')
    ok('los nombres inválidos, de grupos que no existen o vacíos se limpian y los largos se recortan', gn == {'g1': 'A', 'g3': 'x' * 40}, gn)
    base['gn'] = ['raro']
    api("t=>window.__plano.load(t)", json.dumps(base)); pg.wait_for_timeout(100)
    ok('si gn no es un objeto se descarta', 'gn' not in S())

    # ---- 10) la guía lo explica
    pg.click('#bMenu'); pg.click('#menu button:has-text("Cómo se usa")'); pg.wait_for_timeout(200)
    ht = pg.inner_text('#dlg')
    ok('la guía explica elegir varias, agrupar, nombrar, sumar y sacar', all(w in ht for w in ['Elegir varias', 'Agrupar', 'Nombre', 'sumarle piezas', 'Sacar del grupo', 'Grupos']), '')
    pg.click('#dlg .bt:has-text("Entendido")')
    ok('sin errores de página', errs == [] and not e.errs, (errs[:2], e.errs[:2]))
    e.close()
