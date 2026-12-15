# cad

Little cad for domestic electrician.

**Editor de plano eléctrico**: del croquis de campo al plano limpio, con lista de materiales y medidas para CAD.

Sitio previsto: **plano.crgm.systems**

---

## Qué hace

- Pones tomas, luces, interruptores, tablero, AC y más símbolos sobre el plano
- Mueves paredes y ventanas, y cambias medidas escribiéndolas
- Calcula el recorrido de la tubería desde el tablero, con metros reales de tubo y cable
- Varias hojas (niveles) y papel grande
- Saca la lista de materiales y el PDF
- Pasa el plano a AutoCAD o SketchUp con tablas y un DXF

---

## Machote con IA

- Menú ⋯ › «Machote con IA»: copias las instrucciones y se las pegas a la IA junto con la foto del plano
- La IA te devuelve un JSON sencillo, todo en metros: cuartos, paredes, puertas, ventanas, símbolos, textos y notas
- Lo pegas en la misma pantalla y se abre como plano nuevo: escoge el papel y la escala, une las paredes, abre las puertas y pega tomas e interruptores a la pared
- Sirve con o sin el bloque de código; si algo falla, te dice qué y puedes copiar el aviso para que la IA lo corrija
- Varios pisos: «niveles» arma una hoja por piso
- «Probar con el ejemplo» te enseña el formato

---

## Precios de referencia

- Lista › «Precios»: anotas dónde cotizas (una tienda) y el precio de cada material
- Si cambias de tienda puedes comparar: el total dice cuánto saldría todo en cada una y cuánto sale lo más barato de cada cosa
- La Lista de materiales enseña el precio junto a cada material y el total al pie
- En el PDF solo salen si activas «Poner los precios en el PDF»
- Se guardan en el aparato (sin servidor), sirven para todos tus planos y viajan en «Copia del plano»

---

## Grupos con nombre

- «Varias» elige piezas (símbolos, textos, medidas, paredes) tocándolas o con un recuadro
- «Agrupar» las junta para moverlas, girarlas y copiarlas juntas; «Nombre» le pone nombre
- Para sumar piezas: elige el grupo, toca «Varias», toca las nuevas y «Agrupar» otra vez
- Para sacar una: tócala dos veces y «Sacar del grupo»
- Menú ⋯ › «Grupos»: la lista con todos los grupos para elegirlos, renombrarlos o soltarlos

---

## Hojas, niveles y papel grande

- La tira de arriba del plano tiene una hoja por nivel: toca una para verla y «+ Nivel» para agregar otra
- Toca la hoja abierta para cambiarle el nombre, copiarla, moverla o borrarla
- Ahí mismo eliges el papel: carta, doble carta, grande o extra grande, vertical u horizontal
- Los números (T1, L1…) siguen contando de una hoja a la siguiente
- La Lista suma todas las hojas; el PDF lleva cada hoja en su tamaño; el DXF trae un archivo por hoja

---

## Recorrido de tubería

- Con un tablero en el plano, toca «Recorrido» (arriba a la derecha)
- Se arman solos los circuitos: luces de 15 A, tomas de 20 A y uno aparte por cada equipo (aire, ducha, calentador, estufa, bomba, toma 240 V)
- El tubo va por el techo con vueltas en L y baja a cada caja; «Ver en el plano» dibuja cada circuito de un color
- La Lista usa esos metros de tubo y cable y las pastillas de los circuitos; sin tablero usa metros por salida
- Las alturas, las luces y tomas por circuito y si las tomas llegan por techo o por piso se cambian en esa misma pantalla
- Para esconder las líneas mientras editas: Capas › Recorrido › Ocultar (solo en pantalla; el PDF sigue completo)

---

## Qué interruptor prende cada luz

- Cada luz se enlaza sola con el interruptor más cercano
- Para cambiarlo: toca el interruptor › «Luces que prende» y toca las luces (otra vez para soltarlas)
- O toca una luz › «Su interruptor» y toca el interruptor
- «Automático» deja que el plano vuelva a elegir
- Los de 3 vías se emparejan solos y prenden las mismas luces

---

## Abrir un plano guardado

- Menú ⋯ › «Abrir plano de un archivo (.json)»
- Reemplaza el plano de ahora, pero antes guarda una versión y deja «Deshacer»

---

## Qué sigue

- La hoja de ruta está en HOJA_DE_RUTA.md: lo que ya se hizo, lo próximo en orden y lo anotado para después
- Principio: todo estático, portable y sin conexión; nada necesita servidor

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
