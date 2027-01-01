import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Compacta · Normal · Amplia y la «Guía de medidas»: el ejemplo pasa como Normal, cambiar de estándar cambia muebles y gradas,
# volver los deja como estaban y lo que mediste a mano no se toca.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def muebles(e):
    S = e.S(); out = {}
    for i in range(len(S.get('hojas') or [1])):
        h = S if not S.get('hojas') or i == S.get('cur', 0) else S['hojas'][i]
        for o in h.get('objs') or []:
            out[o['id']] = (o['t'], o['x'], o['y'], o['w'], o['h'], bool(o.get('med')))
    return out

def hueco(M):           # del borde de cada cama al de sus mesas de noche
    camas = [q for q in M.values() if q[0].startswith('m-cama_')]
    noche = [q for q in M.values() if q[0] == 'm-mesa_noche']
    return sorted(round(abs(n[1] - camas[0][1]) - camas[0][3] / 2 - n[3] / 2) for n in noche) if camas else None

servir()
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    w = lambda ms=400: pg.wait_for_timeout(ms)
    api = pg.evaluate
    guia = lambda: pg.inner_text('#sdg .medg')
    elegir = lambda n: (pg.locator('#sdg .medsel button', has_text=n).click(), w())

    # ---- el ejemplo es «Normal» y pasa ----
    ppm = e.S()['ppm']
    M0 = muebles(e)
    ok('el plano empieza en Normal sin guardar nada de más', 'med' not in (e.S().get('par') or {}))
    pg.click('#dock .dc[data-cat="civ"]'); w(300)
    pg.locator('#dockStrip button', has_text='Medidas').first.click(); w()
    t = guia()
    ok('la guía abre desde el panel de obra civil del teléfono', 'Tu casa con medidas Normal' in t, t[:200])
    ok('las dos gradas y todos los cuartos cumplen', pg.locator('#sdg .medg .medmal').count() == 0 and pg.locator('#sdg .medg > div > .medl.medok').count() == 2, t[:900])
    ok('explica la escalera: dibujo, huella, contrahuella e inclinación', pg.locator('#sdg svg.medsvg').count() == 1 and all(x in t for x in ('Contrahuella máxima', 'Huella mínima', 'Inclinación')))
    ok('y dice que la FHA pide 28 cm de huella', 'la FHA pide 28 cm' in t)
    ok('trae los ambientes uno por uno', pg.locator('#sdg .medg details').count() >= 17)
    ok('en el teléfono no se sale de ancho', api("(()=>{const b=document.querySelector('#sdg .sdb');return b.scrollWidth<=b.clientWidth+1})()"))

    # ---- compacta: muebles más chicos, las mesas de noche siguen a la cama ----
    elegir('Compacta')
    M1 = muebles(e)
    sofa = [q for q in M1.values() if q[0] == 'sofa'][0]
    ok('queda anotado en el plano', e.S()['par'].get('med') == 'comp')
    ok('el sofá pasa a 1.70 m', abs(sofa[3] / ppm - 1.7) < .01, sofa[3] / ppm)
    ok('las mesas de noche siguen pegadas a su cama', hueco(M1) == hueco(M0), (hueco(M0), hueco(M1)))
    ok('las gradas se calculan con 2.03 m libres', all(abs(q['hmin'] - 2.03) < .001 for q in api("window.__plano.grLibre()")))

    # ---- amplia: avisa lo que no llega ----
    elegir('Amplia')
    t = guia()
    ok('en Amplia dice qué gradas y qué cuartos no llegan', pg.locator('#sdg .medg .medmal').count() >= 3 and 'Pide huella de' in t, t[:700])

    # ---- volver deja todo como estaba ----
    elegir('Normal')
    M2 = muebles(e)
    dif = {k: (M0[k], M2[k]) for k in M0 if M0[k][:5] != M2[k][:5]}
    ok('de vuelta en Normal, cada mueble está donde estaba y mide igual', not dif and len(M0) == len(M2), dif)
    ok('y no queda nada anotado', 'med' not in e.S()['par'] and not any(q[5] for q in M2.values()))

    # ---- lo que mediste a mano es tuyo ----
    S = e.S()
    k = None
    for h in [S] + [x for i, x in enumerate(S.get('hojas') or []) if i != S.get('cur', 0)]:
        for o in h.get('objs') or []:
            if o['t'] == 'sofa' and k is None: o['w'] = round(2.55 * ppm, 1); k = o['id']
    api("s=>window.__plano.load(s)", json.dumps(S)); w()
    api("window.__plano.medPoner('comp')"); w()
    ok('un sofá de 2.55 m no lo toca', abs(muebles(e)[k][3] / ppm - 2.55) < .01, muebles(e)[k])
    api("window.__plano.medPoner('norm')"); w()

    # ---- también se llega buscando ----
    pg.reload(); w(1500)
    pg.click('#dtB'); pg.fill('#dlg .bqbox input', 'contrahuella'); w(150); pg.keyboard.press('Enter'); w()
    ok('el buscador la encuentra por «contrahuella»', pg.locator('#sdg .medg').count() == 1)

    ok('sin errores de página', not [x for x in e.errs if 'accounts.google' not in str(x) and '403' not in str(x)], e.errs[:4])
    e.close()
print('FALLOS:', fails)
