# Nori como pack de bot-avatar: la misma Nori de la web (piezas sacadas del .riv publicado),
# en un lienzo cuadrado de 1024, con la cara sin ojos y los ojos en su propia capa (modo sprite).
# Uso: python3 pack_bot.py <carpeta de piezas> <salida.json>
import base64, io, json, sys
from PIL import Image

P, OUT = sys.argv[1], sys.argv[2]
L = 1024; S = 1.1; X0 = 512; YB = 994          # escala, centro x y suelo en el lienzo
def lienzo(): return Image.new('RGBA', (L, L), (0, 0, 0, 0))
def pega(base, png, x, y):                     # x, y: centro de la pieza en coordenadas de 'respira'
    im = Image.open(f'{P}/{png}').convert('RGBA')
    im = im.resize((round(im.width * S), round(im.height * S)), Image.LANCZOS)
    cx, cy = X0 + S * x, YB + S * (y - 2)
    base.alpha_composite(im, (round(cx - im.width / 2), round(cy - im.height / 2)))
CARA = (2, -443)
def c(dx, dy): return (CARA[0] + dx, CARA[1] + dy)

cara = lienzo()
pega(cara, 'p01.png', -1.5, -711.5)            # brote
pega(cara, 'p00.png', 0, -311)                 # cuerpo con la pantalla vacía
pega(cara, 'p04.png', *c(2, 47.5))             # boca
pega(cara, 'p05.png', *c(-110, 37)); pega(cara, 'p06.png', *c(115, 36))
ojos = lienzo()
pega(ojos, 'p02.png', *c(-75, -9)); pega(ojos, 'p03.png', *c(79, -9))
plano = cara.copy(); plano.alpha_composite(ojos)

def url(im):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=90, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

u = lambda x: (X0 + S * x) / L
v = lambda y: (YB + S * (y - 2)) / L
CASCO = (0, -464); RX, RY = 215, 162
rig = {
  "head": {"x": u(CASCO[0]), "y": v(CASCO[1]), "rx": S * RX / L, "ry": S * RY / L, "depth": 0.2, "profile": 0.8},
  "bumps": [
    {"x": u(0), "y": v(-170), "rx": S * 250 / L, "ry": S * 170 / L, "depth": 0.12, "power": 1, "mode": "max"},   # el cuerpo
    {"x": u(CARA[0]), "y": v(CARA[1]), "rx": S * 150 / L, "ry": S * 110 / L, "depth": 0.03, "power": 1, "mode": "add"}  # la pantalla
  ],
  "outlineFill": 0, "shade": 0.35, "camera": 3.6,
  "rest": {"yaw": 0, "pitch": 0}, "idle": {"yaw": 0, "pitch": 0},
  "headYaw": [-18, 18], "headPitch": [-10, 8], "gazeYaw": [-35, 35], "gazePitch": [-24, 24],
  "eyes": {"mode": "sprite", "perDeg": 0.0006, "x": [-0.015, 0.015], "y": [-0.012, 0.01],
           "at": [u(c(-75, -9)[0]), u(c(79, -9)[0]), v(c(0, -9)[1])], "scale": 1, "tint": [140, 240, 120]},
  "reach": 1.4, "overflow": 0.1, "zoom": 1.0, "faceWidth": 1.0
}
pack = {"format": "bot-avatar-pack", "version": 1, "name": "Nori", "created": "2026-12-14T00:00:00Z", "rig": rig,
        "layers": {"face": url(cara), "eyes": url(ojos)}, "meta": {}}
json.dump(pack, open(OUT, 'w'))
plano.save(OUT.replace('.json', '_plano.png'))
print('pack', OUT, len(json.dumps(pack)) // 1024, 'KB')
