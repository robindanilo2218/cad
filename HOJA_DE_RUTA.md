# Hoja de ruta

El editor de plano eléctrico es una página estática: se guarda en el aparato, se usa sin conexión y no necesita servidor.

---

## Principio

- Todo estático, portable y fácil de usar sin conexión
- Nada depende de un servidor ni de una cuenta
- Lo que se guarda (planos, machotes, precios) vive en el aparato y viaja en «Copia del plano»
- El objetivo es hacer machotes rápido: la IA genera el JSON y se abre en la app

---

## Ya hecho: la hoja y el PDF

- Cajetín con la obra, la ubicación, quién dibujó y la fecha
- Escala gráfica, flecha de norte y aviso de «estimación»
- PDF con texto real, que se puede buscar y copiar
- Compartir el PDF, la lista o la copia del plano por el menú del teléfono (WhatsApp, correo…)

---

## Ya hecho: el trabajo eléctrico

- Circuitos a mano: pasar una salida a otro circuito y cambiar pastilla, calibre y nombre
- Tipo de cable por circuito: hilo suelto (THHN), TSJ, encauchetado, multiconductor, armado MC u otro con nombre; con 2, 3 o 4 hilos en el forro; sale en su propia fila de la Lista con metros y circuitos
- Pendiente: circuitos sin tubo (cable armado o TSJ a la vista) para que la Lista no cuente tubo de más
- Pendiente: tipo de cable también en la acometida y el alimentador de la granja (hoy son THHN de cobre o aluminio)
- Cargas por circuito, caída de tensión y diámetro de tubo
- Largo de cada tubo (2 m) en la Lista, también en acometida y granja
- Ductos y abrazaderas por circuito (mínimo 2 por tubo y una cada metro, ajustable): en Recorrido, en la tarjeta de cada pieza y en la Lista
- Registros en tramos largos (cada 15 m, ajustable): la caja octagonal de una luz cercana sirve de registro; si no hay, caja nueva en la Lista y marca en el plano
- Pendiente: registros en la acometida y el alimentador enterrado (cajas de concreto cada cierta distancia) y llenado de caja (NEC 314.16) de la luz que sirve de registro
- Tubos a mano y circuitos juntos: «Tubo de esta caja…» (tarjeta de la pieza, cuadro «Circuito» y Recorrido › «Editar») dice de dónde viene el tubo (otra caja o el tablero), por dónde va (techo, pared a la altura que escribas, o piso) y qué circuitos lleva, en orden (▲ ▼, «Sacar», «Meter otro circuito…»); se guarda en `S.tr` (clave: la caja a la que llega el tubo) y lo rechaza si deja dos circuitos uno dentro del otro; el diámetro sale de los cables juntos y avisa con más de 3 circuitos o si el cable ya no aguanta la pastilla (NEC 310.15)
- Dibujo del recorrido «Sin tubo | Con tubo» (`S.par.rm`): sin tubo, una línea por circuito en carriles paralelos; con tubo, la banda con su Ø, abrazaderas, vueltas y bajadas (punteada por la pared)
- Cuenta exacta por diámetro (`src/tubos.js`): tubos, cuplas, curvas de 90°, conectores a caja y a centro de carga, abrazaderas y tornillos con taco (`S.par.tn`, de 0 a 4 por abrazadera); un tubo compartido se cuenta una sola vez; el cable recorre todo el camino aunque el tubo sea el de otro circuito
- Pendiente: elegir a mano el diámetro del tubo de un circuito
- Cajas de cada pieza y cajas de registro (octagonal, rectangular, de concreto) con su capa
- ¿Cabe el tablero?: ancho × alto × fondo de la caja (página «Cabe» o botón «¿Cabe?»); revisa el hueco libre de la pared (esquinas, paredes que llegan, puertas y ventanas a su altura), el techo, el interruptor más alto a 2.0 m (NEC 240.24(A)) y el espacio de trabajo de 0.9 × 0.76 m al frente (NEC 110.26(A)); «Acomodar», marca verde o roja en el plano y sección «Tableros» en las medidas para dibujar
- Pendiente: que el tablero no pueda quedar dentro de un baño ni de un clóset de ropa (NEC 240.24(D) y (E)) y medidas típicas de cajas para elegir de una lista

---

## Ya hecho: acometida

- El medidor del plano da el tramo hasta el tablero; los metros del transformador al medidor se escriben en «Cargas» o en la barra del medidor
- Cable de cobre o aluminio que aguanta la pastilla principal sin pasar del 2 % de caída, tubo del medidor al tablero y caída total hasta la toma más lejana (5 %)
- Entra a la Lista, a «Precios» y al PDF; son cálculos de referencia que confirma la distribuidora

---

## Ya hecho: motores y granja

- Seis símbolos nuevos (motor monofásico y trifásico, mezcladora de masa, molino, picadora, mezcladora de alimento) con hp, alimentación y convertidor de fases
- Cálculo por motor con el NEC 430 y 455; edificio aparte (granja) con su alimentador y su demanda por las tablas 220.102 y 220.103
- Lista de materiales sección I y guía «Normas y cálculos» con la NFPA relacionada
- Pendiente: servicio trifásico, motores de 460 V y lugares clasificados por polvo (NFPA 61 y NEC 502)

---

## Ya hecho: tamaño de los símbolos

- Tamaño por símbolo, por tipo y de todo el plano (se guarda con el plano); el ícono ⤢ cambia «Todos» los símbolos; lo normal es 60 % en el celular, 70 % en una laptop de 15″ y 100 % en un monitor grande; el candado (junto al zoom) los fija o los suelta; cambian desde su punto, sin moverse
- «Tamaño fijo» en pantalla (por aparato): miden siempre lo que elegiste, con cualquier zoom; solo los que se estorban se separan un poco con una flecha corta a su punto y los montones quedan como una marca simple en su punto
- El toque para elegir un símbolo depende de su tamaño en pantalla, y la cruz fina marca su punto exacto
- Tamaño fijo en todo lo eléctrico: el tablero y el medidor (pegados a la pared) y las burbujas con flecha rotulan con el mismo tamaño que los demás símbolos; hay una prueba aparte que mide los 33 tipos de símbolo con tres zoom
- El interruptor «$» se dibuja del mismo peso que la luz y el toma (el doble y el triple, proporcionados)
- Tamaño para imprimir aparte del de la pantalla: en la vista previa, «Símbolos en el papel» (− y +); lo normal es igual al de la pantalla y «Como en pantalla» lo regresa
- Pendiente: marcas propias para los símbolos que diseñes tú (hoy usan un punto)

---

## Ya hecho: flechas

- Herramienta «Flecha» a mano alzada: recta, curva, onda o en Z (dos tramos largos y una diagonal que regresa), con un rombo para doblarla, ocho colores, grosor, punta en uno o los dos lados y nota junto a la cola
- Capa propia «Flechas»; salen en el PDF y en el DXF (capa FLECHAS) y no cuentan como medida
- Cada flecha nueva trae el último estilo usado
- Pendiente: flechas que se peguen a un símbolo y lo sigan al moverlo

---

## Ya hecho: flechas que señalan solas

- Cuando varios símbolos se encimarían en la vista, se separan un poco: cada uno sale aparte, suelto y sin círculo, con su número y una flecha larga y recta con una Z suavizada hacia las 3/4 partes (o rayo o recta) a su punto exacto; al acercar se van solas y al alejar regresan
- Se acomodan por zoom (sin importar el desplazamiento): sin encimar símbolos ni flechas, sin pisar paredes ni textos; tocar o arrastrar el símbolo separado es tocarlo de verdad; respetan capas y bloqueos
- El tablero y el medidor se dibujan pegados a la pared (por adentro del cuarto, girados con ella), nunca encima, con cualquier zoom
- Solo de pantalla (no se guardan ni salen en el PDF); Ajustes › «Flechas que señalan solas» y «Forma de esa flecha», y un aviso la primera vez
- Pendiente: que también salgan en el PDF cuando varios símbolos no caben en la hoja impresa
- Montones de más de 14 símbolos juntos: cada uno queda como una marca simple en su punto

---

## Ya hecho: símbolos, muebles y despiece

- Diseñador de símbolos y muebles con biblioteca, exportar e importar colecciones o símbolos sueltos
- Despiece con fórmulas de ancho, fondo y alto, canto, bisagras, lista de cortes por mueble o de todo el plano, y CSV
- «Guía de estándares» de muebles, 75 muebles con despiece ya armados y «Fila de módulos…» con 17 tipos de módulo
- Plano de cortes por lámina: piezas numeradas, canto marcado, sobrantes, cortes y metros de sierra, y «Para el optimizador» (lista en milímetros para teclear)
- PDF e impresión del despiece: «Para comprar», lista de piezas con totales y herrajes, y una hoja por lámina con sus tiras de corte (T1, T2…) y el orden de corte; «Mandar PDF» con el menú del teléfono
- Símbolos de agua y desagüe y herramienta de tubería (agua fría y caliente, drenaje, pluvial y ventilación) con pendiente, lista, PDF y DXF
- Papel, renglones y cuadrícula dentro de «Hojas del plano»

---

## Ya hecho: el mueble armado por piezas

- Cada pieza lleva su lugar (orientación y posición con fórmulas), así que el mueble se arma solo y sigue las medidas que cambies
- Seis vistas planas (arriba, abajo, frente, atrás, izquierda y derecha) y la isométrica, todo en 2D
- Hoja del mueble: la isométrica al centro y las vistas alrededor, a escala de papel (1:10, 1:20, 1:50…)
- Hoja de piezas con medidas y canto, y hoja del tablero optimizado con los cortes
- Tornillería: puntos de tornillo en cada pieza y los tornillos dentro de la lista de herrajes (con interruptor para quitarlos)
- El dibujo del plano (visto desde arriba) se arma de las piezas, y los muebles que ya estaban puestos toman el lugar de sus piezas sin tocar lo guardado
- Las hojas salen en el PDF y al imprimir el despiece, y el panel «Vistas del mueble» se ve en la pantalla (en el celular abre con el mueble armado a la vista)

---

## Ya hecho: puertas, marcos y más módulos

- 89 plantillas en nueve categorías: cocina, closet, dormitorio, sala y comedor, baño, oficina, comercio, puertas y marcos y otros
- Cocina: gabinetes con cajones, para menaje, para cubiertos, de horno, aéreos abatibles y para campana o refrigerador, alacenas y despensas de ingredientes
- Puertas y marcos: puerta completa (hoja, marco y tapajuntas), marco, tapajuntas, lisa, de tambor, de tablero, de vidrio, de mueble (lisa y shaker), ventana de madera y puerta corrediza de closet
- Cada una con su herraje (bisagras, cerradura, topes) y clavillos para tapajuntas y topes
- Filtros por categoría en la paleta, en las plantillas del diseñador y al elegir un mueble para el plano

---

## Ya hecho: muebles en L

- Escritorio en L (con paneles), mesa en L con patas, escritorio en L con cajonera (gavetas) y bajo esquinero de cocina en L con dos puertas
- El símbolo del plano es una L de verdad (la huella de las piezas), con la medida y los parámetros del mueble
- «Brazo de lado» (izquierda o derecha) en la ficha y en el despiece; gira para el rumbo: con el giro y el lado salen las ocho posiciones
- El despiece sale en espejo con el símbolo: mismas piezas, mismas medidas y mismos cortes
- Los muebles rectos que no son simétricos traen «Lado» (como el modelo o en espejo)
- Falta: sofás en L tapizados (no llevan despiece) y un aéreo esquinero en L

---

## Ya hecho: cocina con medidas de taller

- Revisión de los 28 módulos de cocina contra medidas comunes de taller y de fabricantes (Arauco, Salice, Hettich, Nobilia, sistema 32); no es una norma oficial
- Corregido: zócalo del bajo del horno (80 → 100), veta de las puertas del esquinero en L, repisa de 86 cm de la campana, fondos de 28 en aéreos (ahora 30 y 33), alacena de 105 de alto (ahora 90) y marco de la puerta de vidrio de 45 (ahora 50)
- Cajones con corredera de largo real (de 50 en 50), también en escritorios, cajonera y mesa de noche
- La «Guía de estándares» trae ahora los huecos de aparatos y la veta, y `tests/t_cocina_estandar.py` vigila las medidas
- Excepciones a propósito: el aéreo sobre el refrigerador (a ras con él), el del microondas y el especiero de pared
- Después se armaron el rincón ciego (con el herraje de esquina a elegir), el nicho de lavavajillas y la cubierta: son 32 módulos de cocina

---

## Ya hecho: once módulos más

- Cocina: nicho de lavavajillas (hueco de 60 cm), cubierta con salpicadero, aéreo esquinero en L y rincón ciego
- Closet: combinado (colgador, repisas, cajones y maletero) y pantalonero extraíble
- Dormitorio: cama con cajones, litera (baranda sobre el colchón y entrada de escalera) y cuna (barrotes con huecos de 6 cm como máximo)
- Sala y comedor: panel de TV con mueble flotante y perchero de pared
- Ahora son 89 módulos; todos caben en la lámina de 2440 × 1220, con su lugar en el mueble, sus bisagras según el alto de la puerta y sus herrajes
- Litera y cuna ayudan a despiezar; la norma de seguridad de cada país manda
- Pruebas: `tests/t_modulos_nuevos.py` y `tests/t_modulos.py`

---

## Ya hecho: unión con minifix y tarugos

- Selector «Unión» junto a «Tornillería» en la lista de cortes: «Confirmat» (de siempre) o «Minifix + tarugo»
- Minifix: perno en la cara de una pieza; en la otra, hueco Ø8 en el canto y tambor Ø15 × 12 a 34 mm del canto; uno solo si la unión mide menos de 16 cm, si no a 50 mm de las puntas y cada 25 cm como máximo
- Un tarugo Ø8 × 30 entre cada dos minifix
- Solo en uniones de tablero contra tablero; la madera maciza, los cajones y las traseras siguen con su tornillo
- En la hoja de piezas el minifix sale verde (círculo grande = tambor) y el tarugo es un cuadrito; la tarjeta de la pieza dice cuántos taladros lleva
- La lista de herrajes suma «Minifix (tambor Ø15 + perno)» y «Tarugo de madera Ø8 × 30»; lo elegido queda en el aparato y rehace de inmediato las piezas a la vista
- Pruebas: `tests/t_union.py`

---

## Ya hecho: plano de ejemplo completo

- Muebles con despiece en las cuatro plantas (cocina con esquinero en L, baño, dormitorio, estudio y taller), con materiales de la biblioteca
- Tubería de agua fría y caliente, drenaje, pluvial y ventilación con símbolos de agua; dos motores y un tablero con su medida
- Flechas con nota a mano y el terreno con linderos en la planta baja
- Se rehace con `tools/ejemplo_defs.py` y `tools/casa_ejemplo.py`; los muebles están en `tools/ejemplo_muebles.py`

---

## Ya hecho: se entiende y se ve igual

- Interruptores con nombre fijo y color de encendido o apagado, en vez de textos que cambian («Con tornillería» / «Sin tornillería»)
- Selectores con todas las opciones a la vista para unidades, puertas, color y lado de la vista
- Aspecto claro fijo en cualquier aparato: nada de oscurecerse solo

---

## Ya hecho: materiales y precios

- Biblioteca de unos cien materiales con precio por lámina, color, espesor (mm y pulgadas) y tamaño de lámina, de Maderas San Miguel (dic 2026)
- Colores medidos de las fotos del usuario donde se pudo (aproximados por nombre en el resto)
- Material por pieza y por mueble, canto delgado y grueso con su equivalencia, y «Para comprar» con total
- Falta: precio por metro de los tapacantos y ancho de la tira por confirmar en la tienda; puertas y marcos varían de precio con el ancho
- Material eléctrico con precio de CELASA, EPA, Cemaco y Novex (29 dic 2026) puesto solo en la Lista, con proveedor a elegir, y mano de obra sugerida en la cotización
- Varios circuitos en el mismo ducto: dibujado en el plano o sugerido según el recorrido
- Falta: precio de tienda de placas especiales y de pegamento, cinta y empalmes; más de una tienda para tornillos; plomería, motores, acometida y datos

---

## Ya hecho: dibujar más cómodo

- Foto de fondo para calcar un boceto, con calibración a escala
- Capas propias: ocultar o bloquear un grupo con nombre como si fuera una capa
- Botón «Volver a la hoja» que recentra desde el 0,0
- Grupos con nombre: agrupar, nombrar, sumar y sacar piezas
- «Duplicar» en cada pieza, tubo, pared (con sus puertas y ventanas), puerta o ventana (en el primer hueco libre de su pared), texto y medida

---

## Ya hecho: cuartos, puertas y pintura

- Puertas con arco y bisagra, ventanas con alto y antepecho, huecos sin puerta
- Cuartos con nombre, área, volumen, caras de pared y pintura
- «Armar un cuarto» con sus puertas y ventanas, por pared, de una vez
- Gradas y muebles a escala; todo en el DXF y en las tablas de medidas
- Machote con IA con unidades en pies, aberturas por pared, niveles y posición del nombre
- Las cotas y medidas escritas siguen a la unidad y a los decimales; la tarjeta del mueble dice lo mismo que su título
- Techo a una o dos aguas por cuarto: borde bajo (o cumbrera), alto en cada borde y dibujito desde arriba; el alto de cada punto lo usan el volumen, la pintura, las ventanas altas, las bajadas y el tubo del recorrido, las luces de techo y «¿Cabe el tablero?»
- Pendiente: techos de cuatro aguas, a tres aguas o con quiebres (hoy una agua o dos aguas por cuarto, sobre la caja del cuarto)
- Coordenadas del recorrido: tabla por circuito con el tablero, cada caja, vuelta (V) y registro (R): X, Y, altura y por dónde va (Techo, Piso o Pared a tal altura, con cuánto sube o baja); en Lista › Medidas, en el dibujito, con «Números» en el plano, con «Copiar» y en el CSV
- Pendiente: llevar el recorrido al DXF como líneas en 3D (hoy el .dxf es 2D y las coordenadas van en el CSV)
- Diagrama unifilar como pestaña (Lista › Unifilar, engranaje › Eléctrico, menú ⋯): transformador, medidor, principal, tablero y cada circuito con pastilla (2P), cable, tubo, carga, voltaje, fase y sus piezas; tocar un circuito lo edita; sale en el PDF y al imprimir (tablero al centro y circuitos a los dos lados) con casilla para dejarlo fuera y «Copiar texto»
- Pendiente: llevar el unifilar al DXF; dibujar el alimentador del edificio aparte con su propio desconectador; mostrar las fases A y B como barras del tablero

---

## Ya hecho: medir con precisión

- Unidades (m, cm, mm, ft, in, ft in), decimales y ceros; pulgadas en fracciones (1/2, 1/4, 1/8, 1/16) como magicplan; papel y cuadrícula de apoyo
- Imán y lupa en la Medida; calibrar, ángulo y cotas por dentro o por fuera
- Lupa v2: dibujo limpio (sin la capa de selección), mirilla chica, puntos del imán cercanos y, al mover piezas, grupos o paredes, el contacto más cercano con su distancia (naranja falta, verde pegada, rojo traslape)
- Ángulo fijo con el dedo: puntas de pared, medida y cota corren por su línea; las paredes vecinas se acomodan sin girar (mínimos cuadrados sobre las direcciones de antes); mover una pared o varias juntas tampoco gira; el ángulo solo en el menú; ajuste «Fijo / Libre» en Ajustes
- Eje fijo por pausa + líneas guía: quieto ~0.45 s al dibujar pared o medida fija el punto; al mover recto se conserva la x (o la y) hasta desviarte >60 % de lo avanzado (mín. 18 px); guías punteadas desde la esquina a la que se alinea (también en puntas de medida y de pared ya puestas); botón «Eje» y ajuste en Ajustes. Pendiente (no pedido): guías fijas puestas a mano como objeto propio
- Varias hojas a la vez (carrete): botones «Ver 1 · 2 · 3 · 4 · Todas» en la tira de hojas (pegados al borde derecho); las hojas se acomodan en fila, columna o cuadro según lo que quepa más grande; la hoja de trabajo no cambia de medidas (las otras se dibujan corridas a su lado, guardadas ya armadas) y lleva marco azul; tocar otra la activa sin mover la pantalla, arrastrar sobre ella mueve la vista; zoom y límites valen para todo el conjunto; las otras hojas respetan capas ocultas, papel, cuadrícula y fotos de fondo
- Altura de cada pieza en la Lista
- Barra mínima (celular y ordenador): píldora opaca con engranaje y cinco categorías (Eléctrico, Obra civil, Plomería, Muebles, Dibujo) que se deslizan; cada categoría abre su tira con todo lo suyo; píldora de arriba con Atrás, Adelante, Hojas, Capas, Lista y «Guardar y abrir»; Ajustes › Pantalla (Mínima / Completa)
- Vista previa de impresión con zoom fijo (25–300 %, 100 % = papel real), hoja por hoja, papel, escala 1:NN, tamaño de símbolos en el papel y botones Guardar PDF / Compartir / Imprimir
- Escala de la hoja (1:20 a 1:500, otra escrita de 1:10 a 1:1000, o «Meter todo en la hoja»): el dibujo se achica o se agranda y las medidas no cambian; cada hoja tiene la suya
- Terreno (linderos): menú ⋯ › «Terreno (linderos)…» u Obra civil › Terreno; frente × fondo y se crea centrado en lo dibujado; línea café de raya y punto con el largo de cada lado por fuera y el nombre con el área (m² y varas²) adentro; arrastrar esquinas, «+» en el medio de cada lado para quebrarlo (terreno en L), arrastrar un lado lo mueve entero; «Esquinas y lados…» con la distancia de cada esquina al 0,0 (con signo menos si queda antes del papel), largo y ángulo de cada lado, mover todo escribiendo cuánto; «Que quepa todo» pone la hoja a la escala redonda en la que entran el terreno y lo dibujado, sin pisar la leyenda; un terreno por hoja, se copia con la hoja, capa «Terreno», sale en el PDF, en las medidas para dibujar y en el DXF (capa TERRENO)
- Barra mínima: el lápiz (Dibujo) también lleva el puntito en Mover, para saber en qué categoría estás
- Ventana de Hojas con «Imprimir y PDF» arriba: Vista previa e imprimir, Guardar PDF y Compartir (donde uno los busca al ver el papel y la escala)
- Muebles con despiece: selector «Con despiece» (plantillas y mis muebles, con sus piezas antes de poner), «Clonar y editar» en el mueble puesto y en la biblioteca, despiece corto en la ficha de Mis símbolos, «Diseñar» y «Despiece plano» en la tira Muebles
- Barra mínima sin columna de botones a la derecha: zoom, ver todo, 0,0, cuadrícula y tamaño fijo pasan a la tira del engranaje; solo se asoma «Volver a la hoja» cuando te sales
- «Guardar y abrir»: una ventana con pestañas Guardar (versión con nombre, archivo .json o texto, vista previa e imprimir, Compartir) y Abrir (archivo, versiones, pegar texto, plano en blanco o de ejemplo); reemplaza el menú largo ⋯ en la barra mínima
- Nombre del proyecto en el archivo: campo en «Guardar y abrir» (la «Obra» del cajetín) y copia con nombre `plano_electrico_proyecto_aaaammddhhmm.json`, también al compartir
- Botón atrás del teléfono: cierra lo abierto de uno en uno y, ya en el plano, dos atrás seguidos salen de la app (`src/atras.js`)
- Capas arriba, junto a Hojas (barra mínima), y «$» como icono de lo eléctrico
- Icono de «Hojas»: una hoja con esquina doblada y el número de la hoja actual (antes eran dos hojas encimadas y se confundía con «copiar»)
- Tarjeta de la pieza por páginas en la barra mínima: primera página con «Mover» y las medidas a la vista y pestañas Pieza / Tamaño / Estilo / Altura / Recorrido, deslizar a los lados, Duplicar y Borrar en el encabezado; «Recorrido» con circuito, tablero, metros de tubo hasta la pieza y «Ver:» (Esta pieza / Su circuito / Todos)
- Recorrido por pieza: en la tarjeta de cada pieza con circuito (y en la del tablero), «Ver:» dibuja en el plano solo su trayecto del tablero hasta ella con los metros, solo su circuito o todos los recorridos (con las barras completas, dentro del cuadro «Circuito»); es solo para mirar (no cambia el plano ni sale en el PDF)
- Solo el plano, barras compactas y abanico para ver más plano; botón «Solo plano» / «Ver barras» a la vista, arriba a la derecha del plano
- Piscina y exterior: piscina rectangular, ovalada y en L, jacuzzi, chapoteadero, carro, parrilla, árbol y rancho, como dibujos de fábrica con borde, escalones y olas
- Una pestaña, un plano: cada pestaña del navegador trabaja su propio plano (hasta cuatro a la vez, cada uno guardado aparte, sin pisarse); la primera es el plano 1 de siempre y las demás empiezan en blanco con la unidad del 1; la casilla se reserva con Web Locks y se libera al cerrar la pestaña; el nombre del proyecto sale en el título de la pestaña; «Guardar y abrir › Abrir › Planos en este aparato» para pasar a otro o borrarlo; versiones, machotes y precios compartidos con aviso entre pestañas (`src/pestanas.js`)
- Recuperar el plano de antes (una pestaña vieja o dormida se queda con la casilla 1 y la nueva cae en blanco): la casilla recordada solo cuenta si tiene un plano guardado; al abrir en blanco con planos guardados (o con uno más reciente en otra casilla) pregunta cuál abrir; «Traer aquí» toma el plano aunque figure abierto en otra pestaña (Web Locks «steal») y la otra deja de guardar y lo avisa; «Copia (.json)» de cualquier plano guardado y de las copias apartadas
- Mis planos y hojas de otro plano al lado: ficha «Plano N · nombre» (con la cuenta de planos) al empezar la tira de hojas, fija a la izquierda solo en pantalla ancha, y botón «Plano N» en la barra mínima solo con más de un plano; «Mis planos» (ficha, botón o «+ Otro plano») lista los planos del aparato con «Ver al lado: [hojas]» para fijar hasta 6 hojas de otros planos junto a las de este en la vista de varias hojas; solo lectura (marco punteado verde y «solo para ver»), se refresca cuando esa pestaña guarda, no entra en el historial, la nube ni el PDF; clave de ficha `x<casilla>.<id de hoja>`, lista en `<clave del plano>-ladoa`; la tira se desplaza hasta la hoja de ahora al abrirse (`src/mosaico.js`, `src/pestanas.js`, `src/hojas.js`, `src/dock.js`)
- Capa «Título» (título, subtítulo, notas y firma de la hoja, aparte de «Textos»), botón «Solo el plano» (bloquea título y cuartos) y «Mover el plano» en Capas (cantidad escrita y cuatro flechas; mueve lo que no esté bloqueado ni oculto, la foto de fondo se queda)
- Casa de cuatro niveles como plano de arranque, con luminarias, tomas, 240 V, GFCI, tablero, medidor y circuitos; menú ⋯ › «Volver al plano de ejemplo» (pide confirmar, guarda respaldo y se puede deshacer); lo ya guardado no se pisa; el croquis viejo sigue disponible como archivo .json

---

## Ya hecho: capas propias y piezas compartidas

- Mis capas (Capas › «Mis capas», `src/capasy.js`): hasta 24 capas con nombre dentro del plano (`S.lyr`, `o.ly` en la pieza y `S.lyg` para los grupos); oculta, bloqueada y activa se guardan por aparato; puntito de capa activa, chip «Capa: X» arriba del plano, «Aquí», «Solo» y «Borrar» con Deshacer; lo nuevo toma la capa activa y las copias la de su origen; un grupo entero puede estar en una capa (manda el grupo)
- Piezas compartidas entre hojas (`src/entrehojas.js`): símbolo, texto o mueble con «En otras hojas» (`o.sh` = hojas donde también se ve); sigue siendo una sola pieza, no se cuenta doble en la lista, circuitos ni materiales; en las otras hojas sale tenue en pantalla y normal en el PDF, obedece a las capas y al tocarla avisa de qué hoja viene con «Ir»; borrar una hoja limpia las referencias; Duplicar, hoja copiada y machotes no las llevan
- Pruebas: `tests/t_capasy.py` (93) y `tests/t_entrehojas.py` (59)

---

## Ya hecho: paleta de piezas

- Barra abajo del editor del despiece (`src/paleta.js`): Caja, Interior, Frentes, Cajones y Otras; se toca o se desliza hacia arriba y salen las tarjetas
- Cada tarjeta trae sus medidas típicas en botoncitos (zócalo, travesaño, fondo, repisa, puerta, frente de cajón, cubierta, perfil de aluminio, tablero) y cuántas (divisores, repisas, puertas, cajones); el puntito marca la que vale ahora
- Cada una entra ya puesta en el mueble (orientación y lugar), con canto y material, y se abre sola para editarla; la tornillería sale sola de donde se tocan las piezas
- Agrega sola lo que falta (espesor, trasera, zócalo, holgura, puertas, cajones, materiales y herrajes) y suma los herrajes repetidos
- Si ya están las piezas de una cantidad, otra cantidad la cambia en vez de duplicar; un botoncito de medida cambia el parámetro de todo el mueble y lo avisa
- Pruebas: `tests/t_paleta.py` (83)

---

## Ya hecho: machote con módulos y tiendas

- Machote con IA con módulos de despiece (`src/facil.js`): `modulo`, filas contra una pared con huecos, material por mueble o por pieza, parámetros, muebles en L con `brazo`, y símbolos con datos, tuberías, terreno y acometida; las instrucciones traen la lista de módulos y materiales
- Zócalo en todos los muebles del piso (14 módulos lo tenían de menos) con alto editable; tienda por herraje (Maderas San Miguel, CELASA, Novex, EPA, Cemaco) y totales por tienda
- Catálogos de precios por tienda (`src/catalogos.js`): JSON, CSV o Excel, pegar texto, carpeta `catalogos/` del sitio y «Buscar precio» en el despiece
- «Actualizar mis precios»: vuelve a leer la carpeta, muestra la lista de cambios y pone los precios nuevos en los herrajes ligados y en las maderas de San Miguel, respetando lo escrito a mano; «Bajar JSON» de San Miguel con tus precios
- Precios de referencia en `catalogos/` (22 dic 2026): San Miguel con herrajes y sus códigos (285 productos), Novex (48), EPA (29), Cemaco (44) y CELASA (44); categorías de hasta 24 letras con las palabras del despiece; los rieles por par cuentan como 1 par
- Atajos junto al engranaje (`src/atajos.js`): la flecha de seleccionar, lo último que usaste de segundo y los botones que más usas, ordenados por uso
- Flecha en Z más sutil: diagonal de un cuarto y hacia la punta
- Casa de ejemplo con aéreo en L, panel de TV y cama con cajones (52 muebles de 32 tipos con despiece)
- Pruebas: `tests/t_facil_mod.py` (83), `tests/t_catalogos.py` (82), `tests/t_catact.py` (32), `tests/t_catdatos.py` (23), `tests/t_tienda.py` (32), `tests/t_zocalo.py`, `tests/t_atajos.py` (58), `tests/t_flechaz.py` (33)

---

## Ya hecho: una letra por herramienta y la hoja de teclas

- `src/teclas.js` tiene una sola lista (`TK_LISTA`): de ella salen las teclas que se atienden (`tkKey`, llamada primero desde el teclado de `src/ui.js`), la hoja «Teclas del ordenador» (`openTeclas`, con «?» o F1) y la tecla en la pista de cada botón (`tkSuf`)
- Espacio es Mover (como en SketchUp), T mide, W o P pared, D puerta, V ventana, C cuarto, M varias, X o N texto, F flecha, L luz, O toma (Mayús+O 240 V), S o I interruptor, B tablero, G gradas, A «Más símbolos»; H arma la tubería y cada H siguiente cambia el tipo
- R abre «Armar un cuarto» con el cursor en «Ancho» (`openMachotes({room:1})`); Enter pasa de Ancho a Largo y arma, y «4x3» en Ancho llena las dos medidas
- Ctrl+A, Ctrl+G, Ctrl+Mayús+G, Ctrl+D, Ctrl+S, Ctrl+O y Ctrl+P (estas tres valen también escribiendo, para que el navegador no abra sus ventanas); Inicio, RePág y AvPág
- No valen escribiendo en un campo, con una ventana abierta ni en la lista; Espacio sobre un botón al que llegaste con Tab lo aprieta como siempre
- Pruebas: `tests/t_teclas.py` (47); en `tests/t_machote.py` se quitó un Esc que daba por hecho que no cerraba la ventana

---

## Ya hecho: buscador de muebles con despiece

- `src/mueblepick.js`: `mpPick` trae un campo de búsqueda fijo arriba, fuera de la parte que se redibuja (así no se pierde el cursor); `mpFind` filtra sin acentos (`matNorm`), con cada palabra y su singular (`cajones` → `cajon`) y el número en letra (`2` ↔ `dos`)
- Orden: nombre, grupo y al final piezas y herrajes (`mpRank`; las piezas solo cuando cada palabra trae 3 letras o más); `mpCnt` y `mpPzs` guardan lo leído de cada plantilla porque son 89 y se redibuja con cada letra
- La tecla U o E (`TK_LISTA`, acción `despiece` → `mpOpen`, que abre en limpio: sin lo escrito, lo elegido ni el grupo de la vez anterior); el botón «Con despiece» de la barra mínima dice «(U o E)» (`dkA` con `tk`)
- Teclado (`onKey`, en `document` mientras el selector es la pantalla de arriba): ↑ ↓ cambian el elegido (← → también si el cursor no está en el campo), Enter lo pone (`mpKeep` y `sdPlace`), Esc borra o cierra, y una letra con el cursor fuera del campo pasa al buscador
- Al cambiar lo escrito el elegido vuelve a ser el primero, solo con ratón (`mpKb`); en el celular no se elige solo, el teclado no sube solo y «Buscar» del teclado solo lo baja
- Pantalla ancha (860 px o más): los muebles a la izquierda y las piezas del elegido a la derecha, fijas (`.mpw`); los botones del panel van arriba de las piezas; mientras se busca se esconden el párrafo y los botones de abajo
- Pruebas: `tests/t_despiece_buscar.py` (59); también corren con ella `t_mueblepick`, `t_teclas`, `t_atras`, `t_dock` y `t_dockpc`

---

## Ya hecho: la tecla en la burbuja de cada botón

- Solo con ratón (`tkPc()`: `any-pointer:fine`); en el celular no se pone burbuja ni la entrada del menú
- `tkSuf(id)` da « (W o P)» desde `TK_IDX`; los botones de herramienta ya lo traían; ahora también `tkTips()` (se llama en `boot.js`) para Acercar, Alejar, Ver todo, Atrás y Adelante
- `dkA(n,ic,fn,o)` guarda `tk` y la barra mínima lo pone en la burbuja (Acercar, Alejar, Ver todo, Origen, Hojas, Con despiece)
- `MKB_TK` en `ui.js`: Duplicar, Agrupar y Desagrupar de la tarjeta (no dentro del diseñador de símbolos, `sdOpen`); `tjBuild` en `tarjeta.js` pone la burbuja a los iconos de duplicar y borrar
- El menú ⋯: `item(txt,fn,keep,tk)` y la entrada «Teclas del ordenador…» (`openTeclas`); `homeSync()` pone la tecla del 0,0 porque repone su burbuja en cada dibujo
- Pruebas: `tests/t_pistas.py` (18); también corren con ella `t_teclas`, `t_tarjeta`, `t_dup`, `t_atajos`, `t_dock`, `t_dockpc`, `t_atras`, `t_mueblepick` y `t_despiece_buscar`

---

## Ya hecho: zoom con + y − de a poco

- `tkKey` manda `zoom+` y `zoom-` a `tkZoom(dir,rep)`: un toque es un paso (`TK_ZS`, ×1,25); en cada repetición del teclado avanza lo que pasó desde la anterior (`TK_ZV`, 5 pasos por segundo, tope de 120 ms por repetición), así que va igual con 10 o con 30 repeticiones por segundo
- Las teclas numéricas dan `+` y `-` en `e.key`, así que valen sin tocar nada más; los botones Acercar y Alejar siguen en ×1,35 por toque (son para el dedo)
- Zoom hacia el centro de la vista (`zoomAt` sin punto); la rueda sigue hacia el cursor
- Pruebas: `tests/t_zoomteclas.py` (14); `t_dockpc` ahora espera ×1,25

---

## Ya hecho: buscador de muebles sin despiece (Mayús + U o E)

- `src/objpick.js`: `opPick` se arma como `mpPick` (mismo campo, mismas teclas: ↑ ↓, Enter, Esc, una letra pasa al campo) y reutiliza el buscador (`mpToks`, `mpHas`, `mpNorm`); `opOpen` abre en limpio
- Las piezas salen de `OB_G` y `OB_T` (`muebles.js`), más `Mis símbolos` que no llevan despiece (`UD[id].despiece`); `OP_SIN` guarda otras formas de decir cada una (nevera, sanitario, regadera, armario…)
- Orden: nombre, y después grupo u otra forma de decirlo (`opFind`); los botones de grupo salen solo de lo que hay
- Enter y el toque en una tarjeta cierran y arman `objArm(id)`: un toque en el plano la pone y se le escribe el valor, igual que antes
- Tecla: `S-u` y `S-e` en `TK_LISTA`, acción `mueble` (`tkFn` → `opOpen`); sale en la hoja de teclas y en la ayuda
- Pruebas: `tests/t_mueblesin.py` (44); también corren con ella `t_teclas`, `t_despiece_buscar`, `t_mueblepick` y `t_pistas`

---

## Ya hecho: escribir el valor al trazar o poner

- `src/largo.js`: un número (`4.5`, `150cm`, `12' 6"`, `3x4`) empieza a escribir el valor y Enter lo pone; lo llama `tkKey` antes que el resto de las teclas, así que solo toma el número si hay algo a lo que ponerle valor
- Qué valor: el largo en pared, tubo, medida y flecha; el ancho en puerta y ventana (`winVals` y `setWinVals`, el centro se queda); el ancho, o ancho por largo con `x`, en muebles y gradas; la altura en símbolos (`symSetAltura`, hasta 6 m, el 0 vale)
- Con el botón apretado (`drag`, pared, tubo, medida y flecha): la punta queda a ese largo del primer punto, en la dirección del ratón (`lgFollow` desde `onMove`, `lgAim`); Enter es lo mismo que soltar (`onUp`)
- Justo después de soltar o poner (`fresh`): `lgFreshWall`, `lgFreshPipe`, `lgFreshDim`, `lgFreshWin`, `lgFreshObj` y `lgFreshSym` guardan la pieza; `lgApply` la cambia en un solo paso de Deshacer (se amenda la entrada del historial); la pared se borra y se vuelve a poner, para no mover las puntas que comparte con otras
- Arrastre muy corto (`pending`, de 3 px hasta el mínimo de la pieza): `lgPending` guarda el primer punto y la dirección (una rayita y «Escribe el largo»); el largo escrito pone la pieza con `lgApplyNew`
- Vale mientras el plano no cambie (se compara el estado guardado del historial), la herramienta sea la misma y no se haga otro clic; un campo con el cursor, una ventana o la lista no lo reciben
- El 0 empieza a escribir cuando hay algo a lo que ponerle valor (para poder escribir `0.4`); Esc con algo escrito lo cancela y suelta la pieza (en `atEsc`), y entonces el 0 vuelve a ser «Ver todo»
- Enter sin escribir nada (`lgAccept`, `lgFinish`): con el botón apretado hace `onUp`; deja la pieza como quedó, suelta lo guardado y vuelve a Mover (si ya estaba en Mover, avisa «Listo»); un arrastre muy corto avisa «Muy corta» y sigue esperando el largo; con un valor ya puesto, la herramienta sigue armada hasta el Enter siguiente; se ignoran las repeticiones de tecla
- La cápsula dice «4.5▍ = 4.5 m» (o «no cabe en la hoja»); la ayuda de cada herramienta avisa solo con ratón y pantalla ancha (`lgFine`, `lgPlus`)
- Pruebas: `tests/t_largo.py` (135); también corren con ella `t_teclas`, `t_atras`, `t_eje`, `t_tuberia`, `t_flecha`, `t_pared`, `t_puerta`, `t_muebles`, `t_altura` y `t_atajos`

---

## Ya hecho: Esc y el teclado del ordenador

- Esc cierra lo de más arriba, una cosa por toque (`atEsc` en `src/atras.js`, en captura para que ningún otro Esc reaccione en el mismo toque): ventana, menú, capas, abanico, lista y modos; el diseñador de símbolos tiene su propio Esc
- Sin nada de eso abierto, Esc hace lo de siempre (soltar lo elegido y la herramienta, esconder las barras); en un campo con algo escrito solo sale del campo y el siguiente Esc cierra
- Ctrl+S abre «Guardar» (si ya está abierta no la arma de nuevo, para no perder lo escrito), Ctrl+D duplica, y + − 0 acercan, alejan y muestran todo (`src/ui.js`)
- Pruebas: `tests/t_dockpc.py` (49); una prueba vieja del diseñador ya no oprime Esc antes de «Cerrar»
- Después vino lo de abajo: una letra por herramienta, R para armar un cuarto y la hoja de teclas

---

## Ya hecho: la barra mínima también en el ordenador

- `dockOn()` ya no depende del ancho: la barra mínima sale en todas partes y solo «Completa» (Ajustes › Pantalla) vuelve a las barras de siempre; «Sola» se quitó
- `dockWide()` (700 px o más, el mismo corte del CSS) la hace más extendida: centrada, con el nombre bajo cada icono (`.dl`), hasta nueve atajos (`dkqMax`) y la tarjeta de la pieza de hasta 800 px
- Con el ratón: clic o arrastrar hacia arriba, rueda sobre la tira (`wheel` en `src/dock.js`), degradados `.ml` y `.mr` en la orilla y Esc; con el ratón encima la píldora se ve fuerte
- Tamaños fluidos (`clamp`) para que en tabletas (768 px) también quepan atajos; el aviso y el cartel bajan a 84 px para no tapar la píldora de arriba
- Pruebas: `tests/t_dockpc.py` (32); `tests/common.py` deja «Completa» de fábrica en pantallas anchas para las pruebas viejas (`full=False` lo quita)

---

## Ya hecho: el segundo atajo es lo último que usaste

- Junto al engranaje: la flecha de seleccionar primero, de segundo siempre lo último que usaste (pese lo que pese) y después los de más peso, sin repetirlos (`dkqShown` en `src/atajos.js`)
- Lo último se guarda en el aparato con lo aprendido; «Borrar lo aprendido» lo olvida; lo que no se ofrece (zoom, ayuda, instalar, Hojas) no cuenta como último
- Un símbolo que solo sale en «Más símbolos» también se ofrece, con su dibujo, y entra al orden por peso con el uso
- El segundo atajo lo dice en su nombre («lo último que usaste») y lleva `data-last`
- Pruebas: `tests/t_atajos.py` (72)

---

## Ya hecho: «Mover» y las medidas a la vista

- La tarjeta de la pieza abre en una primera página con «Mover» (cuánto, flechas, «A pared», alinear y girar) y, en pared, ventana, mueble y medida, los cuadros de medida arriba (`TJ_FU` en `src/tarjeta.js`)
- Ya no hay pestaña «Mover» aparte ni el botón «↻ Girar» repetido; la pared queda en una sola página, sin pestañas
- Cada pieza nueva abre en la primera página; la misma pieza conserva la página en que estaba
- En pies y pulgadas el rótulo queda en «Largo» y el cuadro mide 106 px: la fracción cabe completa
- Las barras completas (Ajustes › Pantalla › Completa) siguen con «Ajustar ▾» como siempre
- Pruebas: `tests/t_tarjeta.py` (40)

---

## Ya hecho: «Mis planos» claro

- El plano de esta pestaña dice «● Abierto aquí» (verde); los demás se eligen con un toque (borde azul y puntito) y solo el elegido enseña sus opciones
- «Pasar a este plano» (esta pestaña cambia, el de ahora queda guardado, aviso al cargar y sin la pregunta de «plano guardado más reciente»), «Abrir en otra pestaña» (`?plano=N`, quedan los dos abiertos), «Ver al lado» y «Traer aquí» para uno abierto en otra pestaña
- Un solo componente (`slotLista` en `src/pestanas.js`) en «Mis planos», en Guardar y abrir › Abrir y en la pregunta de al abrir
- El consejo de la barra espera unos segundos cuando sale un aviso de planos (`slotToast`)
- Pruebas: `tests/t_planlista.py` (45, incluye abrir una pestaña de verdad por http), `tests/t_pestanas.py` (111), `tests/t_planos.py` (64)

---

## Ya hecho: ver una pared de frente

- «Ver pared» en la tarjeta de la pared, de la abertura, de la pieza y del mueble (y Mayús + V) abre `src/alzado.js`: la pared de frente, por dentro o por fuera, en 2D recto o isométrica
- También en el engranaje «Pantalla» (`src/dock.js`); sin nada elegido entra en el modo «toca la pared» (`alignMode.pared`, mismo mecanismo que alinear: Esc, Atrás y «Cancelar» lo cierran)
- «Tubos»: bajadas del tubo (del techo o del piso) hasta cada caja, del color del circuito, con sus metros; salen de `recResult()` (circuitos del recorrido) y siguen la altura de la pieza mientras se arrastra
- Regla de alturas, techo del cuarto, persona de 1.70 m y guías (tomas, interruptores, tablero, mesón, puerta) con la altura de cada pieza escrita
- Se elige la pieza con un toque y se arrastra: arriba o abajo cambia su altura, a los lados la corre por la pared (un solo paso para Atrás y Adelante)
- «Mover» en la tarjeta (`alzNudge`): cuánto y hacia dónde, con la cantidad compartida `adjAmt` del plano
- Muebles: altura del tope (`ht`) y, si cuelgan, del piso a su base (`az`); se guardan en el plano
- En el celular acostado y en el ordenador el panel va al costado; en el celular, un dedo solo desplaza y las piezas se toman con intención
- Pruebas: `tests/t_alzado.py` (132, sobre la casa de ejemplo)
- Falta: los tubos que van por la pared (horizontales) todavía no se dibujan en la vista; solo las bajadas

---

## Ya hecho: los muebles con su forma en la pared

- `src/alzmueble.js`: cada mueble se arma con cajas en volumen, desde su despiece (`dzBoxes`, con jaladeras en puertas y cajones) o con un modelo sencillo por tipo de pieza suelta
- Revisados los 89 muebles con despiece y las 20 piezas sueltas: todos se dibujan con su forma menos «Mueble» (no se sabe cómo es)
- La L de los esquineros, escritorios y mesa se ve en isométrica y en la franja «Visto desde arriba» (2D)
- Botones «Frentes» y «Desde arriba» (se recuerdan en el aparato) y «Frente» / «Despiece» en la tarjeta, con ← de regreso a la pared
- Los muebles bajos se ven abiertos por arriba si no se agrega el módulo «Cubierta»; en ángulo raro respecto a la pared se ven como caja

---

## Ya hecho: mover, pegar y el espacio de cada mueble

- `src/alzmover.js`: arrastre en cuatro direcciones en «Desde arriba», imán con líneas guía, «Pegar», lo libre a cada lado, «Ancho» y «Fondo», y el espacio que pide cada mueble (`o.sp`, en metros)
- Las medidas de uso común están en `ALZ_SP`; son para orientar, no una norma
- El archivo para la IA (`src/iaarchivo.js`): el plano sale en un `.json` con instrucciones y pedido; la respuesta trae solo los cambios y se aplican con vista previa y «Deshacer». Sin IA ni API dentro de la app
- El imán está en la vista de la pared y también en el plano (`src/muebiman.js`): al arrastrar y al poner un mueble

---

## Ya hecho: el orden del recorrido y las cajas de registro

- `src/ordenar.js`: «Ordenar tocando» (con ramas, «Quitar último» y «Automático») y las cajas de registro puestas a mano dentro del circuito (hasta 2 m del tubo)
- Cada luminaria elige «Caja de registro»: Auto, Sí o No (`s.rg`)
- El NEC no fija el orden ni una distancia máxima entre cajas; sí un máximo de 360° de curvas entre ellas (352.26 y 358.26), cajas accesibles (314.29) y 15 cm de cable libre en cada una (300.14)

---

## Ya hecho: para el día a día en obra

- Aviso de copia (`src/copia.js`): barra «Bajar copia» y punto naranja cuando hay cambios sin copia; se apaga en Ajustes
- «Revisar» (`src/revisar.js`): la norma (NEC) sobre el plano, con «Ir», «Arreglar», «Arreglar todo» y «Omitir»
- Cotización (`src/cotizar.js`): mano de obra por punto, materiales con ganancia, otros cobros, IVA, anticipo y vigencia; PDF y WhatsApp
- Cuartos de fábrica (`src/fabrica.js`): baño, cocina, dormitorio, sala-comedor, lavandería y tablero con medidor, con vista previa y mano de obra estimada
- Buscador de funciones y «Primeros pasos» (`src/buscar.js`): lupa arriba, Ctrl + K o /

---

## Ya hecho antes

- Machote con IA: instrucciones para la IA, pegar el JSON en metros y abrirlo como plano
- Precios de referencia: precio y lugar de cotización por material, totales por tienda
- Hojas y niveles, papel grande, recorrido de tubería, capas y copia en archivo .json

---

## Ya hecho: armar ambientes y verlos uno por uno

- `src/armar.js`: ambiente por tipo y medidas, puertas y ventanas tocando un «+» por pared, pegado a otro ambiente con la pared compartida; queda amueblado y se deshace de una vez
- `src/ambiente.js`: pantalla por ambiente con pestañas Planta, 3D, Paredes, Piso, Cielo y Block; cada pared dice su ambiente contiguo
- En «Paredes» se elige la profundidad (30 cm a todo, o en pies) y qué muebles salen en cada pared (`w.mv`); un mueble detrás de otra pared ya no sale
- `src/distrib.js`: modelos de baño y de dormitorio según la puerta, sin tapar el interruptor; respetan los muebles que ya estaban
- `src/obra.js`: reparto de cerámica, cielo falso o tabla yeso y block, con cantidades en la Lista (`w.mat`, `r.piso`, `r.cielo`, `par.obra`)
- Las cantidades son aproximadas para comprar: el block no incluye columnas, soleras, hierro ni repello
- Los modelos solo funcionan en cuartos de cuatro paredes derechas; en otra forma lo avisan
- Pruebas: `tests/t_ambiente.py`

---

## Siguiente: lo que pediste

- Lo que pediste hasta ahora ya está hecho; lo que sigue es lo que anotes o lo de «Anotado para después»

---

## Para que no sorprenda

- El PDF sigue siendo una imagen por hoja con el texto encima; para que pese menos y se vea nítido al ampliar habría que dibujarlo en vectores
- Un cuarto es el espacio cerrado por sus paredes: si dos paredes casi coinciden (menos de 6 cm) se juntan, y dos cuartos encimados se pelean el nombre
- El grueso de pared es uno solo; si el plano real tiene paredes de distinto grueso, las áreas salen con unos pocos por ciento de diferencia
- La foto de fondo y las marcas de «Capas» viven en el aparato: no viajan en la copia del plano (las capas propias con su nombre y sus piezas sí viajan; si están ocultas, bloqueadas o activas, no)
- La foto de fondo no sale en el PDF salvo que se pida
- El tamaño fijo y las marcas solo cambian lo que ves en la pantalla: el PDF, la Lista y las hojas vecinas salen al tamaño del plano
- Cada pestaña del navegador es un plano (hasta 4); la nube guarda solo el plano 1, y los planos de las demás casillas viven en el aparato (ocupan espacio hasta que los borres en «Guardar y abrir › Abrir»); si dos ventanas tienen la misma casilla (navegador sin Web Locks) se vuelven a pisar como antes
- Con la escala chica (1:200 o menos) el grueso de las paredes y el tamaño de los símbolos y textos son los mismos en el papel, así que se ven más grandes frente al dibujo; y las medidas se redondean a unos milímetros (conviene mostrar 1 decimal)

---

## Anotado para después: muebles y módulos

- Módulos que faltan: sillas y sofás, piezas curvas y gradas (por ahora se diseñan a mano con «Diseñar símbolos»)
- Los puntos de taladro de las bisagras (copa de 35 mm) y de las correderas, y mandar los taladros de los tambores a una máquina CNC
- El tambor del minifix va «por la cara que menos se vea»: el dibujo no dice cuál de las dos caras es; podría elegirse la cara de cada unión
- Más tipos en la paleta: jaladeras sueltas, divisores de cajón y piezas de esquina
- Despiece automático de las puertas y ventanas que ya están dibujadas en el plano
- Adivinar la posición de las piezas por su nombre cuando un mueble propio no la trae

---

## Anotado para después: tema «plano azul»

- Opción en Ajustes: Claro o Plano azul (fondo azul profundo, líneas blancas), nunca automática
- Solo en pantalla: el PDF y lo impreso siguen claros
- Pide cambiar los colores del dibujo y de las barras por variables, no por valores sueltos

---

## Anotado para después: ideas pequeñas

- Que los gabinetes y el closet que ya trae el editor usen también el despiece
- Machote con IA que traiga símbolos propios, tubería y la distancia al transformador
- Lista de cortes dentro del PDF del plano (hoy sale en su propio PDF desde el despiece) y usar los sobrantes de una lámina para la siguiente
- Girar una sola pieza aunque el material tenga veta (casos especiales) y piezas sueltas con su propia lámina
- Más módulos para revisar: los que armes con «Diseñar símbolos y muebles…» y exportes
- Tubería en selección múltiple y en grupos
- Capas propias: imprimir o no por capa, guardar en el plano cuál está oculta o bloqueada, «Solo» también para las capas de tipo, exportarlas al DXF como capas, y que cuartos, muebles, tubería y terreno puedan entrar en ellas
- Piezas compartidas: llevarlas también al DXF y poder compartir paredes, medidas, cuartos y tubería (hoy solo símbolos, textos y muebles)
- Una nota de la acometida dibujada junto al medidor en el plano

---

## Anotado para después: nube

- Guardar planos en la nube para que otros los encuentren
- Compartir un plano y trabajar entre dos personas a la vez
- Pide servidor: se deja para cuando haga falta, sin cambiar que la app funcione sin conexión

---

## Al final: oportunidades

- Los precios como negocio, convenios con ferreterías, servicio de planos
- Competir no es el objetivo: solo hacer machotes rápido
- Se ve cuando lo de arriba esté listo
