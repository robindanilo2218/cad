import sys, json, os, subprocess; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

servir()
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)

    # 0. un plano de una hoja se ve y se guarda igual que siempre
    S0 = e.S()
    ok('sin hojas: no hay S.hojas', 'hojas' not in S0 and 'pw' not in S0)
    ok('tira de hojas visible con Nivel 1 y + Nivel', pg.is_visible('#hojas') and pg.inner_text('#hojas .ht.on').startswith('Nivel 1') and pg.is_visible('#hojas .ht.add'))
    n_syms_1 = len(S0['syms']); bom0 = api("window.__plano.bom().salidas")
    refs0 = api("window.__plano.refs()")

    # 1. agregar hoja con el + de la tira
    pg.click('#hojas .ht.add'); pg.wait_for_timeout(200)
    hv = api("window.__plano.hv()")
    ok('2 hojas, la activa es la nueva', len(hv) == 2 and hv[1]['act'] and hv[1]['n'] == 'Nivel 2', hv)
    S1 = e.S()
    ok('hoja nueva vacía con título', len(S1['syms']) == 0 and len(S1['walls']) == 0 and any(t['s'] == 'Plano eléctrico' for t in S1['txts']))
    ok('la otra hoja conserva su contenido', S1['hojas'][0].get('syms') is not None and len(S1['hojas'][0]['syms']) == n_syms_1 and len(S1['hojas'][0]['walls']) > 0)
    ok('tira muestra las 2 hojas', pg.locator('#hojas .ht:not(.add)').count() == 2)
    ok('insignia de la lista = salidas de todo', int(pg.inner_text('#badge')) == bom0, pg.inner_text('#badge'))

    # 2. poner una toma y una luz en la hoja 2: los números siguen de la hoja 1
    e.tool('t120'); e.tap(300, 400); e.tool('luz'); e.tap(500, 400); e.tool('select')
    S2 = e.S()
    ok('hoja 2 tiene 2 símbolos', len(S2['syms']) == 2, len(S2['syms']))
    refs = api("window.__plano.refs()")
    ids2 = [s['id'] for s in S2['syms']]
    n_t120_1 = sum(1 for s in S0['syms'] if s['t'] == 't120' and s.get('on', 1) != 0)
    n_luz_1 = sum(1 for s in S0['syms'] if s['t'] == 'luz' and s.get('on', 1) != 0)
    off_t = sum(1 for s in S0['syms'] if s.get('on', 1) == 0)
    ok('numeración continúa en las tomas', refs[ids2[0]] == 'T%d' % (n_t120_1 + 1), (refs[ids2[0]], refs[ids2[1]]))
    ok('la luz sigue la cuenta de la hoja 1', refs[ids2[1]] == 'L%d' % (n_luz_1 + 1), refs[ids2[1]])
    bom = api("window.__plano.bom()")
    ok('lista suma las 2 hojas', bom['salidas'] == bom0 + 2, (bom['salidas'], bom0))
    ok('lista avisa cuánto aporta cada hoja', any('Salidas por hoja' in x for x in bom['post']), bom['post'])
    ok('insignia = suma', int(pg.inner_text('#badge')) == bom0 + 2)

    # 3. ir a la hoja 1 con la tira y volver
    pg.click('#hojas .ht:not(.on):not(.add)'); pg.wait_for_timeout(200)
    hv = api("window.__plano.hv()")
    ok('ahora la activa es la 1', hv[0]['act'] and not hv[1]['act'] and hv[0]['syms'] == n_syms_1 and hv[1]['syms'] == 2, hv)
    S3 = e.S()
    ok('contenido de hoja 1 intacto', len(S3['syms']) == n_syms_1 and len(S3['walls']) == len(S0['walls']) and len(S3['hojas'][1]['syms']) == 2)
    ok('solo una hoja de cada una guardada completa', 'syms' not in S3['hojas'][0] and 'syms' in S3['hojas'][1])

    # 4. deshacer lleva a la hoja donde se hizo el cambio y lo muestra
    pg.click('#hojas .ht:not(.on):not(.add)'); pg.wait_for_timeout(150)   # a la hoja 2
    e.tool('t120'); e.tap(400, 450); e.tool('select')
    ok('hoja 2: 3 símbolos', len(e.S()['syms']) == 3)
    pg.click('#hojas .ht:not(.on):not(.add)'); pg.wait_for_timeout(150)   # vuelvo a la hoja 1
    ok('estoy en la hoja 1', api("window.__plano.hv()")[0]['act'])
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    hv = api("window.__plano.hv()")
    ok('Atrás salta a la hoja 2 y quita la toma', hv[1]['act'] and hv[1]['syms'] == 2, hv)
    pg.click('#bRedo'); pg.wait_for_timeout(200)
    hv = api("window.__plano.hv()")
    ok('Adelante la vuelve a poner', hv[1]['act'] and hv[1]['syms'] == 3, hv)

    # 5. tamaño del papel
    ok('papel carta al principio', api("window.__plano.get().S.pw") is None)
    pg.click('#hojas .ht.on'); pg.wait_for_timeout(150)
    ok('abre la pantalla de hojas', pg.is_visible('#dlg') and 'Hojas del plano' in pg.inner_text('#dlg'))
    e.shot('t_hojas_dlg')
    pg.locator('#dlg .szrow:has-text("Doble carta") .bt:has-text("Vertical")').click(); pg.wait_for_timeout(300)
    S5 = e.S()
    ok('hoja 2 en doble carta vertical', S5.get('pw') == 1100 and S5.get('ph') == 1700, (S5.get('pw'), S5.get('ph')))
    ok('hoja 1 sigue en carta', 'pw' not in S5['hojas'][0])
    # la firma/notas de la hoja 2 no existen (hoja nueva): el título se queda arriba
    legend_y = api("(()=>{const t=[...document.querySelectorAll('#gDyn text')].find(x=>x.textContent==='Leyenda');return t?+t.getAttribute('y'):null})()")
    ok('leyenda pegada abajo (PH-254)', legend_y == 1700 - 254, legend_y)
    e.shot('t_hojas_doble')
    # no se puede achicar si el dibujo no cabe: poner una toma abajo y probar carta horizontal
    e.tool('t120'); e.tap(900, 1200); e.tool('select')
    r = api("window.__plano.setSheet(1100,850)")
    ok('carta horizontal se rechaza si no cabe', r['ok'] is False and 'no cabe' in r['msg'], r)
    r = api("window.__plano.setSheet(850,1100)")
    ok('carta vertical también se rechaza (toma en y=1200)', r['ok'] is False and 'Doble carta' in r['msg'], r)
    r = api("window.__plano.setSheet(1700,1100)")
    ok('doble carta horizontal se rechaza (toma en y=1200)', r['ok'] is False, r)
    pg.click('#bUndo'); pg.wait_for_timeout(120)   # quita la toma de abajo
    r = api("window.__plano.setSheet(850,1100)")
    ok('sin esa toma sí cabe en carta vertical', r['ok'] is True and 'pw' not in e.S(), r)

    # 6. renombrar, mover, copiar, borrar
    api("window.__plano.renameHoja('Planta alta')")
    ok('renombrada', api("window.__plano.hv()")[1]['n'] == 'Planta alta')
    ok('la tira lo muestra', 'Planta alta' in pg.inner_text('#hojas'))
    api("window.__plano.moveHoja(-1)")
    hv = api("window.__plano.hv()")
    ok('mover: Planta alta pasa a ser la hoja 1', hv[0]['n'] == 'Planta alta' and hv[0]['act'] and hv[1]['n'] == 'Nivel 1', hv)
    nm = api("window.__plano.addHoja(true)")
    hv = api("window.__plano.hv()")
    ok('copiar: 3 hojas, la copia queda abierta', len(hv) == 3 and hv[1]['act'] and hv[1]['n'] == 'Planta alta copia' and hv[1]['syms'] == hv[0]['syms'], hv)
    # ids únicos en todo el plano
    allids = []
    Sx = e.S()
    for hj in Sx['hojas']:
        src = Sx if 'syms' not in hj else hj
        for k in ('syms', 'txts', 'dims', 'walls', 'wins'):
            allids += [o['id'] for o in src[k]]
        allids += list(src['nodes'].keys())
    ok('ids únicos con la copia', len(allids) == len(set(allids)), (len(allids), len(set(allids))))
    refs = api("window.__plano.refs()")
    ok('etiquetas únicas entre hojas', len(set(refs.values())) == len(refs), (len(refs), len(set(refs.values()))))
    ok('lista cuenta las 3 hojas', api("window.__plano.bom().salidas") > bom0 + 2)
    api("window.__plano.removeHoja()")
    hv = api("window.__plano.hv()")
    ok('borrar: quedan 2 y se abre una vecina', len(hv) == 2 and sum(1 for v in hv if v['act']) == 1, hv)
    api("window.__plano.removeHoja()")
    hv = api("window.__plano.hv()")
    ok('con una sola queda 1 (y su nombre)', len(hv) == 1 and hv[0]['act'], hv)
    ok('removeHoja con una sola no hace nada', api("window.__plano.removeHoja()") is False)

    # 7. copia .json con hojas: guardar, abrir, y que quede igual
    api("window.__plano.addHoja(false)"); api("window.__plano.goHoja(0)")
    Sa = e.S()
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")'); pg.wait_for_timeout(100)
    pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(300)
    sv = api("window.__saved"); b = sv[-1]['bytes']
    env = json.loads(b if isinstance(b, str) else bytes(b).decode('utf-8'))
    ok('envoltorio con hojas', env['tipo'] == 'plano-electrico' and len(env['plano']['hojas']) == 2, env['resumen'])
    open('out/copia_2hojas.json', 'w').write(json.dumps(env))
    pg.click('#dlg .bt:has-text("Cerrar")')
    pg.click('#bMenu'); recarga(pg, lambda: pg.click('#menu button:has-text("Plano nuevo en blanco")'))
    ok('plano nuevo en blanco (aparte): 1 hoja, y el de las 2 hojas queda guardado', len(api("window.__plano.hv()")) == 1 and 'hojas' not in e.S() and len(json.loads(api("localStorage.getItem('plano-editor-v1')"))['hojas']) == 2)
    # abrir por el botón directo del menú (selector de archivos del sistema)
    with pg.expect_file_chooser() as fc:
        pg.click('#bMenu'); pg.click('#menu button:has-text("Abrir plano de un archivo")')
    fc.value.set_files('out/copia_2hojas.json'); pg.wait_for_timeout(500)
    Sb = e.S()
    ok('abrir archivo directo: vuelve con las 2 hojas', len(api("window.__plano.hv()")) == 2 and len(Sb['syms']) == len(Sa['syms']), api("window.__plano.hv()"))
    ok('toast «Plano abierto»', 'Plano abierto' in pg.inner_text('#toast'))
    # igual a lo guardado (ignorando los números de hoja activa)
    ok('contenido idéntico', json.dumps(Sa['hojas'], sort_keys=True) == json.dumps(Sb['hojas'], sort_keys=True))

    # 8. archivos dañados no tumban nada
    bad = {'tipo': 'plano-electrico', 'version': 1, 'plano': dict(Sa)}
    bad['plano']['hojas'] = [{'id': 'h1', 'n': 5}, 'x', {'id': 'h1', 'n': 'Otra', 'nodes': 3, 'walls': 'no', 'syms': [{'id': 's1', 't': 'zzz', 'x': 1, 'y': 1}]}]
    bad['plano']['cur'] = 9
    bad['plano']['pw'] = 'mucho'
    r = api("(j)=>{window.__plano.load(j);return window.__plano.hv()}", json.dumps(bad['plano']))
    ok('hojas dañadas se reparan', len(r) == 2 and all(v['n'] for v in r) and sum(1 for v in r if v['act']) == 1 and r[0]['id'] != r[1]['id'], r)
    ok('papel dañado vuelve a carta', e.S().get('pw') is None)
    ok('sin errores de página', not e.errs, e.errs[:3])
    e.close()
