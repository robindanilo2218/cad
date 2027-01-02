"""Lo que el plano de ejemplo trae además de la instalación eléctrica: muebles con su despiece y su material, tubería de agua y
drenaje, motores y notas con flecha. Lo usa tools/casa_ejemplo.py.

Todo está en unidades del plano (110 por metro). De cada mueble se da la caja que ocupa en la hoja, ya girada ((x0, y0, x1, y1)), y
de qué lado va su espalda (N, E, S u O): de ahí salen el giro, el largo y el fondo. Los muebles en L se piden por su esquina.
"""

PPM = 110

# ---- paletas de materiales de la biblioteca (ids de tools/../src/materiales.js); res-fibra-3 es el respaldo de 3 mm
RES = 'res-fibra-3'
BLANCO = {'mel': 'mel-blanca-alianza', 'mdf': RES}
GRIS = {'mel': 'mel-gris-humo', 'mdf': RES}
CRUDO = {'mel': 'agl-16', 'mdf': RES}
SEDA = {'mel': 'mel-seda', 'mdf': RES}
NOGAL = {'mel': 'mel-paris', 'mdf': RES}
JADE = {'mel': 'mel-jade', 'mdf': RES}
CLARO = {'mel': 'mel-roble-claro', 'mdf': RES}
COIGUE = {'mel': 'mel-coigue', 'mdf': RES}

GIRO = {'N': 0, 'E': 90, 'S': 180, 'O': -90}


def mueble(t, caja, atras='N', n=None, mm=None, fl=0, pv=None, ht=None):
    """un mueble de plantilla (id m-<t>) puesto donde dice su caja"""
    return dict(k='m', t=t, caja=caja, atras=atras, n=n, mm=mm or {}, fl=fl, pv=pv, ht=ht)


def generico(t, caja, atras='N', n=None):
    """un mueble de los de siempre (sofá, cama…), sin despiece"""
    return dict(k='g', t=t, caja=caja, atras=atras, n=n)


def fila(ts, caja, atras, nombres=None, mm=None):
    """varios módulos pegados que se reparten la caja a lo largo de la pared"""
    x0, y0, x1, y1 = caja
    out = []
    n = len(ts)
    for i, t in enumerate(ts):
        if atras in 'NS':
            w = (x1 - x0) / n
            c = (x0 + w * i, y0, x0 + w * (i + 1), y1)
        else:
            w = (y1 - y0) / n
            c = (x0, y0 + w * i, x1, y0 + w * (i + 1))
        out.append(mueble(t, tuple(round(v, 1) for v in c), atras, nombres[i] if nombres else None, mm))
    return out


def objeto(it, ppm=PPM):
    """de la caja y el lado de la espalda al objeto del plano: centro, largo (w), fondo (h) y giro"""
    x0, y0, x1, y1 = it['caja']
    dx, dy = x1 - x0, y1 - y0
    a = it['atras']
    w, h = (dx, dy) if a in 'NS' else (dy, dx)
    o = dict(t=it['t'], x=round((x0 + x1) / 2, 1), y=round((y0 + y1) / 2, 1), w=round(w, 1), h=round(h, 1))
    if GIRO[a]:
        o['rot'] = GIRO[a]
    return o


# =====================================================================================================================
# 0 · Planta baja
PB = []
# lavandería: tres módulos pegados a la pared sur (cajón y puertas · gabinete · cajones)
PB += fila(['bajo_cajon_puertas', 'gabinete_bajo', 'gabinete_cajones'], (366.8, 383.8, 563.2, 448.5), 'S',
           ['Cajón y puertas', 'Gabinete', 'Cajones'], BLANCO)
# bodega: estanterías abiertas, de aglomerado crudo
PB += fila(['estanteria'] * 3, (578.5, 186.8, 921.9, 250.8), 'N', ['Estantería'] * 3, CRUDO)
PB += [mueble('estanteria', (651.8, 383.7, 783.5, 445.5), 'S', 'Estantería', CRUDO)]
PB += fila(['estanteria'] * 3, (461.9, 468.9, 757.9, 533.6), 'N', ['Estantería'] * 3, CRUDO)
# cocina: la hilera de la pared norte y el esquinero en L que da la vuelta hacia el comedor
PB += [
    mueble('gabinete_fregadero', (467.1, 752.2, 550.1, 818.0), 'N', 'Fregadero', GRIS),
    mueble('gabinete_cajones', (613.1, 752.2, 696.1, 818.0), 'N', 'Cajones', GRIS),
    mueble('bajo_esquinero_l', (696.0, 752.2, 793.4, 846.6), 'N', 'Esquinero en L', GRIS),
    mueble('gabinete_bajo', (727.6, 849.4, 793.4, 898.2), 'E', 'Gabinete', GRIS),
    # los de arriba van punteados: el escurridor sobre el fregadero, la campana sobre la estufa y un abatible
    mueble('aereo_escurridor', (467.1, 752.2, 550.1, 788.5), 'N', 'Escurridor', BLANCO),
    mueble('aereo_campana', (550.1, 752.2, 613.1, 788.5), 'N', 'Campana', BLANCO),
    mueble('aereo_abatible', (613.1, 752.2, 696.1, 788.5), 'N', 'Abatible', BLANCO),
    # y el aéreo esquinero en L en la esquina, sobre el esquinero de abajo (los dos giran igual)
    mueble('aereo_esquinero_l', (727.4, 752.2, 793.4, 818.2), 'N', 'Aéreo en L', BLANCO),
]
# comedor y sala
PB += [
    mueble('mesa', (508.3, 945.0, 582.7, 1018.3), 'N', 'Mesa', {'tab': 'mel-blanca-25'}),
    mueble('baul', (448.2, 938.2, 498.6, 1078.5), 'O', 'Banca', {'mel': 'mel-nativa', 'mdf': RES}),
    mueble('baul', (498.6, 1029.8, 590.2, 1067.0), 'S', 'Banca', {'mel': 'mel-nativa', 'mdf': RES}),
    mueble('panel_tv', (316.0, 1044.0, 448.0, 1088.0), 'S', 'Panel de TV', NOGAL),
]
# lo de agua en el patio: cisterna y cajas de registro (las medidas salen de la plantilla; aquí solo dónde van)
PB_AGUA = [('h-cisterna', 640.0, 1262.0, 0), ('h-registro', 330.0, 1200.0, 0), ('h-registro', 330.0, 1300.0, 0),
           ('h-bajante-negras', 330.0, 1112.0, 0), ('h-bajante-pluvial', 895.0, 1130.0, 0), ('h-subida-caliente', 914.0, 262.0, 0)]
# tubos: tipo, diámetro en pulgadas, (x1, y1, x2, y2)
PB_TUBOS = [
    ('af', 1.25, (758, 1316, 921, 1316)),     # de la cisterna a la bomba
    ('af', 1, (930, 1307, 930, 758)),         # la bomba sube por el muro este hasta la cocina
    ('af', 0.75, (930, 758, 700, 758)),       # y por detrás de los gabinetes llega al fregadero
    ('af', 0.75, (700, 758, 508, 758)),
    ('ac', 0.5, (914, 262, 880, 245)),        # el agua caliente sube del calentador del sótano: a la ducha
    ('ac', 0.5, (914, 262, 926, 262)),        # y por dentro de la pared este
    ('ac', 0.5, (926, 262, 926, 765)),
    ('ac', 0.5, (926, 765, 520, 765)),        # hasta el fregadero
    ('ds', 4, (330, 1112, 330, 1200)),        # el drenaje baja por el patio, pasa por dos cajas de registro y sale a la calle
    ('ds', 4, (330, 1200, 330, 1300)),
    ('ds', 4, (330, 1300, 330, 1368)),
    ('dp', 3, (895, 1130, 895, 1230)),        # lo pluvial del techo va a la cisterna
    ('dp', 3, (895, 1230, 760, 1230)),
]

# =====================================================================================================================
# 1 · Segundo piso: sala al norte y comedor al sur
SP = [
    mueble('mueble_tv_puertas', (540.0, 187.4, 738.0, 231.4), 'N', 'Mueble de TV', CLARO),
    mueble('mesa_centro', (414.0, 397.0, 524.0, 457.5), 'N', 'Mesa lateral', {'tab': 'mel-negra-25'}),
    generico('sofa', (530.0, 358.0, 750.0, 457.0), 'S', 'Sofá'),
    mueble('aparador', (872.3, 240.0, 921.8, 372.0), 'E', 'Aparador', NOGAL),            # entre las tomas de la pared, no encima
    mueble('mesa_comedor', (640.0, 943.5, 816.0, 1042.5), 'N', 'Mesa de comedor', {'tab': 'mel-wengue-25'}),
    mueble('banca_entrada', (651.0, 903.0, 805.0, 941.5), 'N', 'Banca', NOGAL),
    mueble('banca_entrada', (651.0, 1044.5, 805.0, 1083.0), 'S', 'Banca', NOGAL),
    mueble('aparador', (350.0, 1103.5, 526.0, 1153.0), 'S', 'Aparador', NOGAL),
    mueble('vitrina', (832.0, 1109.0, 921.0, 1153.0), 'S', 'Vitrina', NOGAL),
]

# =====================================================================================================================
# 2 · Tercer piso: baño, estudio, clóset y dormitorio
TP = []
TP += fila(['bano_colgado'] * 2, (221.6, 187.4, 375.6, 231.6), 'N', ['Lavamanos', 'Lavamanos'], JADE)
TP += [
    mueble('columna_bano', (414.0, 424.0, 452.5, 457.0), 'S', 'Columna', JADE),
    # estudio: escritorio en L en la esquina noreste (largo al norte, corto hacia el este) y libreros contra la pared oeste
    mueble('escritorio_l_cajonera', (745.9, 187.5, 921.5, 325.0), 'N', 'Escritorio en L',
           {'tab': 'mel-wengue-25', 'mel': 'mel-coigue', 'mdf': RES}),
    mueble('librero', (577.5, 215.0, 610.5, 303.0), 'O', 'Librero', COIGUE),
    mueble('librero', (577.5, 303.0, 610.5, 391.0), 'O', 'Librero', COIGUE),
]
# clóset: zapateros, repisas y un colgador con la medida de lo que ya había
TP += fila(['zapatero_puertas'] * 2, (367.9, 618.5, 501.3, 649.9), 'N', ['Zapatero', 'Zapatero'], SEDA)
TP += fila(['closet_repisas'] * 2, (501.4, 618.5, 635.9, 661.5), 'N', ['Repisas', 'Repisas'], SEDA)
TP += [mueble('closet_colgador', (720.0, 670.0, 768.7, 750.2), 'E', 'Colgador', SEDA)]
# dormitorio: base de cama con tablillas, cabecera y mesas de noche (la tele va colgada en la pared: así queda paso)
TP += [
    mueble('cama_cajones', (463.0, 773.3, 676.0, 996.6), 'N', 'Cama con cajones', None),
    mueble('cabecera', (463.0, 766.7, 676.0, 773.3), 'N', 'Cabecera', NOGAL),
    mueble('mesa_noche', (413.5, 766.7, 463.0, 810.7), 'N', 'M. noche', NOGAL),
    mueble('mesa_noche', (676.0, 766.7, 725.5, 810.7), 'N', 'M. noche', NOGAL),
]
TP_AGUA = [('h-bajante-negras', 300.0, 446.0, 0), ('h-ventilacion', 318.0, 412.0, 0)]
TP_TUBOS = [
    ('ds', 4, (370, 446, 300, 446)),          # inodoro al bajante
    ('ds', 2, (300, 232, 300, 446)),          # lavamanos al bajante
    ('ds', 2, (507, 406, 507, 395)),          # la ducha se junta con el del lavamanos
    ('ds', 2, (507, 395, 300, 395)),
    ('af', 0.5, (224, 258, 252, 258)),        # agua fría y caliente al lavamanos
    ('af', 0.5, (252, 258, 252, 232)),
    ('ac', 0.5, (224, 272, 268, 272)),
    ('ac', 0.5, (268, 272, 268, 232)),
    ('vt', 2, (318, 446, 318, 418)),          # ventilación que sube al techo
]

# =====================================================================================================================
# 3 · Sótano / taller (lo demás del sótano lo pone tools/ejemplo_muestra.py)
SO = [
    # mesa de trabajo en L en la esquina noroeste: va en espejo (largo al norte, corto hacia el oeste)
    mueble('mesa_l', (217.8, 186.3, 393.8, 340.3), 'N', 'Mesa de trabajo', {'tab': 'agl-25'}, fl=1),
    mueble('archivero', (440.0, 186.3, 489.5, 252.3), 'N', 'Archivero', GRIS),
    mueble('archivero', (489.5, 186.3, 539.0, 252.3), 'N', 'Archivero', GRIS),
    mueble('estanteria', (544.0, 186.3, 654.0, 230.3), 'N', 'Estantería', CRUDO),
    mueble('estanteria', (610.0, 250.0, 654.0, 360.0), 'E', 'Estantería', CRUDO),
]
# motores: tipo, x, y, datos (hp, fases, volts, convertidor)
SO_MOT = [('mot3', 832.0, 476.0, dict(mh=3, mf=3, mc='vfd')), ('mot1', 898.0, 476.0, dict(mh=1, mf=1, mv=230))]

# =====================================================================================================================
# flechas con nota para guiar a quien abre el ejemplo: (cola x, cola y, punta x, punta y, nota). La nota sale al lado de la cola
FLECHAS = {
    0: [(684, 876, 748, 822, 'Esquinero en L con despiece'),
        (560, 1140, 640, 1198, 'Cisterna, bomba y tubería')],
    2: [(730, 1010, 690, 900, 'Cama, cabecera y mesas de noche')],
}

MUEBLES = {0: PB, 1: SP, 2: TP, 3: SO}
AGUA = {0: PB_AGUA, 2: TP_AGUA}
TUBOS = {0: PB_TUBOS, 2: TP_TUBOS}
# los que se quitan porque el mueble nuevo ocupa su lugar (ids del plano base)
QUITAR = {0: ['o62', 'o63', 'o64', 'o66', 'o67', 'o69', 'o70', 'o71', 'o73', 'o74', 'o75'],
          2: ['o194', 'o199', 'o200', 'o201', 'o202']}


# lo que usa además la muestra (tools/ejemplo_muestra.py)
EXTRA_TPL = ['cama_alta', 'escritorio_cajonera', 'closet_combinado', 'archivero', 'estanteria']
EXTRA_H = ['h-suavizador', 'h-achique', 'h-coladera', 'h-valvula', 'h-subida-fria', 'h-subida-caliente', 'h-llave', 'h-calentador', 'h-bajante-pluvial']


def plantillas():
    """las plantillas (sin el m-) y los símbolos de agua que usa el ejemplo"""
    ts, hs = list(EXTRA_TPL), list(EXTRA_H)
    for lst in MUEBLES.values():
        for it in lst:
            if it['k'] == 'm' and it['t'] not in ts:
                ts.append(it['t'])
    for lst in AGUA.values():
        for a in lst:
            if a[0] not in hs:
                hs.append(a[0])
    mats = []
    for lst in MUEBLES.values():
        for it in lst:
            for v in (it.get('mm') or {}).values():
                if v not in mats:
                    mats.append(v)
    return ts, hs, mats
