# cad

Little cad for domestic electrician.

**Editor de plano eléctrico**: del croquis de campo al plano limpio, con lista de materiales y medidas para CAD.

Sitio previsto: **plano.crgm.systems**

---

## Qué hace

- La primera vez que abres la app sale una casa de ejemplo de tres pisos, con luminarias, tomas, 240 V, tableros, medidor y recorrido ya armados, para ver cómo queda un plano terminado. Para volver a ella, menú ⋯ › «Volver al plano de ejemplo»; el aparato que ya tiene un plano guardado lo conserva
- Pones tomas, luces, interruptores, tablero, AC y más símbolos sobre el plano
- Cuartos ya armados (baño, cocina, dormitorio, sala-comedor, lavandería) y tablero con medidor, según la norma
- Armas un ambiente tocando puertas y ventanas, y lo ves uno por uno en planta, 3D y pared por pared, con su piso, cielo y block
- «Revisar» compara el plano con el NEC y arregla lo que falta
- Cotización para el cliente en PDF o por WhatsApp, con tu mano de obra, materiales e IVA
- Buscador de funciones (la lupa, Ctrl + K o /) y «Primeros pasos» la primera vez
- Dibujos de patio y terreno: piscina rectangular, ovalada y en L, jacuzzi, chapoteadero, carro, parrilla, árbol y rancho («Más › Gradas y muebles › Piscina y exterior»)
- Mueves paredes y ventanas, y cambias medidas escribiéndolas
- Calcula el recorrido de la tubería desde el tablero, con metros reales de tubo y cable
- Varias hojas (niveles) y papel grande
- Cajetín, escala, norte y foto de fondo para calcar un boceto
- Circuitos, cargas, caída de tensión y cajas de cada pieza
- Saca la lista de materiales y el PDF, y los comparte por WhatsApp o correo
- Pasa el plano a AutoCAD o SketchUp con tablas y un DXF
- Puertas con su arco, ventanas con alto y antepecho, cuartos con su área y su pintura
- Gradas y muebles dibujados a escala
- Diseñas tus propios símbolos y muebles, y de los muebles sale la lista de piezas para cortar
- Tubería de agua y drenaje con pendiente, y símbolos de agua y desagüe
- Acometida: cable, tubo y caída de tensión del transformador al medidor y al tablero
- Motores y granja: motores monofásicos y trifásicos (con convertidor de fases), molino, picadora, mezcladoras, y una granja aparte con su propio alimentador
- Símbolos que se achican o agrandan (cada uno, todos los de un tipo o todo el plano), con tamaño fijo al hacer zoom y una marca simple en su punto cuando alejas mucho
- Flechas dibujadas a mano (rectas, curvas o en onda), de colores y con una nota, para señalar cosas sobre el plano
- Flechas que señalan solas: cuando varios símbolos no caben en la vista, cada uno sale aparte, suelto y sin círculo, con una flecha larga y recta, con una Z suavizada hacia las 3/4 partes (o en rayo), a su punto exacto
- Medidas en m, cm, mm, pies o pulgadas; imán y lupa para medir con precisión

---

## Cuartos ya armados (de fábrica)

«Machotes» › «De fábrica»: elige baño, cocina, dormitorio, sala-comedor o lavandería, escribe ancho y largo (por dentro), enciende lo opcional (tubería, ducha o estufa eléctrica, aire, TV, secadora) y mira cómo queda, qué lleva y la mano de obra con tus precios. Cada cuarto trae puerta, ventana, muebles, luces, interruptores, tomas y tubería, y «Revisar» le completa lo que pide la norma. «Tablero y medidor» los pone en la pared que tengas al centro y guarda la distancia al transformador para la acometida.

## Revisar

El escudo de arriba revisa luces, interruptores, tomas GFCI, separación en paredes y cubierta (detrás del fregadero no se exige), entradas, gradas y tablero. «Ir», «Arreglar», «Arreglar todo» y «Omitir». Es una ayuda, no reemplaza a quien firma la obra.

## Cotización

«Guardar y abrir» (o Lista) › «Cotización»: precio de mano de obra por punto (con tres niveles sugeridos para Guatemala: Económico, Medio y Alto, calculados con los puntos del plano), materiales con tu ganancia, otros cobros, IVA (incluido, desglosado o sumado), anticipo y vigencia. Sale en PDF (con el plano si quieres) o como resumen por WhatsApp. Tus datos y precios quedan en el aparato.

## Copia de seguridad

Si hay cambios sin copia sale un aviso y un punto naranja; «Bajar copia» guarda el `.json`. Se apaga en «Ajustes».

## Buscar y primeros pasos

La lupa (o Ctrl + K, o /) busca ventanas, herramientas, símbolos, muebles y tubos, también con otros nombres («flipón», «foco», «contador»). La primera vez salen cinco tarjetas de «Primeros pasos»; se vuelven a ver desde el buscador o «Cómo se usa».

## Machote con IA

- Menú ⋯ › «Machote con IA»: copias las instrucciones y se las pegas a la IA junto con la foto del plano
- La IA te devuelve un JSON sencillo: cuartos con sus puertas y ventanas por pared, paredes, muebles, gradas, símbolos, textos y notas
- Sirve en metros o en pies y pulgadas; las medidas pueden ser por dentro o de eje a eje
- Cada cuarto puede traer su techo, si es exterior y dónde va su nombre («etiqueta»)
- Lo pegas en la misma pantalla y se abre como plano nuevo: escoge el papel y la escala, une las paredes, abre las puertas y pega tomas e interruptores a la pared
- Sirve con o sin el bloque de código; si algo falla, te dice qué y puedes copiar el aviso para que la IA lo corrija
- Varios pisos: «niveles» arma una hoja por piso
- Los muebles pueden ser módulos con despiece: `{"modulo":"gabinete_bajo","x":2,"y":1}`, o una fila que se acomoda sola contra una pared (`"fila"`, `"cuarto"`, `"pared"`, `"desde"`, `"hacia"`), con huecos entre módulos para la estufa o el refrigerador
- Cada módulo se pide por su id o su nombre (`gabinete_bajo`, «gabinete bajo», `m-gabinete_bajo`), con `ancho`, `fondo` y `alto`, un `material` («gris humo», «negra 19») o uno por pieza en `materiales`, y `parametros` (por ejemplo, 3 puertas)
- Los muebles en L llevan `atras` y `brazo` (hacia dónde sale el brazo corto); el fondo de una fila no encoge a un esquinero
- Los símbolos traen sus datos (altura, el interruptor que prende cada luz, hp, fases, voltaje y convertidor del motor, medidas del tablero), y también hay `tuberias`, `terreno` y `acometida`
- Las instrucciones que copias traen la lista de módulos y de materiales de la biblioteca, y un ejemplo con despiece; lo que no entiende se salta con un aviso que dice dónde
- «Probar con el ejemplo» te enseña el formato y trae doce muebles con despiece
- Pruebas: `tests/t_facil_mod.py`

## El archivo para la IA (cambiar o revisar tu plano)

La app no usa ninguna IA ni API: el archivo lo llevas y lo traes tú.

- Menú ⋯ › «Machote con IA» › «Tu plano → la IA»: escribes lo que quieres (o tocas «Revísalo», «Luces y tomas» o «Amuebla») y usas «Descargar archivo» o «Compartir»
- Es un solo `.json` con las instrucciones, tu pedido y el plano en metros; cada pared, puerta, símbolo, mueble, tubo y texto lleva su `id`
- Lo adjuntas a la IA que quieras y en el chat escribes «Sigue las instrucciones del archivo»
- La IA contesta solo los cambios (`{"tipo":"cambios-plano","agregar","cambiar","borrar"}`); los pegas o los abres con «Abrir archivo»
- Antes de tocar nada ves la lista de lo que se agrega, cambia y borra, con las notas de la IA y los avisos; «Aplicar cambios» lo pone y lo deja marcado, y «Deshacer» lo quita
- Si la IA repite datos que no cambiaron, no se mueve nada; lo que no existe o cae fuera de la hoja se salta y se avisa
- Con varias hojas van todas, y cada cambio va a la hoja que le toca
- Algunos teléfonos no dejan compartir un `.json`: entonces «Compartir» manda el mismo contenido como `.txt`
- Código: `src/iaarchivo.js`. Pruebas: `tests/t_iaarchivo.py`

---

## Armar un cuarto con sus puertas y ventanas

- Menú ⋯ › «Machotes y cuartos» › «Armar un cuarto»
- Nombre, ancho × largo y alto del techo; «Por dentro» (como las toma la cinta) o «De eje a eje»
- «Exterior» para un patio o balcón: no lleva techo
- «+ Puerta» y «+ Ventana»: eliges la pared, desde dónde empieza (vacío = centrada), ancho, alto y antepecho
- En las puertas, hacia dónde abre y de qué lado va la bisagra
- Se arma todo de una vez, en un lugar libre de la hoja; si dos aberturas se montan, avisa antes de dibujar

---

## Armar un ambiente tocando puertas y ventanas

- «Armar» abajo en obra civil (o «Tocando puertas y ventanas» junto a «Armar un cuarto»)
- Eliges qué es (baño, dormitorio, cocina, sala, comedor, pasillo, gradas, lavandería, sala-comedor, estudio, vestidor, bodega, cochera, porche, terraza, patio, local u otro) y escribes ancho y largo
- Tocas un «+» en la pared donde va la puerta o la ventana (a la izquierda, al centro o a la derecha); tocando una ya puesta le cambias las medidas, el giro o la quitas
- Puedes pegarlo a un ambiente que ya está: eliges cuál, de qué lado y cómo va alineado; la pared se comparte
- En la tarjeta de un cuarto, «↑ Arriba», «← Izquierda», «→ Derecha» y «↓ Abajo» pegan el siguiente por ese lado; si el de al lado está chueco, primero lo endereza
- El nuevo calza solo: si una pared queda a menos de 20 cm se pega a ella, y si no cabe entero se recorta al espacio libre (lo avisa antes de ponerlo)
- Si al lado hay un espacio ya cerrado y sin nombre, «Ocupar todo el hueco» lo llena
- «Poner en el plano» lo deja armado, abre su vista y queda listo para pegar el siguiente; se puede deshacer

---

## Armar varios de una lista (toda una planta de un golpe)

- «Armar» › «Armar varios de una lista»
- Un renglón por fila de la casa, de atrás hacia adelante; en cada renglón, de izquierda a derecha, separados por coma: `nombre ancho x fondo`
- Sin ancho ocupa lo que sobre; dos apilados en la misma columna se separan con « / »: `Gradas x 4' / Clóset`
- «Gradas sube izquierda», «derecha», «arriba» o «abajo» para escoger hacia dónde suben
- Se ve el dibujo mientras escribes; «Armar todo» pone paredes, puertas, ventanas, medidas, muebles, luces y tomas
- En el nivel de arriba: «Copiar la del nivel de abajo» y cambias solo lo distinto; «Ver un ejemplo» escribe la casa de ejemplo según el piso

---

## Gradas y vano (cuánto dejar abierto en la losa)

- En las gradas: «Gradas y vano» (en el panel de la pieza o en «Ambientes»)
- Dice cuántas contrahuellas y huellas, y dibuja el corte de lado
- Se puede techar sobre las gradas solo hasta donde quede libre la altura para la cabeza; el resto es el vano
- Con una tarima en el clóset de arriba se gana bastante más que a ras del piso
- «Sumar al clóset» pasa esa parte al clóset de al lado, pone la tarima y marca el vano
- Es una guía: confirma en obra antes de fundir la losa

---

## Ver la casa completa (pisos, fachadas, cortes y techo)

En la barra de hojas, «⌂ Casa» abre las hojas de toda la casa, solo para mirar, armadas con todos los niveles:

- **Pisos**: cada nivel por separado, como casa de muñecas, con el techo arriba. Paredes bajas, o completas y transparentes.
- **Fachadas**: la casa vista desde afuera: frente, atrás, izquierda y derecha.
- **Cortes**: la casa partida de lado y de frente, con losas, vanos de las gradas, alturas y el nivel de cada piso. Con ◄ ► se mueve el corte; la plantita de abajo dice por dónde va. «+ Guardar corte» lo deja como hoja aparte (todos los que hagan falta) y «Quitar» lo borra.
- **Techo**: losa, una, dos o cuatro aguas (es el mismo de «Ambientes» › «Techo»).
- **PDF** guarda todas las hojas de una vez.

Los niveles se ordenan de abajo arriba: primero los que se llaman «Sótano» y después como están las hojas.

## Lo que trae cada ambiente

- Con «Con muebles, luz, interruptor y tomas» encendido, cada tipo llega con lo suyo
- Gradas: la flecha de subida y un interruptor de 3 vías en cada punta; el pasillo largo, igual, y una toma
- Cochera: carro, bicicleta y tomas GFCI
- Sala-comedor: sofá frente a la tele y la mesa con sus sillas
- Porche, terraza y patio: van como exterior, con su frente abierto
- Son un punto de partida: cada pieza se mueve, se cambia o se quita

---

## Ambientes: ver uno por uno

- «Ambientes» abajo en obra civil, en el menú ⋯, o tocando un cuarto › «Ver ambiente»
- **Planta**: el cuarto solo, con sus muebles para moverlos. En baños y dormitorios, «Modelos» propone varias distribuciones según la puerta; lo demás que tenías en el cuarto se respeta
- **3D**: vista isométrica, con «Girar»
- **Paredes**: las paredes de frente, cada una con el ambiente que tiene al otro lado. «Profundidad» dice hasta dónde se ven los muebles (30 cm, 50 cm, 1 m, 2 m, todo, o en pies) y «Muebles» elige cuáles salen en cada pared
- **Piso**: medida de la cerámica, junta y por dónde empieza; sale dibujado el reparto, piezas enteras y cortadas, cajas, pegamento y sisa
- **Cielo**: cielo falso de 61×61 o 61×122, o tabla yeso, con sus planchas y perfiles
- **Block**: de qué es cada pared (block, tabla yeso o no contar) y cuántos blocks, cemento y arena salen
- Lo de piso, cielo y block aparece en la Lista, en «Obra», para ponerle precio. Son cantidades aproximadas para comprar

---

## Ambientes: muebles, paredes internas y áreas

- «+ Agregar muebles»: unas 145 piezas por grupos, con buscador («sofá 3», «cocina en L», «mesa de noche»)
- Tocas una pieza y la arrastras, la corres de 10 en 10 cm, la giras, la pegas a la pared, cambias sus medidas, la duplicas o la quitas
- «+ Pared interna»: divide el ambiente con una pared, un tabique, media pared o un mueble divisor, con su paso
- Cada ambiente se marca como área «Común» o «Privada», o «Sin marcar»; «Marcar según el nombre» lo hace de una vez

---

## Acomodar muebles

- En «Ambientes» › «Planta», «Acomodar muebles» ordena lo que hay en el cuarto según su tipo: la cabecera contra una pared, el sofá frente a la tele, estufa, lavadero y refrigeradora en triángulo, el inodoro con su espacio
- Deja libre el giro de la puerta, no tapa ventanas con muebles altos y busca que se llegue caminando a cada cosa
- «Otra forma» prueba hasta cuatro acomodos; «Atrás» regresa a como estaba
- «Ver paso» pinta en verde por dónde se camina
- Abajo sale lo que está mal (se encima, estorba la puerta, falta espacio al frente); tocar un aviso elige esa pieza
- «Para ordenarlo mejor» avisa, aunque muevas las piezas a mano, cuando no se cumple una regla de orden (cabecera contra pared y sin ventana, mesas de noche, inodoro frente a la puerta, ducha al fondo, estufa y refri, triángulo de la cocina, tele y sofá, mesa de centro, comedor). No son errores: son consejos
- «Paso para caminar»: 60, 75 o 90 cm
- «Cómo va organizado este cuarto» explica las reglas
- Si no cabe todo, pone lo que puede y avisa qué falta

---

## Puertas y ventanas

- «Ventana» o «Puerta» abajo, y toca una pared
- Columnas: en las paredes de block se dibujan en cada esquina y cada 3 m o menos (si ahí cae una puerta o ventana, a su orilla). Son las mismas que cuenta la cotización de albañilería. El lado se cambia en la tarjeta de la pared, «Columnas» (0 = no dibujarlas)
- Cinco tipos: ventana, ventana fija, puerta (con su hoja y su arco), puerta corrediza y hueco sin puerta
- Cada una lleva ancho y alto; las ventanas, además, el antepecho (del piso al borde de abajo del vidrio)
- En una puerta, «Abre al otro lado» y «Bisagra al otro lado» le cambian el giro
- «Duplicar» en una puerta o ventana hace otra igual en el primer hueco libre de la misma pared (con aire entre las dos); si no cabe, avisa. «Duplicar» en una pared la copia con sus puertas y ventanas, corrida un poco y con las puntas sueltas; también hay «Duplicar» en texto y medida
- La pared se corta en la abertura: así los cuartos quedan cerrados y de ahí salen sus caras, áreas y pintura

---

## Cuartos, áreas y pintura

- «Cuarto» abajo, y toca dentro de un cuarto cerrado: le pones nombre
- Ves el área, el perímetro, el volumen, cada cara de pared y lo que hay que pintar
- Cada puerta y ventana descuenta su ancho × su alto de la cara donde está
- Pintura = paredes sin aberturas + techo, por las manos que des, entre lo que rinde un galón
- Un cuarto exterior (patio, balcón) no cuenta techo; si el cuarto se abre, lo avisa
- Menú ⋯ › «Cuartos y pintura»: todos los cuartos juntos
- Con «Varias», si eliges todas las paredes de un cuarto, su nombre y sus muebles se mueven, giran y copian con ellas

---

## Techo a una, dos o cuatro aguas: cómo se pone

- En la ventana de cada cuarto: «Forma del techo» → Plano, A una agua, A dos aguas o A cuatro aguas
- Una agua: dices cuál borde es el bajo (arriba, derecha, abajo o izquierda), cuánto mide ahí y cuánto en el borde alto
- Dos aguas: dices hacia dónde corre la cumbrera, cuánto miden los aleros y cuánto la cumbrera, en el centro
- Cuatro aguas: el techo sube desde los cuatro bordes; solo dices el alto de los aleros y el de la cumbrera
- Un dibujito del cuarto visto desde arriba marca el borde bajo en azul, el alto en naranja y las flechas hacia donde sube el techo
- El nombre del cuarto en la hoja lleva una línea «techo 2.4 a 3.6 m»
- Un cuarto exterior no ofrece forma de techo; «Plano» deja todo como estaba

---

## Techo inclinado: qué cambia

- El alto sube parejo de un borde al otro (o de los aleros a la cumbrera): cada punto del cuarto y cada cara de pared usan su alto
- Cambian el volumen, la pintura (el techo inclinado es más grande que su planta) y lo que le quitan las ventanas que pasan del techo
- Cambia el recorrido: las bajadas del tablero, de interruptores y de cajas se miden hasta el techo de ese punto, y el tubo suma lo que sube o baja con la pendiente
- Las luces y cajas de techo quedan a la altura del techo de su punto, y «¿Cabe el tablero?» también usa ese techo
- Lo que está fuera de esos cuartos sigue con el alto de siempre (Recorrido › parámetros)

---

## Cuántas láminas lleva el techo

- «Techo» abajo en obra civil, «Ambientes» › «Techo», o en un cuarto › «Láminas de este techo»
- Se elige «Toda la casa» o solo un ambiente, y la forma: 1 agua, 2 aguas, 4 aguas o terraza
- Sale el número de láminas por largo, el capote, las costaneras, los tornillos y un dibujo visto desde arriba
- Se cambia el alero, la pendiente, hacia dónde cae el agua, el tipo de lámina (ondulada, troquelada u otro ancho) y los largos que consigues, o «A la medida»
- Terraza: concreto, cemento, arena, piedrín y varillas de la losa
- Con «Precio de referencia» sale cuánto es, y «Sumar este techo a la Lista» lo pone en la Lista de materiales
- En «Solo» un ambiente, la forma y la pendiente son las de ese cuarto y también cambian su techo
- Son cantidades aproximadas sobre un rectángulo: una casa en L se suma por partes, y una losa la tiene que calcular quien sepa

---

## Editar o mover un ambiente

- En un cuarto o en su vista de «Ambientes», «Editar o mover»
- Cambias el nombre, el ancho, el largo, las puertas y las ventanas, y «Guardar cambios»
- Al cambiar una medida se corre la pared entera, con quien la comparta y con lo que tenga pegado; eliges cuál se corre (de entrada, la que no comparte)
- También desde el plano: al tocar la medida de un cuarto sale «Ancho de…» o «Largo de…» para escribirle el nuevo
- Para moverlo, tocas junto a cuál va y eliges «Arriba», «Abajo», «Izquierda» o «Derecha», y cómo va alineado
- Al moverlo se lleva sus muebles, luces, tomas, textos y paredes internas; las paredes que compartía se quedan
- Si ninguna puerta da al de al lado, ofrece «Pasar la puerta a esa pared», y avisa si algo se monta
- Sirve para cuartos rectangulares; los demás se acomodan arrastrando paredes o con «Varias»
- «Atrás» lo regresa

---

## Mini mapa

- Al acercar el plano sale un plano chiquito arriba a la izquierda: el recuadro naranja es lo que estás viendo
- Tocarlo o arrastrar en él te lleva a ese lado
- En «Ambientes» marca en azul el cuarto en el que estás, y tocando otro pasas a él
- La × lo apaga; se vuelve a prender en «Ajustes» › «Mini mapa»

---

## Gradas y muebles

- «Más» › «Gradas y muebles»: gradas, refrigerador, estufa, inodoro, ducha, lavadora, cama, closet, sofá…
- Tocas el plano y escribes su largo y ancho; se dibujan a escala
- Se mueven con el dedo, se giran, se duplican y se acomodan con «Ajustar»
- Las gradas llevan sus escalones y la flecha de subida, que se puede invertir
- No entran en la lista de materiales; sí en «Medidas para dibujar» y en el DXF

---

## Altura de cada pieza

- Toca una pieza y escribe su altura en «Altura (m)»; con «Todas» o «Varias» se la pones a varias a la vez
- Sin ella vale la de siempre: tomas a 0.40 m, interruptores a 1.20 m, tablero a 1.50 m
- La usan el recorrido (las bajadas de tubo), la Lista, el PDF, el texto para compartir y las tablas de medidas

---

## ¿Cabe el tablero?

- Elige el tablero y escribe el ancho, el alto y el fondo de su caja (página «Cabe» de la tarjeta, o el botón «¿Cabe?» en las barras completas); se guardan en metros y no cambian con la escala de la hoja
- Pared: el hueco libre entre esquinas, paredes que llegan, puertas y ventanas a la altura del tablero, contra su ancho; dice cuánto sobra a cada lado, y si no cabe, a qué otro hueco de la pared sí cabe
- Arriba: que quepa bajo el techo y sin hundirse en el piso, y que el interruptor más alto (≈ 10 cm abajo del borde de la caja) quede a 2.0 m o menos (NEC 240.24(A))
- Al frente: el espacio de trabajo libre de 0.9 × 0.76 m, o del ancho del tablero si es mayor (NEC 110.26(A)); estorban paredes, muebles y gradas, y se prueba corrido a cada lado
- En pies y pulgadas usa los de la norma: 3 ft, 30 in y 6 ft 7 in
- «Acomodar» lo corre por la pared hasta donde quepa, o le cambia la altura
- En el plano, el tablero elegido muestra lo que ocupa en la pared (verde si cabe, rojo si no) y el espacio de trabajo con línea punteada
- Sale en «Medidas para dibujar» (sección Tableros: ancho, alto, fondo y altura)

---

## Tamaño de los símbolos

- Toca un símbolo y el ícono ⤢ de su barra (junto a la altura): «−» y «+» lo achican o agrandan, de 30 % a 300 %
- «Todos» (lo normal) cambia el tamaño de todos los símbolos del plano; «Tipo» el de todos los de ese tipo (todos los tomas, por ejemplo); «Este» solo ese. Con varios elegidos: «Todos» o «Elegidos» (cada uno sube o baja un paso desde su tamaño)
- El tamaño de todos se guarda con el plano. Lo normal es 60 % en el celular (pantalla de menos de 600 px), 70 % en una laptop de 15″ o tableta (menos de 1000 px) y 100 % en un monitor grande; también se cambia en ⋯ › Ajustes › «Tamaño de todos los símbolos» (de 50 % a 150 %)
- El símbolo crece o se achica desde su punto: su posición no cambia, y la cruz fina que sale al tocarlo marca ese punto exacto
- Ajustes › «Símbolos al acercar o alejar» (en este aparato): «Tamaño fijo», lo normal, mide siempre lo que elegiste, con cualquier zoom (al acercar se separan; al alejar, solo los que se estorban se separan un poco de su punto y salen con una flecha corta); «Crecen con el plano» es como en el papel: crecen y se achican con el plano
- Al 100 % el tamaño es más o menos el del objeto: con 3 m de ancho a la vista un toma, un interruptor y una luz miden más o menos lo mismo (unos 15 a 18 cm; el interruptor «$» se dibuja del mismo peso que la luz y el toma; en el celular, al 60 %, un poco más de la mitad); con «Tamaño fijo» miden lo mismo en pantalla con cualquier zoom, y los que se estorban se separan de su punto con una flecha larga (ver «Flechas que señalan solas»)
- Si hay más de 14 juntos (una fila larga de tomas) cada uno queda como una marca en su punto: ⌀ toma, S interruptor, ⊕ luz, cuadro el tablero y un punto los demás; con «Crecen con el plano», muy lejos (menos de 7 px) también
- El candado de la derecha (junto al zoom) fija el tamaño de los símbolos o los suelta para que crezcan con el plano, sin entrar a Ajustes; con la barra mínima está en el engranaje («Tam. fijo»)
- El toque que elige un símbolo depende de su tamaño en pantalla: con ellos más chicos caben otros al lado
- Con «Tamaño fijo» todo lo eléctrico se comporta igual: luces, tomas e interruptores, pero también el tablero, el medidor, los motores y los demás; el tablero y el medidor, cuando van pegados a la pared, llevan su rótulo («TC1», «ME1») del mismo tamaño que el de los otros símbolos, y las burbujas con flecha también
- El PDF, la Lista y las hojas vecinas siempre salen al tamaño del plano, no al fijo de la pantalla

---

## Flechas

- Último botón de la barra de abajo: «Flecha». Arrastra de la cola a la punta y queda elegida para ajustarla
- El rombo naranja del medio dobla la línea: arrástralo y la recta se vuelve curva; si lo dejas casi al centro, vuelve a recta
- Forma: «Recta», «Curva», «Onda» (la S) o «Z» (dos tramos largos paralelos unidos por una diagonal corta que regresa, como la de un marcador: mide un cuarto de lo que medía y queda a un 70 % del largo, hacia la punta, no en el medio; el rombo agarra la primera esquina: arrástralo para inclinarla o pasarla al otro lado; al «Invertir», el quiebre sigue a la punta). En `src/flecha.js`, `AR_ZD` (largo de la diagonal) y `AR_ZP` (dónde queda) se cambian si la quieres de otro modo. Punta: → al final, ↔ en las dos o — sin punta; «Invertir» cambia el sentido
- Ocho colores (verde de inicio), grosor «−» y «+», y una nota escrita a mano junto a la cola
- La flecha nueva sale con el último estilo que usaste (se recuerda en este aparato)
- Capa propia «Flechas» (aparece en Capas cuando hay flechas): se oculta o se bloquea sin tocar lo demás, y va encima de todo el dibujo
- Salen en el PDF y en el DXF (capa FLECHAS); no cuentan como medida ni cambian con las unidades
- Se mueven, copian, agrupan y entran en los machotes como lo demás; «Ajustar el dibujo» las escala con el plano

---

## Flechas que señalan solas

- Cuando varios símbolos no caben en la vista (sus dibujos se encimarían), se separan un poco de su punto: cada uno sale aparte, suelto y sin círculo, con su número (T1, L3…), y una flecha larga y delgada, gris oscuro, recta y con una Z suavizada (una S) hacia las tres cuartas partes, marca su punto exacto con un puntito
- Acércate y los dibujos se separan: las flechas se van solas y cada símbolo vuelve a su lugar. Alejas y regresan
- Tocar el símbolo separado es tocarlo de verdad: se elige (con un aro naranja de rayitas), se mueve arrastrándola y en el celular vale «mantener presionado» como siempre
- Se acomodan sin tocarse entre sí, sin pisar paredes ni textos, sin cruzar otra flecha, adentro de su cuarto si caben y hacia afuera del grupo; el símbolo conserva el tamaño que tiene en el plano
- Grupos de 2 a 14 símbolos que se encimen; un montón de más de 14 queda como una marca en el punto de cada uno, y los que ya son una marca (con «Crecen con el plano», muy lejos) no llevan flecha
- Solo de pantalla: no se guardan en el plano, no cuentan como pieza y el PDF, la Lista y las hojas salen como siempre
- Respetan las capas: un símbolo oculto o bloqueado no sale aparte
- El tablero y el medidor se dibujan siempre pegados a la pared, por el lado de adentro del cuarto y girados con ella, nunca encima de ella, con el zoom que sea (su punto exacto no cambia)
- La primera vez sale un aviso con «Apagar». Ajustes › «Flechas que señalan solas» (en este aparato): «Automáticas» o «Apagadas»; y «Forma de esa flecha»: «Z suave» (lo normal), «Rayo» o «Recta»
- La herramienta «Flecha» de la barra de abajo sigue igual: esas las dibujas tú y sí se guardan

---

## Ajustes: unidades, papel y cuadrícula

- Menú ⋯ › «Ajustes»: metros, cm, mm, pies, pulgadas o pies y pulgadas
- Pies y pulgadas (y pulgadas) en fracciones, como magicplan: 10' 6 1/2", 21' 1/4", pies justos solos (5'); se elige 1/2, 1/4, 1/8 (lo normal), 1/16 o decimales
- Decimales (0 a 3) y si se ponen ceros al final
- Al cambiar la unidad o los decimales, las cotas y medidas ya escritas se pasan solas (con un solo «Deshacer»)
- Papel de la hoja: renglones, cuadros o blanco
- Cuadrícula de apoyo con letras y números en los bordes («el tablero va en C4»); puede salir o no en el PDF
- Se puede escribir con su unidad: 3.5 m, 80 cm, 12 ft, 138 in. La lista de materiales sigue en metros

---

## Paredes derechas y alineadas

- En la tarjeta de un cuarto, «Enderezar paredes»; en una pared, «Enderezar todas»
- Pone derechas las que están chuecas, alinea las que casi van en la misma línea (o se montan por su grosor) y quita las puntitas que sobran; puertas, ventanas, muebles, símbolos y medidas se van con ellas
- Avisa cuántas paredes cambió y se puede deshacer
- «Revisar» también lo señala

---

## Medir con precisión

- Medida: el imán pega la punta a esquinas, bordes y centros de puertas y ventanas; un círculo verde dice a qué
- Lupa: al arrastrar con el dedo sale el dibujo limpio y ampliado junto al dedo (sin los puntos de selección encima). Al medir: mirilla chica con hueco, los puntos del imán que caen cerca y, debajo, a qué se pegó. Al mover una pieza, un grupo o una pared: mira la esquina o el borde que se acerca a una pared u otra pieza, con más aumento mientras menos falta, y dice cuánto (naranja = falta, verde = pegada, rojo = traslape)
- Calibrar: escribes cuánto mide una pared en la realidad y se estira el dibujo, o solo cambia la escala
- Ángulo: «Enderezar», «⊥ a la vecina» y desde qué punta gira
- Ángulo fijo con el dedo: al arrastrar la punta de una pared, medida o cota solo cambia el largo, sobre su misma línea (el imán deja la punta a la altura del punto notable); las paredes que salen de esa esquina se acomodan sin girar (un cuarto se hace más ancho o más largo sin torcerse); mover una pared o varias juntas tampoco gira nada. El ángulo se cambia solo en el menú del objeto. Se puede volver al arrastre libre en Ajustes › «Ángulo al arrastrar con el dedo» › Libre
- Línea guía y eje fijo al dibujar: al arrastrar una pared o una medida, cuando la punta queda a la altura (x o y) de una esquina o punto notable sale una línea punteada desde ese punto, para ver a qué lugar de la pared cae. Si te quedas quieto unos 0.45 s sale una cruz y el punto queda fijado: al mover el dedo recto (hacia arriba o abajo conserva la x; hacia los lados conserva la y) no se mueve aunque el dedo tiemble, hasta que te desvías de lado más de un 60 % de lo que has avanzado (mínimo 18 px); quieto otra vez, se fija de nuevo. Botón «Eje» en la barra de Pared y Medida, y Ajustes › «Fijar el eje al quedarte quieto dibujando» (Sí por defecto). En la lupa se lee «Vertical fija» / «Horizontal fija»
- Cotas y medidas: de eje a eje, por fuera o por dentro de las paredes (con «Grueso de pared»), y con su propio color

---

## Más plano en la pantalla

- Barra mínima (celular y ordenador; en Ajustes › Pantalla: Mínima / Completa): abajo queda una píldora opaca con un engranaje y cinco iconos: Eléctrico (un interruptor), Obra civil (ladrillos), Plomería (una gota), Muebles (un sofá) y Dibujo (un lápiz)
- Un deslizamiento hacia arriba sobre la píldora la muestra fuerte; deslizar hacia arriba sobre un icono saca arriba su tira, con todo lo de esa categoría y nada de otra (tocar un icono hace lo mismo)
- Hacia abajo baja todo; otra vez hacia abajo la esconde (queda la rayita de «Solo plano», que la saca)
- Tocar el plano baja la barra, salvo que haya una herramienta en uso o una pieza elegida: ahí se queda hasta deslizarla hacia abajo; con la tira cerrada y una herramienta en uso, un punto en su icono y una etiqueta «Toma ✕» la sueltan
- Engranaje: solo plano, cuadrícula, tamaño fijo, ver todo, origen 0,0, hojas, cajetín, foto de fondo, compartir, PDF, versiones, ajustes y ayuda
- Atajos a la derecha del engranaje: primero la flecha de seleccionar (suelta la herramienta y vuelve a Mover), de segundo siempre lo último que usaste y después los botones que más usas (hasta cinco atajos, según el ancho); cada uso suma un punto (lo que buscas en una ventana suma doble), los puntos se olvidan de a poco (la mitad cada 14 días) y un botón solo sube o baja si le gana con claridad al de al lado, para que la mano se acostumbre
- El segundo atajo es siempre lo último que usaste (aunque pese poco, y también si salió de «Más símbolos»); se guarda en el aparato y del tercero en adelante van los de más peso, sin repetirlo
- Con poco uso mandan las importancias de siempre (toma, luz, interruptor, pared, puerta, ventana, medida); en Ajustes › «Atajos junto al engranaje» se apagan o se borra lo aprendido (se guarda en el aparato)
- Arriba, otra píldora opaca con Atrás, Adelante, Hojas (también deslizándola hacia abajo), Lista y el menú ⋯
- La tarjeta de la pieza queda arriba de la barra, sin encimarse
- Sin columna de botones a la derecha en la barra mínima: Acercar, Alejar, Ver todo, Origen 0,0, Cuadrícula y Tam. fijo están en la tira del engranaje (la tira se queda abierta al acercar, alejar, cuadrícula y tamaño fijo); solo se asoma «Volver a la hoja» cuando te sales de la hoja, y las tarjetas y la píldora usan todo el ancho
- «Guardar y abrir» (arriba a la derecha de la barra mínima, un disquete; en la barra completa es el primer renglón del menú ⋯): una sola ventana con dos pestañas. Guardar: una versión con nombre, el archivo .json (o su texto), vista previa e imprimir y Compartir. Abrir: lo abierto ahora, uno nuevo desde cero, los guardados en este navegador, un archivo .json (o pegar el texto de una copia) y las versiones. Con la barra mínima ya no hay menú largo ⋯: lo que había ahí está en las categorías, en el engranaje y en esta ventana
- Nombre del proyecto: en «Guardar y abrir» › Guardar › «Un archivo (.json)» hay un campo «Nombre del proyecto» (es la «Obra» del cajetín: se escribe en un lado y sale en el otro). El archivo se baja como `plano_electrico_proyecto_aaaammddhhmm.json` (minúsculas, sin acentos ni espacios, con año, mes, día, hora y minuto); sin proyecto es `plano_electrico_aaaammddhhmm.json`. «Compartir» una copia usa el mismo nombre
- Botón atrás del teléfono (y del navegador): cierra lo abierto de a una cosa por toque (diseñador, ventanas, menú, capas, lista, barras de la barra mínima, lo elegido, la herramienta y «Solo plano»); en el plano avisa «Toca atrás otra vez para salir» y con otro toque seguido sale. En iPhone con la app instalada solo cierra lo abierto. Se apoya en una entrada guarda del historial que se pone con el primer toque (`src/atras.js`)
- Capas está arriba, junto a Hojas, en la píldora de la barra mínima (con la cifra de capas ocultas o bloqueadas); ya no está en el engranaje. El icono de Eléctrico es el «$» del interruptor
- El icono de «Hojas» (píldora de arriba y engranaje) es una hoja de papel con la esquina doblada y el número de la hoja donde estás, que cambia solo al pasar de hoja; ya no se parece a «copiar»
- Con la barra mínima, la tarjeta de una pieza enseña una página a la vez y se cambia deslizando a los lados; la primera abre de una vez con «Mover» y las medidas a la vista, y las pestañitas traen lo demás (Pieza, Tamaño, Estilo, Altura, Recorrido); Duplicar, Borrar, Atrás y Adelante quedan en el encabezado
- Vista previa de impresión (menú ⋯ › «Vista previa e imprimir…»; en la barra mínima, «Guardar y abrir» › «Vista previa e imprimir…»): cada hoja como saldrá en el papel, con zoom fijo (25 a 300 %; 100 % es el tamaño real del papel; «Ajustar» la mete entera en la pantalla), hoja por hoja (planos y lista de materiales), con el papel y su medida, la escala real del dibujo (1:NN) y el tamaño de los símbolos en el papel (lo normal es el mismo que en la pantalla; − y + lo cambian solo para imprimir, viendo el resultado y cuánto mide un toma en mm, sin tocar el de la pantalla; «Como en pantalla» lo regresa). Abajo, siempre a la vista: Guardar PDF, Compartir e Imprimir (arma las hojas en vector y abre la impresión del aparato)
- Muebles con despiece: en la categoría Muebles de la barra mínima, «Con despiece» enseña los muebles de fábrica (plantillas) y los tuyos con su lista de cortes corta (material, cantidad, pieza y largo × ancho) antes de ponerlos; ahí mismo se pone en el plano, se clona y se edita. «Clonar y editar» también está en el mueble ya puesto (este mueble pasa a usar la copia) y en Mis símbolos, donde la ficha de cada mueble trae su despiece. «Diseñar» abre el diseñador en blanco
- «Recorrido» de un símbolo de circuito: circuito, tablero, metros de tubo hasta esa pieza, pastilla, cable y tubo, y «Ver:» con tres botones, que dibujan en el plano solo el trayecto del tablero hasta la pieza (con su largo en metros), solo su circuito o todos los recorridos, y encuadran lo que se ve sin que lo tapen la tarjeta ni la barra (prenden la capa Recorrido si estaba oculta); un tablero trae «Sus circuitos» y «Todos». Con las barras completas esos botones están dentro del cuadro «Circuito» de la pieza, para que la barra no crezca. Es solo para mirar: no cambia el plano y el PDF sale completo
- «Solo plano» (botón arriba a la derecha del plano, junto a «Recorrido» y «Capas») esconde las barras; el mismo botón, que pasa a decir «Ver barras», o la rayita de abajo las devuelve
- Mantén presionado un punto vacío: se abre un abanico con Atrás, Mover, tus herramientas más usadas y Solo plano
- Barras compactas (Ajustes) y tarjeta de la pieza que se recoge con su flechita
- Son preferencias de este aparato: no viajan con el plano

---

## Precios de referencia

- Lista › «Precios»: el material eléctrico sale ya con precio de CELASA, EPA, Cemaco y Novex (anotados de sus sitios el 29 dic 2026; se confirman en la tienda). Se usa lo más barato, o se elige un «Proveedor» para todo, o una tienda en cada material; «Precios de tienda» lo apaga
- También anotas dónde cotizas (una tienda) y tu precio de cada material, que manda sobre el de la tienda
- En un catálogo propio, la columna `para` dice a qué material de la Lista corresponde un producto (por ejemplo `t120`, `sw`, `luz`, `c12`, `tubo`)
- Si cambias de tienda puedes comparar: el total dice cuánto saldría todo en cada una y cuánto sale lo más barato de cada cosa
- La Lista de materiales enseña el precio junto a cada material y el total al pie
- En el PDF solo salen si activas «Poner los precios en el PDF»
- Se guardan en el aparato (sin servidor), sirven para todos tus planos y viajan en «Copia del plano»

---

## Tienda por herraje y zócalo

- Cada herraje del despiece (tornillos, bisagras, correderas, patas…) lleva su precio y su tienda; salen de partida Maderas San Miguel, CELASA, Novex, EPA y Cemaco, y puedes escribir otra
- La Lista de compras del mueble agrupa por tienda y dice cuánto es en cada una («Por tienda: …»)
- Los muebles que van en el piso traen zócalo (catorce módulos lo tenían de menos): su alto se cambia y el cuerpo sube lo que el zócalo baja, así que el alto total no cambia
- Pruebas: `tests/t_zocalo.py` y `tests/t_tienda.py`

---

## Catálogos de tiendas

- En «Materiales y precios» está «Catálogos de tiendas»: un catálogo por tienda, con sus productos, precios, unidad y cantidad por paquete
- Formatos: JSON (`{"catalogo":1,"tienda":…,"items":[…]}`), CSV o TSV (con `,` `;` o tabulador, con o sin comillas) y Excel (.xlsx, la primera hoja visible); también se pega el texto
- Antes de guardar sale «Catálogo leído» con lo que se entendió (productos, filas sin precio, filas de ejemplo ignoradas, cantidades tomadas del nombre) y se corrigen la tienda, la moneda y la fecha
- Los catálogos propios se guardan en el aparato; los de la carpeta `catalogos/` del sitio (con su `index.json`) se leen solos cuando la página se sirve por http(s); «Maderas San Miguel» viene incluido
- En el despiece, «Buscar precio» en un herraje busca por nombre en todos los catálogos y pone el precio por unidad y la tienda; si el catálogo está en otra moneda que el plano, avisa
- La carpeta trae `plantilla.csv`, `plantilla.json` y `LEEME.md`, y precios de referencia (22 dic 2026) de cinco tiendas: Maderas San Miguel (99 maderas, tableros y puertas más ≈186 herrajes con su código), Novex (48), Cemaco (44), CELASA (44, material eléctrico y fijaciones) y EPA (29); los de San Miguel salen de su página y los demás de lo que muestra el buscador de cada tienda, así que se confirman en la tienda; la categoría de cada producto lleva las palabras que usa el despiece (hasta 24 letras) para que «Buscar precio» los encuentre
- Para pedirle a la IA el JSON de una tienda: el botón «Para la IA» da las instrucciones
- Pruebas: `tests/t_catalogos.py`, `tests/t_catdatos.py` (los archivos de la carpeta: válidos, la página los lee y «Buscar precio» encuentra herrajes en cada tienda)

---

## Actualizar mis precios

- En «Catálogos de tiendas», «Actualizar mis precios» vuelve a leer la carpeta `catalogos/` del sitio y muestra la lista de lo que cambia (precio de antes → precio nuevo, con la tienda); solo cambia algo al tocar «Actualizar N precios»
- Los herrajes a los que pusiste el precio con «Buscar precio» se acuerdan de su producto (`hr` en el archivo de materiales); las maderas de la biblioteca se ponen al día con el catálogo de Maderas San Miguel (el de la carpeta o el que subiste) por su código
- Lo que escribes a mano se respeta: un precio de herraje o de tienda escrito por ti suelta el vínculo, y una madera que cambiaste tú se queda como la pusiste (la lista dice cuántas dejó); un catálogo en otra moneda que el plano no se usa
- Al guardar un catálogo que subes o pegas, si con él cambia algún precio tuyo la lista sale de una vez
- La pantalla dice qué se leyó de la carpeta del sitio (o que no se pudo leer) y cuántos archivos venían mal
- «Bajar JSON» de Maderas San Miguel sale con los precios que escribiste a mano en «Materiales y precios» y la fecha de hoy; el archivo sirve para ponerlo en `catalogos/` y que todos los aparatos lo lean
- Pruebas: `tests/t_catact.py`

---

## Grupos con nombre

- «Varias» elige piezas (símbolos, textos, medidas, paredes) tocándolas o con un recuadro
- «Agrupar» las junta para moverlas, girarlas y copiarlas juntas; «Nombre» le pone nombre
- Para sumar piezas: elige el grupo, toca «Varias», toca las nuevas y «Agrupar» otra vez
- Para sacar una: tócala dos veces y «Sacar del grupo»
- Menú ⋯ › «Grupos»: la lista con todos los grupos para elegirlos, renombrarlos o soltarlos

---

## Capas y capas propias

- «Capas» (arriba a la derecha del plano) oculta o bloquea símbolos, cajas, recorrido, título, textos, medidas, ventanas, paredes, cuartos o muebles mientras editas
- Bloqueada: se ve tenue y no se puede tocar. Oculta: no se dibuja
- Cada grupo con nombre sale en «Mis grupos» con sus propios botones Ocultar y Bloquear, como una capa más
- «Todo libre» suelta todo; el número del botón dice cuántas capas están activas
- Es solo para trabajar: el PDF y la lista salen completos
- Las marcas se guardan en este aparato

---

## Mis capas y la capa activa

- Capas › «Mis capas» › «+ Capa nueva»: hasta 24 capas con nombre (el nombre no se repite)
- El puntito marca la capa activa: lo que dibujes queda en ella. Arriba del plano sale «Capa: X» (con ✕ para quitarla)
- «Aquí» pone en la capa lo que tengas elegido; «Solo» deja visible solo esa capa; «Borrar» la quita y sus piezas pasan a «Sin capa» (con Deshacer)
- Cada capa se oculta o se bloquea sola. «Todo libre» también las suelta
- Una capa puede tener varios grupos: si la pieza es de un grupo, vale la capa del grupo
- Duplicar deja la copia en la capa de la pieza de origen; una hoja nueva o copiada no trae capa activa
- Entran en capas propias los símbolos, textos, medidas, paredes, puertas y ventanas; los cuartos, muebles, tubería y terreno no
- Qué capa está oculta, bloqueada o activa se guarda en este aparato; las capas y sus piezas viajan en el plano (.json)

---

## Piezas compartidas entre hojas

- Elige un símbolo, texto o mueble (o varios) › «En otras hojas» › enciende las hojas donde también debe verse: la escalera, una columna o el tablero en cada nivel
- Sigue siendo una sola pieza: no se cuenta doble en la lista, los circuitos ni los materiales
- En las otras hojas sale tenue en pantalla y normal en el PDF y al imprimir; obedece a las capas
- Ahí no se toca: al tocarla avisa de qué hoja viene y ofrece «Ir» a ella
- Si la mueves o la borras en su hoja, cambia en todas
- Duplicar, copiar una hoja y los machotes no llevan lo compartido; borrar una hoja la quita de la lista de las demás
- No se comparten paredes, medidas, cuartos, tubería ni terreno

---

## Solo el plano: bloquear el título y moverlo

- «Título» es una capa aparte: el título, el subtítulo, las notas y la firma de la hoja. «Textos» son los demás textos
- «Solo el plano» (en Capas) bloquea el título y los cuartos de un toque: ya no se eligen con un toque ni entran en «Varias › Todas»
- «Mover el plano»: escribe cuánto y toca ← → ↑ ↓; se mueve todo lo que no esté bloqueado ni oculto
- Con «Solo el plano» se quedan quietos el título y los cuartos; con «Todo libre» se mueve todo
- Mueve paredes (con sus puertas y ventanas), símbolos, textos, medidas, flechas, muebles, tubería y terreno; la foto de fondo se queda
- Deshacer lo devuelve todo de una vez

---

## Hojas, niveles y papel grande

- La tira de arriba del plano tiene una hoja por nivel: toca una para verla y «+ Nivel» para agregar otra
- Toca la hoja abierta para cambiarle el nombre, copiarla, moverla o borrarla
- Arriba de esa ventana está «Imprimir y PDF»: «Vista previa e imprimir…», «Guardar PDF» y «Compartir…» (las mismas ventanas de «Guardar y abrir»)
- Ahí mismo eliges el papel: carta, doble carta, grande o extra grande, vertical u horizontal
- Y la escala de esa hoja: 1:20, 1:50, 1:100, 1:200 o 1:500 (en pies y pulgadas, 1/4" = 1' y las demás de arquitectura), otra que escribas (de 1:10 a 1:1000) o «Meter todo en la hoja», que escoge la escala redonda más grande en la que todo cabe, centrado y debajo del título
- Cambiar la escala achica o agranda el dibujo: las medidas no cambian, solo cuánto papel ocupan; sirve para mostrar todo un terreno en la misma hoja
- Cada hoja tiene su escala (la casa a 1:50 y el terreno a 1:250); al agrandar más de lo que cabe, el papel crece; «Deshacer» lo devuelve todo
- Los números (T1, L1…) siguen contando de una hoja a la siguiente
- Varias hojas a la vez: con dos o más hojas, la tira trae «Ver 1 · 2 · 3 · 4 · Todas» (siempre a la vista, al lado derecho). Las hojas se ven juntas en una sola vista, una al lado de la otra (en fila, en columna o en cuadro, según lo que quepa más grande en tu pantalla), cada una con sus colores. La hoja de trabajo lleva un marco azul y el nombre de cada hoja va arriba de ella. Toca otra hoja para trabajar en ella (es como tocar su pestaña y la pantalla no se mueve); arrastrar sobre otra hoja solo mueve la vista. El zoom y el desplazamiento valen para todas, y el botón de la esquina las vuelve a mostrar todas. Cuántas se ven se recuerda en este aparato
- La Lista suma todas las hojas; el PDF lleva cada hoja en su tamaño; el DXF trae un archivo por hoja

---

## Número de nivel

- Toca la hoja abierta (la de ▾): en «Es» queda «Un nivel» y abajo está «Número de nivel» con − y +
- Sirve para pasar, por ejemplo, de «Nivel 4» a «Nivel 3»; si ya hay otra hoja con ese número, lo avisa
- También puedes escribir cualquier nombre arriba (Azotea, Sótano…); «Llamarla «Nivel N»» le vuelve a poner número

---

## Hoja de detalle de un ambiente

- Es una hoja aparte de un solo cuarto: su planta, sus paredes de frente con letras A, B, C… y lo que lleva (piso, cielo, block o tabla yeso, pintura, puertas y ventanas, electricidad, agua y muebles)
- Se crea desde «Ambientes» › «Planta» › «Hoja de detalle», desde la ficha del cuarto, o tocando la hoja abierta y el nombre del cuarto
- Pertenece a un nivel y a un ambiente: «Pertenece al nivel» y «Ambiente» lo cambian
- No tiene piezas propias: se arma con lo del nivel, así que lo que cambies allá sale aquí solo y nada se cuenta dos veces
- Se llama sola («Cocina · N1») y sale en el PDF; el DXF no la repite
- Una hoja que ya dibujaste a mano puede volverse detalle: lo dibujado se guarda aparte («Se ve» › «Mi dibujo») y regresa si la vuelves a «Un nivel»
- Para dibujar, ve al nivel: aquí solo se ponen medidas, notas y flechas

---

## Paredes compartidas y la Lista de todos los niveles

- Cuando dos cuartos comparten una pared, el block (o la tabla yeso) lo cuenta uno solo; en «Ambientes» › «Block» dice «Compartida: la cuenta» y puedes cambiar cuál
- La Lista suma el block, piso, cielo y techo de todos los niveles, y cada renglón dice de qué nivel es

---

## Entre niveles: luz, agua y drenaje

- Se abre desde la hoja abierta (▾) › «Entre niveles», o buscando «niveles»
- Dibuja los pisos con lo que sube o baja: la luz desde el tablero, agua fría y caliente, aguas negras, pluvial y ventilación
- La luz sube sola: un piso sin tablero se alimenta del tablero de otro, y el tubo ya va contado
- Agua y drenaje van con «Subida» y «Bajante» (en «Agua y drenaje»): es la misma si está en el mismo lugar en dos niveles
- Avisa lo que falta (por ejemplo, un baño arriba sin bajante) y «Ponerla» la pone en cada piso, junto al mueble
- De piso a piso se cuenta el alto del techo más 0.25 m de losa; esos metros salen en la lista de tubería
- La primera hoja es el piso de abajo; las hojas de detalle no cuentan como piso

---

## Terreno (linderos)

- Menú ⋯ › «Terreno (linderos)…» (o Obra civil › Terreno en la barra mínima): escribes el frente y el fondo y se crea el terreno, centrado en lo que ya dibujaste
- Es una línea café de raya y punto, con el largo de cada lado por fuera y el nombre con el área adentro (en m² y, en metros, también en varas²); el nombre se corre al hueco libre para no escribir encima de la casa
- Puede ser más grande que la hoja: lo que no cabe queda fuera del papel; «Que quepa todo» pone la hoja a la escala redonda en la que entran el terreno y todo lo dibujado, sin pisar la leyenda de abajo
- Con el dedo: arrastra una esquina para moverla, toca el «+» del medio de un lado y arrástralo para quebrarlo (terreno en L o con más esquinas), arrastra un lado para mover el terreno entero
- «Esquinas y lados…»: a cuánto está cada esquina del 0,0 (la esquina de arriba a la izquierda del papel; con signo menos si queda antes), el largo y el ángulo de cada lado, y mover todo escribiendo cuánto; también apagas los números de los lados o el nombre
- Un terreno por hoja: se copia con la hoja y tiene su capa «Terreno» (ocultar o bloquear en Capas)
- Sale en el PDF, en las medidas para dibujar (tabla con X, Y, lado siguiente y ángulo de cada esquina) y en el DXF (capa TERRENO)

---

## Diseñar símbolos y muebles

- Menú ⋯ › «Diseñar símbolos y muebles…» abre tu biblioteca
- «＋ Nuevo»: dibujas el símbolo con formas sobre una cuadrícula, con lupa para ubicar bien cada punto; lo guardas y sale en «Más»
- Un mueble lleva sus medidas reales (ancho, fondo y alto) y se dibuja a escala
- «Exportar» e «Importar» pasan un símbolo, o toda la colección, en un archivo `.json` (por archivo o pegando el texto); «Para IA» copia el formato para que una IA te arme símbolos
- Lo que diseñas viaja dentro del plano y de las copias `.json`

---

## Despiece de muebles y lista de cortes

- Un mueble propio puede llevar despiece: cada pieza con su medida, cantidad, material y canto, más los herrajes (bisagras, correderas…)
- Las medidas pueden depender del ancho, fondo y alto del mueble, así que al cambiarlas el despiece se rehace solo
- «Despiece de los muebles del plano»: la lista de piezas para cortar, «Por mueble» o «Todo junto», y «CSV (Excel)» para mandarla a cortar
- Cada pieza lleva su número (el mismo en la lista y en el dibujo), con cantidad, largo × ancho, canto por lado y si se puede girar (sin veta)
- «Ver cómo se cortan»: dibuja cada lámina con las piezas numeradas y el canto marcado, los sobrantes rayados (S1, S2…), cuántos cortes de sierra lleva y cuántos metros recorre; cada lámina se acomoda probando varias órdenes y giros para gastar menos
- «PDF», «Imprimir» y «Mandar PDF» (debajo de la lista de cortes): hojas verticales (carta) con «Para comprar», la lista de piezas de cada material (número, cantidad, largo × ancho, canto, bisagras y de qué mueble viene), los cortes de sierra, los sobrantes y los herrajes; y una hoja horizontal por cada lámina con sus piezas dibujadas (número y medidas), el canto, los sobrantes rayados, las tiras que se cortan a lo largo (T1, T2…) y el orden de corte escrito. El PDF lleva letras que se buscan y se copian; «Mandar PDF» abre el menú del teléfono (el primer toque arma el PDF y el segundo lo manda)
- «Para el optimizador»: copia la lista en milímetros (cantidad, largo, ancho, descripción, girar y tapacanto, con la medida de la lámina y de la sierra) lista para teclearla en un optimizador de cortes en línea; es una aproximación y el aserrador puede ajustar
- «Guía de estándares»: medidas típicas, cantos, láminas y reglas de armado, para no empezar de cero
- En «Más» › «Gradas y muebles» › «Muebles con despiece» hay 89 módulos ya armados con medidas de taller, en categorías (cocina, closet, dormitorio, sala y comedor, baño, oficina, comercio, puertas y marcos y otros) que se filtran con las fichas de arriba; con botones de ancho y «Fila de módulos…» pones varios pegados de una vez, por ejemplo una cocina
- Para cambiar o agregar módulos: «Diseñar símbolos y muebles…», edita el despiece y «Exportar» el `.json`

---

## El mueble armado y sus vistas

- Cada pieza lleva su lugar dentro del mueble: tres letras (`o`) dicen por dónde corren el largo, el ancho y el espesor, y `x`, `y`, `z` son fórmulas con el punto más cercano a la esquina de adelante, a la izquierda y abajo; `fr` marca puertas y frentes de cajón
- Panel «Vistas del mueble» (pestaña «Despiece» del editor y «Por mueble» en el despiece del plano): «Armado y vistas», «Isométrica», «Piezas», las seis caras y «Tablero»
- Todo es 2D: la isométrica se dibuja plana, sin motor 3D
- La hoja del mueble pone la isométrica al centro y alrededor arriba, atrás, izquierda, derecha, frente y abajo, con una escala de papel común (1:10, 1:20, 1:50…); sale en el PDF y al imprimir, una hoja por mueble (las iguales juntas con su ×)
- «Puertas: transparentes / puestas / quitadas»: en un gabinete salen transparentes (se ve por dentro) y en una puerta de casa, puestas en su marco; el botón solo sale si el mueble tiene puertas
- Toca una pieza (en el dibujo o en la lista) para ver sus medidas, material y puntos de tornillería, y «Editar esta pieza» la abre sola en el editor
- Hoja de piezas: cada pieza con sus medidas y el canto en naranja; los puntos son la tornillería (○ por la cara, ● por el canto)
- Tornillería: sale de donde se tocan las piezas (confirmat, tornillos de cajón, clavos de trasera, clavillos de tapajuntas y topes, tornillos para madera) y entra a la lista de herrajes; se apaga con el interruptor de tornillería
- Unión: junto a «Tornillería», en la lista de cortes, eliges «Confirmat» (de siempre) o «Minifix + tarugo»; solo cambian las uniones de tablero contra tablero (los cajones, las traseras y la madera maciza siguen con su tornillo)
- Minifix: el perno va en la cara de una pieza; en la otra, el hueco Ø8 × 34 en el canto y el tambor Ø15 × 12 a 34 mm del canto, por la cara que menos se vea; uno solo si la unión mide menos de 16 cm, si no a 50 mm de las puntas y como máximo cada 25 cm, con un tarugo Ø8 × 30 entre cada dos
- En la hoja de piezas el minifix sale en verde (el círculo grande es el tambor) y el tarugo es un cuadrito; la tarjeta de la pieza dice cuántos taladros lleva y de qué medida; la lista de herrajes suma «Minifix (tambor Ø15 + perno)» y «Tarugo de madera Ø8 × 30»; lo elegido queda en el aparato
- «Armar el dibujo del plano con estas piezas» hace el dibujo visto desde arriba (corte a media altura); los muebles viejos del plano toman el lugar de sus piezas de la plantilla sin cambiar lo guardado
- Si un mueble propio no trae el lugar de sus piezas, sus piezas salen en la lista pero no en el dibujo; «Para IA» explica cómo pedirlo

---

## Paleta de piezas

- En la pestaña «Despiece» del editor, abajo, hay una barra con cinco tipos de pieza: «Caja», «Interior», «Frentes», «Cajones» y «Otras» (`src/paleta.js`)
- Toca un tipo, o deslízalo hacia arriba, y salen sus tarjetas; hacia abajo o «Cerrar» la esconde
- Cada tarjeta trae sus medidas típicas en botoncitos: zócalo de 70, 100, 120 o 150; travesaño de 60 a 150; fondo de 3, 6 o 9; repisa de 250 a 450 o «Todo» el fondo; puerta de 300 a 600 o «Todo»; frente de cajón de 100 a 300; cubierta de 18 a 38; perfil de aluminio de 300 a 900 o «Todo» el ancho; tablero de 300 × 300 a 600 × 400; y cuántos (divisores, repisas, puertas, cajones)
- Un toque en la tarjeta la agrega con la medida marcada con el puntito (la que vale ahora); un toque en un botoncito, con esa medida
- Caja: caja completa (dos laterales, base, tapa y fondo de una vez), laterales (también sobre zócalo), base, tapa, divisores, travesaños, zócalo, patas (4) y fondo
- Interior: repisa regulable (con juego y soportes), repisa fija y repisas repartidas a la misma distancia
- Frentes: una puerta, o puertas repartidas (Auto = 1 o 2 según el ancho) con bisagras y jaladeras; Cajones: de 2 a 6, cada uno con su frente, caja, fondo, correderas y jaladera, y un frente suelto; Otras: tablero libre, cubierta, perfil de aluminio (barra de 30 × 20 mm para jaladera o guarda, con sus tornillos) y panel de costado
- Cada una entra ya puesta en el mueble (orientación y lugar), con su canto y su material, y se abre sola para editarla; las medidas son fórmulas del ancho, fondo y alto, así que si cambias el mueble la pieza se acomoda
- Lo que la pieza necesita se agrega solo si falta: espesor, trasera, zócalo, holgura, puertas o cajones, los materiales (melamina, MDF del fondo, tablero de la caja del cajón, madera, perfil de aluminio) y los herrajes, que se suman a los que ya hay
- Un botoncito de medida (zócalo, trasera) cambia el parámetro de todo el mueble y el aviso lo dice; una cantidad que ya está solo cambia la cantidad en vez de duplicar las piezas; y un toque en la tarjeta nunca cambia lo que ya hay
- La tornillería sale sola de donde se tocan las piezas, y «Deshacer» quita lo último que se agregó
- En un despiece nuevo, la «Pieza» de ejemplo se cambia por la primera que agregues; hay tope de piezas, parámetros, materiales y herrajes, y avisa cuando se llena
- Prueba: `tests/t_paleta.py`

---

## Muebles en L

- Escritorio en L (con paneles), mesa o escritorio en L con patas, escritorio en L con cajonera (gavetas) y bajo esquinero de cocina en L con dos puertas: cada uno con su despiece, sus seis vistas, su tornillería y su lista para comprar
- El símbolo del plano es la huella de las piezas: una L de verdad, con la medida y los parámetros que tenga (profundidad del ala, patas, cajonera), no un rectángulo con una raya
- Al elegir el mueble, «Brazo de lado: ◀ Izquierda | Derecha ▶» pone el brazo corto de un lado u otro, y un texto dice cuál brazo es el largo, cuál el corto y cuánto mide cada uno
- Para que la L mire hacia otro rumbo, gírala: con el giro y el lado salen las ocho posiciones
- El mismo botón sale en la pantalla «Despiece» de ese mueble, y las piezas, las vistas, las medidas y la lista de cortes salen en espejo con él
- Un mueble recto que no es igual por los dos lados (la cajonera del escritorio, el especiero extraíble…) trae «Lado: Como el modelo | En espejo»; uno simétrico no trae botones
- Tocar el hueco de la L no elige el mueble; un escritorio en L guardado con el despiece viejo se pone al día solo al abrir el plano

---

## Cocina: medidas de taller

- Los 32 módulos de cocina siguen medidas comunes de taller y de fabricantes; no son una norma oficial, y la «Guía de estándares» lo dice
- Bajo: 860 mm con el zócalo de 100 (el cuerpo mide 760) y fondo de 560 a 600; aéreo: fondo de 300 a 350 y hasta 900 de alto; torre: de 2000 a 2200
- Bisagras según el alto de la puerta (2 hasta 900, 3 hasta 1600, 4 hasta 2000, 5 si pasa) y repisas de hasta 80 cm de claro, o con un aviso para apoyarlas
- Huecos de aparatos: horno de 560 de ancho × 595 de alto × 550 de fondo como mínimo (el módulo da 564 × 606 × 577), microondas de unos 380 de alto, refrigerador con 50 de aire
- Cajones con corredera de bolas de largo real (de 250 a 600, de 50 en 50): con 580 de fondo usa la de 500; se cambia en «Largo de la corredera»
- Veta: puertas con la veta parada y frentes de cajón con la veta acostada, también en el esquinero en L
- Puerta de vidrio con marco: «Ancho del marco de la puerta», de 50 por defecto
- `tests/t_cocina_estandar.py` vuelve a medir los 32 módulos

---

## Once módulos nuevos

- Cocina: nicho para lavavajillas (hueco de 60 cm, con travesaños y zócalo, sin trasera), cubierta de cocina con salpicadero y escuadras, aéreo esquinero en L con dos puertas y bajo de rincón ciego con una puerta, un frente fijo y el herraje de esquina a elegir
- Closet: combinado (colgador, repisas, cajones y maletero) y pantalonero extraíble
- Dormitorio: cama con cajones al pie, litera y cuna
- Sala y comedor: panel de TV con un mueble flotante y perchero de pared
- Litera: dos camas de tablillas sobre cuatro postes; la baranda de arriba pasa 16 cm o más sobre un colchón de 15 y deja una entrada de 50 cm para la escalera, que se arma aparte
- Cuna: barrotes con huecos de 55 mm como máximo (la regla de seguridad es de 60) y colchón de 120 × 60; son una ayuda para despiezar, la norma de seguridad de tu país manda
- Todos caben en la lámina de 2440 × 1220 y cada pieza lleva su lugar en el mueble; las sillas, los sofás, las piezas curvas y las gradas quedan para diseñarlos a mano
- Pruebas: `tests/t_modulos_nuevos.py`

---

## Tubería de agua y drenaje

- En «Más», la herramienta de tubería (se llama «Tubo» mientras la usas): agua fría, agua caliente, drenaje (WC y aguas grises), drenaje pluvial o ventilación
- Eliges el diámetro y arrastras de punta a punta; se pega a las puntas de otros tubos, a las esquinas y a los símbolos de agua
- Si empiezas en medio de otro tubo del mismo tipo, sale una derivación (tee)
- Los drenajes llevan pendiente (1 a 4 %) y una flecha hacia donde corre el agua
- Símbolos de agua y desagüe: cisterna, caja de registro, bajante, medidor de agua, depósito y más
- Cada tipo se oculta por separado en «Capas»; en la lista salen los metros, codos y tees, y también en el PDF y en el DXF
- «Metros de tubería…» resume todo por diámetro

---

## Recorrido de tubería

- Con un tablero en el plano, toca «Recorrido» (arriba a la derecha)
- Se arman solos los circuitos: luces de 15 A, tomas de 20 A y uno aparte por cada equipo (aire, ducha, calentador, estufa, bomba, toma 240 V)
- El tubo va por el techo con vueltas en L y baja a cada caja; «Ver en el plano» dibuja cada circuito de un color
- **Ordenar tocando** (tarjeta de la pieza › Recorrido, o el cuadro del circuito): toca las cajas en el orden en que va el cable; la primera sale del tablero y cada una de la anterior. Toca una ya numerada (o el tablero) para abrir una rama. «Quitar último» y «Atrás» deshacen; «Automático» vuelve al orden de siempre
- **Cajas de registro:** la que pongas a 2 m o menos del tubo entra sola al circuito: une las salidas y de ella siguen las que quedan a mano. No cuenta como salida ni como carga. En su tarjeta: «Quitar del recorrido»
- **Luminaria como registro** (tarjeta › Recorrido › «Caja de registro»): **Auto** la usa solo si un tramo largo necesita dónde jalar el cable; **Sí** hace que el tubo de otro circuito que pase a 2 m o menos por el techo entre y salga por su caja; **No** nunca la usa. Sigue siendo de su circuito de luces
- Para cambiar de dónde viene el tubo de una sola caja: «Tubo de esta caja…» › «Viene de»
- En la tarjeta de cada pieza con circuito (pestaña «Recorrido»; con las barras completas, en el cuadro «Circuito»), «Ver:» muestra solo su trayecto, su circuito o todos (de un tablero: todos los suyos)
- La Lista usa esos metros de tubo y cable y las pastillas de los circuitos; sin tablero usa metros por salida
- Las alturas, las luces y tomas por circuito y si las tomas llegan por techo o por piso se cambian en esa misma pantalla
- Para esconder las líneas mientras editas: Capas › Recorrido › Ocultar (solo en pantalla; el PDF sigue completo)

---

## Circuitos a mano

- Con un tablero en el plano, toca una toma, una luz o un equipo y «Circuito»: la pasas a otro circuito o a uno nuevo
- Con «Varias» puedes pasar varias a la vez; las luces van con su interruptor
- En «Recorrido», «Editar» cambia la pastilla (15, 20, 30 A, 2 polos…), el calibre del cable (#14 a #6) y el nombre
- Lo que cambias deja ese circuito «fijo»; «Automático» lo suelta
- La lista de materiales y los metros se rehacen solos

---

## Tipo de cable de cada circuito

- En la tarjeta del circuito, «Tipo de cable»: «Hilo suelto (THHN)» (lo normal), «TSJ», «Encauchetado», «Multiconductor», «Armado MC» u «Otro…» con el nombre que escribas
- Hilo suelto: tres hilos THHN por el tubo; en la Lista salen por calibre («Cable THHN #12 …»)
- Cable con forro: un solo cable por todo el recorrido; eliges 2, 3 o 4 hilos y en la Lista sale aparte, por ejemplo «Cable TSJ 3x12 (flexible con forro)», con sus metros (más el margen) y los circuitos que lo llevan
- Varios circuitos con el mismo tipo, hilos y calibre se suman en un solo renglón; los metros de hilo THHN bajan en lo mismo
- «Otro…» sale con su nombre y el calibre del circuito («Cable Sintenax 3x12 (calibre #12)»)
- El tipo también se dice en la línea de cada circuito: Recorrido, Cargas, tabla de circuitos de la Lista y PDF
- Se guarda con el plano; el cálculo de caída y de pastilla sigue usando el calibre del circuito
- El tubo se cuenta igual que antes, con cualquier tipo de cable

---

## Largo del tubo, diámetro y registros

- Lista › «Tubo y cable» › «Largo de cada tubo»: 2 m es lo normal (se acepta de 0,5 a 12 m, también con coma: 2,5); la Lista cuenta piezas de ese largo, también en la acometida y en el alimentador de la granja
- El diámetro sale solo, circuito por circuito: según el calibre y cuántos hilos van por el tubo (fase, neutro y tierra; 4 o 5 si hay interruptores de 3 y 4 vías), al 40 % de relleno de la tabla del NEC; en la Lista cada diámetro es una fila aparte
- Registros: un tramo de tubo (de caja a caja, con sus bajadas) más largo que «Registro cada» (15 m es lo normal; 0 = no calcularlos) necesita una caja donde se pueda jalar el cable
- Si una luz de techo pasa a 1,5 m o menos del recorrido, y su posición deja los dos pedazos de tubo dentro del límite, su caja octagonal sirve de registro: no suma caja y el tubo suma el desvío de ida y vuelta
- Si no hay luz cerca, la Lista suma «Caja de registro octagonal 4" con tapa ciega (tramos de tubo largos)»
- En la Lista, la fila de cajas octagonales dice qué luces sirven de registro (conviene caja honda: revisa el llenado de caja, NEC 314.16)
- En el plano (Recorrido › Ver en el plano) se marca «registro»: un anillo en la luz o un cuadrito sobre el tubo
- Se calculan en la Lista (sección «Tubo y cable») y en Recorrido, junto a las alturas; se guardan con el plano y pasan a los planos nuevos

---

## Varios circuitos en el mismo ducto

- En «Recorrido», «Dibujar un ducto» deja trazar por dónde va el tubo: lo que quede cerca (0,5, 1 o 2 m) se pega a la caja más próxima y sigue ese camino, aunque sean de circuitos distintos (luces, tomas, interruptores)
- «Sugerir juntar circuitos» propone cuáles pueden ir en el mismo tubo según el recorrido; cada tubo dice qué lleva y su diámetro (por ejemplo «Ø½" · C1+C2»)

## Ductos y abrazaderas

- Cada circuito dice cuántos ductos (piezas de tubo del largo elegido, 2 m normal) y cuántas abrazaderas lleva: en el directorio de Recorrido, en el total del plano y en la tarjeta de cada pieza («Hasta aquí: 3 ductos de 2 m · 10 abrazaderas»; un tablero dice el total de sus circuitos)
- Regla: cada tramo de tubo y cada bajada se cuentan aparte y llevan, como mínimo, 2 abrazaderas por cada ducto y una cada metro; de las dos cuentas se toma la mayor
- Recorrido › «Ductos y abrazaderas»: «Largo de cada tubo», «Abrazadera cada» (de 0,1 a 3 m; 0 = no contarlas) y «Mínimo por tubo» (de 1 a 6)
- La Lista suma «Abrazadera para tubo ½"» por cada diámetro, con el margen de la Lista (10 %) y los cables de baja tensión (TV, datos, timbre); los mismos valores se cambian en Lista › «Tubo y cable»
- Aparte sale «Tornillo y taco (tarugo) para abrazaderas»: uno por abrazadera; «Tornillos por abrazadera» (de 0 a 4) está en Recorrido y en la Lista
- Se guardan con el plano y pasan a los planos nuevos

---

## Tubos a mano y circuitos juntos

- Toca una caja y «Recorrido › Tubo de esta caja…» (con las barras completas, dentro del cuadro «Circuito»): es el tubo que llega a ella
- «Viene de»: «Cambiar…» y tocas en el plano la caja de donde sale, o «Del tablero»; si no eliges, sale por el camino más corto
- «Va por»: Techo (cruza arriba y baja a la caja), Pared (sube o baja a la altura que escribas, sigue horizontal y llega por el costado) o Piso (baja, cruza y sube)
- Ejemplo: del interruptor que baja por arriba y de ahí en horizontal a un toma: toca el toma, «Cambiar…», toca el interruptor y elige Pared (la altura propuesta es la del interruptor)
- «Meter otro circuito en este tubo…»: tocas una caja de otro circuito (del mismo tablero y de la misma hoja) y su cable va por este tubo
- «Lleva»: los circuitos que van juntos, uno por carril y en orden; ▲ ▼ cambian el orden y «Sacar» lo quita; «Automático» deshace lo hecho en esa caja
- El diámetro sale de los cables juntos; avisa si van más de 3 circuitos o si el cable ya no aguanta su pastilla con tantos hilos en el mismo tubo (NEC 310.15)
- Se guarda con el plano; si borras la caja de donde salía, el enlace se quita solo

---

## Dibujo sin tubo y con tubo, y cuenta exacta

- «Dibujo: Sin tubo | Con tubo» está en la tarjeta de la pieza, en el cuadro «Circuito» y en la ventana «Recorrido»
- Sin tubo: una línea por circuito; los que van juntos van en paralelo, cada uno en su carril y por donde pasa su tramo
- Con tubo: la banda del tubo con su Ø y cuántos circuitos lleva, abrazaderas, vueltas y bajadas; por la pared va punteado y por el piso, con puntos
- El dibujo puede no verse exacto; los cálculos sí lo son: metros por tramo y por diámetro, cuplas (una por cada unión de dos ductos), curvas de 90° (vueltas, subidas y bajadas), conectores a caja y a centro de carga, abrazaderas y tornillos con taco
- Recorrido › «Tubo ½"» (uno por diámetro) y la Lista traen cada pieza con su cantidad más el margen, y dicen cómo se cuenta
- Un tubo que lleva varios circuitos se cuenta una sola vez

---

## Coordenadas del recorrido

- Lista › «Medidas» › «Recorrido: coordenadas», o el botón «Coordenadas» de la ventana «Recorrido»
- Por circuito, en orden: el tablero, cada caja (luz, toma, interruptor), cada vuelta del tubo (V1, V2…) y cada registro (R1…)
- Cada punto trae X y Y (desde la esquina de abajo a la izquierda de las paredes, con Y hacia arriba), su altura y por dónde va el tubo
- «Va por»: Techo, Piso o Pared a esa altura; la flecha dice cuánto sube (↑) o baja (↓) el tubo en vertical hasta ese punto
- Con techo a una o dos aguas, la altura de cada vuelta es la del techo en ese punto
- Se ve en el dibujito de arriba de la misma tabla (líneas de cada circuito, V y R) y, con «Números» en Capas, también en el plano
- Sale con «Copiar» y en el CSV de «Guardar DXF» (el .dxf sigue en 2D); cada hoja trae solo sus circuitos

---

## Diagrama unifilar

- Lista › «Unifilar», o el engranaje › Eléctrico › «Unifilar», o el menú ⋯ › «Diagrama unifilar»
- Sale solo del plano y de «Cargas»: transformador (o poste), medidor, principal, el tablero y cada circuito
- Cada circuito trae su pastilla en un cuadrito rojo (2P si es de 2 polos), el cable y el tubo, la carga, el voltaje y la fase (A, B o las dos)
- Abajo del nombre salen las piezas del plano que cuelgan de él, juntas: T1–T3, L5–L12, AC1…
- En rojo, lo que «Cargas» marca para revisar; toca un circuito y se abre su edición, y al volver el dibujo ya trae el cambio
- Con dos tableros (o un edificio aparte) cada uno cuelga de la línea del servicio, con su alimentador y su caída
- Sale en el PDF y al imprimir, justo después de las hojas del plano y antes de la lista: en papel, el tablero va al centro y los circuitos a los dos lados, y si no caben pasa a una segunda hoja
- «Poner el diagrama en el PDF y al imprimir» lo quita o lo pone; «Copiar texto» lo saca para un mensaje o una nota
- Es un esquema de referencia: el diseño final lo confirma quien lo firma

---

## Cargas por circuito

- Lista › «Cargas»: cada circuito con su carga en VA y amperios contra su pastilla
- También la caída de tensión hasta la caja más lejana (lo recomendado es no pasar del 3 %), la fase y el diámetro del tubo
- Abajo, la potencia que se supone por pieza; puedes cambiarla (por ejemplo, un aire de 2 toneladas)
- Sale también en el PDF, sección E

---

## Acometida: del transformador al medidor y al tablero

- Pon el símbolo «Medidor» (en «Más») donde va el medidor principal: de ahí sale el tramo hasta cada tablero, por los ejes del plano más la diferencia de altura (en otro nivel, el techo por cada piso)
- En Lista › «Cargas» (o en la barra del medidor) escribes los metros del transformador, o del poste, al medidor; y eliges cable de cobre o de aluminio
- Sale el cable más fino que aguanta la pastilla principal (tabla del NEC, 75 °C) sin pasar del 2 % de caída en la acometida, y el tubo del medidor al tablero (PVC, hasta el 40 % de relleno)
- Cada circuito dice su caída total desde el transformador; lo recomendado es no pasar del 5 % hasta la toma más lejana
- Si ni el cable más grueso alcanza, avisa que hay que acercar el medidor al transformador
- Sin medidor en el plano solo falta ese tramo; sin distancia solo se calcula del medidor al tablero
- Va a la Lista de materiales (cable por metro y tubo), a «Precios» y al PDF, sección E
- Son cálculos de referencia: la distribuidora y quien firma el diseño confirman la acometida

---

## Motores y granja

- «Más › Motores y granja»: motor monofásico, motor trifásico, mezcladora de masa, molino de maíz, picadora de zacate y mezcladora de alimento
- En la barra del motor escoges los hp (de ¼ a 10 en monofásico, de ½ a 20 en trifásico) y la alimentación: 230 V, 115 V, o trifásico con convertidor de fases (variador, rotativo o estático); «Entrada (A)» es para la placa del convertidor
- El editor sigue siendo monofásico de 120/240 V: el motor trifásico siempre sale de un convertidor, nunca de la acometida
- Por motor calcula con el NEC: corriente de las tablas 430.248 y 430.250, cable al 125 % (430.22), pastilla al 250 % en monofásico (430.52) o al 125 % de la entrada del convertidor (455.7), sobrecarga, y desconectador a la vista (430.110 y 455.8)
- Los cables hasta el #1 usan la columna de 60 °C (NEC 110.14) y del 1/0 en adelante la de 75 °C
- Tablero › «Edificio aparte»: lo toma como granja, con su distancia desde el medidor (o la del plano) y su propio alimentador: cable, pastilla, tierra y tubo enterrado
- La demanda de granja usa las tablas 220.102 y 220.103 del NEC 2023 (120.102 y 120.103 en el NEC 2026); la casa se calcula aparte y se suma
- Lista de materiales, sección I: desconectador, convertidor, guardamotor, tubo flexible hermético, y el alimentador de cada granja con su varilla de tierra
- Menú ⋯ › «Normas y cálculos (NEC, NFPA)…»: qué artículos se aplican (430, 455, 220, 225, 250, 547), cuáles de la NFPA se relacionan (79, 61, 70E, 70B, 780) y qué queda fuera
- Son cálculos de referencia: no incluyen motores de 460 V, servicio trifásico ni lugares clasificados por polvo; los confirma quien firma el diseño y la distribuidora

---

## Cajas de cada pieza y de registro

- La Lista ya cuenta las cajas: octagonal por luz, rectangular 2x4 por toma e interruptor, cuadrada 4x4 por 240 V y equipos
- Capas › «Caja de cada pieza» › Mostrar: se dibujan bajo cada símbolo y salen en el PDF y en la leyenda
- «Más» › «Cajas de registro»: registro octagonal, rectangular, caja de paso y registro de concreto en el suelo
- Esas cajas viven en la capa «Cajas» (se pueden ocultar o bloquear) y entran a la lista

---

## Qué interruptor prende cada luz

- Cada luz se enlaza sola con el interruptor más cercano
- Para cambiarlo: toca el interruptor › «Luces que prende» y toca las luces (otra vez para soltarlas)
- O toca una luz › «Su interruptor» y toca el interruptor
- «Automático» deja que el plano vuelva a elegir
- Los de 3 vías se emparejan solos y prenden las mismas luces

---

## Cajetín, escala, norte y aviso

- Menú ⋯ › «Cajetín y hoja»: la obra, la ubicación, quién dibujó y la fecha («Hoy» la pone sola)
- Escala gráfica: una regla en metros que sigue la escala de la hoja
- Flecha de norte
- Aviso de «estimación», para que nadie lo tome por plano final
- Salen abajo a la derecha de cada hoja y en el PDF; la obra y la fecha también salen arriba en la Lista

---

## Compartir sin servidor

- Menú ⋯ › «Compartir»: eliges el PDF (plano y lista), la lista como texto o la copia del plano
- «Compartir» abre el menú del teléfono (WhatsApp, correo, Mensajes…); no sube nada a ningún lado
- Si el navegador no tiene ese menú: «Guardar archivo» o «Copiar texto»
- «WhatsApp» abre WhatsApp con la lista ya escrita

---

## PDF con texto real

- Cada hoja del PDF sigue siendo el dibujo a mano
- Debajo lleva el texto de verdad, invisible: se puede buscar y copiar
- No cambia cómo se ve la hoja ni lo que sale en ella

---

## Foto de fondo

- Menú ⋯ › «Foto de fondo»: eliges la foto de tu boceto (o un PDF escaneado) y queda detrás del plano para calcarla
- Un dedo la mueve y dos la agrandan; abajo le bajas la opacidad y la giras un poco
- «Calibrar»: tocas dos puntos de la foto y escribes cuánto miden en la realidad, y queda a escala
- Cada hoja tiene su propia foto
- Se guarda solo en este aparato: no viaja en la copia del plano y no sale en el PDF salvo que pongas «Sale en el PDF»

---

## Volver al 0,0

- El primer botón de abajo a la derecha (un punto con dos flechas) te lleva a la esquina 0,0 y muestra la hoja entera
- Si te sales de la hoja se pone azul y dice «Volver a la hoja»
- Con la barra mínima (celular y ordenador) ese botón está en el engranaje («Origen 0,0») y «Volver a la hoja» aparece solo, a la derecha, cuando te sales
- «Ver todo el plano» (el de las cuatro esquinas) te lleva a donde está lo dibujado

---

## Abrir un plano guardado

- Menú ⋯ › «Abrir plano de un archivo (.json)»
- Se abre aparte y el plano de ahora queda guardado (si el de ahora está en blanco, se abre ahí mismo, con «Deshacer»)

---

## Varios planos: nuevo, abierto, guardado o de archivo

- «Guardar y abrir» › Abrir separa las cosas: **Abierto ahora** (tarjeta verde, con su nombre y su copia), **Nuevo desde cero** (en blanco o con el ejemplo), **Guardados en este navegador** (cada uno con su botón «Abrir»), **Desde un archivo (.json)** y **Versiones guardadas**
- Un plano nuevo, un archivo, el ejemplo o un machote como plano nuevo **se abren aparte: el que tenías queda guardado** tal como está (solo se usa el mismo lugar si está vacío). Abrir una versión sí reemplaza el plano de ahora (antes queda en «Respaldo automático»)
- Hasta 9 planos en el navegador. Al volver a entrar se abre el último que usaste
- También puedes tener varios abiertos a la vez, uno por pestaña del navegador («Más opciones» › «Abrir en otra pestaña»). Si uno dice «Abierto en otra pestaña» y no la ves, «Traer aquí» (dos toques) lo pasa a esta y la otra deja de guardarlo
- En «Más opciones»: ver sus hojas al lado, sacar su copia (.json) o borrarlo (el plano 1 no se borra). De una copia apartada (un plano que no se pudo abrir) también sale su copia
- Una pestaña que abre en blanco, o el plano 1 cuando otro se guardó después, pregunta cuál abrir
- Los planos se guardan en este navegador; la nube guarda solo el plano 1. Las versiones, los machotes y los precios son de todos los planos
- En un navegador sin «Web Locks» (muy viejo) hay un solo plano: el nuevo lo reemplaza (antes queda en «Respaldo automático»)

---

## Mis planos: de qué plano son las hojas

- Arriba, al empezar la tira de hojas, una ficha verde dice «Plano 2 · Casa Pérez» y, si hay más de un plano en el aparato, cuántos son (②): siempre sabes de qué plano son las hojas que ves
- Tocarla abre «Guardar y abrir» › Abrir: el de ahora arriba («● Abierto aquí», en verde) y los demás guardados
- En la barra mínima sale, entre Hojas y Capas, un botón «Plano 2» con la misma cuenta (solo si hay más de un plano o esta pestaña trabaja otro que no sea el 1)
- Con un solo plano la ficha dice «Plano 1 · nombre» sin cuenta
- En pantalla ancha la ficha se queda fija a la izquierda de la tira; en el celular se desplaza con ella para no quitarle lugar a las hojas

---

## La tarjeta de la pieza: «Mover» y las medidas a la vista

- Al tocar una pieza, la tarjeta abre en su primera página con lo que más se usa, sin buscar pestañas
- Símbolos y textos: «Mover» con el cuadro de cuánto, las flechas, «A pared», alinear y girar
- Paredes, ventanas, muebles y medidas: arriba los cuadros de medida (largo, ángulo y el texto de la medida) y debajo «Mover»
- Lo demás va en pestañitas: Pieza, Tamaño, Estilo, Altura, Cabe y Recorrido
- Cada pieza que tocas abre en la primera página; si vuelves a tocar la misma, se queda donde estabas
- En pies y pulgadas el cuadro ya no se corta: «10' 8 3/8"» se ve completo

---

## La barra mínima también en el ordenador

- Es la misma barra del celular, pero más extendida: la píldora de abajo queda centrada y cada icono lleva su nombre (Eléctrico, Obra civil, Plomería, Muebles, Dibujo y Pantalla)
- Junto al engranaje caben hasta diez botones: la flecha «Mover», lo último que usaste y los que más usas (de partida, toma, luz, interruptor, pared, puerta, ventana, medida, tablero y texto)
- Arriba, Atrás, Adelante, Hojas, Capas, Lista y «Guardar y abrir» también con su nombre
- Con el ratón: un clic en el icono (o arrastrarlo hacia arriba) saca la tira; la rueda la corre de lado a lado, un degradado en la orilla dice que sigue y Esc la esconde
- La tarjeta de la pieza no se estira de lado a lado: queda centrada, con un ancho cómodo
- Desde 700 px de ancho (ordenador y tableta) sale la extendida; con menos, la del celular; los atajos son los que quepan
- «Completa» (Ajustes › Pantalla) vuelve a poner las barras de siempre; la opción «Sola» ya no existe

---

## El teclado en el ordenador

- Esc cierra lo de más arriba, una cosa por toque: la ventana, el menú, las capas, la lista (vuelve al plano) y los modos; sin nada abierto suelta lo elegido y la herramienta y esconde las barras
- Dentro de un campo donde ya escribiste algo, Esc solo sale del campo (el siguiente Esc cierra la ventana); en un campo sin tocar la cierra de una vez
- Ctrl+Z y Ctrl+Y deshacen y rehacen; Supr borra; las flechas mueven lo elegido (con Mayús, más)
- + y − acercan y alejan; 0 muestra todo el plano; Inicio vuelve al origen 0,0; RePág y AvPág cambian de hoja
- Todo esto está también en Ayuda, en «Teclado (ordenador)»

---

## Una letra por herramienta

- Espacio es Mover (elegir y mover piezas, como en SketchUp); T mide; X o N es Texto; F es Flecha; M es Varias piezas
- W o P es Pared; D Puerta; V Ventana; C Cuarto (tocar uno cerrado para ponerle nombre); G Gradas
- L es Luz; O Toma 120 V y Mayús+O Toma 240 V; S o I Interruptor; B Tablero; A abre «Más símbolos»
- H arma la tubería y cada H siguiente cambia el tipo (agua fría, caliente, drenaje, pluvial, ventilación)
- Al pasar el cursor por un botón de las barras se ve su tecla («Pared (W o P)»)
- No valen escribiendo en un campo ni con una ventana abierta; con Ctrl o Alt no cambian nada

---

## R: armar un cuarto solo escribiendo medidas

- R abre «Armar un cuarto» con el cursor en «Ancho», lo que había ya elegido, para escribir encima
- Escribes el ancho, Enter, escribes el largo, Enter: se arman las cuatro paredes con su cuarto y sus medidas
- O escribes «4x3» (también «4 × 3») en «Ancho» y Enter: llena las dos medidas y arma el cuarto de una vez
- El cuarto queda elegido para arrastrarlo a su lugar; Ctrl+Z lo quita
- Las medidas son en la unidad del plano (metros, pies o pulgadas, con fracciones)

---

## U o E: muebles con despiece con el buscador listo

- Con el ordenador, U o E abren «Muebles con despiece» con el cursor ya en el buscador (D es la puerta, por eso la letra es otra)
- Escribes una palabra (`cama`, `closet`, `cajones`, `bisagras`) y salen solo los muebles que la llevan: en el nombre, en el grupo o en las piezas
- No importan los acentos ni las mayúsculas; `cajones` vale igual que `cajón` y `2` igual que `dos`
- Los que la dicen en el nombre salen primero, luego los del grupo y al final los de las piezas y herrajes
- Con 2 letras busca solo en los nombres; con 3 o más busca también en las piezas
- Un mueble tuyo y la plantilla de la que salió no se repiten: sale solo el tuyo

---

## Elegir y poner con el teclado

- ↑ ↓ pasan por lo que salió y se ven sus piezas (en pantalla ancha, a la derecha, siempre a la vista)
- Enter pone el elegido: queda guardado en «Mis muebles» y armado; un toque en el plano lo pone y puedes escribir el ancho y Enter
- Al cambiar lo escrito vuelve a valer el primero: escribes y Enter
- Esc borra lo escrito; otro Esc cierra
- Una letra con el cursor fuera del campo pasa al buscador
- En el celular el teclado no sube solo ni se elige uno por ti; «Buscar» del teclado solo lo baja para ver la lista
- El botón «Con despiece» de la barra mínima abre lo mismo y dice «(U o E)» al pasar el cursor
- El código está en `src/mueblepick.js`

---

## Mayús + U o E: muebles sin despiece

- Cama, sofá, closet, mesa, refri, estufa, inodoro, gradas… (las piezas de «Gradas y muebles» de «Más») tienen su propio buscador, con la misma forma de trabajar que el de despiece
- Mayús + U (o Mayús + E) lo abre con el cursor listo; escribes, ↑ ↓ eliges y Enter deja la pieza armada: un toque en el plano la pone y escribes su ancho y largo
- Busca en el nombre, en el grupo (Cocina, Baño…) y en otras formas de decirlo: `nevera` es el refri, `sanitario` el inodoro, `regadera` la ducha, `armario` el closet
- Tocar una tarjeta la arma de una vez; arriba hay un botón por grupo
- Mis símbolos que no llevan despiece salen también; los que sí llevan, en U o E
- El código está en `src/objpick.js`

---

## Ctrl y la hoja de teclas

- Ctrl+A elige todo lo que no está bloqueado; Ctrl+G agrupa y Ctrl+Mayús+G desagrupa; Ctrl+D duplica lo elegido
- Ctrl+S abre «Guardar», Ctrl+O «Abrir» y Ctrl+P «Hojas del plano» (vista previa, imprimir y PDF); valen aunque estés escribiendo y el navegador no abre sus ventanas
- En Mac, Ctrl es Cmd
- «?» o F1 abren la hoja «Teclas del ordenador», con todas agrupadas; con ratón también está en ⋯ › «Teclas del ordenador…»
- La hoja, las teclas y la pista de cada botón salen de una sola lista (`TK_LISTA` en `src/teclas.js`)

---

## La tecla en la burbuja de cada botón

- Con ratón, al dejar el cursor un momento sobre un botón sale su burbuja con la tecla: «Pared (W o P)», «Acercar (+)», «Ver todo (0)», «Origen 0,0 (Inicio)», «Con despiece (U o E)»
- También dicen su tecla: Atrás y Adelante (Ctrl+Z y Ctrl+Y), Duplicar, Agrupar y Desagrupar, Guardar y abrir, Hojas, y los iconos de duplicar y borrar de la tarjeta de la pieza
- Salen en los botones de siempre, en la barra mínima y en el menú ⋯
- En el celular no hay cursor: no se pone burbuja ni la entrada «Teclas del ordenador…»
- En «Mis símbolos» (el diseñador) esas teclas del plano no actúan, y ahí tampoco se pone la tecla

---

## Zoom con + y −

- Un toque de + o − (también las del teclado numérico) da un solo paso: ×1,25
- Si la mantienes, sigue acercando o alejando parejo, unos 5 pasos por segundo, vaya el teclado rápido o lento
- Se detiene al soltar; con una ventana abierta o escribiendo en un campo no tocan el plano
- Acercan y alejan hacia el centro de lo que ves; la rueda del ratón sigue yendo hacia donde está el cursor

---

## Escribir el valor al trazar o poner

- Con el ordenador: pones algo, escribes el valor (`4.5`, `150cm`, `12' 6"`, `3x4`) y Enter, y queda con ese valor
- Pared, tubo, medida y flecha: arrastras y escribes el largo, sin soltar o justo después de soltar; queda desde tu primer punto y en la dirección en que arrastrabas
- Un arrastre muy corto, que no alcanza para poner nada, solo marca hacia dónde: el largo escrito pone la pieza
- Puerta, ventana, mueble, gradas y símbolo: los pones con un toque y escribes el valor justo después
- Es un solo paso de Deshacer: ponerlo y escribirle el valor
- Retroceso borra una cifra; Esc cancela solo lo escrito; otro clic o otra herramienta lo suelta

---

## Enter sin escribir nada

- Si no quieres escribir el valor, Enter deja la pieza como la diste y termina: la herramienta vuelve a Mover
- Con el botón todavía apretado, Enter la pone donde está el ratón, igual que soltar
- Después de escribir un valor y Enter, la herramienta sigue armada para la siguiente pieza; un Enter más, sin escribir nada, la termina
- Una puerta, una ventana o un mueble recién puestos quedan elegidos para seguir con su tarjeta
- Un arrastre tan corto que no pone nada avisa «Muy corta»: escribe el largo o arrastra un poco más

---

## Qué valor se escribe en cada pieza

- Pared, tubo, medida y flecha: el largo
- Puerta y ventana: el ancho (el centro se queda donde la pusiste)
- Mueble: el ancho, o `3x4` para el ancho por el largo; en las gradas, el largo, o `4x1` para el largo por el ancho
- Símbolo (toma, luz, interruptor, tablero…): la altura a la que se monta
- Un número solo vale en la unidad del plano (pies en el plano de ejemplo); con `m`, `cm`, `mm`, `ft` o `in` escribes la unidad
- Un número que empieza en 0 se escribe completo (`0.4`); para «Ver todo» presiona Esc y luego 0
- El código está en `src/largo.js`

---

## Hojas de otro plano, al lado

- En la lista de planos, «Más opciones» de cada uno trae «Ver al lado:» con un botón por hoja: al tocarlo, esa hoja se dibuja junto a las de este plano en la vista de 2, 3 o más hojas (hasta 6 hojas de otros planos)
- Es para mirar o comparar: marco punteado verde y la etiqueta «Plano 1 · Planta baja · solo para ver»; tocarla avisa y no cambia nada
- Se actualiza sola cuando esa pestaña guarda, sin mover tu vista
- Se quita con la ✕ de su ficha en la tira de hojas, o apagando su botón en la lista; «+ Otro plano» la abre
- Para editar esa hoja hay que abrir su plano («Abrir» o «Traer aquí»)
- No entra en el PDF ni en la impresión, y no toca el plano, el historial ni la nube
- Cada pestaña recuerda sus hojas fijadas, solo en este aparato

---

## Interruptores que no confunden

- Lo que se enciende o se apaga lleva siempre el mismo nombre («Tornillería», «Medidas», «Números», «Oculta», «Bloqueada», «Contar», «Calibrar», «Ver en el plano», «Solo plano»)
- Encendido: verde, con la perilla a la derecha; apagado: gris, con la perilla a la izquierda
- Lo que se escoge entre opciones va en un selector con todas a la vista y la elegida en azul (medidas en mm, cm o pulgadas; puertas transparentes, puestas o quitadas; color por material o por pieza)
- Los lectores de pantalla oyen el mismo nombre y el estado por separado («activado» o «desactivado»)

---

## Se ve igual en todos los aparatos

- El editor fija su aspecto claro: papel de cuaderno, tinta azul y rojo
- Se le avisa al navegador (color-scheme «only light») para que no lo oscurezca solo
- También para los modos oscuros forzados de Chrome, Samsung Internet y las extensiones tipo Dark Reader
- El tema oscuro «plano azul» (fondo azul profundo, líneas blancas) está anotado para después, como opción dentro de Ajustes

---

## Rayas finas al acercar

- Al acercar el plano, el contorno de las paredes y las rayas de puertas, ventanas y muebles no engordan: se quedan finas en la pantalla
- El grueso de la pared sí crece, porque es su medida real; el PDF y la impresión salen igual que siempre

---

## Ver una pared de frente

- Elige una pared, una puerta, una ventana, una pieza o un mueble y toca «Ver pared» en su tarjeta (o presiona Mayús + V): se abre esa pared de frente, como un alzado
- También está en el engranaje «Pantalla»: desliza la tira hasta «Ver pared». Si no hay nada elegido, el editor pide «Toca la pared que quieres ver de frente»: toca la pared (o una puerta, una ventana o una pieza que esté en ella) y se abre; Esc o «Cancelar» lo deja como estaba
- Arriba eliges el lado, «Por dentro · Sala» (el cuarto desde donde se mira) o «Por fuera», y la vista, «2D recto» o «Isométrica» (en volumen, con «Girar» para ver otro lado)
- Se dibuja con regla de alturas, el techo del cuarto, una persona de 1.70 m (se arrastra a un lado para compararla) y las puertas y ventanas con su alto y su antepecho
- Tomas, interruptores, tableros y demás piezas salen con su altura; los muebles de piso, con la altura de su tope; los colgados (aéreos, panel de TV), del piso a su base
- «Guías» marca las alturas de siempre: tomas, interruptores y tablero (las de Ajustes), el mesón a 0.90 m y la puerta a 2.10 m; «Medidas» escribe la altura de cada pieza
- «Muebles» elige cuáles se ven: «Pegados» (hasta 0.90 m de la pared), «Cerca» (hasta 2.50 m) o «Todo»
- «Tubos» dibuja la bajada del tubo: una línea punteada del techo (o del piso, si el tubo va por el piso) hasta cada caja, del color de su circuito y, con «Medidas», con los metros («↓ 1.24 m»); la tarjeta de la pieza dice «Baja del techo … de tubo (circuito C2 · tablero TC1)». Las piezas que alimenta la pared (TV, datos) no llevan bajada
- «Mover», en la misma tarjeta: escribes cuánto (la misma cantidad que usa «Mover» en el plano; vale «4» o «1 ft») y tocas «← Izquierda» o «Derecha →», como ves la pared (por dentro o por fuera); cada toque es un paso de Atrás y en el tope de la pared avisa que no se puede más
- Abajo, el panel de la pieza elegida: Altura, «Desde la izquierda» y, en un mueble colgado, «Del piso a su base» (con «Altura normal» y «Sin colgar» para volver a lo de siempre); en puertas y ventanas, Alto, Antepecho y «Desde la izquierda»

---

## Mover y alturas en la vista de la pared

- En el teléfono un dedo solo desplaza la vista: toca la pieza para elegirla y, ya elegida, arrástrala hacia arriba o abajo (cambia la altura, con imán a las guías) o hacia los lados (la corre a lo largo de la pared); en el ordenador se arrastra directo
- Un arrastre solo mueve en un sentido: si vas de lado no cambia la altura, y al revés
- Un símbolo que arrastras hasta la esquina se queda en esta pared; no salta a la pared vecina
- Atrás y Adelante (↶ ↷) deshacen cada arrastre de una vez; ◀ ▶ pasan a la pared anterior o siguiente (también las flechas del teclado)
- Se acerca con dos dedos o con la rueda; + y − de a poco, 0 o Inicio muestra toda la pared; Esc sale
- Acostado el teléfono, o en el ordenador, el panel se pone a un lado
- La altura de un mueble se guarda en el plano (`ht` y, si cuelga, `az`) y los botones de la vista se recuerdan en este aparato
- Pruebas: `tests/t_alzado.py` (167)

---

## Los muebles en la vista de la pared

- Con «Frentes» prendido cada mueble se dibuja con su forma: puertas, cajones, jaladeras, patas, repisas, quemadores, lavamanos, camas, gradas…; apagado, queda la caja sencilla
- Los muebles con despiece salen de sus propias piezas, así que lo que cambies en el despiece se ve en la pared; si no tienen cubierta, se ven abiertos por arriba
- Los que van en L (bajo y aéreo esquineros, escritorios y mesa) se ven en L en «Isométrica» y en la franja de abajo
- «Visto desde arriba» (solo en «2D recto», botón «Desde arriba»): una franja bajo la pared con la huella de cada mueble, su fondo y las puertas y ventanas; los colgados van punteados. Se toca o se arrastra ahí mismo para correr el mueble de lado
- La tarjeta del mueble tiene «Frente» (el dibujo de frente con sus medidas y las puertas puestas) y «Despiece»; con ← se vuelve a la pared
- Quedan como caja: «Mueble» genérico, los dibujados sin despiece y los que están en un ángulo raro respecto a la pared

---

## Mover y pegar un mueble en la pared

- En «Desde arriba» arrastra el mueble a donde quieras: de lado, hacia la pared o hacia afuera. En el dibujo de frente se corre de lado (y, si va colgado, sube o baja)
- Tiene imán: cerca de otro mueble, de una pared o de una puerta se le pega solo; una línea punteada muestra dónde, y una raya verde dónde quedó pegado
- En la tarjeta, «Mover» (← →, «A la pared», «Hacia afuera», la cantidad que escribas) y «Pegar» (izquierda, derecha, pared) de un toque; en la computadora, Mayús + flechas
- El elegido no desaparece aunque lo alejes más de lo que muestra «Pegados»; cada arrastre es un paso de Atrás

---

## Cuánto ocupa y cuánto queda libre

- La tarjeta dice «ocupa ancho × fondo» y «Libre»: cuánto hay a la izquierda, a la derecha, al frente y atrás; en rojo si se encima o tapa el paso de una puerta
- «Ancho» y «Fondo» se escriben ahí mismo: el lado que está pegado no se mueve
- Arriba de la franja: cuánto ocupan los muebles arrimados y cuánta pared queda libre

---

## El espacio que pide cada mueble

- Cada mueble trae el espacio que conviene dejarle según lo que es (inodoro, ducha, estufa, refri, lavadora, cama, gabinetes…): se ve sombreado en la franja y, si falta, sale en rojo con un aviso
- Son medidas de uso común para orientarte, no una norma: en «Espacio que pide» las cambias por lado o vuelves a «Como viene»
- «Pegar» deja ese espacio solo; el imán se detiene ahí o pegado, según dónde lo sueltes. Entre estufa y refri pide 15 cm por el calor

---

## El imán en el plano

- Al arrastrar un mueble en el plano (o al ponerlo cerca) se pega a las paredes, a los otros muebles y al borde de las puertas
- Las paredes hacen de tope: empujando un poco se queda en su cara; empujando más de medio mueble, pasa al otro lado
- Mientras se arrastra: línea punteada donde se alineó, verde donde quedó tocando, rojo donde se encima y cuánto queda libre a cada lado
- Respeta el «Espacio que pide» de cada mueble; un aéreo se alinea sobre el de abajo sin empujarlo
- Se apaga con «Imán» en la tarjeta del mueble (es el mismo de las medidas)
- Actúa con muebles rectos (0, 90, 180 o 270°) y paredes horizontales o verticales; pruebas en `tests/t_imanmueb.py`

---

## Materiales y precios

- Menú ⋯ › «Materiales y precios…» (también en el diseñador y en la lista de cortes): unos cien materiales con precio, color, espesor y tamaño de lámina
- De partida trae lo de Maderas San Miguel (diciembre 2026): melaminas, MDF, aglomerado, plywood, respaldos, maderas, tapas, tapacantos, puertas, marcos y herrajes; el precio de un tablero es por lámina
- Los colores salen de las fotos del catálogo cuando se pudo; si no, se pusieron por el nombre y puedes cambiarlos
- Todo se cambia, se agrega o se quita; se guarda en el aparato y se pasa a otro con «Exportar o importar»

---

## Espesor en mm y en pulgadas

- Cada espesor se ve con las dos medidas: «5/8″ (16 mm)», «3/4″ (19 mm)», «1″ (25 mm)»
- Va primero la que anuncia el catálogo; si no cae en fracción exacta se marca con ≈ («18 mm (≈ 23/32″)»)
- En la ficha lo escribes en cualquiera (16, 16 mm, 5/8, 5/8″, 0.75) y la otra se llena sola
- La búsqueda entiende los dos: «5/8» y «16» traen los mismos tableros

---

## Material por pieza y por mueble

- Un material del diseño se vincula a uno de la biblioteca («Biblioteca» en Materiales del editor)
- En un mueble puesto en el plano, «Materiales de este mueble» cambia el tablero de todas las piezas de ese material sin tocar el diseño
- Una sola pieza también puede tener el suyo (en las vistas, «Material solo de esta pieza»)
- Si el tablero mide distinto a lo que usa el mueble sale un aviso con el botón «Usar N mm»

---

## Canto delgado y grueso: a qué equivalen

- «Canto delgado y grueso» dice cuánto mide cada uno (de partida 0.4 y 2 mm), qué tapacanto es y cuánto cuesta el metro
- Las listas, el PDF, el texto y el CSV muestran ese espesor en vez de D o G, con la leyenda «0.4 mm = canto delgado, 2 mm = canto grueso»
- Los metros de canto se suman por tipo

---

## Para comprar

- Láminas por precio de lámina, canto por tipo (con 10 % de sobra, redondeado hacia arriba) y herrajes por su precio
- Lo que no tiene precio se avisa aparte; las bisagras toman el de la biblioteca (Q15)
- Sale en la lista de cortes, en el texto y en el PDF, con el total aproximado
- Los precios son de referencia: confírmalos en la tienda

---

## Qué sigue

- La hoja de ruta está en HOJA_DE_RUTA.md: lo que ya se hizo y lo anotado para después (la nube)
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

PDF, copia `.json`, tablas `.csv` y el `.zip` con el DXF se guardan como una descarga normal del navegador. También se pueden mandar desde «Compartir».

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

## Plano de ejemplo

El plano que sale al abrir por primera vez (la casa de tres pisos) se arma con un script y queda dentro de la página como `src/ejemplo.js`:

```
python3 tools/casa_ejemplo.py
```

Parte de `tools/casa_base.json` (paredes, puertas, ventanas, cuartos y muebles de la casa), le pone la instalación eléctrica, los muebles con despiece (`tools/ejemplo_muebles.py`, con los diseños de `tools/ejemplo_defs.json`), la tubería, los motores, las flechas y el terreno, quita el sótano (pone un baño abajo, el taller arriba y el piso a 30 cm del terreno), pone azulejo en baños y cocina, y escribe `src/ejemplo.js` y `out/casa_ejemplo.json`. Después hay que volver a correr `python3 build.py`. Las pruebas viejas piden el croquis chico con `window.__planoDefault="croquis"` (ya lo hace `tests/common.py`).

---

## Qué trae el plano de ejemplo

- Tres pisos sin sótano (en la zona se inunda), baño en la planta baja y piso 30 cm sobre el terreno; azulejo en los baños y en la pared de la cocina
- Muebles con despiece en las tres plantas (46 muebles de 28 tipos: cocina con esquinero en L y su aéreo en L, panel de TV, baño, dormitorio con cama con cajones y mesas de noche, estudio y taller), con materiales de la biblioteca
- Instalación eléctrica con circuitos, tablero con su medida (para «¿Cabe?»), medidor y dos motores, uno trifásico de 3 hp con variador
- La acometida va en aluminio hasta el tablero principal (20 m del transformador al medidor): sale cable #1 de aluminio con tubo de 1½"; en Lista › Cargas › «Acometida y medidor» se pasa a cobre y el calibre y el tubo se recalculan solos (se cambia en `tools/casa_ejemplo.py`, línea de `par['am']`)
- Tubería de agua fría y caliente, drenaje, pluvial y ventilación, con cisterna, bomba y símbolos de agua
- Flechas con nota a mano (esquinero en L, cisterna, cama y motor) y el terreno con linderos en la planta baja
- Si cambias las plantillas de los módulos: `python3 tools/ejemplo_defs.py`, luego `python3 tools/casa_ejemplo.py` y `python3 build.py`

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

- `tests/run_all.sh` corre todas (tarda varios minutos: conviene correr solo la que toca lo que cambiaste)
- `tests/t_vistas.py` y `tests/t_vistas_ui.py` revisan las vistas del mueble, la tornillería y el panel en el celular; `tests/t_modulos.py`, los 89 módulos; `tests/t_modulos_nuevos.py`, los once nuevos (medidas, textos sin cortar, litera y cuna, vistas); `tests/t_union.py`, la unión con confirmat o minifix y tarugos; `tests/t_cocina_estandar.py`, las medidas de taller de los 32 módulos de cocina; `tests/t_muebles_l.py`, los muebles en L (símbolo, lado, espejo y despiece); `tests/t_tamfijo_todo.py`, que el tamaño fijo sirve igual en tableros, medidor, luces y tomas; `tests/t_techo.py`, el techo a una y a dos aguas (alto de cada punto, volumen, pintura, ventanas, bajadas y tubo del recorrido, luces, «¿cabe?», giro y copia); `tests/t_rcoord.py`, las coordenadas del recorrido (vueltas, cajas, registros, techo, piso y pared, la tabla en Medidas y en el CSV); `tests/t_unifilar.py`, el diagrama unifilar (la cadena del servicio, los circuitos, tocar para editar, dos tableros, el PDF y la impresión); `tests/t_capasy.py`, las capas propias y la capa activa (crear, nombrar, activar, «Aquí», «Solo», ocultar y bloquear, copias, guardado por aparato); `tests/t_entrehojas.py`, las piezas compartidas entre hojas (la referencia tenue, tocarla, que no se cuente doble, PDF, copiar y borrar hoja); `tests/t_paleta.py`, la paleta de piezas del despiece (abrir y cerrar cada tipo, las medidas de los botoncitos, caja, patas, divisores, puertas, cajones, repisas y cubierta, lo que se agrega solo, no duplicar cantidades, deshacer, deslizar y el tope de piezas)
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
