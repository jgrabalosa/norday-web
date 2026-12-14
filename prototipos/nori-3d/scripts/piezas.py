# Saca las 11 piezas de Nori (PNG) del .riv de la web, en el orden en que están dentro:
# p00 cuerpo, p01 brote, p02-p03 ojos, p04 boca, p05-p06 mejillas, p07-p09 cara dormida, p10 zzz.
# Uso: python3 piezas.py <nori-riv.js> <carpeta de salida>
import base64, io, os, re, sys
from PIL import Image
riv = base64.b64decode(re.search(r'"([^"]+)"', open(sys.argv[1]).read()).group(1))
os.makedirs(sys.argv[2], exist_ok=True)
i = n = 0
while (a := riv.find(b'\x89PNG\r\n\x1a\n', i)) >= 0:
    e = riv.find(b'IEND', a) + 8
    Image.open(io.BytesIO(riv[a:e])).save(f'{sys.argv[2]}/p{n:02d}.png'); n += 1; i = e
print(n, 'piezas')
