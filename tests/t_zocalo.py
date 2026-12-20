"""Zócalo en todos los muebles de piso: cada módulo de la biblioteca o lo trae (con su altura editable, 0 = sin él) o está en la lista de los que
no lo llevan por una razón (colgado, de patas, de ruedas, puerta o marco...). Un módulo nuevo sin zócalo y sin razón hace fallar esta prueba."""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


# los que NO llevan zócalo, con la razón
SIN = {
    'colgado': ['gabinete_aereo', 'aereo_abatible', 'aereo_campana', 'aereo_refrigerador', 'aereo_abierto', 'aereo_vitrina', 'aereo_escurridor', 'aereo_microondas',
                'alacena_ingredientes', 'especiero_pared', 'aereo_esquinero_l', 'maletero', 'bano_colgado', 'botiquin', 'panel_tv', 'perchero_pared'],
    'sobre la cubierta o la pared': ['cubierta_cocina', 'tablero'],
    'de patas, de patas con travesaños o de laterales a piso': ['mesa', 'mesa_centro', 'mesa_comedor', 'mesa_l', 'tocador', 'escritorio', 'escritorio_cajonera', 'escritorio_l',
                                                                'escritorio_l_cajonera', 'consola', 'cama_base', 'cabecera', 'litera', 'cuna'],
    'de ruedas': ['cajonera_movil'],
    'el hueco del refrigerador llega al piso': ['torre_refrigerador'],
    'puertas, marcos y ventanas': ['puerta_completa', 'marco_puerta', 'tapajuntas_puerta', 'puerta_lisa', 'puerta_tambor', 'puerta_tablero', 'puerta_vidrio',
                                   'puerta_mueble_lisa', 'puerta_mueble_shaker', 'ventana_madera', 'puerta_closet_corrediza'],
}
SINTODOS = sorted(x for v in SIN.values() for x in v)

# los que llevan zócalo y su altura de partida
CON = {'gabinete_bajo': 100, 'gabinete_alto': 100, 'gabinete_fregadero': 100, 'gabinete_cajones': 100, 'torre_horno': 100, 'bajo_cajon_puertas': 100, 'bajo_horno': 100,
       'bajo_botellero': 100, 'bajo_basurero': 100, 'bajo_menaje': 100, 'bajo_cubiertos': 100, 'bajo_especiero': 100, 'bajo_esquinero_l': 100, 'despensa_ingredientes': 100,
       'despensero_extraible': 100, 'columna_cajones': 100, 'escobero': 100, 'nicho_lavavajillas': 100, 'bajo_rincon_ciego': 100,
       'ropero': 100, 'closet_colgador': 100, 'closet_repisas': 100, 'closet_pantalonero': 100, 'closet_cajones': 100, 'closet_combinado': 100, 'zapatero_puertas': 60,
       'zapatero_abierto': 60, 'cajonera': 80, 'mesa_noche': 80, 'comoda': 80, 'cama_cajones': 60, 'baul': 60, 'librero': 80, 'librero_puertas': 80, 'aparador': 100,
       'vitrina': 80, 'estanteria': 80, 'banca_entrada': 60, 'mueble_tv': 100, 'mueble_tv_puertas': 100, 'mueble_bano': 100, 'columna_bano': 100, 'archivero': 60, 'mostrador': 100}

# su zócalo no es corrido: el del lavavajillas tapa solo el equipo y el de la cama va en el pie
PARCIAL = ['nicho_lavavajillas', 'cama_cajones']

JS = """
(function(){
  var P=window.__plano, out={};
  P.simTpl().forEach(function(id){
    var d=P.simTemplate(id), run=P.dzRun(d.despiece, Math.round(d.ancho*1000), Math.round(d.fondo*1000), Math.round(d.alto*1000), null, null, 0), bx=P.dzBoxes(run);
    var zoc=[], others=null, zmax=null, patas=0, pat=[];
    bx.boxes.forEach(function(b){
      if(/ócalo/.test(b.n)){ zoc.push({n:b.n,z1:b.z1,z2:b.z2,y1:b.y1,y2:b.y2}); }
      else if(!/^Pata/.test(b.n)){ if(others===null||b.z1<others)others=b.z1; }
    });
    run.rows.forEach(function(r){ if(/ócalo/.test(r.n)) zoc.push({fila:r.n,q:r.q,l:r.l,a:r.a}); });
    (run.hw||[]).forEach(function(h){ if(/niveladoras/.test(h.n)) patas=h.q; });
    out[id]={zoc:zoc, bajo:others, patas:patas, errs:run.errs.length, nogeo:bx.nogeo.length, par:d.despiece.param.map(function(q){return q.k}), z:(d.despiece.param.filter(function(q){return q.k==='z'})[0]||{}).v};
  });
  return out;
})()
"""

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=900).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    R = pg.evaluate(JS)
    ids = sorted(R.keys())

    sin_falta = [i for i in SINTODOS if i not in R]
    ok('Z1 la lista de excepciones solo nombra módulos que existen', not sin_falta, sin_falta)
    sin_zoc = sorted(i for i in ids if not any('fila' in z for z in R[i]['zoc']))
    ok('Z2 los módulos sin zócalo son exactamente los de la lista de razones (si agregas un módulo de piso, ponle zócalo o anótalo aquí)', sin_zoc == SINTODOS, (sorted(set(sin_zoc) - set(SINTODOS)), sorted(set(SINTODOS) - set(sin_zoc))))
    con = sorted(i for i in ids if any('fila' in z for z in R[i]['zoc']))
    ok('Z3 los que llevan zócalo son los %d esperados' % len(CON), con == sorted(CON.keys()), (sorted(set(con) - set(CON)), sorted(set(CON) - set(con))))
    ok('Z4 la altura de partida del zócalo es la anotada (cocina y closet 100, de 80 o 60 los chicos)', all(str(CON[i]) == str(R[i]['z']) for i in CON if i != 'bajo_esquinero_l'), [(i, R[i]['z']) for i in CON if str(CON[i]) != str(R[i]['z'])])
    ok('Z5 el zócalo se puede editar: todos traen el parámetro «z» (0 = sin zócalo)', all('z' in R[i]['par'] for i in CON), [i for i in CON if 'z' not in R[i]['par']])
    # el cuerpo apoya en el zócalo: lo de arriba empieza a la altura del zócalo y el zócalo está en el piso
    flota = [(i, R[i]['bajo']) for i in CON if i not in PARCIAL and (R[i]['bajo'] is None or abs(R[i]['bajo'] - CON[i]) > 0.01)]
    ok('Z6 el cuerpo de cada mueble empieza justo donde acaba el zócalo (sin hueco debajo)', not flota, flota)
    zpiso = [i for i in CON if not all(abs(z['z1']) < 0.01 and abs(z['z2'] - CON[i]) < 0.01 for z in R[i]['zoc'] if 'z1' in z)]
    ok('Z7 el zócalo apoya en el piso (z de 0 a su altura) y va metido hacia atrás', not zpiso and all(all(z['y1'] >= 49.9 for z in R[i]['zoc'] if 'z1' in z and z['n'] in ('Zócalo', 'Zócalo del pie', 'Zócalo del brazo largo', 'Zócalo del lavavajillas')) for i in CON), zpiso)
    ok('Z8 las patas niveladoras acompañan al zócalo (4 o 6)', all(R[i]['patas'] in (4, 6) for i in CON if i not in PARCIAL), [(i, R[i]['patas']) for i in CON if i not in PARCIAL and R[i]['patas'] not in (4, 6)])
    ok('Z9 ningún módulo tiene errores ni piezas sin lugar', all(R[i]['errs'] == 0 and R[i]['nogeo'] == 0 for i in ids), [(i, R[i]['errs'], R[i]['nogeo']) for i in ids if R[i]['errs'] or R[i]['nogeo']])
    # el mueble de TV, la mesa de noche y el mueble de baño ya no flotan sobre patas sueltas: sus piezas de siempre siguen
    ok('Z10 mueble de TV, mesa de noche y mueble de baño: un zócalo de ancho completo y patas niveladoras (ya no quedan sobre patas sueltas)', all(
        any(z.get('q') == 1 and z.get('l') == round(pg.evaluate("i=>window.__plano.simTemplate(i).ancho*1000", i)) for z in R[i]['zoc']) and R[i]['patas'] in (4, 6) for i in ['mueble_tv', 'mesa_noche', 'mueble_bano']))

    # con zócalo en 0 el mueble queda en el piso, sin zócalo ni patas, y con otro valor todo se mueve junto
    probe = pg.evaluate("""(function(){
      var P=window.__plano, out={};
      ['ropero','cajonera','librero','mesa_noche','mueble_tv','mueble_bano','mostrador','closet_colgador','estanteria'].forEach(function(id){
        var d=P.simTemplate(id), r=[];
        ['0','150'].forEach(function(zv){
          var run=P.dzRun(d.despiece, Math.round(d.ancho*1000), Math.round(d.fondo*1000), Math.round(d.alto*1000), {z:zv}, null, 0), bx=P.dzBoxes(run), low=null, top=null, hw=0, nz=0, hmax=0;
          bx.boxes.forEach(function(b){ if(/ócalo/.test(b.n)){nz++;return} if(/^Pata/.test(b.n))return; if(low===null||b.z1<low)low=b.z1; if(top===null||b.z2>top)top=b.z2; });
          (run.hw||[]).forEach(function(h){ if(/niveladoras/.test(h.n)) hw=h.q; });
          r.push({z:zv, low:low, top:top, hw:hw, zoc:nz, errs:run.errs.length});
        });
        out[id]={r:r, al:Math.round(d.alto*1000)};
      });
      return out;
    })()""")
    sin0 = [(i, v['r'][0]) for i, v in probe.items() if not (v['r'][0]['zoc'] == 0 and v['r'][0]['low'] == 0 and v['r'][0]['hw'] == 0 and v['r'][0]['errs'] == 0)]
    ok('Z11 con el zócalo en 0 no hay zócalo ni patas y el cuerpo apoya en el piso', not sin0, sin0)
    con150 = [(i, v['r'][1]) for i, v in probe.items() if not (v['r'][1]['zoc'] == 1 and abs(v['r'][1]['low'] - 150) < .01 and v['r'][1]['errs'] == 0)]
    ok('Z12 con el zócalo en 150 el cuerpo sube a 150 y hay un solo zócalo', not con150, con150)
    alto = [(i, v['r'][1]['top'], v['al']) for i, v in probe.items() if i not in ('mostrador',) and abs(v['r'][1]['top'] - v['al']) > 0.01 and abs(v['r'][0]['top'] - v['al']) > 0.01]
    ok('Z13 el alto total del mueble no cambia con el zócalo (lo que sube el cuerpo lo quita de arriba)', not alto, alto)

    # el mueble sale con su zócalo en el despiece de verdad: lista de piezas, para comprar y vistas
    o = pg.evaluate("""(function(){
      var P=window.__plano; P.blank();
      var r=P.facil(JSON.stringify({unidad:'m',cuartos:[{nombre:'Sala',x:0,y:0,ancho:4,largo:3}],muebles:[{modulo:'ropero',x:2,y:1,atras:'arriba'},{modulo:'cajonera',x:1,y:2,atras:'abajo'}],simbolos:[]}));
      P.load(r.plano); return {ok:r.ok, avisos:r.avisos};
    })()""")
    pg.wait_for_timeout(300)
    pl = pg.evaluate("window.__plano.dzPlaced()")
    ok('Z14 el plano pone el ropero y la cajonera sin avisos', o['ok'] == 1 and o['avisos'] == [] and len(pl) == 2, (o, len(pl)))
    filas = {it['lab']: [r['n'] for r in pg.evaluate("id=>window.__plano.dzOf(id).rows", it['id'])] for it in pl}
    ok('Z15 la lista de piezas del ropero y de la cajonera trae el zócalo', all(any(n == 'Zócalo' for n in v) for v in filas.values()), filas)
    hw = {it['lab']: [h['n'] for h in pg.evaluate("id=>window.__plano.dzOf(id).hw", it['id'])] for it in pl}
    ok('Z16 y las patas niveladoras', all(any('niveladoras' in n for n in v) for v in hw.values()), hw)
    ok('Z17 sin errores de página', not errs, errs[:3])
    e.close()
