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
