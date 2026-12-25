# Buscador de funciones y «Primeros pasos» (la primera vez)
from common import *
def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
ESPERA = [('presupuesto', 'Abrir: Cotización para el cliente'), ('flipón', 'Abrir: Cargas, circuitos y acometida'), ('foco', 'Poner: Luz'),
          ('puertas', 'Poner: Puerta'), ('paredes', 'Poner: Pared'), ('baño', 'Abrir: Machotes y cuartos ya armados'), ('dxf', 'Abrir: Medidas para dibujar y DXF (AutoCAD)'),
          ('contador', 'Abrir: Tablero y medidor'), ('apagador', 'Poner: Interruptor'), ('respaldo', 'Abrir: Guardar y abrir'), ('pdf', 'Abrir: Vista previa e imprimir'),
          ('el precio de los materiales', 'Abrir: Precios de materiales'), ('refri', 'Mueble: Refrigerador'), ('agua caliente', 'Tubería: Tubería: agua caliente')]
with sync_playwright() as p:
    e = Ed(p, croquis=False).open(900); pg = e.pg
    for q, want in ESPERA:
        r = pg.evaluate('(q)=>window.__plano.bq(q)', q)
        ok(r and want in r[:3], '«%s» → %s' % (q, (r or [])[:3]))
    ok(pg.evaluate("window.__plano.bq('xyzzy')") == [], 'sin resultados no inventa')
    ok(pg.locator('#dtB').is_visible(), 'la lupa está arriba')
    pg.click('#dtB'); pg.wait_for_timeout(250)
    ok(pg.locator('#dlg .bqbox input').evaluate('e=>e===document.activeElement'), 'el cursor cae en el buscador')
    ok(pg.locator('#dlg .bqi').count() >= 8, 'sin escribir salen las más usadas')
    pg.screenshot(path='shots/bq_1.png')
    pg.fill('#dlg .bqbox input', 'presu'); pg.wait_for_timeout(150)
    pg.screenshot(path='shots/bq_2.png')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
    ok('Cotización' in pg.inner_text('#dlg h3'), 'Enter abre la cotización')
    pg.click('#dlg .box button:has-text("Cerrar")') if pg.locator('#dlg .box button:has-text("Cerrar")').count() else pg.evaluate("document.querySelector('#dlg').hidden=true")
    pg.click('#dtB'); pg.fill('#dlg .bqbox input', 'pared'); pg.wait_for_timeout(100); pg.locator('#dlg .bqi').first.click(); pg.wait_for_timeout(200)
    ok(pg.evaluate("window.__plano.get().tool") == 'wall' and pg.evaluate("document.querySelector('#dlg').hidden"), 'tocar «Pared» deja la pared lista')
    pg.click('#dtB'); pg.fill('#dlg .bqbox input', 'contador'); pg.wait_for_timeout(100); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    ok(pg.locator('#dlg .mfg button[aria-pressed=true]').inner_text() == 'Tablero y medidor', '«contador» abre el machote de tablero y medidor')
    pg.screenshot(path='shots/bq_3.png')
    ok(not pg.locator('#tour').count(), 'en las pruebas no salen los primeros pasos')
    print('errores', [x for x in e.errs if 'accounts.google' not in str(x)][:4])
    e.close()

    # la primera vez: salen solos, se avanza, se guarda que ya se vieron
    e = Ed(p, croquis=False, tour=True, stub=False).open(1700); pg = e.pg
    ok(pg.locator('#tour').count() == 1, 'la primera vez salen los primeros pasos')
    for i in range(5):
        pg.screenshot(path='shots/tour_%d.png' % i)
        t = pg.inner_text('#tour')
        ok('Paso %d de 5' % (i + 1) in t, 'paso %d: %s' % (i + 1, t.split('\n')[1]))
        if i < 4: pg.click('#tour button:has-text("Siguiente")'); pg.wait_for_timeout(250)
    pg.click('#tour button:has-text("Listo")'); pg.wait_for_timeout(200)
    ok(not pg.locator('#tour').count() and pg.evaluate("localStorage.getItem('plano-elec-tour')") == '1', '«Listo» los cierra y lo recuerda')
    pg.reload(); pg.wait_for_timeout(1500)
    ok(not pg.locator('#tour').count(), 'la segunda vez ya no salen')
    pg.click('#dtB'); pg.fill('#dlg .bqbox input', 'primeros'); pg.wait_for_timeout(100); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    ok(pg.locator('#tour').count() == 1, 'se pueden volver a ver desde el buscador')
    pg.click('#tour button:has-text("Saltar")'); ok(not pg.locator('#tour').count(), '«Saltar» los cierra')
    print('errores', [x for x in e.errs if 'accounts.google' not in str(x)][:4])
    e.close()

    # en la compu: Ctrl+K y «/»
    e = Ed(p, mobile=False, w=1280, h=800, croquis=False, full=False, tour=True, stub=False).open(1700); pg = e.pg
    ok(pg.locator('#tour').count() == 1, 'en la compu también salen la primera vez')
    pg.screenshot(path='shots/tour_pc.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    ok(not pg.locator('#tour').count(), 'Esc los cierra')
    for k in ('Control+k', '/'):
        pg.keyboard.press(k); pg.wait_for_timeout(200)
        ok(pg.locator('#dlg .bqbox').count() == 1 and not pg.evaluate("document.querySelector('#dlg').hidden"), '%s abre el buscador' % k)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        if not pg.evaluate("document.querySelector('#dlg').hidden"): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    print('errores', [x for x in e.errs if 'accounts.google' not in str(x)][:4])
    e.close()
