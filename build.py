#!/usr/bin/env python3
"""Arma index.html (un solo archivo, con las letras incluidas) a partir de src/ y fonts/.

Uso:   python3 build.py
"""
import base64, pathlib

root = pathlib.Path(__file__).resolve().parent
src = root / 'src'
pat = (root / 'fonts' / 'patrick-hand-latin-400-normal.woff2').read_bytes()
cav = (root / 'fonts' / 'caveat-latin-700-normal.woff2').read_bytes()

# el orden importa: cada archivo usa lo que definen los anteriores
ORDEN = ['core.js', 'model.js', 'draw.js', 'list.js', 'ui.js', 'symx.js', 'export.js', 'versions.js', 'layers.js', 'groups.js', 'pared.js', 'measures.js', 'machotes.js', 'boot.js']

head = (src / 'head.html').read_text(encoding='utf-8')
head = head.replace('@@PATRICK@@', base64.b64encode(pat).decode()).replace('@@CAVEAT@@', base64.b64encode(cav).decode())
js = ''.join((src / n).read_text(encoding='utf-8') + '\n' for n in ORDEN)
tail = (src / 'tail.html').read_text(encoding='utf-8')
out = head + js + tail
(root / 'index.html').write_text(out, encoding='utf-8')
print('index.html:', len(out.encode()) // 1024, 'KB')
