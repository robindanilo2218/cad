# La cotización: cuenta los puntos, suma mano de obra, materiales, otros e IVA, y arma el PDF
from common import *
def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
with sync_playwright() as p:
    e = Ed(p).open(1000); pg = e.pg
    pg.click('#bMenu'); pg.get_by_role('button', name='Cotización…').click(); pg.wait_for_timeout(200)
    box = pg.locator('#dlg .cqbox')
    ok(box.count() == 1, 'se abre desde el menú')
    def pon(lab, v): box.get_by_label(lab, exact=True).fill(v); pg.wait_for_timeout(30)
    pon('Tu nombre o empresa', 'Electricidad Robin'); pon('Teléfono', '5555-1234')
    pon('Nombre', 'Doña Ana López'); pon('Teléfono (WhatsApp)', '4444 9876'); pon('Lugar', 'Barrio El Centro, Morales')
    pg.keyboard.press('Tab')
    q = pg.evaluate('window.__plano.cot()')
    print('puntos', q['n'], 'materiales', len(q['mat']), 'sin precio', q['sin'])
    precios = {'luz': ('Precio por Punto de luz', 150), 'toma': ('Precio por Tomacorriente', 125), 'int': ('Precio por Interruptor', 100),
               'esp': ('Precio por Salida especial (240 V, aire, ducha, bomba…)', 250), 'tab': ('Precio por Tablero: instalar y conectar', 600)}
    mo = 0
    for k, (lab, v) in precios.items():
        if q['n'].get(k): pon(lab, str(v)); mo += v * q['n'][k]
    box.get_by_role('button', name='+ Otro cobro').click(); pg.wait_for_timeout(150)
    pon('Qué es', 'Acometida y medidor'); pon('Cuánto', '1,250.50')
    q = pg.evaluate('window.__plano.cot()')
    ok(abs(q['sMO'] - mo) < .01, 'mano de obra = puntos × precio (%s)' % mo)
    ok(abs(q['sOt'] - 1250.5) < .01, 'otro cobro con coma de millar')
    ok(abs(q['total'] - (q['sMO'] + q['sMat'] + q['sOt'])) < .01, 'IVA incluido: el total es la suma')
    ok(abs(q['ant'] - round(q['total'] * .5, 2)) < .011, 'anticipo 50 %')
    ok(box.locator('.cqgran span').nth(1).text_content().replace(',', '').endswith('%.2f' % q['total']), 'la ventana muestra el mismo total')
    box.get_by_role('button', name='IVA Sumar').click(); pg.wait_for_timeout(150)
    s = pg.evaluate('window.__plano.cot()')
    ok(abs(s['total'] - round(s['base'] * 1.12, 2)) < .011, 'sumar IVA 12 %')
    box.get_by_role('button', name='IVA Incluido').click(); pg.wait_for_timeout(150)
    wa = box.locator('a.cqwa').get_attribute('href')
    ok(wa.startswith('https://wa.me/50244449876?text=') and 'Electricidad' in wa, 'WhatsApp al número del cliente con el resumen')
    saved = pg.evaluate('JSON.parse(window.__plano.state()).cot')
    ok(saved and saved.get('cli') == 'Doña Ana López' and saved['ex'][0]['m'] == 1250.5, 'cliente y otros cobros van con el plano')
    ok('Electricidad' in pg.evaluate('localStorage.getItem("plano-elec-cot")'), 'tus datos quedan en el aparato')
    pg.screenshot(path='shots/cq_1.png')
    box.get_by_role('button', name='Ver el PDF').click()
    pg.wait_for_selector('#dlg img.cqpag', timeout=20000); pg.wait_for_timeout(300)
    n = box.locator('img.cqpag').count()
    ok(n >= 1, 'vista del PDF: %d página(s)' % n)
    box.get_by_role('button', name='Guardar PDF').click(); pg.wait_for_timeout(300)
    f = pg.evaluate('window.__saved[window.__saved.length-1]')
    ok(f and f['filename'].startswith('cotizacion') and bytes(f['bytes'][:4]) == b'%PDF', 'se guarda el PDF: %s' % (f or {}).get('filename'))
    open('out/cotizacion.pdf', 'wb').write(bytes(f['bytes']))
    box.locator('img.cqpag').first.scroll_into_view_if_needed(); pg.screenshot(path='shots/cq_2.png')
    # los compra el cliente: sin materiales en el total, y la lista va aparte
    box.get_by_role('button', name='Los compra el cliente').click(); pg.wait_for_timeout(150)
    s = pg.evaluate('window.__plano.cot()')
    ok(s['sMat'] == 0, 'materiales del cliente no suman')
    r = pg.evaluate('window.__plano.cotPDF().then(function(r){return r.n})')
    ok(r >= 2, 'con la lista para comprar: %d páginas' % r)
    print('errores', [x for x in e.errs if 'accounts.google' not in x[1]])
    e.close()
