import sys, json, re, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(300)
    labs = api("[].map.call(document.querySelectorAll('#dockStrip .db'),b=>b.textContent.trim())")
    ok('la tira Muebles trae Con despiece, Diseñar, Mis muebles, Despiece plano y Fila', all(x in labs for x in ['Con despiece', 'Diseñar', 'Mis muebles', 'Despiece plano', 'Fila']), labs)
    def strip(txt):
        api("t=>{const b=[].find.call(document.querySelectorAll('#dockStrip .db'),x=>x.textContent.trim()===t);b.scrollIntoView({inline:'center'});b.click()}", txt); pg.wait_for_timeout(450)
    def sdg(): return api("(()=>{const g=document.getElementById('sdg');return g&&!g.hidden})()")
    def lib(): return api("window.__plano.simLib()")
    strip('Con despiece')
    ok('«Con despiece» abre el selector de muebles', sdg() and 'Muebles con despiece' in api("document.querySelector('#sdg .sdt').textContent"))
    tpls = api("window.__plano.simTpl()")
    cards = api("[].map.call(document.querySelectorAll('#sdg .sdgrid .sdcard'),c=>[c.querySelector('.n').textContent,c.querySelector('.bd').textContent])")
    ok('salen todas las plantillas de fábrica, cada una con su número de piezas', len(cards) == len(tpls) >= 15, (len(cards), len(tpls)))
    # el número de piezas de la tarjeta coincide con la suma del despiece calculado aparte
    def tot(i):
        return api("""(i)=>{var d=window.__plano.simTemplate(i);var r=window.__plano.dzRun(d.despiece,Math.round(d.ancho*10000)/10,Math.round(d.fondo*10000)/10,Math.round((d.alto||0)*10000)/10,null);return {n:d.nombre,q:r.rows.reduce(function(a,x){return a+x.q},0)}}""", i)
    good = True; bad = []
    for i in ['gabinete_bajo', 'ropero', 'librero', 'cajonera']:
        t = tot(i); c = [x for x in cards if x[0] == t['n']]
        if not c or c[0][1] != '%d pzas' % t['q']: good = False; bad.append((i, t, c))
    ok('el número de piezas de cada tarjeta es la suma real del despiece', good, bad)
    # elegir un mueble: sale su despiece corto arriba
    api("[].find.call(document.querySelectorAll('#sdg .sdcard'),c=>c.querySelector('.n').textContent==='Gabinete bajo').click()"); pg.wait_for_timeout(300)
    pan = api("(document.querySelector('#sdg .sdsel')||{}).textContent||''")
    ok('al tocar un mueble sale su despiece (material, piezas y herrajes) antes de ponerlo', 'Melamina' in pan and 'Lateral' in pan and 'Herrajes' in pan and 'Bisagras' in pan, pan[:200])
    n_rows = api("document.querySelectorAll('#sdg .sdsel .dzr').length"); t = tot('gabinete_bajo')
    expd = api("""()=>{var d=window.__plano.simTemplate('gabinete_bajo');var r=window.__plano.dzRun(d.despiece,Math.round(d.ancho*10000)/10,Math.round(d.fondo*10000)/10,Math.round((d.alto||0)*10000)/10,null);return r.rows.length+r.hw.length}""")
    ok('tiene una línea por pieza y por herraje', n_rows == expd, (n_rows, expd))
    ok('dice cuántas piezas son y en qué unidad van las medidas', re.search(r'%d piezas · .*largo × ancho en (mm|cm|in)' % t['q'], pan) is not None, pan[:160])
    m = re.search(r'2 ×Lateral\s*([\d.,/ ]+) × ([\d.,/ ]+)', pan)
    ok('el lateral sale con sus medidas (alto − zócalo, fondo − trasera)', m is not None and ('76' in m.group(1) or '29 15/16' in m.group(1)), pan[:240])
    ok('en una plantilla se ofrece «Poner en el plano» y «Editar una copia»', all(x in pan for x in ['Poner en el plano', 'Editar una copia']) and 'Clonar y editar' not in pan)
    n0 = len(lib())
    # filtros
    api("[].find.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent==='Mis muebles').click()"); pg.wait_for_timeout(200)
    ok('el filtro «Mis muebles» está vacío mientras no se guarda ninguno', api("document.querySelectorAll('#sdg .sdgrid .sdcard').length") == 0 and n0 == 0)
    api("[].find.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent==='Todos').click()"); pg.wait_for_timeout(200)
    # poner en el plano: guarda la plantilla en la biblioteca y arma el mueble
    api("[].find.call(document.querySelectorAll('#sdg .sdsel button'),b=>b.textContent==='Poner en el plano').click()"); pg.wait_for_timeout(400)
    L = lib()
    ok('«Poner en el plano» guarda el mueble en Mis muebles y cierra el selector', not sdg() and len(L) == 1 and L[0]['nombre'] == 'Gabinete bajo' and bool(L[0].get('despiece')), (sdg(), [x['nombre'] for x in L]))
    tool = api("window.__plano.get().tool")
    ok('y deja armada la herramienta para tocar el plano', tool == 'o:' + L[0]['id'], tool)
    oid = api("(id)=>window.__plano.objAdd(id,300,300)", L[0]['id'])
    ok('se puede poner en el plano', bool(oid))
    api("(i)=>window.__plano.selone('obj',i)", oid); pg.wait_for_timeout(300)
    btns = api("[].map.call(document.querySelectorAll('#insp button'),b=>(b.textContent||'').trim())")
    ok('la tarjeta del mueble puesto trae «Despiece», «Editar símbolo» y «Clonar y editar»', all(x in btns for x in ['Despiece', 'Editar símbolo', 'Clonar y editar']), btns)
    orig = L[0]['id']
    api("[].find.call(document.querySelectorAll('#insp button'),b=>b.textContent.trim()==='Clonar y editar').click()"); pg.wait_for_timeout(500)
    L2 = lib(); names = sorted(x['nombre'] for x in L2)
    ok('«Clonar y editar» deja el original y crea la copia en Mis muebles', len(L2) == 2 and names == ['Gabinete bajo', 'Gabinete bajo (copia)'], names)
    cp = [x for x in L2 if x['nombre'].endswith('(copia)')][0]
    o = [x for x in api("window.__plano.objs()") if x['id'] == oid][0]
    ok('este mueble pasa a usar la copia (el original no se toca)', o['t'] == cp['id'] and any(x['id'] == orig for x in L2), (o['t'], cp['id']))
    ok('y se abre el diseñador con la copia', sdg() and api("document.querySelector('#sdg .sdname').value") == 'Gabinete bajo (copia)', api("(document.querySelector('#sdg .sdname')||{}).value"))
    ok('la copia trae el mismo despiece que el original', json.dumps(cp['despiece'], sort_keys=True) == json.dumps([x for x in L2 if x['id'] == orig][0]['despiece'], sort_keys=True))
    sg = api("window.__plano.get().S.defs")
    ok('el plano lleva la definición de la copia', cp['id'] in (sg or {}), list((sg or {}).keys()))
    # salir del diseñador y mirar la biblioteca: despiece en la ficha del mueble y clonar desde ahí
    api("document.querySelector('#sdg .sdx').click()"); pg.wait_for_timeout(300)
    if sdg() and api("document.querySelector('#sdg .sdbar')&&!document.querySelector('#sdg .sdbar').hidden"):
        api("[].find.call(document.querySelectorAll('#sdg .sdbar button'),b=>/sin guardar/i.test(b.textContent)).click()"); pg.wait_for_timeout(300)
    ok('se sale del diseñador', not sdg())
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(300)
    strip('Mis muebles')
    api("[].find.call(document.querySelectorAll('#sdg .sdgrid .sdcard'),c=>c.querySelector('.n').textContent==='Gabinete bajo').click()"); pg.wait_for_timeout(300)
    pan2 = api("(document.querySelector('#sdg .sdsel')||{}).textContent||''")
    ok('en Mis símbolos, la ficha de un mueble con despiece enseña sus piezas', 'Despiece de este mueble' in pan2 and 'Lateral' in pan2 and 'Melamina' in pan2, pan2[:200])
    ok('y ofrece «Clonar y editar»', 'Clonar y editar' in pan2)
    api("[].find.call(document.querySelectorAll('#sdg .sdsel button'),b=>b.textContent==='Clonar y editar').click()"); pg.wait_for_timeout(500)
    L3 = lib()
    ok('clonar desde la biblioteca crea otra copia y abre el diseñador', len(L3) == 3 and sdg() and api("document.querySelector('#sdg .sdname').value").endswith('(copia)'), (len(L3), api("(document.querySelector('#sdg .sdname')||{}).value")))
    api("document.querySelector('#sdg .sdx').click()"); pg.wait_for_timeout(300)
    if sdg() and api("document.querySelector('#sdg .sdbar')&&!document.querySelector('#sdg .sdbar').hidden"):
        api("[].find.call(document.querySelectorAll('#sdg .sdbar button'),b=>/sin guardar/i.test(b.textContent)).click()"); pg.wait_for_timeout(300)
    # el selector: ahora «Mis muebles» tiene los tres y la plantilla que ya copié no se repite
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(300)
    strip('Con despiece')
    cards2 = api("[].map.call(document.querySelectorAll('#sdg .sdgrid .sdcard'),c=>c.querySelector('.n').textContent)")
    ok('en el selector salen mis 3 muebles y la plantilla ya copiada no se repite', len(cards2) == 3 + len(tpls) - 1 and cards2.count('Gabinete bajo') == 1, (len(cards2), cards2.count('Gabinete bajo')))
    api("[].find.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent==='Mis muebles').click()"); pg.wait_for_timeout(200)
    ok('el filtro «Mis muebles» enseña los 3', api("document.querySelectorAll('#sdg .sdgrid .sdcard').length") == 3)
    api("[].find.call(document.querySelectorAll('#sdg .sdgrid .sdcard'),c=>c.querySelector('.n').textContent==='Gabinete bajo (copia)').click()"); pg.wait_for_timeout(300)
    pan3 = api("(document.querySelector('#sdg .sdsel')||{}).textContent||''")
    ok('un mueble mío ofrece Poner, Clonar y editar y Editar', all(x in pan3 for x in ['Poner en el plano', 'Clonar y editar', 'Editar']) and 'Editar una copia' not in pan3, pan3[-120:])
    # editar una copia de una plantilla: abre el diseñador sin guardar nada todavía
    api("[].find.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent==='Plantillas').click()"); pg.wait_for_timeout(200)
    api("[].find.call(document.querySelectorAll('#sdg .sdgrid .sdcard'),c=>c.querySelector('.n').textContent==='Ropero').click()"); pg.wait_for_timeout(300)
    n_lib = len(lib())
    api("[].find.call(document.querySelectorAll('#sdg .sdsel button'),b=>b.textContent==='Editar una copia').click()"); pg.wait_for_timeout(500)
    ok('«Editar una copia» de una plantilla abre el diseñador sin llenar la biblioteca', sdg() and len(lib()) == n_lib and api("document.querySelector('#sdg .sdname').value") == 'Ropero', (len(lib()), n_lib))
    # volver al selector con la flecha de atrás
    api("document.querySelector('#sdg .sdx').click()"); pg.wait_for_timeout(300)
    if api("document.querySelector('#sdg .sdbar')&&!document.querySelector('#sdg .sdbar').hidden"):
        api("[].find.call(document.querySelectorAll('#sdg .sdbar button'),b=>/sin guardar/i.test(b.textContent)).click()"); pg.wait_for_timeout(300)
    ok('al salir del diseñador se vuelve al selector', sdg() and 'Muebles con despiece' in api("document.querySelector('#sdg .sdt').textContent"))
    api("document.querySelector('#sdg .sdx').click()"); pg.wait_for_timeout(300)
    ok('la ✕ cierra el selector', not sdg())
    # diseñar uno nuevo desde la tira
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(300)
    strip('Diseñar')
    ok('«Diseñar» abre el diseñador con un mueble en blanco', sdg() and api("document.querySelector('#sdg .sdname').value") == 'Símbolo nuevo', api("(document.querySelector('#sdg .sdname')||{}).value"))
    # las categorías filtran la lista larga
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(300)
    strip('Con despiece')
    chips = api("[].map.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent)")
    ok('el selector trae chips de categoría (Cocina, Closet, Puertas y marcos…)', all(c in chips for c in ['Todos', 'Mis muebles', 'Plantillas', 'Cocina', 'Closet', 'Dormitorio', 'Puertas y marcos']), chips)
    cats = api("window.__plano.simTplCat()")
    api("[].find.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent==='Puertas y marcos').click()"); pg.wait_for_timeout(250)
    npm = api("document.querySelectorAll('#sdg .sdgrid .sdcard').length")
    ok('el chip «Puertas y marcos» enseña solo las de esa categoría', npm == sum(1 for v in cats.values() if v == 'Puertas y marcos') and npm >= 9, npm)
    api("[].find.call(document.querySelectorAll('#sdg .sdchip'),b=>b.textContent==='Cocina').click()"); pg.wait_for_timeout(250)
    nm = api("[].map.call(document.querySelectorAll('#sdg .sdgrid .sdcard .n'),c=>c.textContent)")
    ok('el chip «Cocina» enseña las de cocina (las que ya copiaste salen en Mis muebles)', 0 < len(nm) <= sum(1 for v in cats.values() if v == 'Cocina') and 'Gabinete aéreo' in nm and 'Puerta completa (hoja, marco, tapajuntas y herrajes)' not in nm, nm[:5])
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
