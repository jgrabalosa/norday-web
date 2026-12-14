# Nori de cría para la danza: el cuerpo sin cara del core (malla que gira como una bola),
# el brote aparte y la cara encima: ojos abiertos dibujados, ojos de alegría y boca sacados del arte.
# Entradas: mirarX, mirarY (cabeza, 0-100), ojosX, ojosY (los ojos dentro del visor, 0-100), alegre (bool).
# Uso: python3 escena_cria.py <carpeta de piezas> <salida.json> <salida.riv>
import json, math, sys
import numpy as np
from PIL import Image

P, OUT_JSON, OUT_RIV = sys.argv[1], sys.argv[2], sys.argv[3]
YAW, PITCH, OJOS_X, OJOS_Y = 15.0, 9.0, 13.0, 9.0
info = json.load(open(f'{P}/info.json'))

cuerpo = np.array(Image.open(f'{P}/cuerpo.png'))
H, W = cuerpo.shape[:2]
CX, CY = info['cuerpo']['cx'], info['cuerpo']['cy']          # centro del cuerpo en el espacio de 1024
def a_img(x, y): return (x - CX, y - CY)                    # 1024 -> coordenadas centradas de la imagen

alfa = cuerpo[:, :, 3] > 100
semi = np.zeros(H); centro = np.zeros(H)
for y in range(H):
    xs = np.where(alfa[y])[0]
    if len(xs): semi[y] = (xs.max() - xs.min()) / 2; centro[y] = (xs.max() + xs.min()) / 2 - W / 2
k = np.ones(31) / 31
semi = np.convolve(np.pad(semi, 15, mode='edge'), k, 'valid'); centro = np.convolve(np.pad(centro, 15, mode='edge'), k, 'valid')
def fila(yc):
    i = int(min(H - 1, max(0, round(yc + H / 2)))); return centro[i], max(semi[i], 30.0)

CABEZA_CY = 430 - CY; CABEZA_RY = 195.0                     # la cabeza: de arriba a ~617 (1024)
CUELLO = 617 - CY
def peso_giro(yc):
    y = yc + CY
    if y < 590: return 1.0
    if y < 650: return 1.0 - 0.65 * (y - 590) / 60
    return 0.35 - 0.2 * min(1, (y - 650) / 150)

def gira_x(x, yc, grados):
    cx, r = fila(yc); t = math.radians(grados) * peso_giro(yc)
    u = (x - cx) / r
    if abs(u) >= 1: return x
    a = math.asin(u)
    return cx + r * math.sin(a + t * math.cos(a))

def gira_y(x, yc, grados):
    t = math.radians(grados)
    if yc > CUELLO: return yc
    v = (yc - CABEZA_CY) / CABEZA_RY
    if abs(v) >= 1: return yc
    b = math.asin(v); nuevo = CABEZA_CY + CABEZA_RY * math.sin(b + t * math.cos(b))
    w = 1.0 if yc + CY < 560 else max(0.0, 1 - (yc + CY - 560) / 57)
    return yc + (nuevo - yc) * w

COLS, ROWS = 24, 30
vert = [(r, c, (c / COLS - 0.5) * W, (r / ROWS - 0.5) * H) for r in range(ROWS + 1) for c in range(COLS + 1)]

PIE = (511.0, 790.0)                                        # el pivote del rig, en 1024
def rel(x, y): return (round(x - PIE[0], 2), round(y - PIE[1], 2))
FACE = (517.0, 462.0)                                       # el centro de la cara, en 1024
FX, FY = a_img(*FACE)
def c(n): return (info[n]['cx'], info[n]['cy'])

G = []; IM = []
def g(id, x, y, parent=None, **kw): G.append(dict(id=id, x=x, y=y, **({'parent': parent} if parent else {}), **kw))
def im(id, png, x, y, parent, **kw): IM.append(dict(id=id, pngPath=f'{P}/{png}', x=x, y=y, parent=parent, **kw))
g('rig', 280, 690)
g('respira', 0, 0, 'rig')
im('cuerpo', 'cuerpo.png', *rel(CX, CY), 'respira', mesh=dict(columns=COLS, rows=ROWS))
BROTE_BASE = (515.0, 236.0)
g('broteBase', *rel(*BROTE_BASE), 'respira'); g('broteLook', 0, 0, 'broteBase'); g('broteSway', 0, 0, 'broteLook')
im('brote', 'brote.png', round(c('brote')[0] - BROTE_BASE[0], 2), round(c('brote')[1] - BROTE_BASE[1], 2), 'broteSway')
g('caraX', *rel(*FACE), 'respira'); g('caraY', 0, 0, 'caraX')
def fr(x, y): return (round(x - FACE[0], 2), round(y - FACE[1], 2))
OJO_L = c('verde_0'); OJO_R = c('verde_2')
for lado, (ox, oy), arco in [('L', OJO_L, 'verde_0'), ('R', OJO_R, 'verde_2')]:
    g(f'ojo{lado}G', *fr(ox, oy + 2), 'caraY'); g(f'ojo{lado}M', 0, 0, f'ojo{lado}G'); g(f'ojo{lado}B', 0, 0, f'ojo{lado}M')
    im(f'ojo{lado}', 'ojo.png', 0, 0, f'ojo{lado}B')
    im(f'arco{lado}', f'{arco}.png', 0, -2, f'ojo{lado}B', opacity=0)
g('bocaG', *fr(*c('verde_1')), 'caraY'); im('boca', 'verde_1.png', 0, 0, 'bocaG')
g('mejLG', *fr(*c('rojo_0')), 'caraY'); im('mejL', 'rojo_0.png', 0, 0, 'mejLG')
g('mejRG', *fr(*c('rojo_1')), 'caraY'); im('mejR', 'rojo_1.png', 0, 0, 'mejRG')

PIEZAS = [('ojoLG', OJO_L[0], OJO_L[1] + 2), ('ojoRG', OJO_R[0], OJO_R[1] + 2), ('bocaG', *c('verde_1')),
          ('mejLG', *c('rojo_0')), ('mejRG', *c('rojo_1'))]

def kf(*pares, e='ease-in-out'): return [dict(frame=f, value=v, **({'easing': e} if i else {})) for i, (f, v) in enumerate(pares)]
def tr(t, p, *pares, e='ease-in-out'): return dict(target=t, property=p, keyframes=kf(*pares, e=e))
def fijo(t, p, v): return dict(target=t, property=p, keyframes=[dict(frame=0, value=round(v, 3))])
A = []
A.append(dict(name='respira', fps=60, duration=240, loop='loop', tracks=[
    tr('respira', 'scaleY', (0, 1), (120, 1.015), (240, 1)), tr('respira', 'scaleX', (0, 1), (120, 0.994), (240, 1)),
    tr('broteSway', 'rotation', (0, 2), (75, -3), (135, 0), (195, 3), (240, 2))]))
A.append(dict(name='parpadeo', fps=60, duration=300, loop='loop', tracks=[
    tr(o, 'scaleY', (0, 1), (150, 1), (154, 0.1), (160, 1), (228, 1), (232, 0.1), (238, 1), (300, 1)) for o in ('ojoLB', 'ojoRB')]))

def pose_x(nombre, grados, lado):
    t = [fijo(f'cuerpo#v{r}_{c_}', 'x', gira_x(x, y, grados)) for r, c_, x, y in vert]
    cx_n = gira_x(FX, FY, grados)
    t.append(fijo('caraX', 'x', rel(*FACE)[0] + (cx_n - FX)))
    for obj, px, py in PIEZAS:
        ix, iy = a_img(px, py); ax = gira_x(ix, iy, grados)
        der = (gira_x(ix + 2, iy, grados) - gira_x(ix - 2, iy, grados)) / 4
        t.append(fijo(obj, 'x', (ax - cx_n) + (FX - FX))); t.append(fijo(obj, 'scaleX', der))
    bx, by = a_img(*BROTE_BASE)
    t.append(fijo('broteBase', 'x', rel(*BROTE_BASE)[0] + (gira_x(bx, by + 30, grados) - bx) * 0.8))
    t.append(fijo('broteLook', 'rotation', -5.0 * lado))
    t.append(fijo('rig', 'rotation', 2.5 * lado))
    A.append(dict(name=nombre, fps=60, duration=1, loop='oneShot', tracks=t))

def pose_y(nombre, grados):
    t = [fijo(f'cuerpo#v{r}_{c_}', 'y', gira_y(x, y, grados)) for r, c_, x, y in vert]
    cy_n = gira_y(FX, FY, grados)
    t.append(fijo('caraY', 'y', cy_n - FY))
    der = (gira_y(FX, FY + 2, grados) - gira_y(FX, FY - 2, grados)) / 4
    t.append(fijo('caraY', 'scaleY', der))
    bx, by = a_img(*BROTE_BASE)
    t.append(fijo('broteBase', 'y', rel(*BROTE_BASE)[1] + (gira_y(bx, by + 30, grados) - (by + 30))))
    t.append(fijo('broteLook', 'scaleY', 1 - grados / 120))
    A.append(dict(name=nombre, fps=60, duration=1, loop='oneShot', tracks=t))

# las piezas de la cara, relativas a su sitio de reposo (el x de cada pieza lo pone pose_x)
for obj, px, py in PIEZAS:
    pass
pose_x('mx_izq', -YAW, -1); pose_x('mx_centro', 0, 0); pose_x('mx_der', YAW, 1)
pose_y('my_arriba', -PITCH); pose_y('my_centro', 0); pose_y('my_abajo', PITCH * 0.8)
for nombre, v in [('ox_izq', -OJOS_X), ('ox_centro', 0), ('ox_der', OJOS_X)]:
    A.append(dict(name=nombre, fps=60, duration=1, loop='oneShot', tracks=[fijo('ojoLM', 'x', v), fijo('ojoRM', 'x', v)]))
for nombre, v in [('oy_arriba', -OJOS_Y), ('oy_centro', 0), ('oy_abajo', OJOS_Y)]:
    A.append(dict(name=nombre, fps=60, duration=1, loop='oneShot', tracks=[fijo('ojoLM', 'y', v), fijo('ojoRM', 'y', v)]))
A.append(dict(name='normal', fps=60, duration=1, loop='oneShot', tracks=[
    fijo('ojoL', 'opacity', 1), fijo('ojoR', 'opacity', 1), fijo('arcoL', 'opacity', 0), fijo('arcoR', 'opacity', 0),
    fijo('boca', 'scaleX', 0.82), fijo('boca', 'scaleY', 0.7), fijo('mejL', 'opacity', 0.75), fijo('mejR', 'opacity', 0.75)]))
A.append(dict(name='alegre', fps=60, duration=1, loop='oneShot', tracks=[
    fijo('ojoL', 'opacity', 0), fijo('ojoR', 'opacity', 0), fijo('arcoL', 'opacity', 1), fijo('arcoR', 'opacity', 1),
    fijo('boca', 'scaleX', 1.05), fijo('boca', 'scaleY', 1.05), fijo('mejL', 'opacity', 1), fijo('mejR', 'opacity', 1)]))

def blend(capa, entrada, anims):
    return dict(name=capa, states=[dict(name=capa, blend1d=dict(input=entrada, animations=[dict(animation=a, value=v) for a, v in anims]))],
                transitions=[{'from': 'entry', 'to': capa}])
SM = dict(name='Nori', inputs=[dict(name=n, type='number', initial=50) for n in ('mirarX', 'mirarY', 'ojosX', 'ojosY')] + [dict(name='alegre', type='bool', initial=False)],
  layers=[
   dict(name='respirar', states=[dict(name='respira', animation='respira')], transitions=[{'from': 'entry', 'to': 'respira'}]),
   dict(name='parpadeo', states=[dict(name='parpadeo', animation='parpadeo')], transitions=[{'from': 'entry', 'to': 'parpadeo'}]),
   blend('mirarX', 'mirarX', [('mx_izq', 0), ('mx_centro', 50), ('mx_der', 100)]),
   blend('mirarY', 'mirarY', [('my_arriba', 0), ('my_centro', 50), ('my_abajo', 100)]),
   blend('ojosX', 'ojosX', [('ox_izq', 0), ('ox_centro', 50), ('ox_der', 100)]),
   blend('ojosY', 'ojosY', [('oy_arriba', 0), ('oy_centro', 50), ('oy_abajo', 100)]),
   dict(name='animo', states=[dict(name='normal', animation='normal'), dict(name='alegre', animation='alegre')],
        transitions=[{'from': 'entry', 'to': 'normal'},
                     dict(**{'from': 'normal', 'to': 'alegre'}, condition=dict(input='alegre', op='==', value=True), durationMs=180),
                     dict(**{'from': 'alegre', 'to': 'normal'}, condition=dict(input='alegre', op='==', value=False), durationMs=220)])])
spec = dict(outPath=OUT_RIV, scene=dict(artboard=dict(name='Nori', width=560, height=720), groups=G, images=IM, animations=A, stateMachine=SM))
json.dump(spec, open(OUT_JSON, 'w'))
print('grupos', len(G), 'imagenes', len(IM), 'animaciones', len(A), 'vertices', len(vert))
