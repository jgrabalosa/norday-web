"""Los agujeros de la bajada, en Rive: escenas para riv_create (rive-mcp-server 0.13.1).

Cada agujero va en dos .riv, uno detrás de Nori y otro delante, con la misma máquina
«Agujero» y tres entradas numéricas (0-100): `abierto` (lo controla el scroll), `fallo` y
`destello` (el agujero negro, cuando Nori cruza el horizonte).

  python3 agujeros.py <carpeta>   ->  <carpeta>/{negro,neon}_{atras,delante}.json

Profundidad: un agujero negro. Su disco son anillos de luz que giran dentro de un plano
aplastado (los de dentro, más deprisa), con polvo dorado, el anillo de fotones y la luz del
disco doblada por encima del agujero. La mitad de atrás del disco va en «atrás»; la de
delante, en «delante», para que Nori quede dentro.
Neotokyo+: un fallo de neón que se abre en el suelo, con un túnel que baja sin fin, el borde
cian por detrás, el rosa por delante y barras de fallo que saltan.
"""
import json, math, os, random, sys

FPS = 60
D = 720                      # 12 s: el bucle común (cada anillo da un número entero de vueltas)


def fijo(target, prop, v):
    return dict(target=target, property=prop, keyframes=[dict(frame=0, value=v)])


def pose(nombre, valores):
    return dict(name=nombre, fps=FPS, duration=1, loop='oneShot',
                tracks=[fijo(t, p, v) for (t, p), v in valores.items()])


def blend(capa, entrada, anims):
    return dict(name=capa, states=[dict(name=capa, blend1d=dict(input=entrada, animations=[dict(animation=a, value=v) for a, v in anims]))],
                transitions=[{'from': 'entry', 'to': capa}])


def maquina(capas):
    return dict(name='Agujero', inputs=[dict(name=n, type='number', initial=0) for n in ('abierto', 'fallo', 'destello')],
                layers=capas)


def radial(r, paradas):
    return dict(gradient=dict(type='radial', start=dict(x=0, y=0), end=dict(x=r, y=0),
                              stops=[dict(color=c, position=p) for p, c in paradas]))


def circulo(id_, r, parent, **kw):
    return dict(id=id_, type='ellipse', x=kw.pop('x', 0), y=kw.pop('y', 0), width=2 * r, height=2 * r, parent=parent, **kw)


def mitad(id_, parent, arriba, ancho=2000, alto=1200):
    """Un rectángulo invisible que tapa la mitad de arriba o la de abajo (para recortar)."""
    return dict(id=id_, type='rect', x=0, y=-alto / 2 if arriba else alto / 2, width=ancho, height=alto, parent=parent)


# ======================= Profundidad: el agujero negro =======================
R = 110                      # el radio del agujero, en el tablero de 900 × 900

def negro(parte):
    rnd = random.Random(7)
    atras = parte == 'atras'
    G = [dict(id='todo', x=450, y=450),
         dict(id='inclina', parent='todo', rotation=-8),
         dict(id='disco', parent='inclina', scaleY=0.22, clipBy='corteDisco')]
    S = [mitad('corteDisco', 'inclina', arriba=atras)]
    T = []

    if atras:   # el resplandor grande, detrás de todo
        S.insert(0, circulo('resplandor', 440, 'todo', fill=radial(440, [(0, '#66FFB040'), (0.22, '#40FFA030'), (0.55, '#14FF8A1F'), (1, '#00FF8A1F')])))

    # el disco: una banda que brilla y anillos de luz que giran
    S.append(circulo('banda', 330, 'disco', fill=radial(330, [(0, '#00FFB020'), (0.40, '#00FFB020'), (0.45, '#E6FFF1C9'),
                                                            (0.55, '#B3FFC24D'), (0.75, '#66FF8A1F'), (1, '#00FF6A00')])))
    for i in range(11):
        r = 150 + i * 17
        vueltas = max(2, round(6.5 - i * 0.45))          # los de dentro, más deprisa
        col = '#FFF4D6' if i < 3 else '#FFD36E' if i < 7 else '#FFA53A'
        for k in range(3):
            id_ = f'luz{i}_{k}'
            ini = rnd.random()
            largo = 0.06 + rnd.random() * 0.2
            S.append(circulo(id_, r, 'disco', rotation=rnd.random() * 360, opacity=round(0.45 + rnd.random() * 0.5, 2),
                             stroke=dict(color=col, thickness=round(3.4 - i * 0.18, 2), cap='round',
                                         trim=dict(start=round(ini, 3), end=round(min(1, ini + largo), 3)))))
            T.append(dict(target=id_, property='rotation', keyframes=[dict(frame=0, value=0), dict(frame=D, value=-360 * vueltas, easing='linear')]))
    # el polvo dorado, en tres grupos que giran
    for g, vueltas in enumerate((5, 4, 3)):
        G.append(dict(id=f'polvo{g}', parent='disco'))
        T.append(dict(target=f'polvo{g}', property='rotation', keyframes=[dict(frame=0, value=0), dict(frame=D, value=-360 * vueltas, easing='linear')]))
        for j in range(14):
            a, r = rnd.random() * 6.283, 150 + rnd.random() * 175
            S.append(circulo(f'mota{g}_{j}', 2.2 + rnd.random() * 2.4, f'polvo{g}', x=round(math.cos(a) * r, 1), y=round(math.sin(a) * r, 1),
                             fill=dict(color='#FFFFF1C9' if rnd.random() < 0.5 else '#FFFFD36E')))

    if atras:   # el agujero, el anillo de fotones y la luz doblada
        S.append(circulo('negro', R, 'todo', fill=dict(color='#FF000000')))
        S.append(circulo('fotones', R * 1.3, 'todo', fill=radial(R * 1.3, [(0, '#00FFD36E'), (0.765, '#00FFD36E'), (0.79, '#FFFFF4D6'),
                                                                        (0.815, '#CCFFD36E'), (0.9, '#40FFB020'), (1, '#00FF8A1F')])))
        G.append(dict(id='lenteArriba', parent='todo', clipBy='corteLente'))
        S.append(mitad('corteLente', 'todo', arriba=True))
        S.append(dict(id='lente', type='ellipse', x=0, y=-2, width=360, height=360, scaleY=0.86, parent='lenteArriba',
                      fill=radial(180, [(0, '#00FFD36E'), (0.84, '#00FFD36E'), (0.88, '#99FFE7A3'), (0.92, '#E6FFF4D6'), (0.96, '#59FFB020'), (1, '#00FF8A1F')])))
        G.append(dict(id='lenteAbajo', parent='todo', clipBy='corteLente2', opacity=0.35))
        S.append(mitad('corteLente2', 'todo', arriba=False))
        S.append(dict(id='lente2', type='ellipse', x=0, y=2, width=300, height=300, scaleY=0.86, parent='lenteAbajo',
                      fill=radial(150, [(0, '#00FFD36E'), (0.84, '#00FFD36E'), (0.91, '#CCFFE7A3'), (1, '#00FF8A1F')])))
        T.append(dict(target='lente', property='opacity', keyframes=[dict(frame=0, value=1), dict(frame=D // 4, value=0.75, easing='ease-in-out'),
                                                                   dict(frame=D // 2, value=1, easing='ease-in-out'), dict(frame=3 * D // 4, value=0.8, easing='ease-in-out'),
                                                                   dict(frame=D, value=1, easing='ease-in-out')]))

    # el destello, cuando Nori cruza el horizonte: el anillo de fotones se enciende y sale una onda
    # (el destello va en «atrás»; la onda, en «delante», por encima de todo)
    if atras:
        S.append(circulo('fogonazo', R * 2.2, 'todo', opacity=0, fill=radial(R * 2.2, [(0, '#00FFF4D6'), (0.40, '#00FFF4D6'), (0.47, '#FFFFFFFF'),
                                                                                 (0.55, '#CCFFE7A3'), (0.75, '#4DFFB020'), (1, '#00FF8A1F')])))
        D0 = {('fogonazo', 'opacity'): 0, ('fogonazo', 'scaleX'): 0.8, ('fogonazo', 'scaleY'): 0.8}
        D1 = {('fogonazo', 'opacity'): 1, ('fogonazo', 'scaleX'): 1, ('fogonazo', 'scaleY'): 1}
        D2 = {('fogonazo', 'opacity'): 0, ('fogonazo', 'scaleX'): 1.25, ('fogonazo', 'scaleY'): 1.25}
    else:
        G.append(dict(id='ondas', parent='todo'))
        S.append(circulo('onda', R * 1.1, 'ondas', opacity=0, stroke=dict(color='#FFF4D6', thickness=5)))
        S.append(circulo('ondaSuave', R * 1.1, 'ondas', opacity=0, stroke=dict(color='#80FFB020', thickness=22)))
        S.append(dict(id='ondaPlana', type='ellipse', x=0, y=0, width=R * 2.4, height=R * 2.4 * 0.22, parent='ondas', opacity=0, rotation=-8,
                      stroke=dict(color='#FFFFD36E', thickness=4)))
        D0, D1, D2 = {}, {}, {}
        for id_, e0, e1, e2, op in (('onda', 1, 1.25, 3.7, 0.45), ('ondaSuave', 1, 1.3, 3.4, 0.3), ('ondaPlana', 1, 1.2, 3.6, 0.9)):
            D0.update({(id_, 'opacity'): 0, (id_, 'scaleX'): e0, (id_, 'scaleY'): e0})
            D1.update({(id_, 'opacity'): op, (id_, 'scaleX'): e1, (id_, 'scaleY'): e1})
            D2.update({(id_, 'opacity'): 0, (id_, 'scaleX'): e2, (id_, 'scaleY'): e2})

    A = [dict(name='gira', fps=FPS, duration=D, loop='loop', tracks=T),
         pose('sinDestello', D0), pose('destello', D1), pose('trasDestello', D2),
         pose('cerrado', {('todo', 'scaleX'): 0.001, ('todo', 'scaleY'): 0.001, ('todo', 'rotation'): -90, ('todo', 'opacity'): 0}),
         pose('medio', {('todo', 'scaleX'): 0.55, ('todo', 'scaleY'): 0.55, ('todo', 'rotation'): -28, ('todo', 'opacity'): 1}),
         pose('abierto', {('todo', 'scaleX'): 1, ('todo', 'scaleY'): 1, ('todo', 'rotation'): 0, ('todo', 'opacity'): 1})]
    SM = maquina([dict(name='gira', states=[dict(name='gira', animation='gira')], transitions=[{'from': 'entry', 'to': 'gira'}]),
                  blend('abierto', 'abierto', [('cerrado', 0), ('medio', 35), ('abierto', 100)]),
                  blend('destello', 'destello', [('sinDestello', 0), ('destello', 18), ('trasDestello', 100)])])
    return dict(artboard=dict(name='AgujeroNegro', width=900, height=900), groups=G, shapes=S, animations=A, stateMachine=SM)


# ======================= Neotokyo+: el fallo de neón =======================
RX, RY = 300, 81             # la boca, en el tablero de 900 × 700 (centro en 450, 400)

def neon(parte):
    rnd = random.Random(11)
    atras = parte == 'atras'
    G = [dict(id='todo', x=450, y=400)]
    S, T, F = [], [], []      # F: las pistas del fallo

    def borde(id_, color, grosor, arriba, dx=0, opacidad=1):
        return dict(id=id_, type='ellipse', x=dx, y=0, width=2 * RX + grosor * 0, height=2 * RY, parent='bordes' + ('A' if arriba else 'B'),
                    opacity=opacidad, stroke=dict(color=color, thickness=grosor))

    if atras:
        G.append(dict(id='piso', parent='todo', scaleY=RY / RX))
        S.append(circulo('brillo', 520, 'piso', fill=radial(520, [(0, '#66FF2E88'), (0.5, '#33FF2E88'), (1, '#00FF2E88')])))
        S.append(circulo('boca', RX, 'piso', fill=dict(color='#FF04020A')))
        S.append(circulo('bocaCorte', RX, 'piso'))
        G.append(dict(id='tunel', parent='piso', clipBy='bocaCorte'))
        for i in range(16):               # las líneas que se pierden hacia abajo
            a = i / 16 * 6.283
            S.append(dict(id=f'raya{i}', type='polygon', x=0, y=0, parent='tunel', closed=False, opacity=0.28,
                          points=[dict(x=round(math.cos(a) * RX, 1), y=round(math.sin(a) * RX, 1)), dict(x=0, y=1100)],
                          stroke=dict(color='#00E5FF', thickness=1.6)))
        N = 8                              # los anillos que bajan sin fin
        for i in range(N):
            id_ = f'aro{i}'
            S.append(circulo(id_, RX, 'tunel', stroke=dict(color='#FF2E88' if i % 2 else '#00E5FF', thickness=4)))
            fase = i / N
            def pista(prop, v0, v1, ease='linear'):
                f1 = round((1 - fase) * D / 6)        # cada vuelta dura D/6 = 2 s
                if fase == 0:
                    return dict(target=id_, property=prop, keyframes=[dict(frame=0, value=v0), dict(frame=D // 6, value=v1, easing=ease)])
                kf = [dict(frame=0, value=v0 + (v1 - v0) * fase)]
                if 0 < f1 < D / 6:
                    kf += [dict(frame=f1, value=v1, easing=ease), dict(frame=f1 + 1, value=v0, easing='hold')]
                kf.append(dict(frame=D // 6, value=v0 + (v1 - v0) * fase, easing=ease))
                return dict(target=id_, property=prop, keyframes=kf)
            for prop, v0, v1 in (('scaleX', 1, 0.12), ('scaleY', 1, 0.12), ('y', 0, 760), ('opacity', 0.95, 0)):
                T.append(pista(prop, v0, v1))
        G.append(dict(id='bordesA', parent='todo', clipBy='corteA'))
        S.append(mitad('corteA', 'todo', arriba=True))
        S += [borde('cianGlow2', '#1F00E5FF', 16, True), borde('cianGlow', '#5900E5FF', 8, True), borde('cian', '#00E5FF', 2.6, True),
              borde('cianFallo', '#FF2E88', 2.6, True, dx=9, opacidad=0)]
        F.append(('cianFallo', [0, 0.9, 0, 0.7, 0, 0, 0.8, 0]))
    else:
        G.append(dict(id='bordesB', parent='todo', clipBy='corteB'))
        S.append(mitad('corteB', 'todo', arriba=False))
        S += [borde('rosaGlow2', '#26FF2E88', 18, False), borde('rosaGlow', '#66FF2E88', 9, False), borde('rosa', '#FF2E88', 3.6, False),
              borde('rosaFallo', '#00E5FF', 3, False, dx=-10, opacidad=0)]
        F.append(('rosaFallo', [0, 0.9, 0, 0, 0.8, 0, 0.6, 0]))
        # chispas a lo largo del borde de delante
        for i in range(9):
            a = 0.25 + i / 8 * (math.pi - 0.5)
            id_ = f'chispa{i}'
            S.append(dict(id=id_, type='rect', x=round(math.cos(a) * RX, 1), y=round(math.sin(a) * RY, 1), width=6, height=6, parent='todo',
                          fill=dict(color='#FFFFE347' if i % 3 == 0 else '#FFFF2E88')))
            p0 = rnd.randint(0, 50)
            T.append(dict(target=id_, property='opacity', keyframes=[dict(frame=0, value=0.2), dict(frame=p0 + 10, value=1, easing='ease-out'),
                                                                   dict(frame=p0 + 40, value=0.15, easing='ease-in'), dict(frame=D // 6, value=0.2, easing='linear')]))
        # las barras del fallo
        G.append(dict(id='barras', parent='todo'))
        for i in range(12):
            id_ = f'barra{i}'
            S.append(dict(id=id_, type='rect', x=round(rnd.uniform(-380, 380)), y=round(rnd.uniform(-320, 120)), width=round(rnd.uniform(70, 320)),
                          height=round(rnd.uniform(2, 9)), parent='barras', opacity=0, fill=dict(color='#FF2E88' if i % 2 else '#00E5FF')))
            F.append((id_, [rnd.choice((0, 0, 0.8, 0.5, 0.9)) for _ in range(8)]))
            T_x = [round(rnd.uniform(-380, 380)) for _ in range(8)]
            F.append((id_ + '#x', T_x))

    # el fallo: 8 saltos en 0,5 s, sin transición entre uno y otro
    fallo = []
    for objetivo, valores in F:
        prop = 'x' if objetivo.endswith('#x') else 'opacity'
        target = objetivo.split('#')[0]
        kf = [dict(frame=round(j * 30 / 8), value=v, easing='hold') for j, v in enumerate(valores)]
        kf[0].pop('easing')
        kf.append(dict(frame=30, value=valores[0], easing='hold'))
        fallo.append(dict(target=target, property=prop, keyframes=kf))
    quieto = [fijo(o.split('#')[0], 'opacity', 0) for o, _ in F if not o.endswith('#x')]

    A = [dict(name='gira', fps=FPS, duration=D // 6, loop='loop', tracks=T),
         dict(name='conFallo', fps=FPS, duration=30, loop='loop', tracks=fallo),
         dict(name='sinFallo', fps=FPS, duration=1, loop='oneShot', tracks=quieto),
         pose('cerrado', {('todo', 'scaleX'): 0.02, ('todo', 'scaleY'): 0.02, ('todo', 'opacity'): 0}),
         pose('raja', {('todo', 'scaleX'): 1.18, ('todo', 'scaleY'): 0.14, ('todo', 'opacity'): 1}),
         pose('abierto', {('todo', 'scaleX'): 1, ('todo', 'scaleY'): 1, ('todo', 'opacity'): 1})]
    capas = [dict(name='gira', states=[dict(name='gira', animation='gira')], transitions=[{'from': 'entry', 'to': 'gira'}]),
             blend('abierto', 'abierto', [('cerrado', 0), ('raja', 30), ('abierto', 100)])]
    if quieto:
        capas.append(blend('fallo', 'fallo', [('sinFallo', 0), ('conFallo', 100)]))
    return dict(artboard=dict(name='Neon', width=900, height=700), groups=G, shapes=S, animations=A, stateMachine=maquina(capas))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for nombre, f in (('negro', negro), ('neon', neon)):
        for parte in ('atras', 'delante'):
            json.dump(dict(outPath=os.path.join(out, f'{nombre}_{parte}.riv'), scene=f(parte)), open(os.path.join(out, f'{nombre}_{parte}.json'), 'w'))
            print(nombre, parte)
