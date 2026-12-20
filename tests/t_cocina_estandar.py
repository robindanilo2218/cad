import sys, json; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# Los 28 módulos de cocina contra las medidas típicas de taller y contra la guía de estándares de la propia app
# (no es una norma oficial: son las medidas que usan los fabricantes de tableros y herrajes).
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

SRC = open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', 'src', 'modulos.js'), encoding='utf-8').read()
import re
IDS = ['gabinete_bajo', 'gabinete_aereo', 'gabinete_alto', 'gabinete_fregadero', 'gabinete_cajones', 'torre_horno']
IDS += re.findall(r'simModulo\(\{id:"([a-z0-9_]+)"[^\n]*?cat:"Cocina"', SRC)
AEREOS = {'gabinete_aereo', 'aereo_abatible', 'aereo_campana', 'aereo_refrigerador', 'aereo_abierto', 'aereo_vitrina', 'aereo_escurridor',
          'aereo_microondas', 'alacena_ingredientes', 'especiero_pared'}
TORRES = {'gabinete_alto', 'torre_horno', 'despensa_ingredientes', 'despensero_extraible', 'columna_cajones', 'torre_refrigerador', 'escobero'}
# aéreos que se salen de 300 a 350 de fondo a propósito: sobre el refrigerador (a ras con él), con el hueco del microondas y el especiero de pared
FONDO_ESPECIAL = {'aereo_refrigerador': 580, 'aereo_microondas': 380, 'especiero_pared': 120}
ANCHOS = {150, 200, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1200}
def bisagras(alto): return 2 if alto <= 900 else (3 if alto <= 1600 else (4 if alto <= 2000 else 5))

JS = """(ids)=>{var P=window.__plano,out={};ids.forEach(function(id){
  var d=P.simTemplate(id);if(!d){out[id]=null;return}
  var an=Math.round(d.ancho*10000)/10,fo=Math.round(d.fondo*10000)/10,al=Math.round((d.alto||0)*10000)/10;
  var r=P.dzRun(d.despiece,an,fo,al,null),B=P.dzBoxes(r),ps={};
  (r.pars||[]).forEach(function(q){ps[q.k]=q.v});
  out[id]={n:d.nombre,an:an,fo:fo,al:al,errs:r.errs,be:B.errs,ng:B.nogeo.length,ps:ps,
    rows:r.rows.map(function(x){return{n:x.n,q:x.q,l:x.l,a:x.a,e:x.e,m:x.m,nt:x.nt||''}}),
    hw:(r.hw||[]).map(function(x){return[x.n,x.q]}),
    boxes:(B.boxes||[]).map(function(b){return[b.n,b.x1,b.x2,b.y1,b.y2,b.z1,b.z2]})}});return out}"""

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1100, h=860, croquis=True).open(500)
    D = e.pg.evaluate(JS, IDS)
    guia = e.pg.evaluate("()=>{var P=window.__plano;return typeof P.sdGuia}")

ok('se revisan los 28 módulos de cocina (6 de siempre y 22 nuevos)', len(IDS) == 28 and all(D.get(i) for i in IDS), len(IDS))
ok('todos dan despiece sin errores y con su lugar en el mueble', all(not D[i]['errs'] and not D[i]['be'] and D[i]['ng'] == 0 for i in IDS),
   [i for i in IDS if D[i]['errs'] or D[i]['be'] or D[i]['ng']])

def box(i, nombre):
    return [b for b in D[i]['boxes'] if b[0] == nombre]
def num(v): return float(v) if isinstance(v, (int, float)) else float(str(v))

# ---------- medidas generales
bajos = [i for i in IDS if i not in AEREOS and i not in TORRES]
ok('los bajos miden 860 mm de alto (con zócalo de 100 y cubierta de 30 a 40 quedan 89 a 90 cm)', all(D[i]['al'] == 860 for i in bajos), [(i, D[i]['al']) for i in bajos if D[i]['al'] != 860])
ok('el fondo de los bajos es de 560 a 600 mm (el esquinero en L, de 580 por brazo)',
   all(560 <= D[i]['fo'] <= 600 for i in bajos if i != 'bajo_esquinero_l') and num(D['bajo_esquinero_l']['ps']['pr']) == 580,
   [(i, D[i]['fo']) for i in bajos if not 560 <= D[i]['fo'] <= 600])
ok('todos los muebles con zócalo lo llevan de 100 mm (el zócalo corrido de la hilera no se escalona)',
   all(num(D[i]['ps']['z']) == 100 for i in IDS if 'z' in D[i]['ps']), [(i, D[i]['ps']['z']) for i in IDS if 'z' in D[i]['ps'] and num(D[i]['ps']['z']) != 100])
ok('los aéreos tienen de 300 a 350 mm de fondo (salvo sobre el refrigerador, el microondas y el especiero)',
   all((300 <= D[i]['fo'] <= 350) if i not in FONDO_ESPECIAL else D[i]['fo'] == FONDO_ESPECIAL[i] for i in AEREOS), [(i, D[i]['fo']) for i in AEREOS])
ok('ningún aéreo pasa de 900 mm de alto', all(D[i]['al'] <= 900 for i in AEREOS), [(i, D[i]['al']) for i in AEREOS if D[i]['al'] > 900])
ok('las torres y columnas miden de 2000 a 2200 mm de alto y al menos 560 de fondo',
   all(2000 <= D[i]['al'] <= 2200 and D[i]['fo'] >= 560 for i in TORRES), [(i, D[i]['al'], D[i]['fo']) for i in TORRES])
ok('los anchos son medidas de módulo (15, 20, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120 cm)', all(D[i]['an'] in ANCHOS for i in IDS), [(i, D[i]['an']) for i in IDS if D[i]['an'] not in ANCHOS])

# ---------- piezas
flat = [(i, r) for i in IDS for r in D[i]['rows']]
ok('ninguna pieza (menos las cajas de cajón) mide menos de 50 mm: se pueden cortar y pegarles canto',
   all(min(num(r['l']), num(r['a'])) >= 50 for i, r in flat if r['m'] != 'caja'), [(i, r['n'], r['l'], r['a']) for i, r in flat if r['m'] != 'caja' and min(num(r['l']), num(r['a'])) < 50])
ok('todas caben en una lámina de 2440 × 1220 refilada (2430 × 1210)', all(max(num(r['l']), num(r['a'])) <= 2430 and min(num(r['l']), num(r['a'])) <= 1210 for i, r in flat),
   [(i, r['n'], r['l'], r['a']) for i, r in flat if max(num(r['l']), num(r['a'])) > 2430 or min(num(r['l']), num(r['a'])) > 1210])
rep = [(i, r) for i, r in flat if r['n'].startswith('Repisa') and 'puerta' not in r['n']]
ok('las repisas no pasan de 800 mm de claro, o dicen en su nota qué hacer', all(max(num(r['l']), num(r['a'])) <= 800 or r['nt'] for i, r in rep),
   [(i, r['n'], r['l']) for i, r in rep if max(num(r['l']), num(r['a'])) > 800 and not r['nt']])
ok('el esquinero en L avisa que su repisa larga (864 mm) necesita apoyo si carga ollas', any(r['n'] == 'Repisa del brazo largo' and 'travesaño' in r['nt'] for r in D['bajo_esquinero_l']['rows']))
ok('sobre la campana de 90 cm no hay repisa de 86 cm (sin repisa en ese ancho)', not any(r['n'].startswith('Repisa') and num(r['q']) > 0 for r in D['aereo_campana']['rows']),
   [r for r in D['aereo_campana']['rows'] if r['n'].startswith('Repisa')])

# ---------- puertas: veta parada (el largo es el alto) y bisagras según el alto
puertas = [(i, r) for i, r in flat if r['n'].startswith('Puerta') and 'de puerta' not in r['n'] and r['n'] != 'Puerta de vidrio']
mal = []
for i, r in puertas:
    for b in box(i, r['n']):
        if abs((b[6] - b[5]) - num(r['l'])) > 1: mal.append((i, r['n'], r['l'], round(b[6] - b[5])))
ok('en todas las puertas el largo (la veta) va a lo alto, también en el esquinero en L', len(puertas) >= 20 and not mal, mal)
mal = []
for i in IDS:
    ds = [r for r in D[i]['rows'] if r['n'].startswith('Puerta') and 'de puerta' not in r['n'] and r['n'] != 'Puerta de vidrio']
    hb = [h for h in D[i]['hw'] if h[0] == 'Bisagras']
    if not ds: continue
    esperado = sum(num(r['q']) * bisagras(num(r['l'])) for r in ds)
    if not hb or abs(num(hb[0][1]) - esperado) > 0.01: mal.append((i, esperado, hb))
ok('las bisagras de cada módulo siguen el alto de sus puertas (2 hasta 900, 3 hasta 1600, 4 hasta 2000)', not mal, mal)
l = {r['n']: r for r in D['bajo_esquinero_l']['rows']}
ok('las dos puertas del esquinero en L miden de 250 a 350 mm de ancho (el hueco del rincón es de 320)',
   all(250 <= num(l[n]['a']) <= 350 for n in ('Puerta del brazo largo', 'Puerta del brazo corto')), [(n, l[n]['a']) for n in ('Puerta del brazo largo', 'Puerta del brazo corto')])

# ---------- cajones: el largo de la caja es el de una corredera que existe (250 a 600 mm, de 50 en 50)
caj = [(i, r) for i, r in flat if r['n'] in ('Costado de cajón', 'Fondo de cajón') and r['m'] in ('caja', 'mdf')]
ok('los cajones usan largos de corredera reales (múltiplos de 50 entre 250 y 600)', len(caj) == 12 and all(250 <= num(r['l']) <= 600 and num(r['l']) % 50 == 0 for i, r in caj),
   sorted(set((i, r['l']) for i, r in caj if not (250 <= num(r['l']) <= 600 and num(r['l']) % 50 == 0))))
ok('en un mueble de 580 mm de fondo el cajón sale de 500 mm y su parámetro se llama «Largo de la corredera»',
   all(num(r['l']) == 500 for r in D['bajo_cubiertos']['rows'] if r['n'] == 'Costado de cajón') and num(D['bajo_cubiertos']['ps']['cr']) == 500)
ok('la trasera de la caja queda dentro del mueble (no se sale de la corredera)',
   all(max(b[4] for b in box(i, 'Frente y trasera de caja')) <= D[i]['fo'] - num(D[i]['ps']['ef']) + 0.5 for i in IDS if box(i, 'Frente y trasera de caja')))

# ---------- huecos de los aparatos
def hueco(i, divisor_z2, travesano='Travesaño del frente'):
    t = box(i, travesano)
    return round(t[0][5] - divisor_z2)
bh = D['bajo_horno']; div = [b for b in bh['boxes'] if b[0] == 'Divisor fijo']
h_horno = hueco('bajo_horno', div[0][6])
ok('el hueco del horno de empotrar mide al menos 595 alto × 560 ancho × 550 fondo (da %d × %d × %d)' % (h_horno, bh['an'] - 2 * num(bh['ps']['e']), bh['fo'] - num(bh['ps']['ef'])),
   h_horno >= 595 and bh['an'] - 2 * num(bh['ps']['e']) >= 560 and bh['fo'] - num(bh['ps']['ef']) >= 550)
th = D['torre_horno']
ok('la torre del horno: hueco del horno de 600, del microondas de 380 y de abajo de 450 mm',
   num(th['ps']['hm']) == 600 and num(th['ps']['hw']) == 380 and num(th['ps']['hb']) == 450 and th['an'] - 2 * num(th['ps']['e']) >= 560 and th['fo'] - num(th['ps']['ef']) >= 550)
tr = D['torre_refrigerador']; d1 = [b for b in tr['boxes'] if b[0] == 'Divisor fijo'][0]
ok('la torre del refrigerador deja un hueco de 1800 mm de alto y más de 600 de ancho y de fondo', round(d1[5]) == 1800 and tr['an'] - 2 * num(tr['ps']['e']) >= 600 and tr['fo'] - num(tr['ps']['ef']) >= 600,
   (round(d1[5]), tr['an'], tr['fo']))
mo = D['aereo_microondas']; dv = [b for b in mo['boxes'] if b[0] == 'Divisor fijo'][0]; bs = [b for b in mo['boxes'] if b[0] == 'Base'][0]
ok('el aéreo del microondas deja 300 mm de alto y 560 de ancho de hueco', round(dv[5] - bs[6]) == 300 and mo['an'] - 2 * num(mo['ps']['e']) >= 560, round(dv[5] - bs[6]))

# ---------- marco de la puerta de vidrio
ok('el marco de la vitrina mide 50 mm y es un parámetro', num(D['aereo_vitrina']['ps']['mw']) == 50 and all(num(r['a']) == 50 for r in D['aereo_vitrina']['rows'] if r['n'] in ('Larguero del marco', 'Travesaño del marco')))
