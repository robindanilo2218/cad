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

## Un solo archivo

Todo el editor vive en `index.html`, con las letras ya metidas.

- No necesita internet ni instalar nada
- Doble clic en la computadora, o súbelo a cualquier sitio estático
- Sirve igual en Safari de iPhone, Chrome de Android y escritorio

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

Cualquier hosting de archivos estáticos sirve: Cloudflare Pages, Netlify, Vercel o tu propio servidor.

- Carpeta de publicación: la raíz del repo
- Comando de build: ninguno (`index.html` ya viene armado)
- Dominio: `plano.crgm.systems`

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

## En el iPhone

Abre el sitio en Safari, toca Compartir y elige «Añadir a pantalla de inicio».

Se abre a pantalla completa, como una app.

Si algo falla al abrir, sale un aviso rojo con el motivo. Tómale captura.

---

## Cambiar el código

El código está en `src/`. Después de editar, arma de nuevo el archivo:

```
python3 build.py
```

Eso reescribe `index.html`. El orden de los módulos está en `build.py`.

---

## Pruebas

Las pruebas usan Playwright con Python y abren `index.html` en un navegador.

```
pip install playwright
playwright install chromium
python3 tests/t_pared.py
```

- `tests/run_all.sh` corre todas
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
