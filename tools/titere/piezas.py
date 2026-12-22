#!/usr/bin/env python3
"""Saca de nori-cria-riv.js (la escena de Rive de Nori de cría) lo que necesita js/nori-titere.js: las piezas de Nori de cría y las
cuentas de su malla.

    python3 tools/titere/piezas.py <salida>      (desde la raíz del repo; hace falta Pillow y numpy)

Escribe <salida>/cuerpo.webp y <salida>/piezas.webp (sin pérdida: los mismos píxeles que en la escena) y, por pantalla,
los datos que van al principio de js/nori-titere.js. Las fórmulas del giro son las de
prototipos/danza/scripts/escena_cria.py.
"""
import base64, io, json, math, os, re, sys
import numpy as np
from PIL import Image

sal = sys.argv[1]
os.makedirs(sal, exist_ok=True)
AQUI = os.path.dirname(os.path.abspath(__file__))
b = base64.b64decode(re.search(r'"([^"]+)"', open(f'{AQUI}/nori-cria-riv.js').read()).group(1))
ims, i = [], 0
while (i := b.find(b'\x89PNG', i)) >= 0:
    e = b.find(b'IEND', i) + 8
    ims.append(Image.open(io.BytesIO(b[i:e])).convert('RGBA')); i = e
cuerpo, brote, ojo, arcoL, _, arcoR, boca, mejL, mejR = ims
cuerpo.save(f'{sal}/cuerpo.webp', lossless=True, quality=100, method=6, exact=False)

# las piezas pequeñas, en una sola imagen, con 2 px de aire entre ellas
sitio, x, y, alto = {}, 2, 2, 0
hoja = Image.new('RGBA', (256, 288), (0, 0, 0, 0))
for n, im in dict(brote=brote, ojo=ojo, arcoL=arcoL, arcoR=arcoR, boca=boca, mejL=mejL, mejR=mejR).items():
    if x + im.width + 2 > hoja.width: x, y, alto = 2, y + alto + 2, 0
    hoja.paste(im, (x, y)); sitio[n] = [x, y, im.width, im.height]; x += im.width + 2; alto = max(alto, im.height)
hoja = hoja.crop((0, 0, 256, y + alto + 2))
hoja.save(f'{sal}/piezas.webp', lossless=True, quality=100, method=6)

# el perfil del cuerpo por filas de la malla: el centro y el medio ancho, como en escena_cria.py
a = np.array(cuerpo); H, W = a.shape[:2]; alfa = a[:, :, 3] > 100
semi, centro = np.zeros(H), np.zeros(H)
for f in range(H):
    xs = np.where(alfa[f])[0]
    if len(xs): semi[f] = (xs.max() - xs.min()) / 2; centro[f] = (xs.max() + xs.min()) / 2 - W / 2
k = np.ones(31) / 31
semi = np.convolve(np.pad(semi, 15, mode='edge'), k, 'valid'); centro = np.convolve(np.pad(centro, 15, mode='edge'), k, 'valid')
ROWS = 30
filas = []
for r in range(ROWS + 1):
    yc = (r / ROWS - 0.5) * H; j = int(min(H - 1, max(0, round(yc + H / 2))))
    filas.append([round(float(centro[j]), 2), round(float(max(semi[j], 30.0)), 2)])
print(json.dumps(dict(hoja=list(hoja.size), sitio=sitio, cuerpo=[W, H], filas=filas), separators=(',', ':')))
