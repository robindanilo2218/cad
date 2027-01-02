#!/usr/bin/env python3
"""Arma el plano de ejemplo que trae la app (la casa de tres pisos con su instalación eléctrica).

  python3 tools/casa_ejemplo.py          ->  src/ejemplo.js  (y out/casa_ejemplo.json para revisarlo)

Parte de tools/casa_base.json (paredes, ventanas, cuartos y muebles de la casa, sin símbolos eléctricos) y le pone
medidor, tablero, luces, interruptores, tomas y equipos; y, de tools/ejemplo_muebles.py y tools/ejemplo_defs.json, los muebles
con despiece y su material, la tubería de agua y drenaje y los motores del taller (tools/ejemplo_defs.py saca esos diseños de la app). Las coordenadas están en unidades del plano (110 por metro);
las paredes están a 5.5 de su eje, así que lo que va pegado a una pared se pone a ~11 de la cara interior.
"""
import json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
st = json.loads((root / 'tools' / 'casa_base.json').read_text(encoding='utf-8'))

L = [14, -13, 'start']      # la etiqueta (T1, L1…) arriba a la derecha, lo normal
R = [-14, -13, 'end']       # arriba a la izquierda: para lo que va pegado a una pared del lado derecho
LD = [14, 8, 'start']       # abajo a la derecha
RD = [-14, 8, 'end']        # abajo a la izquierda

seq = [int(st['seq'])]
links = {}                  # interruptor → luces que prende (S.links)


def mk(t, x, y, tg=L, rot=0, ah=None, key=None):
    seq[0] += 1
    o = {'id': 's%d' % seq[0], 't': t, 'x': round(x, 1), 'y': round(y, 1), 'on': 1, 'tg': list(tg)}
    if t == 'luz':
        o['r'] = 13
    if rot:
        o['rot'] = rot
    if ah is not None:
        o['ah'] = ah
    return o


class Hoja:
    def __init__(self, nombre):
        self.nombre = nombre
        self.syms = []
        self.k = {}

    def add(self, t, x, y, tg=L, rot=0, ah=None, key=None):
        o = mk(t, x, y, tg, rot, ah)
        self.syms.append(o)
        if key:
            assert key not in self.k, key
            self.k[key] = o
        return o

    def grupo(self, sw, *luces):
        """el interruptor (o el primero de un par de 3 vías) prende estas luces"""
        a = self.k[sw]['id']
        links.setdefault(a, [])
        for q in luces:
            links[a].append(self.k[q]['id'])


# ---------------------------------------------------------------- planta baja
pb = Hoja('Planta baja')
A = pb.add
# lavandería
A('luz', 300, 335, key='lv1'); A('luz', 485, 335, key='lv2')
A('sw', 226, 436, key='lvs')
A('gfci', 228, 292)                       # lavadora
A('t240', 418, 203)                       # secadora
A('t120', 553, 330, R)
pb.grupo('lvs', 'lv1', 'lv2')
# bodega
A('lin', 640, 330, key='bo1'); A('lin', 870, 330, key='bo2')
A('sw', 640, 436, key='bos')
A('t120', 912, 300, R)
pb.grupo('bos', 'bo1', 'bo2')
# pasillo izquierdo: dos de 3 vías, uno en cada punta
A('luz', 285, 510, key='pi1'); A('luz', 285, 690, key='pi2')
A('sw3', 330, 492, R, key='pis'); A('sw3', 330, 722, R, key='pis2')
A('t120', 228, 640)
pb.grupo('pis', 'pi1', 'pi2')
# bodega y gradas
A('luz', 410, 575, key='bg1'); A('luz', 735, 575, key='bg2'); A('luz', 570, 532, key='bg3')
A('sw', 374, 580, key='bgs')
A('t120', 386, 483, [14, 6, 'start'])     # congelador
pb.grupo('bgs', 'bg1', 'bg2', 'bg3')
# pasillo derecho
A('luz', 855, 510, key='pd1'); A('luz', 855, 690, key='pd2')
A('sw3', 798, 488, key='pds'); A('sw3', 896, 722, R, key='pds2')
A('t120', 913, 655, R)
pb.grupo('pds', 'pd1', 'pd2')
# cocina, sala y comedor
A('luz', 500, 850, key='k1'); A('luz', 640, 850, key='k2'); A('luz', 545, 960, key='k3')
A('luz', 330, 930, key='k4'); A('luz', 860, 950, key='k5')
A('sw', 461, 770, key='ks1')              # junto a la puerta de las gradas
A('sw', 320, 1072, key='ks2')             # junto a la puerta de la calle
A('sw', 915, 778, R, key='ks3')           # junto al pasillo derecho
pb.grupo('ks1', 'k1', 'k2', 'k3')
pb.grupo('ks2', 'k4')
pb.grupo('ks3', 'k5')
A('gfci', 520, 758); A('t240', 581, 758); A('gfci', 658, 758); A('gfci', 745, 758)   # mesón de la cocina y estufa
A('t120', 808, 948, LD)                   # refrigerador
A('t120', 228, 795); A('t120', 915, 880, R); A('t120', 915, 1040, R); A('t120', 850, 1074)
A('ac', 228, 850, rot=90)                 # sala
A('tab', 228, 930, rot=90, key='tab')     # tablero principal, a la entrada
A('tv', 385, 1074); A('dat', 425, 1074)
# patio: medidor en el frente, timbre, reflectores y bomba de la cisterna
A('med', 240, 1356, key='med')
A('timb', 310, 1356)
A('ref', 340, 1114, key='r1'); A('ref', 870, 1114, key='r2'); A('ref', 610, 1355, key='r3')
A('gfci', 203, 1240)
A('bomba', 930, 1316, R)
pb.grupo('ks2', 'r1', 'r3'); pb.grupo('ks3', 'r2')

# ---------------------------------------------------------------- segundo piso
sp = Hoja('Segundo piso')
A = sp.add
# vestíbulo norte
for i, (x, y) in enumerate([(400, 252), (740, 252), (400, 392), (740, 392)]):
    A('luz', x, y, key='vn%d' % i)
A('vent', 570, 262, key='vnv')
A('ac', 570, 197, LD)
A('sw', 372, 444, key='vns1'); A('sw', 772, 444, R, key='vns2')
sp.grupo('vns1', 'vn0', 'vn2', 'vnv'); sp.grupo('vns2', 'vn1', 'vn3')
A('t120', 228, 260); A('t120', 228, 350); A('t120', 913, 215, R); A('t120', 913, 400, R)
A('t120', 330, 197, LD); A('dat', 700, 197, LD); A('t120', 810, 197, LD)
# pasillo izquierdo (dos de 3 vías)
A('luz', 285, 550, key='pi1'); A('luz', 285, 725, key='pi2')
A('sw3', 231, 488, key='pis1'); A('sw3', 231, 790, key='pis2')
A('t120', 228, 684)
sp.grupo('pis1', 'pi1', 'pi2')
# escalera
A('luz', 570, 652, key='e1'); A('luz', 430, 750, key='e2'); A('luz', 710, 750, key='e3')
A('sw', 400, 792, key='es')
sp.grupo('es', 'e1', 'e2', 'e3')
A('t120', 600, 792)
# pasillo derecho
A('luz', 854, 550, key='pd1'); A('luz', 854, 725, key='pd2')
A('sw3', 796, 488, key='pds1'); A('sw3', 796, 790, key='pds2')
sp.grupo('pds1', 'pd1', 'pd2')
A('t120', 913, 712, R)
# vestíbulo sur
for i, (x, y) in enumerate([(400, 900), (740, 900), (400, 1070), (740, 1070)]):
    A('luz', x, y, key='vs%d' % i)
A('vent', 570, 1070, key='vsv')
A('ac', 570, 1143)
A('sw', 370, 832, key='vss1'); A('sw', 772, 832, R, key='vss2')
sp.grupo('vss1', 'vs0', 'vs2', 'vsv'); sp.grupo('vss2', 'vs1', 'vs3')
A('t120', 228, 1000); A('t120', 228, 1080); A('t120', 913, 1000, R); A('t120', 913, 1080, R)
A('t120', 330, 1143); A('dat', 700, 1143); A('t120', 810, 1143)

# ---------------------------------------------------------------- tercer piso
tp = Hoja('Tercer piso')
A = tp.add
# baño
A('luz', 320, 300, key='b1'); A('ext', 315, 385, key='bx')
A('sw', 340, 488, RD, key='bs')
A('gfci', 358, 196, [-6, 24, 'end'])
A('ducha', 546, 372, R)
tp.grupo('bs', 'b1', 'bx')
# estudio
A('luz', 650, 300, key='st1'); A('luz', 850, 300, key='st2')
A('ac', 749, 197, LD)
A('sw', 775, 444, R, key='sts')
A('t120', 913, 250, R); A('dat', 913, 325, R); A('t120', 913, 400, R); A('t120', 587, 400)
tp.grupo('sts', 'st1', 'st2')
# pasillo izquierdo
A('luz', 270, 545, key='pi1'); A('luz', 285, 700, key='pi2')
A('sw', 338, 545, R, key='pis')
A('t120', 228, 650)
tp.grupo('pis', 'pi1', 'pi2')
# escalera, clóset y pasillo derecho
A('luz', 430, 575, key='e1'); A('luz', 710, 575, key='e2')
A('luz', 854, 520, key='pd1'); A('luz', 854, 700, key='pd2')
A('sw', 796, 640, key='pds')
A('t120', 913, 665, R)
tp.grupo('pds', 'e1', 'e2', 'pd1', 'pd2')
A('luz', 450, 712, key='c1'); A('luz', 690, 712, key='c2')
A('sw', 388, 740, key='cs')
A('t120', 640, 742)
tp.grupo('cs', 'c1', 'c2')
# dormitorio: la luz se prende desde las dos puertas (3 vías)
A('luz', 330, 900, key='d1'); A('luz', 810, 900, key='d2'); A('vent', 570, 1035, key='dv')
A('sw3', 372, 780, LD, key='ds1'); A('sw3', 768, 780, RD, key='ds2')
tp.grupo('ds1', 'd1', 'd2', 'dv')
A('t120', 448, 782, LD); A('t120', 692, 782, RD)
A('ac', 913, 900, R, rot=90)
A('t120', 228, 800)
A('tv', 575, 1089); A('dat', 615, 1089); A('t120', 700, 1088)
# balcones
A('sw', 498, 1088, key='bls1'); A('sw', 826, 1088, R, key='bls2')
A('apl', 374, 1235, key='bl1'); A('apl', 732, 1366, key='bl2')
A('gfci', 228, 1130, [14, 22, 'start']); A('gfci', 553, 1300)
tp.grupo('bls1', 'bl1'); tp.grupo('bls2', 'bl2')

# ---------------------------------------------------------------- sótano
so = Hoja('Sótano')
A = so.add
for i, (x, y) in enumerate([(330, 270), (570, 270), (810, 270), (330, 440), (570, 440), (810, 440)]):
    A('lin', x, y, key='l%d' % i)
A('sw', 228, 350, key='s')
so.grupo('s', *['l%d' % i for i in range(6)])
A('gfci', 400, 197, [14, 22, 'start']); A('gfci', 740, 197, [14, 22, 'start']); A('gfci', 400, 510); A('gfci', 740, 510)
A('t120', 913, 440, R)
A('bomba', 885, 330, R)

# ---------------------------------------------------------------- muebles con despiece, agua, motores y tablero
# (los datos están en tools/ejemplo_muebles.py y los diseños en tools/ejemplo_defs.json, que saca tools/ejemplo_defs.py de la app)
sys.path.insert(0, str(root / 'tools'))
import ejemplo_muebles as EM
D = json.loads((root / 'tools' / 'ejemplo_defs.json').read_text(encoding='utf-8'))
assert st['ppm'] == EM.PPM


def lista(i, clave):
    return st.setdefault(clave, []) if i == 0 else st['hojas'][i].setdefault(clave, [])


usados = set()
for i in range(4):
    objs = lista(i, 'objs')
    quitar = set(EM.QUITAR.get(i, []))
    n0 = len(objs)
    objs[:] = [o for o in objs if o['id'] not in quitar]
    assert n0 - len(objs) == len(quitar), (i, quitar)          # los genéricos que se cambian por muebles con despiece
    for it in EM.MUEBLES.get(i, []):
        seq[0] += 1
        o = EM.objeto(it)
        o['id'] = 'o%d' % seq[0]
        if it['n']:
            o['n'] = it['n']
        if it['k'] == 'm':
            sid = 'm-' + it['t']
            o['t'] = sid
            usados.add(sid)
            if it['fl']:
                o['fl'] = 1
            roles = D['roles'][sid]
            mm, pv = {}, dict(it['pv'] or {})
            for rk, mid in it['mm'].items():
                if rk not in roles:
                    continue
                mm[rk] = mid
                bp, e = roles[rk], D['mat'][mid]['e']
                if bp and e > 0:
                    pv[bp] = str(e)                              # como «Cambiar» en los materiales del mueble: el espesor sigue al tablero
            if mm:
                o['mm'] = mm
            if pv:
                o['pv'] = pv
            if it['ht']:
                o['ht'] = it['ht']
        objs.append(o)
    for (t, x, y, rot) in EM.AGUA.get(i, []):
        seq[0] += 1
        w, h = D['tam'][t]
        o = {'id': 'o%d' % seq[0], 't': t, 'x': x, 'y': y, 'w': round(w * EM.PPM, 1), 'h': round(h * EM.PPM, 1)}
        if rot:
            o['rot'] = rot
        objs.append(o)
        usados.add(t)
    for (k, d, (x1, y1, x2, y2)) in EM.TUBOS.get(i, []):
        seq[0] += 1
        lista(i, 'pipes').append({'id': 'p%d' % seq[0], 'k': k, 'd': d, 'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2})
st['defs'] = {k: D['defs'][k] for k in sorted(usados)}
# flechas a mano con su nota (naranja, delgadas): cada una señala algo que se puede tocar y abrir
for i, lst in EM.FLECHAS.items():
    for (x1, y1, x2, y2, nota) in lst:
        seq[0] += 1
        lista(i, 'dims').append({'id': 'd%d' % seq[0], 'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2, 's': nota, 'sz': 15,
                                 'ar': 1, 'sh': 'c', 'cv': 0.14, 'w': 2.4, 'ac': 'nj'})
# el taller: un motor trifásico de 3 hp con variador y uno monofásico de 1 hp a 230 V
for (t, x, y, datos) in EM.SO_MOT:
    A_so = so.add(t, x, y)
    A_so.update(datos)
# el tablero principal dice cuánto mide, para que «¿Cabe?» lo revise contra su pared
pb.k['tab'].update(tw=0.38, th=0.5, td=0.1)
# el terreno (linderos) de la planta baja: un lote un poco torcido y con la esquina de arriba a la izquierda ochavada
# (cortada en diagonal, como los lotes de esquina), para que se vean el largo y el ángulo de cada lado.
# Termina justo detrás del patio, antes de la leyenda y del cajetín de la hoja; sin nombre ni área en el dibujo (ar: 0)
# porque no queda un hueco libre adentro del lote para escribirlos (el área sale en «Terreno…» y en la lista de medidas)
seq[0] += 1
st['terr'] = [{'id': 'l%d' % seq[0], 'n': 'Terreno', 'ar': 0, 'pts': [[72, 190], [240, 124], [1036, 124], [1028, 1418], [84, 1410]]}]

# ---------------------------------------------------------------- se acomoda en el plano
# el subtítulo de cada hoja dice que es el ejemplo con su instalación
for tx in st['txts'] + [t for h in st['hojas'][1:] for t in h.get('txts', [])]:
    tx['s'] = tx['s'].replace('croquis con IA · 15/12/2026', 'plano de ejemplo con instalación eléctrica')
# el cuarto del sótano venía como «Otro» (nombre genérico del PDF): se le da un nombre de verdad
for r in st['hojas'][3]['rooms']:
    if r['n'] == 'Otro':
        r['n'] = 'Sótano / taller'
HOJAS = [pb, sp, tp, so]
st['syms'] = pb.syms
for i in (1, 2, 3):
    st['hojas'][i]['syms'] = HOJAS[i].syms
# los vanos de las gradas: el hueco que cada tramo necesita en la losa de arriba para no topar la cabeza
# (los mismos que pone «Gradas y vano» › «Marcar el vano» con 2.10 m libres)
for i, (x, y, w, h) in {1: (555.2, 672.5, 364.7, 133.4), 2: (582.5, 537.4, 378.4, 134.1)}.items():
    seq[0] += 1
    st['hojas'][i]['objs'].append({'id': 'o%d' % seq[0], 't': 'vano', 'x': x, 'y': y, 'w': w, 'h': h, 'n': 'Vano'})
st['seq'] = seq[0]
st['links'] = {k: v for k, v in links.items() if v}
st['par']['ad'] = 20            # metros del transformador de la calle al medidor
st['par']['am'] = 'al'          # la acometida va en aluminio hasta el tablero principal (en Lista › Cargas › «Acometida y medidor» se cambia a cobre)
# el medidor se cuenta como símbolo del plano; nada más que ajustar

# ---------------------------------------------------------------- sin sótano: baño abajo, taller arriba y piso 30 cm
# En esa zona se inunda, así que el ejemplo no lleva sótano: la bodega de atrás se parte en bodega y baño, lo del taller
# sube al segundo piso (al vestíbulo sur) y el piso queda 30 cm sobre el terreno. Medidas en unidades del plano (110 por metro).
def uno(lst, i):
    return [o for o in lst if o['id'] == i][0]


def quita(lst, ids):
    n = len(lst)
    lst[:] = [o for o in lst if o['id'] not in ids]
    assert n - len(lst) == len(ids), ids


def nuevo(pref, **kw):
    seq[0] += 1
    return dict(id='%s%d' % (pref, seq[0]), **kw)


st['par']['npt'] = 0.3
st['cj'] = dict(st.get('cj') or {})
H = st['hojas']
f2, sot = H[1], H[3]
# planta baja: la bodega de atrás se parte en bodega y baño
N, W = st['nodes'], st['walls']
na, nb = nuevo('n')['id'], nuevo('n')['id']
N[na] = {'x': 750.8, 'y': N['n2']['y']}
N[nb] = {'x': 750.8, 'y': N['n4']['y']}       # así la bodega queda con sus 1.50 m de lado
assert not [v for v in st['wins'] if v['w'] in ('w12', 'w17')]
uno(W, 'w12')['b'] = na
uno(W, 'w17')['b'] = nb
WB = [nuevo('w', a=na, b='n11'), nuevo('w', a=nb, b='n4'), nuevo('w', a=na, b=nb)]      # baño: arriba, bodega abajo, división
W += WB
WB = [w['id'] for w in WB]
uno(st['rooms'], 'r53').update(x=625.5, y=318.3)
st['rooms'].append(nuevo('r', n='Baño', x=807.1, y=365.8))
uno(st['wins'], 'v44').update(off=55.9, len=76.8, hg=1)
st['wins'] += [nuevo('v', w='w5', off=107.6, len=88.0, k='d', al=2.04, sd=-1),
               nuevo('v', w='w14', off=33.5, len=65.7, al=0.4, an=1.8)]
O = st['objs']
quita(O, ['o386'])
uno(O, 'o384').update(x=656.2, y=220.5)
uno(O, 'o385').update(x=710.3, y=312.7, rot=-90)
uno(O, 'o387').update(x=656.2, y=414.6)
lav = dict(uno(H[2]['objs'], 'o429'))
lav.update(nuevo('o'))
lav.update(x=897.9, y=404.9, w=65.7, h=44.7, rot=90, n='Lavamanos')
O += [nuevo('o', t='duch', x=839.8, y=238.0, w=160.0, h=99.2),
      nuevo('o', t='inod', x=893.7, y=329.5, w=40.1, h=53.2, rot=90),
      lav,
      nuevo('o', t='h-ventilacion', x=911.8, y=301.6, w=8.8, h=8.8)]
st['defs']['x-escalones'] = {
    'id': 'x-escalones', 'nombre': 'Escalones de entrada', 'categoria': 'Exterior', 'ancho': 1.0, 'fondo': 0.6, 'base': 'rect',
    'formas': [{'t': 'linea', 'x1': -0.5, 'y1': 0, 'x2': 0.5, 'y2': 0}, {'t': 'texto', 'x': 0, 'y': -0.25, 's': 'SUBE 15', 'tam': 0.11},
               {'t': 'texto', 'x': 0, 'y': 0.25, 's': 'SUBE 15', 'tam': 0.11}], 'mod': 1, 'alto': 0.02}
O.append(nuevo('o', t='x-escalones', x=269.2, y=1137.0, w=110.0, h=66.0))
Y = st['syms']
uno(Y, 's230')['y'] = 231.7
uno(Y, 's231').update(x=656.2, y=354.7)
quita(Y, ['s232'])
uno(Y, 's233').update(x=583.5, y=402.2)
uno(Y, 's234').update(x=583.5, y=231.7, tg=[14, -13, 'start'])
uno(Y, 's247').update(x=790.3, y=508.3)
bl = nuevo('s', t='luz', x=794.5, y=371.4, on=1, tg=[14, -13, 'start'], r=13)
bs = nuevo('s', t='sw', x=896.5, y=479.0, on=1, tg=[-14, 14, 'end'])
Y += [bl, bs, nuevo('s', t='gfci', x=913.2, y=360.2, on=1, tg=[-14, -13, 'end'])]
st['links']['s233'] = ['s231']
st['links'][bs['id']] = [bl['id']]
P = st.setdefault('pipes', [])
for k, d, x1, y1, x2, y2 in [('af', 0.75, 930.0, 758.0, 930.0, 329.5), ('af', 0.5, 930.0, 329.5, 930.0, 245.7),
                             ('af', 0.5, 930.0, 245.7, 882.5, 245.7), ('af', 0.5, 930.0, 329.5, 913.2, 329.5),
                             ('af', 0.5, 930.0, 404.9, 913.2, 404.9), ('ds', 4, 893.7, 329.5, 843.4, 329.5),
                             ('ds', 4, 843.4, 329.5, 843.4, 1139.8), ('ds', 4, 843.4, 1139.8, 330.0, 1139.8),
                             ('ds', 2, 839.8, 240.1, 843.4, 329.5), ('ds', 2, 897.9, 404.9, 843.4, 404.9)]:
    P.append(nuevo('p', k=k, d=d, x1=x1, y1=y1, x2=x2, y2=y2))
# segundo piso: el vestíbulo sur pasa a ser el taller
dy = f2['nodes']['n92']['y'] - sot['nodes']['n207']['y']
uno(f2['rooms'], 'r117').update(n='Taller', x=446.6, y=988.9)
quita(f2['objs'], ['o424', 'o425', 'o426', 'o427', 'o428'])
quita(f2['syms'], ['s308', 's309', 's310', 's311', 's313'])
uno(f2['syms'], 's312').update(x=622.7, y=986.1)
uno(f2['syms'], 's319')['y'] = 1134.2
for s in sot['syms']:
    if s['t'] in ('lin', 'mot3', 'mot1'):
        c = dict(s)
        c['y'] = 1100.7 if s['t'].startswith('mot') else round(s['y'] + dy, 1)
        f2['syms'].append(c)
ob = {o['id']: dict(o) for o in sot['objs']}
ob['o455'].update(x=295.8, y=1067.1, rot=-90)
ob['o455'].pop('fl', None)
ob['o456'].update(x=421.5, y=1118.8, rot=180)
ob['o457'].update(x=471.8, y=1118.8, rot=180)
ob['o458'].update(x=897.9, y=1069.9, rot=90)
ob['o459'].update(x=480.2, y=838.0, rot=0)
ob['o460'].update(x=590.5, y=838.0, rot=0)
f2['objs'] += list(ob.values())
for dm in sot.get('dims', []):
    if dm.get('ar'):
        f2['dims'].append(dict(dm, y1=round(dm['y1'] + dy - 5.6, 1), y2=round(dm['y2'] + dy - 11.2, 1)))
f2['wins'].append(nuevo('v', w='w106', off=292.0, len=132.0, an=1.0, al=1.0))
st['links']['s314'] = ['s368', 's369', 's371', 's312']
st['links']['s315'] = ['s370', 's372', 's373']
st['links'].pop('s374', None)
# las tomas y la luz de afuera que pide «Revisar» (paredes sin toma cerca, lavandería, puerta al balcón)
uno(st['syms'], 's230')['t'] = 'gfci'
for lst, puntos in ((st['syms'], [(457.5, 1079.0), (226.7, 898.5)]), (f2['syms'], [(417.4, 1144.7), (543.3, 827.0), (737.2, 827.0)]), (H[2]['syms'], [(586.6, 448.3), (723.9, 195.5), (913.2, 957.7), (537.3, 1093.0), (226.7, 912.1)])):
    lst += [nuevo('s', t='t120', x=x, y=y, on=1, tg=[14, -13, 'start']) for x, y in puntos]
st['syms'][-2]['ah'] = 1.1        # sobre la banca del comedor, para que no quede escondida
H[2]['syms'].append(nuevo('s', t='apl', x=812.1, y=1128.3, on=1, tg=[14, -13, 'start']))
# azulejo: los baños a 1.80 m y la pared del mueble de cocina a 1.50 m (lo demás lleva repello, cernido y pintura)
for walls, ids, cara, alto in ((st['walls'], ['w14', 'w16', 'w17', WB[0]], 'p', 1.8), (st['walls'], [WB[2]], 'm', 1.8),
                               (st['walls'], ['w25'], 'm', 1.5), (H[2]['walls'], ['w125', 'w127', 'w129', 'w131', 'w132'], 'p', 1.8)):
    for i in ids:
        uno(walls, i).setdefault('ac', {})[cara] = {'t': 'az', 'h': alto}
H.pop(3)
st['seq'] = seq[0]

out = root / 'out'; out.mkdir(exist_ok=True)
(out / 'casa_ejemplo.json').write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding='utf-8')
compacto = json.dumps(st, ensure_ascii=False, separators=(',', ':'))
assert '</script' not in compacto.lower()
js = ("/* ================= PLANO DE EJEMPLO: la casa de tres pisos con su instalación eléctrica =================\n"
      "   Lo arma tools/casa_ejemplo.py (no se edita a mano). Es lo que se ve la primera vez que se abre la app y lo que\n"
      "   vuelve el menú ⋯ › «Volver al plano de ejemplo». */\n"
      "var CASA_EJEMPLO=" + json.dumps(compacto, ensure_ascii=False) + ";\n")
(root / 'src' / 'ejemplo.js').write_text(js, encoding='utf-8')
por_hoja = [len(st['syms'])] + [len(h['syms']) for h in st['hojas'][1:]]
print('símbolos por hoja:', por_hoja, '· total', sum(por_hoja), '· KB del ejemplo:', len(compacto) // 1024)
