#!/usr/bin/env python3
"""Arma el plano de ejemplo que trae la app (la casa de cuatro niveles con su instalación eléctrica).

  python3 tools/casa_ejemplo.py          ->  src/ejemplo.js  (y out/casa_ejemplo.json para revisarlo)

Parte de tools/casa_base.json (paredes, ventanas, cuartos y muebles de la casa, sin símbolos eléctricos) y le pone
medidor, tablero, luces, interruptores, tomas y equipos. Las coordenadas están en unidades del plano (110 por metro);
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
A('luz', 410, 575, key='bg1'); A('luz', 735, 575, key='bg2'); A('luz', 570, 708, key='bg3')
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
A('bomba', 930, 1335, R)
pb.grupo('ks2', 'r1', 'r3'); pb.grupo('ks3', 'r2')

# ---------------------------------------------------------------- segundo piso
sp = Hoja('Segundo piso')
A = sp.add
# vestíbulo norte
for i, (x, y) in enumerate([(400, 270), (740, 270), (400, 440), (740, 440)]):
    A('luz', x, y, key='vn%d' % i)
A('vent', 570, 262, key='vnv')
A('ac', 570, 197, LD)
A('sw', 372, 509, key='vns1'); A('sw', 772, 509, R, key='vns2')
sp.grupo('vns1', 'vn0', 'vn2', 'vnv'); sp.grupo('vns2', 'vn1', 'vn3')
A('t120', 228, 260); A('t120', 228, 350); A('t120', 913, 260, R); A('t120', 913, 350, R)
A('t120', 330, 197, LD); A('dat', 700, 197, LD); A('t120', 810, 197, LD)
# pasillo izquierdo (dos de 3 vías)
A('luz', 285, 580, key='pi1'); A('luz', 285, 745, key='pi2')
A('sw3', 231, 553, key='pis1'); A('sw3', 231, 790, key='pis2')
sp.grupo('pis1', 'pi1', 'pi2')
# escalera
A('luz', 570, 652, key='e1'); A('luz', 430, 750, key='e2'); A('luz', 710, 750, key='e3')
A('sw', 400, 792, key='es')
sp.grupo('es', 'e1', 'e2', 'e3')
A('t120', 600, 792)
# pasillo derecho
A('luz', 854, 580, key='pd1'); A('luz', 854, 745, key='pd2')
A('sw3', 796, 553, key='pds1'); A('sw3', 796, 790, key='pds2')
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
st['seq'] = seq[0]
st['links'] = {k: v for k, v in links.items() if v}
st['par']['ad'] = 20            # metros del transformador de la calle al medidor
# el medidor se cuenta como símbolo del plano; nada más que ajustar

out = root / 'out'; out.mkdir(exist_ok=True)
(out / 'casa_ejemplo.json').write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding='utf-8')
compacto = json.dumps(st, ensure_ascii=False, separators=(',', ':'))
assert '</script' not in compacto.lower()
js = ("/* ================= PLANO DE EJEMPLO: la casa de cuatro niveles con su instalación eléctrica =================\n"
      "   Lo arma tools/casa_ejemplo.py (no se edita a mano). Es lo que se ve la primera vez que se abre la app y lo que\n"
      "   vuelve el menú ⋯ › «Volver al plano de ejemplo». */\n"
      "var CASA_EJEMPLO=" + json.dumps(compacto, ensure_ascii=False) + ";\n")
(root / 'src' / 'ejemplo.js').write_text(js, encoding='utf-8')
print('símbolos por hoja:', [len(h.syms) for h in HOJAS], '· total', sum(len(h.syms) for h in HOJAS), '· KB del ejemplo:', len(compacto) // 1024)
