import sys, json, os, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, tol=0.06): return a is not None and abs(a - b) <= tol

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
base = json.load(open(CASA, encoding='utf-8'))['plano']
TAB = (432.7, 654)          # el tablero de la casa de prueba (px); ppm 84

def plan(motores=(), granja=None, med=True, ad=None):
    pl = copy.deepcopy(base)
    n = 900
    if med: pl['syms'].append({'id': 's899', 't': 'med', 'x': round(TAB[0] - 2 * 84, 1), 'y': TAB[1]})
    for i, m in enumerate(motores):
        d = {'id': 's%d' % (n + i), 'x': 640 + 60 * i, 'y': 700}
        d.update(m); pl['syms'].append(d)
    if granja:
        pl['syms'].append({'id': 's980', 't': 'tab', 'x': 1500, 'y': 654, 'gr': 1, 'gd': granja['gd']})
        for i, m in enumerate(granja['mot']):
            d = {'id': 's%d' % (981 + i), 'x': 1560 + 60 * i, 'y': 700}
            d.update(m); pl['syms'].append(d)
    if ad is not None: pl['par']['ad'] = ad
    return pl

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl): api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(300)
    calc = lambda: api("window.__plano.calc()")
    def circ_de(C, ref_label):
        for c in C['circuits']:
            if c['label'] == ref_label: return c
        return None

    # ---------- 1) los símbolos existen y se dibujan
    load(plan([{'t': 'mot1', 'mh': 2}, {'t': 'mot3'}, {'t': 'masa'}, {'t': 'moli'}, {'t': 'pica'}, {'t': 'mezc'}]))
    S = e.S()
    ok('los 6 motores quedaron en el plano', len([s for s in S['syms'] if s['t'] in ('mot1', 'mot3', 'masa', 'moli', 'pica', 'mezc')]) == 6)
    api("window.__plano.flush()")
    ok('el plano los dibuja sin errores', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    refs = api("window.__plano.refs()") if False else None
    html = pg.evaluate("document.getElementById('svg').outerHTML")
    ok('salen los letreros «2 hp», «3 hp +VFD» y «5 hp +rot.»', '2 hp' in html and '3 hp +VFD' in html and '5 hp +rot.' in html)

    # ---------- 2) motor monofásico de 2 hp a 230 V
    load(plan([{'t': 'mot1', 'mh': 2}]))
    C = calc()
    c = C['circuits'][-1]
    ok('es un circuito de motor con 12 A (tabla 430.248)', c['mot'] and near(c['mot']['big']['fla'], 12) and near(c['I'], 12), (c['I'], c['mot'] and c['mot']['big']['fla']))
    ok('cable ≥ 125 % = 15 A → #12; pastilla hasta 250 % = 30 A → 2 polos', c['cab'] == '12' and c['brk'] == '2p30' and c['v'] == 240, (c['cab'], c['brk'], c['v']))
    ok('el motor no marca «cable corto» ni «sobrecargado»', c['st'] == 'bien' and c['lv'] == 0, (c['st'], c['msgs']))
    ok('la carga del motor son 12 A × 240 V = 2880 VA', c['va'] == 2880, c['va'])

    # ---------- 3) 5 hp monofásico: 28 A → cable 35 A (#8), pastilla 70 A
    load(plan([{'t': 'pica', 'mh': 5, 'mf': 1}]))
    c = calc()['circuits'][-1]
    ok('5 hp monofásico: 28 A, #8 y 2 polos 70 A', near(c['I'], 28) and c['cab'] == '8' and c['brk'] == '2p70', (c['I'], c['cab'], c['brk']))
    ok('una pastilla de 70 A con cable #8 no se marca como cable corto (430.52)', c['st'] == 'bien', (c['st'], c['msgs']))

    # ---------- 4) 3 hp trifásico con variador: entrada ≈ 1.73 × 1.15 × 9.6 = 19.1 A
    load(plan([{'t': 'mot3', 'mh': 3}]))
    c = calc()['circuits'][-1]
    m = c['mot']['big']
    ok('3 hp trifásico: 9.6 A de la tabla 430.250', near(m['fla'], 9.6), m['fla'])
    ok('entrada del variador ≈ 19.1 A, estimada', near(m['iin'], 19.1) and m['est'], (m['iin'], m['est']))
    ok('cable de entrada 125 % = 23.9 A → #10 (60 °C: #12 aguanta 20 A); pastilla 125 % → 2 polos 25 A (455.7)', c['cab'] == '10' and c['brk'] == '2p25', (c['cab'], c['brk']))
    ok('del variador al motor #12 y desconectador de 30 A', m['cabM'] == '12' and m['sw'] == 30, (m['cabM'], m['sw']))
    # con la placa del convertidor
    load(plan([{'t': 'mot3', 'mh': 3, 'mc': 'rot', 'mi': 30}]))
    c = calc()['circuits'][-1]
    m = c['mot']['big']
    ok('con la entrada de la placa (30 A): cable 37.5 A → #8 y pastilla 2 polos 40 A', near(m['iin'], 30) and not m['est'] and c['cab'] == '8' and c['brk'] == '2p40', (m['iin'], m['est'], c['cab'], c['brk']))
    # 15 hp: cables gruesos y su calibre sale en la lista
    load(plan([{'t': 'moli', 'mh': 15, 'mc': 'vfd'}]))
    C = calc(); c = C['circuits'][-1]
    ok('15 hp trifásico con variador: entrada 83.6 A → cable ≥ 104.5 A = #1', near(c['mot']['big']['iin'], 83.6) and c['cab'] == '1', (c['mot']['big']['iin'], c['cab']))
    B = api("window.__plano.bom()")
    tit = [s['title'] for s in B['sections']]
    ok('la lista trae la sección de motores y el cable grueso', any(t.startswith('I · Motores') for t in tit) and any('#1' in r['d'] and 'THHN' in r['d'] for s in B['sections'] for r in s['rows']), tit)
    rows = [r['d'] for s in B['sections'] if s['title'].startswith('I ·') for r in s['rows']]
    ok('con desconectador, variador y flexible hermético', any('Desconectador' in d for d in rows) and any('Variador' in d for d in rows) and any('flexible' in d for d in rows), rows)

    # ---------- 5) la tarjeta en Cargas
    load(plan([{'t': 'mot1', 'mh': 2}, {'t': 'mot3', 'mh': 3}]))
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segCar'); pg.wait_for_timeout(300)
    t = pg.inner_text('#carPage')
    ok('Cargas dice la tabla 430.248 y 430.250 con sus cifras', '430.248' in t and '430.250' in t and '12 A de la tabla' in t, t[:100])
    ok('Cargas habla del convertidor y de la regla 455.7', 'variador' in t and '455.7' in t)
    ok('trae el botón de normas', pg.locator('#carPage button:has-text("Normas y cálculos")').count() == 1)
    pg.click('#carPage button:has-text("Normas y cálculos")'); pg.wait_for_timeout(250)
    d = pg.inner_text('#dlg')
    ok('la guía de normas abre con NEC, NFPA 79, NFPA 61 y NFPA 80', all(x in d for x in ['430.22', '455.6', '220.102', 'NFPA 79', 'NFPA 61', 'NFPA 80', 'Energuate']), d[:80])
    pg.click('#dlg .acts button:has-text("Cerrar")'); pg.wait_for_timeout(150)
    e.shot('motores_cargas')

    # ---------- 6) la barra de la pieza
    pg.click('#tabPlan'); pg.wait_for_timeout(200)
    api("window.__plano.selOne('sym:s900')"); pg.wait_for_timeout(300)
    ins = pg.inner_text('#insp')
    ok('al elegir el motor salen sus hp y su alimentación', pg.locator('#insp select[aria-label="Potencia del motor en hp"]').count() == 1 and pg.locator('#insp select[aria-label^="Alimentación del motor"]').count() == 1, ins[:80])
    pg.select_option('#insp select[aria-label="Potencia del motor en hp"]', '5'); pg.wait_for_timeout(250)
    ok('cambiar a 5 hp lo guarda en la pieza', [s for s in e.S()['syms'] if s['id'] == 's900'][0].get('mh') == 5)
    pg.select_option('#insp select[aria-label^="Alimentación del motor"]', 'rot'); pg.wait_for_timeout(250)
    s0 = [s for s in e.S()['syms'] if s['id'] == 's900'][0]
    ok('3 fases con rotativo: mf 3, mc rot', s0.get('mf') == 3 and s0.get('mc') == 'rot', s0)
    ok('con 3 fases sale el campo de la entrada del convertidor', pg.locator('#insp input[aria-label^="Corriente de entrada"]').count() == 1)
    pg.fill('#insp input[aria-label^="Corriente de entrada"]', '28'); pg.press('#insp input[aria-label^="Corriente de entrada"]', 'Enter'); pg.wait_for_timeout(250)
    ok('la entrada de la placa se guarda', [s for s in e.S()['syms'] if s['id'] == 's900'][0].get('mi') == 28)
    e.shot('motores_barra')
    pg.select_option('#insp select[aria-label^="Alimentación del motor"]', '1-115'); pg.wait_for_timeout(250)
    s0 = [s for s in e.S()['syms'] if s['id'] == 's900'][0]
    ok('volver a monofásico 115 V quita lo del convertidor', s0.get('mf') == 1 and s0.get('mv') == 115 and 'mc' not in s0 and 'mi' not in s0, s0)
    c = [x for x in calc()['circuits'] if x['mot']][0]
    ok('5 hp a 115 V: 56 A, pastilla de 1 polo de 150 A', near(c['I'], 56) and c['v'] == 120 and c['brk'] == '150', (c['I'], c['v'], c['brk']))

    # ---------- 7) granja: tablero aparte a 60 m del medidor
    gr = {'gd': 60, 'mot': [{'t': 'moli', 'mh': 5}, {'t': 'masa', 'mh': 3}, {'t': 'pica', 'mh': 3}]}
    load(plan([{'t': 'mot1', 'mh': 1}], granja=gr, ad=40))
    C = calc(); A = C['aco']
    ok('hay acometida con la granja', A['ok'] and len([q for q in A['per'] if q['farm']]) == 1, A and [q['farm'] for q in A['per']])
    q = [x for x in A['per'] if x['farm']][0]
    # moli 5 hp trifásico rot: fla 15.2, entrada 1.73*1.10*15.2=28.9; masa 3 hp vfd: 9.6 -> 19.1; pica 3 hp mono: 17 A
    ok('la granja usa los 60 m escritos', near(q['Lb'], 60, .01) and q['gd'] == 60, (q['Lb'], q['gd']))
    ok('demanda por la tabla 220.102: 100 % de los primeros 60 A y el resto a la mitad', q['Ib'] > 0 and q['Ib'] <= q['total'] + .3 * q['imax'] + 1e-6, (q['Ib'], q['total'], q['imax']))
    ok('su alimentador aguanta la demanda y baja del 2 %', q['amp'] >= q['Ib'] and q['vdB'] <= 2.0 + 1e-6 and not q.get('fail'), (q['cab'], q['amp'], q['vdB']))
    ok('trae pastilla estándar, tierra y tubo', q['brk'] >= q['Ib'] and q['egc'] and q['dia'], (q['brk'], q['egc'], q['dia']))
    ok('el servicio suma la casa y la granja (220.103)', abs(C['dem'] / 240 - (C['demCasa'] / 240 + C['gr']['dem'])) < .01 if 'gr' in C and C['gr'] else False, (C.get('dem'), C.get('demCasa'), C.get('gr') and C['gr'].get('dem')))
    L = api("window.__plano.acoLines()")
    ok('el texto de la acometida habla de la granja y del servicio', any('Granja' in x for x in L) and any('Servicio:' in x and '220.103' in x for x in L), L)
    # sin la marca de granja, ese tablero es otro tablero de la casa
    pl = plan([{'t': 'mot1', 'mh': 1}], granja=gr, ad=40)
    for s in pl['syms']:
        s.pop('gr', None)
    load(pl)
    ok('sin «edificio aparte» no hay granja', not [x for x in calc()['aco']['per'] if x['farm']])
    # la lista de materiales trae el alimentador, la tierra, el tubo y la varilla
    load(plan([{'t': 'mot1', 'mh': 1}], granja=gr, ad=40))
    B = api("window.__plano.bom()")
    ds = [r['d'] for s in B['sections'] if s['title'].startswith('Acometida') for r in s['rows']]
    ok('la lista trae el alimentador de la granja (cable, tierra, tubo, desconectador, varilla)', any('tablero de la granja' in x and 'Cable' in x for x in ds) and any('tierra de equipos' in x for x in ds) and any('enterrado' in x for x in ds) and any('Desconectador' in x for x in ds) and any('Varilla' in x for x in ds), ds)
    # la tarjeta de Cargas deja escribir los metros de la granja
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segCar'); pg.wait_for_timeout(300)
    ok('en Cargas hay una fila para los metros de la granja', pg.locator('#carPage .avr input[data-pid]').count() == 1)
    inp = pg.locator('#carPage .avr input[data-pid]')
    inp.fill('120'); inp.press('Enter'); pg.wait_for_timeout(300)
    ok('escribir 120 m lo guarda en el tablero', [s for s in e.S()['syms'] if s['id'] == 's980'][0].get('gd') == 120)
    q2 = [x for x in calc()['aco']['per'] if x['farm']][0]
    ok('más distancia, más cable o más caída', q2['Lb'] == 120 and (q2['vdB'] <= 2 + 1e-6) and (q2['cab'] != q['cab'] or q2['vdB'] > q['vdB']), (q['cab'], q['vdB'], q2['cab'], q2['vdB']))
    e.shot('motores_granja')

    # ---------- 8) guardar y abrir un plano con motores
    cur = e.S()
    load(cur)
    S2 = e.S()
    g = [s for s in S2['syms'] if s['id'] == 's980'][0]; mo = [s for s in S2['syms'] if s['t'] == 'moli'][0]
    ok('al volver a abrir el plano se conservan los datos de granja y de motor', g.get('gd') == 120 and g.get('gr') == 1 and mo.get('mh') == 5, (g, mo))
    sucio = copy.deepcopy(cur)
    for s in sucio['syms']:
        if s['t'] == 'moli': s.update({'mh': 99, 'mf': 7, 'mc': 'xx', 'mi': -3})
        if s['t'] == 'tab': s.update({'gd': -5, 'gr': 7})
        if s['t'] == 'luz': s['mh'] = 3
    load(sucio)
    S3 = e.S()
    m3 = [s for s in S3['syms'] if s['t'] == 'moli'][0]; g3 = [s for s in S3['syms'] if s['t'] == 'tab' and s.get('gr')][0]; l3 = [s for s in S3['syms'] if s['t'] == 'luz'][0]
    ok('los datos inválidos del motor (hp 99, fases 7, convertidor xx, entrada -3) se limpian', m3.get('mh') == 20 and 'mf' not in m3 and 'mc' not in m3 and 'mi' not in m3, m3)
    ok('en el tablero, la distancia negativa se quita y la marca queda en 1; una luz no guarda datos de motor', 'gd' not in g3 and g3.get('gr') == 1 and 'mh' not in l3, (g3, l3))

    errs = [x for x in e.errs if x[0] == 'pageerror']
    ok('sin errores de página', not errs, errs[:3])
    e.close() if hasattr(e, 'close') else None
