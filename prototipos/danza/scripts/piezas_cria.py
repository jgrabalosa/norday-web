# Saca las piezas de Nori de cría para la escena de Rive, desde las piezas canónicas del core
# (assets/mascota/canonica/Nori_cria_sonriente_{cuerpo,brote,pantalla}.png):
# el cuerpo sin cara, el brote, los ojos de alegría, la boca, las mejillas y un ojo abierto dibujado.
# Uso: python3 piezas_cria.py <carpeta con las 3 piezas canónicas> <carpeta de salida>
import json, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
A, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
im = np.array(Image.open(A + 'Nori_cria_sonriente_cuerpo.png').convert('RGBA'))
m = np.array(Image.open(A + 'Nori_cria_sonriente_pantalla.png').convert('L')) > 128
rgb = im[:, :, :3].astype(int); r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
dentro = cv2.erode(m.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
tinte = ((g - np.maximum(r, b)) > 3) | ((r - np.maximum(g, b)) > 6)
cara = cv2.dilate((dentro & tinte).astype(np.uint8), np.ones((23, 23), np.uint8)) & dentro.astype(np.uint8)
bgr = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR)
sin = cv2.inpaint(bgr, cara * 255, 15, cv2.INPAINT_TELEA); sin = np.where(m[:, :, None], sin, bgr)
sin = cv2.cvtColor(sin, cv2.COLOR_BGR2RGB).astype(np.float32)
# solo se suaviza donde estaba la cara (con el borde fundido), para no perder el brillo del visor
zona = cv2.GaussianBlur(cv2.dilate(cara, np.ones((15, 15), np.uint8)).astype(np.float32), (0, 0), 6)[:, :, None]
blur = cv2.GaussianBlur(sin, (0, 0), 9)
limpio = (sin * (1 - zona) + blur * zona).clip(0, 255)
info = {}
def guarda(rgba, nombre):
    ys, xs = np.where(rgba[:, :, 3] > 3); x0, x1, y0, y1 = xs.min() - 4, xs.max() + 5, ys.min() - 4, ys.max() + 5
    Image.fromarray(rgba[y0:y1, x0:x1]).save(f'{OUT}{nombre}.png')
    info[nombre] = dict(cx=float((x0 + x1) / 2), cy=float((y0 + y1) / 2), w=int(x1 - x0), h=int(y1 - y0))
guarda(np.dstack([limpio, im[:, :, 3]]).astype(np.uint8), 'cuerpo')
guarda(np.array(Image.open(A + 'Nori_cria_sonriente_brote.png').convert('RGBA')), 'brote')
def capa(zona):
    o = im[:, :, :3].astype(np.float32); r, g, b = o[..., 0], o[..., 1], o[..., 2]
    t = np.maximum(g - np.maximum(r, b), r - np.maximum(g, b)); a = np.clip((t - 4) / 70.0, 0, 1) * zona
    return np.dstack([o, a * 255]).clip(0, 255).astype(np.uint8)
verde = dentro & ((g - np.maximum(r, b)) > 40); rojo = dentro & ((r - np.maximum(g, b)) > 40)
for nombre, mk in [('verde', verde), ('rojo', rojo)]:            # verde_0 y verde_2: ojos de alegría; verde_1: boca
    n, lab, st, _ = cv2.connectedComponentsWithStats(mk.astype(np.uint8), 8)
    for k, (_, i) in enumerate(sorted((st[i][0], i) for i in range(1, n) if st[i][4] > 30)):
        zona = (cv2.dilate((lab == i).astype(np.uint8), np.ones((17, 17), np.uint8)) > 0) & dentro
        guarda(capa(zona.astype(np.float32)), f'{nombre}_{k}')
# el ojo abierto: una cápsula verde con un poco de brillo, del mismo verde que la cara
S, W, H = 4, 64, 80
big = Image.new('L', (W * S, H * S), 0)
ImageDraw.Draw(big).rounded_rectangle([17 * S, 15 * S, 47 * S, 65 * S], radius=15 * S, fill=255)
core = big.resize((W, H), Image.LANCZOS)
c = np.array(core).astype(float) / 255; gl = np.array(core.filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
col = np.zeros((H, W, 3)); col[:] = (158, 241, 122)
yy, xx = np.mgrid[0:H, 0:W]; hl = np.exp(-(((xx - W / 2 + 3) / 9) ** 2 + ((yy - H / 2 + 8) / 14) ** 2))
col = col + (np.array([200, 254, 170]) - col) * hl[..., None] * c[..., None]
Image.fromarray(np.dstack([col, np.clip(c + gl * 0.45, 0, 1) * 255]).clip(0, 255).astype(np.uint8)).save(OUT + 'ojo.png')
json.dump(info, open(OUT + 'info.json', 'w'), indent=1)
print(len(info), 'piezas')
