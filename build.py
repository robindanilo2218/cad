#!/usr/bin/env python3
"""Arma el sitio a partir de src/ y fonts/.

  python3 build.py             ->  index.html (con lo de app instalable) y sw.js
  python3 build.py --artifact  ->  out/artifact.html: la misma página sin manifest ni service worker,
                                   para pegarla como artefacto dentro de Claude
"""
import re
import base64, hashlib, json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent
src = root / 'src'
ARTIFACT = '--artifact' in sys.argv
pat = (root / 'fonts' / 'patrick-hand-latin-400-normal.woff2').read_bytes()
cav = (root / 'fonts' / 'caveat-latin-700-normal.woff2').read_bytes()

# el orden importa: cada archivo usa lo que definen los anteriores
ORDEN = ['core.js', 'model.js', 'unidades.js', 'draw.js', 'aberturas.js', 'curvas.js', 'cuartos.js', 'muebles.js', 'muebcat.js', 'simbolos.js', 'hidro.js', 'exterior.js', 'materiales.js', 'despiece.js', 'plantillas.js', 'vistas.js', 'modulos.js', 'camaalta.js', 'disenador.js', 'lienzo.js', 'dzvista.js', 'paleta.js', 'matui.js', 'catalogos.js', 'dzpdf.js', 'guia.js', 'list.js', 'ui.js', 'symx.js', 'export.js', 'versions.js', 'layers.js', 'capasy.js', 'entrehojas.js', 'tuberia.js',
         'groups.js', 'pared.js', 'measures.js', 'machotes.js', 'hojas.js', 'hojaauto.js', 'candado.js', 'mosaico.js','recorrido.js', 'tubos.js', 'ducto.js', 'ordenar.js', 'rcoord.js', 'unifilar.js', 'facil.js', 'iaarchivo.js', 'proveedores.js', 'precios.js', 'cajetin.js', 'compartir.js', 'enlace.js', 'circuitos.js', 'calculos.js','acometida.js', 'motores.js', 'cajas.js', 'fondo.js', 'angulo.js', 'angfijo.js', 'eje.js', 'tamano.js', 'flecha.js', 'senala.js', 'escala.js', 'cuadricula.js', 'alturas.js', 'iman.js', 'muebiman.js', 'lupa.js', 'pantalla.js', 'dock.js', 'atajos.js', 'tarjeta.js', 'mueblepick.js', 'objpick.js', 'vista.js', 'archivo.js', 'atras.js', 'teclas.js', 'largo.js', 'ejemplo.js', 'pestanas.js', 'terreno.js', 'cabe.js', 'alzado.js', 'alzmueble.js', 'alzmover.js', 'ambiente.js', 'ambmue.js', 'ambpared.js', 'distrib.js', 'armar.js', 'editamb.js', 'calzar.js', 'gradas.js', 'medidas.js', 'lista.js', 'corte.js','torre.js', 'minimapa.js','acomodar.js','detalle.js','niveles.js', 'techo.js', 'techoseg.js', 'luz.js', 'obra.js', 'frame.js', 'madera.js', 'capaspared.js', 'acabado.js', 'plandeobra.js', 'copia.js', 'revisar.js', 'enderezar.js', 'cotizar.js', 'cotobra.js', 'fabrica.js', 'buscar.js', 'cabeaqui.js', 'pdftodo.js', 'boot.js']

def proveedores():
    """De cada catálogo de tienda, lo marcado con «para»: por fila de la Lista, lo más barato de cada tienda."""
    tiendas, filas, fecha = [], {}, ''
    for f in ('celasa', 'epa', 'cemaco', 'novex'):
        d = json.loads((root / 'catalogos' / (f + '.json')).read_text(encoding='utf-8'))
        n = len(tiendas)
        tiendas.append(d['tienda'])
        fecha = max(fecha, d.get('fecha', ''))
        for it in d['items']:
            p = it['precio'] / (it.get('cantidad') or 1)
            for k in filter(None, (x.strip() for x in str(it.get('para', '')).split(','))):
                L = filas.setdefault(k, [])
                a = [n, round(p, 4), it['nombre']] + ([it['nota']] if it.get('nota') else [])
                i = next((i for i, x in enumerate(L) if x[0] == n), None)
                if i is None:
                    L.append(a)
                elif a[1] < L[i][1]:
                    L[i] = a
    return json.dumps({'f': fecha, 't': tiendas, 'i': filas}, ensure_ascii=False, separators=(',', ':'))


pwa_head = '' if ARTIFACT else '\n' + (src / 'pwa-head.html').read_text(encoding='utf-8').strip('\n')
pwa_body = '' if ARTIFACT else (src / 'pwa-body.html').read_text(encoding='utf-8').strip('\n') + '\n'

head = (src / 'head.html').read_text(encoding='utf-8')
head = head.replace('@@PATRICK@@', base64.b64encode(pat).decode()).replace('@@CAVEAT@@', base64.b64encode(cav).decode())
head = head.replace('@@PWA_HEAD@@', pwa_head)
# Todos los módulos comparten un mismo espacio de nombres: dos «var» o «function» con el mismo nombre se pisan sin avisar
# (así «¿Qué cabe aquí?» llegó a romper la Cotización). Si pasa, no se arma.
_vistos = {}
for _n in ORDEN:
    for _m in re.finditer(r'^(?:var|function) +([A-Za-z_$][\w$]*)', (src / _n).read_text(encoding='utf-8'), re.M):
        _vistos.setdefault(_m.group(1), []).append(_n)
_dobles = {k: v for k, v in _vistos.items() if len(v) > 1}
if _dobles:
    raise SystemExit('Nombres repetidos entre módulos: ' + '; '.join(k + ' en ' + ', '.join(v) for k, v in _dobles.items()))
js = ''.join((src / n).read_text(encoding='utf-8') + '\n' for n in ORDEN)
js = js.replace('@@PROVEEDORES@@', proveedores().replace('</', '<\\/'))
tail = (src / 'tail.html').read_text(encoding='utf-8').replace('@@PWA_BODY@@', pwa_body)
out = head + js + tail
assert '@@' not in out, 'quedó un marcador sin reemplazar'

if ARTIFACT:
    (root / 'out').mkdir(exist_ok=True)
    (root / 'out' / 'artifact.html').write_text(out, encoding='utf-8')
    print('out/artifact.html:', len(out.encode()) // 1024, 'KB')
else:
    (root / 'index.html').write_text(out, encoding='utf-8')
    # la versión del service worker cambia cuando cambia la página, el manifest o un ícono
    h = hashlib.sha256(out.encode('utf-8'))
    h.update((root / 'manifest.webmanifest').read_bytes())
    for f in sorted((root / 'icons').glob('*')):
        h.update(f.read_bytes())
    sw = (src / 'sw.js').read_text(encoding='utf-8').replace('@@VERSION@@', h.hexdigest()[:10])
    (root / 'sw.js').write_text(sw, encoding='utf-8')
    print('index.html:', len(out.encode()) // 1024, 'KB | sw.js versión', h.hexdigest()[:10])
