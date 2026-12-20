#!/usr/bin/env python3
"""Saca de la app (index.html) los diseños que usa el plano de ejemplo y los guarda en tools/ejemplo_defs.json:

  defs   el diseño limpio de cada mueble (id m-<plantilla>) y de cada símbolo de agua (h-…), tal como los guarda un plano
  roles  de cada diseño, qué parámetro da el espesor de cada material (lo que ajusta «Cambiar» en Materiales del mueble)
  mat    el espesor de cada material de la biblioteca que usa el ejemplo
  tam    el tamaño de cada símbolo de agua, en metros

Hay que volver a correrlo solo si cambian las plantillas o los materiales:   python3 tools/ejemplo_defs.py
Necesita Playwright (como las pruebas) y un index.html compilado (python3 build.py).
"""
import json, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(root, 'tools'))
sys.path.insert(0, os.path.join(root, 'tests'))
import ejemplo_muebles as EM
from common import sync_playwright, Ed

ts, hs, mats = EM.plantillas()
out = {'defs': {}, 'roles': {}, 'mat': {}, 'tam': {}}
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=900).open(900)
    pg = e.pg
    for t in ts:
        pg.evaluate("window.__plano.blank()")
        r = pg.evaluate("([t])=>window.__plano.filaPut(t,[60]).length", [t])
        assert r == 1, t
        st = pg.evaluate("JSON.parse(window.__plano.state())")
        sid = 'm-' + t
        d = st['defs'][sid]
        out['defs'][sid] = d
        dz = pg.evaluate("([d])=>window.__plano.dzGeoUp(d)", [d])
        roles = {}
        for m in (d.get('despiece') or {}).get('materiales', []):
            roles[m['k']] = pg.evaluate("([d,k])=>window.__plano.matRoleParam(window.__plano.dzGeoUp(d),k)", [d, m['k']])
        out['roles'][sid] = roles
    for h in hs:
        pg.evaluate("window.__plano.blank()")
        oid = pg.evaluate("([h])=>window.__plano.objAdd(h,300,300)", [h])
        assert oid, h
        st = pg.evaluate("JSON.parse(window.__plano.state())")
        out['defs'][h] = st['defs'][h]
        o = [q for q in st['objs'] if q['id'] == oid][0]
        out['tam'][h] = [round(o['w'] / st['ppm'], 4), round(o['h'] / st['ppm'], 4)]
    for m in mats:
        g = pg.evaluate("([m])=>window.__plano.matGet(m)", [m])
        assert g, m
        out['mat'][m] = {'e': g.get('e') or 0}
    errs = [x for x in e.errs if 'accounts.google' not in x[1]]
    e.close()
assert not errs, errs
path = os.path.join(root, 'tools', 'ejemplo_defs.json')
open(path, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print('diseños:', len(out['defs']), '· materiales:', len(out['mat']), '· KB:', os.path.getsize(path) // 1024)
