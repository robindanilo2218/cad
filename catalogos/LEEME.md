# Catálogos de precios por tienda

Una lista de productos y precios por cada tienda donde compras, en un mismo formato. El editor la lee y pone el precio de cada herraje con un toque.

---

## Un archivo por tienda

Puede ser JSON, CSV o Excel (.xlsx). Cada tienda va en su propio archivo.

---

## El formato JSON

```json
{
 "catalogo": 1,
 "tienda": "Novex",
 "moneda": "Q",
 "fecha": "2026-12-20",
 "items": [
  {"nombre": "Tornillo confirmat 7 × 50", "precio": 45, "unidad": "caja", "cantidad": 100, "categoria": "tornillos"}
 ]
}
```

---

## Qué es cada dato

- nombre y precio son obligatorios.
- precio: lo que cuesta lo que se vende (una caja, una bolsa, una pieza).
- cantidad: cuántas piezas trae (1 si se vende suelta); el precio de cada pieza sale de dividir.
- unidad, categoria, marca, codigo y nota son opcionales.

---

## En Excel o CSV

La primera fila dice qué es cada columna: nombre, precio, unidad, cantidad, categoria, marca, codigo, nota. Una fila por producto.

Las filas cuyo nombre empieza con EJEMPLO se ignoran.

---

## La carpeta catalogos

Los archivos de esta carpeta los lee la página solos. El archivo index.json dice cuáles son, con nombres sencillos y sin subcarpetas.

```json
{"catalogos": [{"archivo": "maderas-san-miguel.json", "tienda": "Maderas San Miguel"}]}
```

---

## Lo que ya trae

- maderas-san-miguel.json: maderas, tableros, tapacanto y puertas, más herrajes con el código de la tienda.
- novex.json, epa.json y cemaco.json: herrajes, tornillos, tarugos y selladores.
- celasa.json: material eléctrico (tomas, flipones, cajas, cable, tubo) y fijaciones.

---

## De dónde salen estos precios

Son precios de referencia del 22 de diciembre de 2026. Los de San Miguel se leyeron de su página. Los de Novex, EPA, Cemaco y CELASA salieron de lo que muestra su buscador, y pueden haber cambiado.

---

## Qué revisar

- Algunas páginas no dicen si el precio es por pieza o por par: confírmalo en la tienda.
- Si un producto estaba en oferta, el archivo trae el precio normal y la nota lo dice.
- Si el precio de la tienda es otro, corrígelo a mano: lo tuyo siempre gana.

---

## Agregar una tienda

1. Copia plantilla.csv (o plantilla.json) y llénala con los precios de la tienda.
2. Guárdala en esta carpeta, por ejemplo novex.csv.
3. Agrega su nombre en index.json.
4. Sube los cambios al repositorio.

---

## Sin tocar el repositorio

En el editor: Materiales y precios, luego Catálogos de tiendas, luego Subir catálogo. Se guarda en ese aparato.

---

## Actualizar los precios

Cuando cambies un archivo de esta carpeta y lo subas al repositorio, en el editor entra a Catálogos de tiendas y toca «Actualizar mis precios». Muestra lo que cambia y tú aceptas.

---

## Qué se actualiza

- Los herrajes a los que pusiste el precio con «Buscar precio».
- Las maderas de la biblioteca, con el catálogo de Maderas San Miguel.
- Lo que escribiste a mano no se toca.

---

## Bajar el archivo con tus precios

En cada tienda, «Bajar JSON» guarda su archivo. El de Maderas San Miguel sale con los precios que cambiaste a mano. Ponlo en esta carpeta para que todos tus aparatos lo lean.

---

## Con ayuda de una IA

En ese mismo lugar, «Instrucciones para la IA» da el texto para pedirle que convierta una lista de precios (texto, foto o PDF) a este formato.
