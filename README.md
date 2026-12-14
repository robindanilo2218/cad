# cad

Little cad for domestic electrician.

**Editor de plano eléctrico**: del croquis de campo al plano limpio, con lista de materiales y medidas para CAD.

Sitio previsto: **plano.crgm.systems**

---

## Qué hace

- Pones tomas, luces, interruptores, tablero, AC y más símbolos sobre el plano
- Mueves paredes y ventanas, y cambias medidas escribiéndolas
- Saca la lista de materiales y el PDF
- Pasa el plano a AutoCAD o SketchUp con tablas y un DXF

---

## Qué se publica

El editor completo vive en `index.html`, con las letras ya metidas. Junto a él van:

- `sw.js`: guarda la app en el aparato para abrirla sin internet
- `manifest.webmanifest` e `icons/`: nombre, colores e íconos de la app instalada
- `CNAME` y `.nojekyll`: para GitHub Pages

Abrir `index.html` con doble clic en la computadora también funciona, solo que sin modo instalable.

---

## Instalarla como app

Se instala desde el sitio, con HTTPS:

- **Android (Chrome)**: menú del navegador → «Instalar app»
- **iPhone y iPad (Safari)**: Compartir → «Añadir a pantalla de inicio»
- **Computadora (Chrome o Edge)**: el ícono de instalar en la barra de direcciones

Dentro del editor también está: menú → «Instalar en este aparato».

---

## Sin internet y al día

Después de la primera visita, la app abre sin internet.

- Con internet, siempre pide la versión nueva y guarda una copia
- Con señal muy mala (más de 4 segundos), abre la copia guardada
- Al publicar una versión nueva no hay que hacer nada en los teléfonos

---

## En el iPhone: instálala antes de empezar

La app de la pantalla de inicio guarda sus planos aparte de Safari.

- Un plano hecho en Safari no aparece en la app instalada
- Para pasarlo: menú → «Copia del plano (.json)» y ábrelo dentro de la app
- Safari borra lo guardado de un sitio si pasan 7 días de uso de Safari sin entrar a él; las apps de la pantalla de inicio no tienen ese límite

---

## Si algo falla al abrir

Sale un aviso rojo con el motivo. Tómale captura.

---

## Servirlo con GitHub Pages

1. Pon el repo en público (Pages gratis solo sirve repos públicos)
2. Settings → Pages → rama `main`, carpeta raíz
3. En «Custom domain» escribe `plano.crgm.systems`
4. En tu DNS crea un registro CNAME: `plano` → `robindanilo2218.github.io`
5. Marca «Enforce HTTPS» cuando GitHub termine de revisar

Los archivos `CNAME` y `.nojekyll` ya están en el repo.

---

## Servirlo en otro lado

Cualquier hosting de archivos estáticos con HTTPS sirve: Cloudflare Pages, Netlify, Vercel o tu propio servidor.

- Carpeta de publicación: la raíz del repo
- Comando de build: ninguno (`index.html` y `sw.js` ya vienen armados)
- Dominio: `plano.crgm.systems`
- Si el hosting guarda `sw.js` mucho tiempo, las versiones nuevas tardan en llegar

---

## Dónde se guarda tu trabajo

Fuera de Claude, el plano se guarda en el navegador de cada aparato.

- Cada teléfono o computadora tiene su propia copia
- Para pasar un plano de un aparato a otro: menú → «Copia del plano (.json)»
- Para guardar varias etapas: menú → «Versiones guardadas…»

---

## Archivos que saca

PDF, copia `.json`, tablas `.csv` y el `.zip` con el DXF se guardan como una descarga normal del navegador.

En iPhone aparecen en la app Archivos, carpeta Descargas.

---

## Cambiar el código

El código está en `src/`. Después de editar, arma de nuevo el sitio:

```
python3 build.py
```

Eso reescribe `index.html` y `sw.js`. Sube los dos al repo: `sw.js` lleva la versión que avisa a los teléfonos que hay algo nuevo.

---

## Versión para pegar en Claude

```
python3 build.py --artifact
```

Deja `out/artifact.html`: la misma página sin manifest ni service worker.

El orden de los módulos está en `build.py`.

---

## Íconos

Se dibujan con un script, así que cambiar el diseño es cambiar un archivo.

```
python3 tools/make_icons.py
```

Necesita Playwright y Pillow. Rehace todo `icons/`: 192, 512, maskable, iPhone y favicon.

---

## Pruebas

Las pruebas usan Playwright con Python y abren `index.html` en un navegador.

```
pip install playwright
playwright install chromium
python3 tests/t_pared.py
```

- `tests/run_all.sh` corre todas
- `tests/t_pwa.py` revisa instalación, sin internet y actualizaciones
- Con otro Chrome: `CHROME=/ruta/a/chrome python3 tests/t_ios.py`
- Algunas usan `pdftoppm` y `pdfinfo` (paquete poppler)

---

## Pruebas con comprobaciones viejas

`t_walls2`, `t_walls3` y `t_touch` traen unas cuantas comprobaciones de una versión anterior que hoy salen como falla aunque el editor funciona bien.

Los valores esperados están desactualizados. No son errores del editor.

---

## Letras y licencias

El código va con la licencia GPL-3.0 (archivo `LICENSE`).

Las letras son **Patrick Hand** y **Caveat**, bajo licencia SIL OFL 1.1. Sus licencias completas están en `fonts/`.
