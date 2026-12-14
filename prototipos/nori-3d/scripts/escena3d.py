# Nori 3D para la web: la misma escena que scripts-rive/escena.py (mira, respira, parpadea, se duerme)
# pero el cuerpo es una malla que gira como una esfera (falso 3D, la idea de bot-avatar), y la cara
# se mueve y se encoge siguiendo esa misma esfera. Escena para riv_create (rive-mcp-server 0.13.1).
# Uso: python3 escena3d.py <carpeta de piezas> <salida.json> <salida.riv> [yaw] [pitch]
import json, math, sys
import numpy as np
from PIL import Image

P, OUT_JSON, OUT_RIV = sys.argv[1], sys.argv[2], sys.argv[3]
YAW = float(sys.argv[4]) if len(sys.argv) > 4 else 15.0     # grados, mirarX = 0 / 100
PITCH = float(sys.argv[5]) if len(sys.argv) > 5 else 9.0    # grados, mirarY = 0 / 100

# --- la silueta del cuerpo, fila a fila (coordenadas de la imagen centradas, como los vértices) ---
cuerpo = np.array(Image.open(f'{P}/p00.png'))
H, W = cuerpo.shape[:2]                         # 626 x 512
alfa = cuerpo[:, :, 3] > 100
semi = np.zeros(H); centro = np.zeros(H)
for y in range(H):
    xs = np.where(alfa[y])[0]
    if len(xs): semi[y] = (xs.max() - xs.min()) / 2; centro[y] = (xs.max() + xs.min()) / 2 - W / 2
# suaviza para que la malla no copie cada escalón de la silueta
k = np.ones(31) / 31
semi = np.convolve(np.pad(semi, 15, mode='edge'), k, 'valid'); centro = np.convolve(np.pad(centro, 15, mode='edge'), k, 'valid')
def fila(yc):                                   # yc: y centrada -> (centro x, semiancho)
    i = int(min(H - 1, max(0, round(yc + H / 2)))); return centro[i], max(semi[i], 30.0)

CASCO_CY, CASCO_RY = -153.0, 162.0              # el casco: filas ~10..310 de la imagen
CUELLO = 300 - H / 2                            # donde acaba el casco
def peso_giro(yc):                              # cuánto gira cada altura: el casco entero, el cuerpo poco
    yi = yc + H / 2
    if yi < 285: return 1.0
    if yi < 345: return 1.0 - 0.7 * (yi - 285) / 60
    return 0.3 - 0.2 * min(1, (yi - 345) / 275)

def gira_x(x, yc, grados):
    """Giro de esfera con la silueta fija: el centro se desplaza r·sin(θ) y los bordes no se mueven."""
    cx, r = fila(yc); t = math.radians(grados) * peso_giro(yc)
    u = (x - cx) / r
    if abs(u) >= 1: return x                    # fuera de la silueta: no se mueve (el borde tampoco)
    a = math.asin(u)
    return cx + r * math.sin(a + t * math.cos(a))

def gira_y(x, yc, grados):
    """Cabeceo, solo en el casco y apagándose hacia el cuello."""
    t = math.radians(grados)
    if yc > CUELLO: return yc
    v = (yc - CASCO_CY) / CASCO_RY
    if abs(v) >= 1: return yc
    b = math.asin(v)
    nuevo = CASCO_CY + CASCO_RY * math.sin(b + t * math.cos(b))
    yi = yc + H / 2; w = 1.0 if yi < 240 else max(0.0, 1 - (yi - 240) / 60)
    return yc + (nuevo - yc) * w

COLS, ROWS = 16, 20
vert = [(r, c, (c / COLS - 0.5) * W, (r / ROWS - 0.5) * H) for r in range(ROWS + 1) for c in range(COLS + 1)]

# --- posiciones de la escena actual (sacadas del .riv publicado con riv_dump) ---
CUERPO_EN = (0, -311)                           # la imagen del cuerpo dentro de 'respira'
CARA = (2, -443)                                # caraX dentro de 'respira'
def a_imagen(px, py): return (px - CUERPO_EN[0], py - CUERPO_EN[1])
FX, FY = a_imagen(*CARA)                        # el centro de la cara, en coordenadas de la imagen

G = []; IM = []
def g(id, x, y, parent=None, **kw): G.append(dict(id=id, x=x, y=y, **({'parent': parent} if parent else {}), **kw))
def im(id, png, x, y, parent, **kw): IM.append(dict(id=id, pngPath=f'{P}/{png}', x=x, y=y, parent=parent, **kw))
g('rig', 330, 834)
g('respira', 0, 0, 'rig')
im('cuerpo', 'p00.png', *CUERPO_EN, 'respira', mesh=dict(columns=COLS, rows=ROWS))
g('broteBase', -2, -620, 'respira'); g('broteLook', 0, 0, 'broteBase'); g('broteSway', 0, 0, 'broteLook')
im('brote', 'p01.png', 0.5, -91.5, 'broteSway')
g('caraX', *CARA, 'respira'); g('caraY', 0, 0, 'caraX')
g('despierta', 0, 0, 'caraY')
g('ojoLG', -75, -9, 'despierta'); g('ojoRG', 79, -9, 'despierta')
im('ojoL', 'p02.png', 0, 0, 'ojoLG'); im('ojoR', 'p03.png', 0, 0, 'ojoRG')
im('boca', 'p04.png', 2, 47.5, 'despierta')
g('mejX', 0, 0, 'caraX'); g('mejY', 0, 0, 'mejX')
im('mejL', 'p05.png', -110, 37, 'mejY'); im('mejR', 'p06.png', 115, 36, 'mejY')
g('dormida', 0, 0, 'caraY', opacity=0)
im('zzL', 'p07.png', -71, 7.5, 'dormida'); im('zzR', 'p08.png', 72.5, 8, 'dormida'); im('zzB', 'p09.png', 2, 48, 'dormida')
g('zzzG', 239.5, -576, 'rig', opacity=0); im('zzz', 'p10.png', 0, 0, 'zzzG')

# piezas de la cara que se recolocan sobre la esfera: (objetivo, x, y relativos al centro de la cara, se escala)
PIEZAS = [('ojoLG', -75, -9, True), ('ojoRG', 79, -9, True), ('boca', 2, 47.5, True),
          ('mejL', -110, 37, True), ('mejR', 115, 36, True),
          ('zzL', -71, 7.5, True), ('zzR', 72.5, 8, True), ('zzB', 2, 48, True)]
MIRADA = 9.0                                    # los ojos se adelantan un poco a la cabeza (px por lado)

def kf(*pares, e='ease-in-out'): return [dict(frame=f, value=v, **({'easing': e} if i else {})) for i, (f, v) in enumerate(pares)]
def tr(t, p, *pares, e='ease-in-out'): return dict(target=t, property=p, keyframes=kf(*pares, e=e))
def fijo(t, p, v): return dict(target=t, property=p, keyframes=[dict(frame=0, value=round(v, 3))])

A = []
A.append(dict(name='respira', fps=60, duration=240, loop='loop', tracks=[
    tr('respira', 'scaleY', (0, 1), (120, 1.012), (240, 1)), tr('respira', 'scaleX', (0, 1), (120, 0.995), (240, 1)),
    tr('broteSway', 'rotation', (0, 1.5), (75, -2.5), (135, 0), (195, 2.5), (240, 1.5))]))
A.append(dict(name='parpadeo', fps=60, duration=330, loop='loop', tracks=[
    tr(o, 'scaleY', (0, 1), (170, 1), (174, 0.08), (181, 1), (330, 1)) for o in ('ojoLG', 'ojoRG')]))

def pose_x(nombre, grados, lado):
    t = []
    for r, c, x, y in vert:
        nx = gira_x(x, y, grados)
        t.append(fijo(f'cuerpo#v{r}_{c}', 'x', nx))
    cx_n = gira_x(FX, FY, grados)
    t.append(fijo('caraX', 'x', CARA[0] + (cx_n - FX)))
    for obj, px, py, escala in PIEZAS:
        ax = gira_x(FX + px, FY + py, grados)
        d = 2.0; der = (gira_x(FX + px + d, FY + py, grados) - gira_x(FX + px - d, FY + py, grados)) / (2 * d)
        extra = MIRADA * lado if obj.startswith(('ojo', 'zz')) else 0
        t.append(fijo(obj, 'x', (ax - cx_n) + extra))
        if escala: t.append(fijo(obj, 'scaleX', der))
    tb = gira_x(-2 + 0.0, -620 - CUERPO_EN[1] + 22, grados)          # la base del brote, sobre el casco
    t.append(fijo('broteBase', 'x', -2 + (tb - (-2)) * 1.0))
    t.append(fijo('broteLook', 'rotation', -4.0 * lado))
    t.append(fijo('rig', 'rotation', 2.0 * lado))
    A.append(dict(name=nombre, fps=60, duration=1, loop='oneShot', tracks=t))

def pose_y(nombre, grados):
    t = []
    for r, c, x, y in vert:
        t.append(fijo(f'cuerpo#v{r}_{c}', 'y', gira_y(x, y, grados)))
    cy_n = gira_y(FX, FY, grados)
    t.append(fijo('caraY', 'y', cy_n - FY))
    d = 2.0; der = (gira_y(FX, FY + d, grados) - gira_y(FX, FY - d, grados)) / (2 * d)
    t.append(fijo('caraY', 'scaleY', der))
    t.append(fijo('broteBase', 'y', -620 + (gira_y(-2, -620 - CUERPO_EN[1] + 22, grados) - (-620 - CUERPO_EN[1] + 22))))
    A.append(dict(name=nombre, fps=60, duration=1, loop='oneShot', tracks=t))

pose_x('mx_izq', -YAW, -1); pose_x('mx_centro', 0, 0); pose_x('mx_der', YAW, 1)
pose_y('my_arriba', -PITCH); pose_y('my_centro', 0); pose_y('my_abajo', PITCH * 0.75)

ZY = -576
A.append(dict(name='despierta', fps=60, duration=1, loop='oneShot', tracks=[
    fijo('despierta', 'opacity', 1), fijo('dormida', 'opacity', 0), fijo('zzzG', 'opacity', 0)]))
A.append(dict(name='dormida', fps=60, duration=180, loop='loop', tracks=[
    tr('despierta', 'opacity', (0, 0), (180, 0), e='linear'), tr('dormida', 'opacity', (0, 1), (180, 1), e='linear'),
    tr('zzzG', 'opacity', (0, 0.85), (90, 1), (180, 0.85)), tr('zzzG', 'y', (0, ZY), (90, ZY - 10), (180, ZY))]))

SM = dict(name='Nori', inputs=[dict(name='mirarX', type='number', initial=50), dict(name='mirarY', type='number', initial=50),
                               dict(name='dormido', type='bool', initial=False)],
  layers=[
   dict(name='respirar', states=[dict(name='respira', animation='respira')], transitions=[{'from': 'entry', 'to': 'respira'}]),
   dict(name='parpadeo', states=[dict(name='parpadeo', animation='parpadeo')], transitions=[{'from': 'entry', 'to': 'parpadeo'}]),
   dict(name='mirarX', states=[dict(name='mx', blend1d=dict(input='mirarX', animations=[dict(animation='mx_izq', value=0), dict(animation='mx_centro', value=50), dict(animation='mx_der', value=100)]))], transitions=[{'from': 'entry', 'to': 'mx'}]),
   dict(name='mirarY', states=[dict(name='my', blend1d=dict(input='mirarY', animations=[dict(animation='my_arriba', value=0), dict(animation='my_centro', value=50), dict(animation='my_abajo', value=100)]))], transitions=[{'from': 'entry', 'to': 'my'}]),
   dict(name='dormir', states=[dict(name='despierta', animation='despierta'), dict(name='dormida', animation='dormida')],
        transitions=[{'from': 'entry', 'to': 'despierta'},
                     dict(**{'from': 'despierta', 'to': 'dormida'}, condition=dict(input='dormido', op='==', value=True), durationMs=450),
                     dict(**{'from': 'dormida', 'to': 'despierta'}, condition=dict(input='dormido', op='==', value=False), durationMs=250)])])
spec = dict(outPath=OUT_RIV, scene=dict(artboard=dict(name='Nori', width=660, height=880), groups=G, images=IM, animations=A, stateMachine=SM))
json.dump(spec, open(OUT_JSON, 'w'))
print('grupos', len(G), 'imagenes', len(IM), 'animaciones', len(A), 'vertices', len(vert))
