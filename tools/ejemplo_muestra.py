"""Lo que hace del plano de ejemplo una muestra de la app (lo usa tools/casa_ejemplo.py; no se corre solo):
el sótano bien armado, la cochera de madera para dos autos al lado derecho del fondo y, en cada piso, algo de cada
herramienta: desayunador, arcos, celosía y malla, paredes de tablayeso y de madera, pared curva, techos, cielo falso, piso
cerámico, zonas, circuitos con nombre, una hoja de detalle, cortes guardados, cajetín y datos para la cotización.
Coordenadas en unidades del plano (110 por metro); arriba es el fondo del terreno y la calle queda abajo."""
import pathlib
import re

M = 110.0
R = [-14, -13, 'end']
L = [14, -13, 'start']
RAIZ = pathlib.Path(__file__).resolve().parent.parent

# medida de siempre de cada objeto del catálogo de la app, en metros (se lee de src/muebcat.js para no repetirla aquí)
CAT = {m[0]: (float(m[1]), float(m[2])) for m in
       re.findall(r'mbcDef\("([a-z0-9_]+)","[^"]*",([0-9.]+),([0-9.]+),', (RAIZ / 'src' / 'muebcat.js').read_text(encoding='utf-8'))}


def pies(u):
    t = u / M / 0.0254
    ft, i = int(t // 12), round(t % 12, 1)
    if i >= 12:
        ft, i = ft + 1, 0
    return "%d' %s\"" % (ft, '%g' % i)


# ------------------------------------------------------------------------------- símbolos propios (dibujo de cada pieza)
def propio(i, nombre, cat, ancho, fondo, alto, formas):
    return {'id': i, 'nombre': nombre, 'categoria': cat, 'ancho': ancho, 'fondo': fondo, 'base': 'rect',
            'formas': formas, 'mod': 1, 'alto': alto}


def ln(x1, y1, x2, y2, d=0):
    o = {'t': 'linea', 'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2}
    if d:
        o['d'] = 1
    return o


def rc(x1, y1, x2, y2, f=0):
    o = {'t': 'rect', 'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2}
    if f:
        o['f'] = 1
    return o


def el(cx, cy, rx, ry):
    return {'t': 'elipse', 'cx': cx, 'cy': cy, 'rx': rx, 'ry': ry}


def tx(x, y, s, tam):
    return {'t': 'texto', 'x': x, 'y': y, 's': s, 'tam': tam}


BANCO = propio('x-banco-trabajo', 'Mesa de trabajo con prensa', 'Taller', 2.4, 0.65, 0.9, [
    ln(-.5, -.34, .5, -.34), rc(.33, .14, .44, .42), ln(.385, .42, .385, .5), tx(-.05, .1, 'MESA DE TRABAJO', .34)])
GABINETE = propio('x-caja-herr', 'Gabinete de herramientas con ruedas', 'Taller', 1.1, 0.5, 1.0, [
    ln(-.5, -.16, .5, -.16), ln(-.5, .16, .5, .16), ln(0, -.5, 0, .5), ln(-.3, .36, -.18, .36), ln(.18, .36, .3, .36),
    tx(0, -.31, 'HERRAMIENTAS', .26)])
COMPRESOR = propio('x-compresor', 'Compresor de aire', 'Taller', 0.9, 0.45, 0.85, [
    el(-.08, 0, .38, .34), rc(.22, -.28, .46, .28), tx(-.08, 0, 'AIRE', .3)])
LLANTAS = propio('x-llantas', 'Llantas apiladas', 'Taller', 0.65, 0.65, 0.9, [el(0, 0, .46, .46), el(0, 0, .22, .22)])
ACCESO = propio('x-acceso', 'Entrada de autos', 'Exterior', 5.6, 3.4, 0.02, [
    ln(-.25, -.5, -.25, .5, 1), ln(.25, -.5, .25, .5, 1), tx(0, .06, 'ENTRADA DE AUTOS', .11)])
POZO = propio('x-pozo-ventana', 'Pozo de ventana con escalera', 'Exterior', 0.95, 1.4, 0.05, [
    ln(.22, -.34, .22, .34), ln(.4, -.34, .4, .34), ln(.22, -.2, .4, -.2), ln(.22, 0, .4, 0), ln(.22, .2, .4, .2),
    tx(-.14, -.06, 'POZO', .16), tx(-.14, .14, '+ ESCALERA', .09)])
LIBRE = propio('x-libre-tablero', 'Espacio libre frente al tablero', 'Electricidad', 0.91, 0.76, 0.02, [
    ln(-.5, -.5, .5, .5, 1), ln(-.5, .5, .5, -.5, 1), tx(0, 0, '90 cm LIBRES', .15)])
DESHUMI = propio('x-deshumidificador', 'Deshumidificador', 'Sótano', 0.4, 0.35, 0.6, [
    ln(-.3, -.2, .3, -.2), ln(-.3, 0, .3, 0), tx(0, .28, 'DH', .36)])


class Nivel:
    """un piso del plano: la planta baja vive arriba en el estado; los demás, en su hoja"""

    def __init__(self, st, i, ctx):
        self.h = st if i == 0 else st['hojas'][i]
        self.ctx = ctx

    def l(self, k):
        return self.h.setdefault(k, [])

    def uno(self, k, i):
        return [o for o in self.l(k) if o['id'] == i][0]

    def nodo(self, x, y, crear=True):
        for k, n in self.h['nodes'].items():
            if abs(n['x'] - x) < 1 and abs(n['y'] - y) < 1:
                return k
        assert crear, (x, y)
        k = self.ctx.nuevo('n')['id']
        self.h['nodes'][k] = {'x': x, 'y': y}
        return k

    def pared(self, a, b, **kw):
        w = self.ctx.nuevo('w', a=self.nodo(*a), b=self.nodo(*b), **kw)
        self.l('walls').append(w)
        return w['id']

    def partir(self, wid, x, y):
        """parte una pared sin huecos en el punto dado; devuelve el nodo nuevo"""
        assert not [v for v in self.l('wins') if v['w'] == wid], wid
        w = self.uno('walls', wid)
        k = self.nodo(x, y)
        nueva = dict(w)
        nueva.update(self.ctx.nuevo('w'), a=k, b=w['b'])
        w['b'] = k
        self.l('walls').append(nueva)
        return k

    def hueco(self, w, off, largo, **kw):
        v = self.ctx.nuevo('v', w=w, off=off, len=largo, **kw)
        self.l('wins').append(v)
        return v['id']

    def cuarto(self, nombre, x, y, **kw):
        r = self.ctx.nuevo('r', n=nombre, x=x, y=y, **kw)
        self.l('rooms').append(r)
        return r['id']

    def sym(self, t, x, y, tg=L, rot=0, ah=None):
        o = self.ctx.mk(t, x, y, tg, rot, ah)
        self.l('syms').append(o)
        return o['id']

    def obj(self, t, x, y, w, h, rot=0, n=None):
        o = self.ctx.nuevo('o', t=t, x=x, y=y, w=w, h=h)
        if rot:
            o['rot'] = rot
        if n:
            o['n'] = n
        self.l('objs').append(o)
        return o['id']

    def cat(self, t, x, y, rot=0, n=None):
        w, h = CAT[t]
        return self.obj(t, x, y, round(w * M, 1), round(h * M, 1), rot, n)

    def mio(self, d, x, y, rot=0, n=None):
        self.ctx.defs[d['id']] = d
        return self.obj(d['id'], x, y, round(d['ancho'] * M, 1), round(d['fondo'] * M, 1), rot, n)

    def mueble(self, tpl, caja, atras, n, mm=None, ht=None):
        o = self.ctx.a_objeto(self.ctx.EM.mueble(tpl, caja, atras, n, mm, ht=ht))
        self.l('objs').append(o)
        return o['id']

    def tubo(self, k, d, *pts):
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            self.l('pipes').append(self.ctx.nuevo('p', k=k, d=d, x1=x1, y1=y1, x2=x2, y2=y2))

    def flecha(self, x1, y1, x2, y2, nota):
        self.l('dims').append(self.ctx.nuevo('d', x1=x1, y1=y1, x2=x2, y2=y2, s=nota, sz=15, ar=1, sh='c', cv=0.14, w=2.4, ac='nj'))

    def cota(self, x1, y1, x2, y2):
        largo = abs(x2 - x1) + abs(y2 - y1)
        self.l('dims').append(self.ctx.nuevo('d', x1=x1, y1=y1, x2=x2, y2=y2, s=pies(largo), sz=16))


def enlaza(st, sw, *luces):
    st['links'].setdefault(sw, [])
    st['links'][sw] += list(luces)


def circuito(st, sid, tag, **kw):
    """le pone nombre (y, si hace falta, pastilla y cable) al circuito de esa pieza"""
    st.setdefault('cc', {})[sid] = tag
    st.setdefault('cq', {}).setdefault(tag, {}).update(kw)


# ================================================================================================ SÓTANO
def sotano(st, ctx):
    S = Nivel(st, 3, ctx)
    for s in S.l('syms'):
        st['links'].pop(s['id'], None)
    S.h['syms'] = []
    # crece hacia el frente para que las gradas queden adentro
    for n in S.h['nodes'].values():
        if abs(n['y'] - 528.6) < 1:
            n['y'] = 745.9
    d = S.uno('dims', 'd217')
    d.update(x1=990.0, x2=990.0, y2=745.9, s=pies(745.9 - 180.1))
    # cuarto de máquinas en la esquina noreste, de tablayeso
    norte = [w for w in S.l('walls') if w['id'] == 'w209'][0]
    este = [w for w in S.l('walls') if w['id'] == 'w211'][0]
    S.partir(norte['id'], 660.0, 180.1)
    S.partir(este['id'], 928.7, 440.0)
    S.pared((660.0, 180.1), (660.0, 440.0), mat='yeso')
    sur = S.pared((660.0, 440.0), (928.7, 440.0), mat='yeso')
    S.hueco(sur, 30.0, 88.0, k='d', sd=-1)
    # ventana de escape en la pared oeste (1.20 × 1.00 m, antepecho 1.10) con su pozo afuera
    S.hueco('w214', 245.9, 132.0, al=1.0, an=1.1)
    S.mio(POZO, 153.8, 434.0)
    r = S.uno('rooms', 'r215')
    r.update(n='Taller', x=450.0, y=390.0, ld=[-91, -75])
    S.cuarto('Cuarto de máquinas', 795.0, 372.0, ld=[36, 85])
    O = S.l('objs')
    O.append(ctx.nuevo('o', t='gra', x=567.5, y=672.5, w=389.3, h=133.4, n='Sube', ns=13, fl=1))
    S.mio(LIBRE, 267.0, 610.0, rot=-90)
    # equipo de agua
    S.obj('h-suavizador', 727.0, 213.0, 99.0, 49.6, n='Suavizador')
    S.obj('h-calentador', 822.0, 216.0, 55.0, 55.0, n='Calentador eléctrico')
    S.obj('h-achique', 887.0, 218.0, 66.0, 66.0)
    S.obj('h-coladera', 785.0, 338.0, 16.6, 16.6)
    S.mio(DESHUMI, 898.0, 342.0, rot=90)
    S.obj('h-subida-caliente', 914.0, 262.0, 15.4, 15.4)
    S.tubo('af', 1, (923.0, 188.0), (776.0, 188.0))
    S.tubo('af', 0.75, (776.0, 188.0), (798.0, 200.0))
    S.tubo('ac', 0.5, (822.0, 244.0), (822.0, 262.0), (914.0, 262.0))
    S.tubo('dp', 1.25, (887.0, 186.0), (940.0, 186.0))
    S.tubo('ds', 2, (785.0, 338.0), (856.0, 300.0), (868.0, 250.0))
    # electricidad: tablero principal con su espacio libre, todo con GFCI, luces, humo y emergencia
    tab = S.sym('tab', 228.0, 610.0, rot=90)
    S.uno('syms', tab).update(tw=0.38, th=0.5, td=0.1)
    lins = [S.sym('lin', x, y) for x, y in ((330, 285), (520, 285), (330, 470), (520, 470), (720, 545), (870, 545))]
    gradas = S.sym('luz', 480.0, 590.0)
    cm = S.sym('luz', 752.0, 300.0)
    s1 = S.sym('sw', 916.0, 622.0, R)
    enlaza(st, s1, *lins)
    a = S.sym('sw3', 916.0, 688.0, R)
    b = S.sym('sw3', 228.0, 676.0)
    enlaza(st, a, gradas)
    enlaza(st, b, gradas)
    s2 = S.sym('sw', 802.0, 424.0)
    enlaza(st, s2, cm)
    for x, y, tg in ((228, 352, L), (420, 197, L), (600, 197, L), (647, 408, R), (790, 452, L), (916, 570, R), (290, 734, L),
                     (668, 268, L), (916, 300, R), (760, 197, L), (700, 424, L)):
        S.sym('gfci', float(x), float(y), tg)
    S.sym('emerg', 228.0, 532.0)
    S.sym('humo', 585.0, 520.0)
    S.sym('ext', 916.0, 392.0, R)
    cal = S.sym('cal', 822.0, 252.0)
    ach = S.sym('bomba', 887.0, 258.0, R)
    circuito(st, cal, 'CAL', nm='Calentador de agua')
    circuito(st, ach, 'ACH', nm='Bomba de achique')
    for t, x, y, datos in ctx.EM.SO_MOT:
        i = S.sym(t, x, y)
        S.uno('syms', i).update(datos)
    S.flecha(330.0, 560.0, 246.0, 604.0, 'Tablero principal')
    S.flecha(330.0, 380.0, 222.0, 430.0, 'Salida de emergencia')
    S.flecha(700.0, 580.0, 815.0, 497.0, 'Motor 3 hp con variador')


# ================================================================================================ PLANTA BAJA Y COCHERA
def planta_baja(st, ctx):
    P = Nivel(st, 0, ctx)
    st['pw'] = 1900
    st['terr'][0]['pts'] = [[72, 190], [240, 124], [1830, 124], [1822, 1418], [84, 1410]]
    # el vano de las gradas que suben del sótano, y el pozo de su ventana
    P.obj('vano', 555.2, 672.5, 364.7, 133.4, n='Vano')
    P.mio(POZO, 153.8, 434.0)
    # la ventana del baño pasa a la pared del fondo (la del lado ahora da a la cochera)
    v = [q for q in P.l('wins') if q['w'] == 'w14'][0]
    v.update(w='w472', off=56.0)
    # la cochera: 6.10 × 7.45 m de madera (entramado como en EE. UU. y Canadá), techo a dos aguas
    y1 = 1000.0
    w30 = P.uno('walls', 'w30')
    assert P.nodo(928.7, 745.9, False) == w30['a']
    esq = P.partir('w30', 928.7, y1)
    mad = dict(mat='madera', mx=1, g='gc1')
    st.setdefault('gn', {})['gc1'] = 'Cochera (madera)'
    norte = P.pared((928.7, 180.1), (1600.0, 180.1), **mad)
    este = P.pared((1600.0, 180.1), (1600.0, y1), **mad)
    frente = P.pared((928.7, y1), (1600.0, y1), **mad)
    P.hueco(frente, 41.0, 268.0, k='g', sd=-1)
    P.hueco(frente, 361.0, 268.0, k='g', sd=-1)
    P.hueco(norte, 150.0, 240.0, al=0.8, an=1.25)
    P.hueco(norte, 452.0, 99.0, k='d', sd=1, hg=1)
    P.hueco(este, 250.0, 132.0, k='m', al=0.7, an=1.4)
    P.hueco(este, 520.0, 132.0, al=0.9, an=1.2)
    P.hueco('w27', 38.0, 99.0, k='d', sd=1)                                  # de la casa a la cochera
    P.cuarto('Cochera', 1232.0, 436.0, tk=2, td=1, hb=3.7,
             lz={'u': 'garaje', 'w': 'blanco', 'c': 'madera', 'f': 'medio'})
    P.cat('carro', 1103.0, 722.0, 90)
    P.cat('pickup', 1402.0, 682.0, 90)
    P.cat('moto', 1062.0, 336.0)
    P.cat('bici', 1056.0, 430.0)
    P.mio(GABINETE, 1006.0, 214.0)
    P.mio(BANCO, 1208.0, 222.0)
    P.mio(COMPRESOR, 1545.0, 212.0)
    P.mio(LLANTAS, 1556.0, 400.0)
    P.mueble('estanteria', (1550.5, 246.0, 1594.5, 356.0), 'E', 'Estantería', ctx.EM.CRUDO)
    # luces de adentro con 3 vías (puerta de la casa y puerta del fondo) y las de afuera
    lins = [P.sym('lin', float(x), float(y)) for x, y in ((1102, 420), (1402, 420), (1102, 826), (1402, 826))]
    a = P.sym('sw3', 942.0, 622.0)
    b = P.sym('sw3', 1362.0, 194.0, R)
    enlaza(st, a, *lins)
    enlaza(st, b, *lins)
    fuera = [P.sym('ref', 1103.0, 1022.0), P.sym('ref', 1423.0, 1022.0), P.sym('apl', 1356.0, 148.0, R)]
    sf = P.sym('sw', 950.0, 983.0)                                          # junto al portón
    enlaza(st, sf, *fuera)
    for x, y, tg, ah in ((946, 300, L, None), (1130, 196, L, 1.15), (1300, 196, R, 1.15), (942, 884, L, None),
                         (1586, 760, R, None), (1586, 930, R, None), (1103, 620, L, 2.35), (1402, 620, L, 2.35)):
        P.sym('gfci', float(x), float(y), tg, 0, ah)
    sol = P.sym('t240', 1586.0, 196.0, R)
    ev = P.sym('t240', 1264.0, 983.0)
    # el 3 vías del pasillo derecho queda enlazado a sus luces (con los de la cochera cerca ya no se adivina solo)
    de = lambda x, y: [q['id'] for q in P.l('syms') if q['t'] == 'sw3' and abs(q['x'] - x) < 2 and abs(q['y'] - y) < 2][0]
    st['links'][de(896, 722)] = list(st['links'][de(790, 508)])
    circuito(st, sol, 'SOL', nm='Soldadora y compresor')
    circuito(st, ev, 'EV', nm='Cargador de auto eléctrico', brk='2p50', cab='8')
    # entrada de autos y un poco de jardín
    P.mio(ACCESO, 1264.0, 1200.0)
    P.cat('bancaj', 462.0, 1128.0)
    P.cat('planta', 572.0, 1124.0)
    P.cat('planta', 760.0, 1124.0)
    P.cota(928.7, 154.1, 1600.0, 154.1)
    P.cota(1628.0, 180.1, 1628.0, y1)
    P.flecha(1300.0, 1120.0, 1262.0, 996.0, 'Cargador de auto eléctrico')
    P.flecha(1440.0, 1080.0, 1500.0, 1004.0, 'Portones de cochera')
    P.flecha(1150.0, 300.0, 1200.0, 252.0, 'Mesa de trabajo y herramientas')


# ================================================================================================ SEGUNDO PISO
def segundo(st, ctx):
    S = Nivel(st, 1, ctx)
    # desayunador en la pared que da al comedor, con tres bancos
    S.hueco('w99', 119.0, 240.0, k='b', sd=-1)
    for x in (468.0, 540.0, 612.0):
        S.cat('banco', x, 862.0)
    # arcos en los dos huecos del pasillo derecho
    for i in ('v109', 'v112'):
        S.uno('wins', i).update(ar='reb', al=2.2)
    # corredor con ventanas de malla y de celosía, y una corrediza en el comedor
    S.hueco('w96', 150.0, 110.0, k='m', al=0.9, an=1.1)
    S.hueco('w101', 60.0, 110.0, k='l', al=0.9, an=1.1)
    S.hueco('w106', 292.0, 132.0, al=1.0, an=1.0)
    # sala
    S.cat('alfombra', 640.0, 345.0)
    S.cat('sillon', 845.0, 420.0, -90)
    S.cat('planta', 244.0, 206.0)
    S.cat('lamp', 240.0, 430.0)
    S.sym('humo', 300.0, 682.0)
    S.flecha(430.0, 930.0, 452.0, 826.0, 'Desayunador (Puerta o hueco › Desayunador)')


# ================================================================================================ TERCER PISO
def curva(S, ctx, wid, h, n):
    """como «Pared curva»: parte la pared en n tramos sobre un arco que sale h metros (el signo dice hacia qué lado)"""
    import math
    w = S.uno('walls', wid)
    assert not [v for v in S.l('wins') if v['w'] == wid]
    A, B = S.h['nodes'][w['a']], S.h['nodes'][w['b']]
    dx, dy = B['x'] - A['x'], B['y'] - A['y']
    c = math.hypot(dx, dy)
    ux, uy = dx / c, dy / c
    s = -1 if h < 0 else 1
    nx, ny = -uy * s, ux * s
    hh = min(abs(h) * M, c / 2)
    rad = (c * c / 4 + hh * hh) / (2 * hh)
    med = math.asin(min(1.0, c / (2 * rad)))
    cx, cy = (A['x'] + B['x']) / 2 - nx * (rad - hh), (A['y'] + B['y']) / 2 - ny * (rad - hh)
    g = ctx.nuevo('cv')['id']
    ids = [w['a']]
    for i in range(1, n):
        t = -med + 2 * med * i / n
        k = ctx.nuevo('n')['id']
        S.h['nodes'][k] = {'x': round(cx + nx * rad * math.cos(t) + ux * rad * math.sin(t), 1),
                           'y': round(cy + ny * rad * math.cos(t) + uy * rad * math.sin(t), 1)}
        ids.append(k)
    ids.append(w['b'])
    S.h['walls'] = [q for q in S.l('walls') if q['id'] != wid]
    for i in range(n):
        seg = {'id': wid if i == 0 else ctx.nuevo('w')['id'], 'a': ids[i], 'b': ids[i + 1],
               'cv': {'g': g, 'a': w['a'], 'b': w['b']}}
        S.l('walls').append(seg)


def tercero(st, ctx):
    T = Nivel(st, 2, ctx)
    # estudio con cama alta (loft) y escritorio debajo, en lugar del escritorio en L
    T.h['objs'] = [o for o in T.l('objs') if o['t'] != 'm-escritorio_l_cajonera']
    T.mueble('cama_alta', (628.0, 188.0, 914.0, 353.0), 'N', 'Cama alta (loft)', ht=1.7)     # abajo cabe el escritorio y arriba se puede sentar
    for q in T.l('syms'):
        if q['t'] == 'luz' and abs(q['y'] - 300) < 2 and q['x'] > 600:
            q['y'] = 402.0                                                                       # las luces del estudio, fuera de la cama
    T.mueble('escritorio_cajonera', (640.0, 190.0, 772.0, 256.0), 'N', 'Escritorio bajo la cama', ctx.EM.CLARO)
    ac = [q for q in T.l('syms') if q['t'] == 'ac' and q['y'] < 200][0]
    ac.update(x=690.0, y=448.0)
    # balcón con pared curva y muebles de jardín
    curva(T, ctx, 'w171', -0.45, 8)
    T.cat('mesajar', 728.0, 1262.0)
    T.cat('planta', 244.0, 1224.0)
    T.cat('jardinera', 420.0, 1134.0)
    # tablayeso en el clóset, cielo falso, piso y zonas
    for i in ('w143', 'w149', 'w151', 'w152'):
        T.uno('walls', i)['mat'] = 'yeso'
    for n, cambios in {'Baño': {'cielo': 'ty', 'zona': 'p', 'piso': {'l': 33, 'a': 33, 'j': 3, 'ini': 'c'}},
                       'Estudio': {'cielo': '61', 'zona': 'p'},
                       'Dormitorio': {'cielo': 'ty', 'zona': 'p', 'piso': {'l': 120, 'a': 20, 'j': 2, 'ini': 'c'},
                                      'lz': {'u': 'dorm', 'w': 'beige', 'c': 'blanco', 'f': 'medio'}}}.items():
        [r for r in T.l('rooms') if r['n'] == n][0].update(cambios)
    T.hueco('w125', 150.0, 90.0, k='l', al=0.5, an=1.7)
    # el baño tenía un hueco abierto hacia el pasillo: ahora es puerta de 90 cm, con el interruptor del lado que abre
    [v for v in T.l('wins') if v['w'] == 'w131'][0].update(k='d', off=25.0, len=99.0, sd=1, hg=1)
    T.sym('humo', 705.0, 955.0)
    T.sym('humo', 300.0, 652.0)
    # techo de toda la casa: cuatro aguas
    T.h['techo'] = {'f': '4', 'p': 25, 'al': 0.4, 'lista': ['casa']}
    T.flecha(470.0, 1330.0, 590.0, 1418.0, 'Pared curva')
    T.flecha(820.0, 388.0, 872.0, 356.0, 'Cama alta con escritorio')


# ================================================================================================ LO DE TODO EL PLANO
def generales(st, ctx):
    P = Nivel(st, 0, ctx)
    cambios = {'Cocina/Sala/Comedor': {'zona': 'c', 'piso': {'l': 60, 'a': 60, 'j': 3, 'ini': 'c'},
                                       'lz': {'u': 'cocina', 'w': 'blanco', 'c': 'blanco', 'f': 'claro'}},
               'Baño': {'zona': 'p', 'cielo': 'ty', 'piso': {'l': 33, 'a': 33, 'j': 3, 'ini': 'c'}},
               'Lavandería': {'piso': {'l': 45, 'a': 45, 'j': 3, 'ini': 'c'}}}
    for r in P.l('rooms'):
        if r['n'] in cambios:
            r.update(cambios[r['n']])
    st['cj'] = dict(st.get('cj') or {}, dr='Plano de ejemplo', fe='01/01/2027', rv='A')
    st['cot'] = {'cli': 'Cliente de ejemplo', 'lug': 'Izabal, Guatemala', 'num': '001'}
    st['extras'] = [{'id': ctx.nuevo('e')['id'], 'name': 'Cinta de aislar (rollo)', 'qty': 6},
                    {'id': ctx.nuevo('e')['id'], 'name': 'Alambre guía para halar cable', 'qty': 1}]
    st['listNotes'] = 'Tubería en piezas de 3 m. Confirmar con el cliente el color de tomas e interruptores.'
    st['par']['cortes'] = [['a', 11.2], ['b', 6.1]]
    # una hoja de detalle del baño del tercer piso, junto a su nivel
    tp = st['hojas'][2]
    bano = [r for r in tp['rooms'] if r['n'] == 'Baño'][0]
    det = {'id': ctx.nuevo('h')['id'], 'n': 'Detalle: Baño', 'det': {'h': tp['id'], 'r': bano['id'], 'an': 1},
           'nodes': {}, 'walls': [], 'wins': [], 'syms': [], 'txts': [], 'dims': [], 'rooms': [], 'objs': [], 'pipes': [], 'terr': [],
           'ppm': st['ppm'], 'pw': 1100, 'ph': 1700}
    st['hojas'].insert(3, det)


def aplicar(st, ctx):
    sotano(st, ctx)
    planta_baja(st, ctx)
    segundo(st, ctx)
    tercero(st, ctx)
    generales(st, ctx)
    # la alarma de humo de la planta baja (pasillo junto a las gradas); va al final para no correr los números de las demás piezas
    Nivel(st, 0, ctx).sym('humo', 855.0, 645.0)
