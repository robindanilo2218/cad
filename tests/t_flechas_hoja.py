"""Flechas de hoja anterior y siguiente junto a «Hojas», y las puntas de Atrás y Adelante a la altura de su línea"""
from common import *
OK = [0, 0]
def ck(que, ok, det=''):
    OK[0 if ok else 1] += 1
    if not ok: print('FALLA', que, det)
J = """()=>{const q=i=>document.getElementById(i),a=q('dtHa'),z=q('dtHs');
 return {cur:JSON.parse(window.__plano.state()).cur||0,a:!!a&&!a.hidden,z:!!z&&!z.hidden,ad:!!a&&a.disabled,zd:!!z&&z.disabled,
 r:Math.round(q('dockT').getBoundingClientRect().right),vw:innerWidth,n:q('dtH').querySelector('svg text').textContent,
 orden:[...q('dockT').children].map(b=>b.id).slice(0,5).join(',')}}"""
with sync_playwright() as p:
    e = Ed(p, croquis=False, muestra=True, full=False).open(1000)
    n = len(e.S()['hojas'])
    d = e.pg.evaluate(J)
    ck('orden: Atrás, Adelante, ‹, Hojas, ›', d['orden'] == 'dtU,dtR,dtHa,dtH,dtHs', d['orden'])
    ck('salen las dos, la de atrás apagada en la primera', d['a'] and d['z'] and d['ad'] and not d['zd'], d)
    ck('caben en el celular', d['r'] <= d['vw'], d)
    # adelante de una en una hasta la última
    vistas = [d['cur']]
    for i in range(n - 1):
        e.pg.click('#dtHs'); e.pg.wait_for_timeout(250); vistas.append(e.pg.evaluate(J)['cur'])
    d = e.pg.evaluate(J)
    ck('siguiente va de una en una', vistas == list(range(n)), vistas)
    ck('en la última se apaga «siguiente»', d['zd'] and not d['ad'] and d['n'] == str(n), d)
    e.pg.click('#dtHa'); e.pg.wait_for_timeout(250)
    ck('anterior retrocede una', e.pg.evaluate(J)['cur'] == n - 2)
    # con dos hojas a la vista: la de trabajo avanza una y las que se ven se corren una, no dos
    e.pg.evaluate("localStorage.setItem('plano-editor-v1-hojasver','2')"); e.pg.reload(); e.pg.wait_for_timeout(1200)
    for i in range(n):
        if not e.pg.evaluate(J)['ad']: e.pg.click('#dtHa'); e.pg.wait_for_timeout(200)
    # cada hoja a la vista lleva su nombre en una etiqueta (si no cabe, sin «aquí / toca»)
    def nombres():
        t = e.pg.evaluate("[...document.querySelectorAll('#svg rect[rx]+text')].filter(t=>t.style.fill).map(t=>t.textContent.split(' · ')[0].replace('…',''))")
        return [x for x in (next((h for h in hv if h.startswith(a)), None) for a in t) if x]
    hv = [h['n'] for h in e.S()['hojas']]
    pasos = [nombres()]
    for i in range(3):
        e.pg.click('#dtHs'); e.pg.wait_for_timeout(350); pasos.append(nombres())
    ck('se ven 1-2, 1-2, 2-3, 3-4', [len(x) for x in pasos] == [2, 2, 2, 2] and [hv.index(x[0]) for x in pasos] == [0, 0, 1, 2], pasos)
    ck('la de trabajo es la cuarta', e.pg.evaluate(J)['cur'] == 3)
    e.pg.click('#dtHa'); e.pg.wait_for_timeout(300)
    e.pg.click('#dtHa'); e.pg.wait_for_timeout(350)
    ck('al volver también de una en una', hv.index(nombres()[0]) == 1 and e.pg.evaluate(J)['cur'] == 1, nombres())
    # las puntas: la punta queda en la línea (la mitad de la punta = la altura de la línea)
    ic = e.pg.evaluate("['bUndo','bRedo','dtU','dtR'].map(i=>[...document.querySelectorAll('#'+i+' svg path')].map(p=>p.getAttribute('d')+'|'+(p.getAttribute('transform')||'')))")
    ck('Atrás: punta en 8, línea en 8', all(x[0].startswith('M9 3L4 8l5 5') and x[1].startswith('M4 8h10') for x in (ic[0], ic[2])), ic)
    ck('Adelante: punta en 8, línea en 8', all(x[0].startswith('M15 3l5 5') and x[1].startswith('M20 8H10') for x in (ic[1], ic[3])), ic)
    ck('sin errores', not e.errs, e.errs[:3])
    e.close()
    # una sola hoja: no salen
    e = Ed(p, full=False).open(900)
    d = e.pg.evaluate(J)
    ck('con una hoja no salen', not d['a'] and not d['z'], d)
    e.close()
print('flechas de hoja: OK=%d FAIL=%d' % tuple(OK))
