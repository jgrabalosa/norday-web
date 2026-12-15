"""La eclosión del huevo de Nori, en Rive: piezas y escena para riv_create (rive-mcp-server 0.13.1).

  python3 eclosion.py <img/nori-huevo-exultante.webp> <carpeta>

Corta el huevo en dos mitades con un borde en zigzag, dibuja la grieta y saca seis trozos de
cáscara. Todas las piezas son PNG del tamaño del huevo (383 × 560), en su sitio, para que
encajen sin cuentas. Escena: tablero «Eclosion» de 383 × 560, máquina «Eclosion» con la
entrada `abierto` (bool): al ponerla a true, la grieta aparece, el huevo tiembla y las mitades
saltan (0,9 s); a false, el huevo vuelve entero.
"""
import json, math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
huevo = Image.open(src).convert('RGBA')
W, H = huevo.size
alfa = huevo.split()[3]
rnd = random.Random(5)

# el borde en zigzag, a la altura de la cara de arriba
Y0 = int(H * 0.21)                       # por encima de la pantalla: salta la tapa con el brote
pts = [(-5, Y0)]
dientes = 9
for i in range(1, dientes * 2):
    x = W * i / (dientes * 2)
    pts.append((x, Y0 + (-11 if i % 2 else 9) + rnd.randint(-3, 3)))
pts.append((W + 5, Y0))

def mascara(arriba):
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    d.polygon(pts + ([(W + 5, -5), (-5, -5)] if arriba else [(W + 5, H + 5), (-5, H + 5)]), fill=255)
    return m

for nombre, arriba in (('mitad_arriba', True), ('mitad_abajo', False)):
    p = huevo.copy()
    p.putalpha(ImageChops.multiply(alfa, mascara(arriba)))
    p.save(os.path.join(out, nombre + '.png'))

# la grieta: el zigzag y unas ramas, solo dentro del huevo
g = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(g)
d.line(pts, fill=(92, 70, 54, 235), width=5, joint='curve')
for i in range(2, len(pts) - 2, 3):
    x, y = pts[i]
    x2, y2 = x + rnd.randint(-22, 22), y - rnd.randint(18, 40)
    d.line([(x, y), (x2, y2), (x2 + rnd.randint(-10, 10), y2 - rnd.randint(8, 18))], fill=(92, 70, 54, 200), width=3)
dentro = alfa.filter(ImageFilter.MinFilter(9))
g.putalpha(ImageChops.multiply(g.split()[3], dentro))
g.save(os.path.join(out, 'grieta.png'))

# seis trozos de cáscara, de justo encima del zigzag
trozos = []
for k in range(6):
    cx = W * (0.3 + 0.4 * k / 5) + rnd.randint(-6, 6)
    cy = Y0 + 24 + rnd.randint(-5, 5)
    r = rnd.randint(13, 20)
    poli = [(cx + r * math.cos(a) * rnd.uniform(0.7, 1.2), cy + r * math.sin(a) * rnd.uniform(0.7, 1.2))
            for a in [j * 2 * math.pi / 5 + rnd.random() * 0.4 for j in range(5)]]
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(poli, fill=255)
    t = huevo.copy()
    t.putalpha(ImageChops.multiply(alfa, m))
    t.save(os.path.join(out, f'trozo{k}.png'))
    trozos.append((cx, cy))

# ----- recorte: cada pieza, solo su contenido, y dónde va su centro -----
CENTRO = {}
for f in ['mitad_arriba', 'mitad_abajo', 'grieta'] + [f'trozo{k}' for k in range(len(trozos))]:
    ruta = os.path.join(out, f + '.png')
    im = Image.open(ruta)
    x0, y0, x1, y1 = im.getbbox()
    im = im.crop((x0, y0, x1, y1))
    im.save(ruta, optimize=True)
    CENTRO[f] = ((x0 + x1) / 2, (y0 + y1) / 2)

# ----- la escena -----
FPS, DUR = 60, 54
def kf(*pares, ease='ease-out'):
    return [dict(frame=f, value=v, **({} if i == 0 else {'easing': ease})) for i, (f, v) in enumerate(pares)]
def fijo(t, p, v):
    return dict(target=t, property=p, keyframes=[dict(frame=0, value=v)])

G = [dict(id='huevo', x=W / 2, y=H * 0.92),                                   # tiembla desde la base
     dict(id='gArriba', parent='huevo', x=0, y=Y0 - H * 0.92),
     dict(id='gAbajo', parent='huevo', x=0, y=Y0 - H * 0.92)]
def en(f, ox, oy):          # la posición de la pieza dentro de un grupo que está en (ox, oy)
    return dict(x=round(CENTRO[f][0] - ox, 1), y=round(CENTRO[f][1] - oy, 1))
IM = [dict(id='abajo', pngPath=os.path.join(out, 'mitad_abajo.png'), parent='gAbajo', **en('mitad_abajo', W / 2, Y0)),
      dict(id='arriba', pngPath=os.path.join(out, 'mitad_arriba.png'), parent='gArriba', **en('mitad_arriba', W / 2, Y0)),
      dict(id='grieta', pngPath=os.path.join(out, 'grieta.png'), parent='gArriba', opacity=0, **en('grieta', W / 2, Y0))]
for k, (cx, cy) in enumerate(trozos):
    G.append(dict(id=f'gT{k}', parent='huevo', x=cx - W / 2, y=cy - H * 0.92))
    IM.append(dict(id=f't{k}', pngPath=os.path.join(out, f'trozo{k}.png'), parent=f'gT{k}', opacity=0, **en(f'trozo{k}', cx, cy)))
S = [dict(id='luz', type='ellipse', x=W / 2, y=Y0 + 60, width=360, height=360, opacity=0,
          fill=dict(gradient=dict(type='radial', start=dict(x=0, y=0), end=dict(x=180, y=0),
                                  stops=[dict(color='#FFFFFFFF', position=0), dict(color='#B3FFE7A3', position=0.35), dict(color='#00FFD36E', position=1)])))]

T = [dict(target='grieta', property='opacity', keyframes=kf((0, 0), (6, 1), (30, 1), (44, 0))),
     dict(target='huevo', property='rotation', keyframes=kf((0, 0), (4, -6), (8, 6), (12, -5), (16, 4), (20, 0), ease='ease-in-out')),
     dict(target='gArriba', property='y', keyframes=kf((0, Y0 - H * 0.92), (20, Y0 - H * 0.92), (48, Y0 - H * 0.92 - 190))),
     dict(target='gArriba', property='x', keyframes=kf((0, 0), (20, 0), (48, -70))),
     dict(target='gArriba', property='rotation', keyframes=kf((0, 0), (20, 0), (48, -55))),
     dict(target='arriba', property='opacity', keyframes=kf((0, 1), (32, 1), (50, 0))),
     dict(target='gAbajo', property='y', keyframes=kf((0, Y0 - H * 0.92), (20, Y0 - H * 0.92), (48, Y0 - H * 0.92 + 24))),
     dict(target='gAbajo', property='rotation', keyframes=kf((0, 0), (20, 0), (48, 0))),
     dict(target='abajo', property='opacity', keyframes=kf((0, 1), (28, 1), (46, 0))),
     dict(target='luz', property='opacity', keyframes=kf((0, 0), (18, 0), (24, 1), (46, 0))),
     dict(target='luz', property='scaleX', keyframes=kf((0, 0.2), (18, 0.2), (40, 1.4))),
     dict(target='luz', property='scaleY', keyframes=kf((0, 0.2), (18, 0.2), (40, 1.4)))]
for k, (cx, cy) in enumerate(trozos):
    a = math.atan2(cy - Y0 - 60, cx - W / 2)
    dx, dy = math.cos(a) * rnd.uniform(110, 170), math.sin(a) * rnd.uniform(90, 150) - 40
    x0, y0 = cx - W / 2, cy - H * 0.92
    T += [dict(target=f't{k}', property='opacity', keyframes=kf((0, 0), (19, 0), (20, 1), (46, 0))),
          dict(target=f'gT{k}', property='x', keyframes=kf((0, x0), (20, x0), (50, x0 + dx))),
          dict(target=f'gT{k}', property='y', keyframes=kf((0, y0), (20, y0), (50, y0 + dy))),
          dict(target=f'gT{k}', property='rotation', keyframes=kf((0, 0), (20, 0), (50, rnd.uniform(-220, 220))))]
reposo = [fijo('grieta', 'opacity', 0), fijo('huevo', 'rotation', 0), fijo('gArriba', 'y', Y0 - H * 0.92), fijo('gArriba', 'x', 0),
          fijo('gArriba', 'rotation', 0), fijo('arriba', 'opacity', 1), fijo('gAbajo', 'y', Y0 - H * 0.92), fijo('gAbajo', 'rotation', 0),
          fijo('abajo', 'opacity', 1), fijo('luz', 'opacity', 0)] + [fijo(f't{k}', 'opacity', 0) for k in range(len(trozos))]
A = [dict(name='entero', fps=FPS, duration=1, loop='oneShot', tracks=reposo),
     dict(name='eclosion', fps=FPS, duration=DUR, loop='oneShot', tracks=T)]
SM = dict(name='Eclosion', inputs=[dict(name='abierto', type='bool', initial=False)],
          layers=[dict(name='huevo', states=[dict(name='entero', animation='entero'), dict(name='eclosion', animation='eclosion')],
                       transitions=[{'from': 'entry', 'to': 'entero'},
                                    dict(**{'from': 'entero', 'to': 'eclosion'}, condition=dict(input='abierto', op='==', value=True)),
                                    dict(**{'from': 'eclosion', 'to': 'entero'}, condition=dict(input='abierto', op='==', value=False))])])
spec = dict(outPath=os.path.join(out, 'eclosion.riv'),
            scene=dict(artboard=dict(name='Eclosion', width=W, height=H), groups=G, shapes=S, images=IM, animations=A, stateMachine=SM))
json.dump(spec, open(os.path.join(out, 'eclosion.json'), 'w'))
print('piezas', 2 + 1 + len(trozos))
