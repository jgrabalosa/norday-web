/* Nori de cría, sin Rive: el mismo muñeco y los mismos movimientos que la escena de Rive (tools/titere/nori-cria-riv.js),
   pintado directamente en un lienzo WebGL.

   Por qué: el motor ligero de Rive no sabe pintar mallas en su lienzo. El cuerpo (la malla que gira como una bola)
   lo pinta aparte, en otro lienzo WebGL, y lo copia al suyo en cada fotograma; y cada fotograma pasa por el .wasm.
   Aquí todo va a la vez y a la primera, y la malla la mueve la tarjeta gráfica. La portada, además, no tiene que
   esperar a que lleguen Rive y su .wasm para enseñar a Nori.

   Las piezas (img/nori-piezas) y las medidas salen de la escena con tools/titere/piezas.py, y
   tools/titere/compara.mjs comprueba que las dos versiones se ven igual.

   window.NoriTitere(lienzo, { alCargar, alFallar }) → { entradas, pinta(ahora), pausa(), fin() }
   entradas: mirarX, mirarY, ojosX, ojosY (0-100) y alegre, con .value, como las de Rive. */
(() => {
  'use strict';
  const ANCHO = 560, ALTO = 720, CUERPO = [437, 563], COLS = 24, FILAS = 30;
  const RAD = Math.PI / 180, CY = 508.5;                                    // el centro del cuerpo, en el dibujo de 1024
  // el perfil del cuerpo, fila a fila de la malla: el centro y el medio ancho
  const PERFIL = [[0.85, 30], [2.45, 64.73], [2.56, 102.13], [2.47, 123.45], [2.42, 140.37], [2.42, 153.79], [2.29, 164.73], [2.11, 173.35], [1.97, 181.05], [1.79, 187.71],
    [1.44, 196.1], [1.1, 203.21], [0.95, 207.55], [0.87, 209.79], [0.76, 210], [0.65, 207.6], [0.63, 201.32], [0.61, 192.31], [0.85, 184.26], [0.9, 189.27], [0.55, 198.85],
    [0.13, 206.6], [-0.16, 211.66], [-0.37, 212.65], [-0.35, 195.4], [-0.21, 161.39], [-0.1, 149.4], [-0.03, 143.11], [0.16, 137.76], [0.24, 118.97], [0.06, 41.47]];
  const HOJA = [256, 254], SITIO = { brote: [2, 2, 182, 110], ojo: [186, 2, 64, 80], arcoL: [2, 114, 79, 70], arcoR: [83, 114, 80, 71], boca: [2, 187, 93, 65], mejL: [97, 187, 53, 40], mejR: [152, 187, 52, 41] };
  // cada pieza de la cara: su sitio en x mirando a la izquierda, al centro y a la derecha; su y; y lo que se estrecha
  const CARA = {
    ojoL: { x: [-67.247, -76.5, -81.121], y: -14, sx: [0.8, 1, 1.157] }, ojoR: { x: [86.009, 79, 67.542], y: -14.5, sx: [1.19, 1, 0.775] },
    boca: { x: [-0.339, -0.5, -0.641], y: 42.5, sx: [0.977, 1, 0.955] },
    mejL: { x: [-94.234, -110.5, -121.062], y: 30, sx: [0.732, 1, 1.251] }, mejR: { x: [127.129, 113, 93.683], y: 31.5, sx: [1.287, 1, 0.709] }
  };

  /* ---------- La malla: cómo gira la cabeza (en falso 3D) ---------- */
  function giraX(x, yc, fila, grados) {
    const y = yc + CY, peso = y < 590 ? 1 : y < 650 ? 1 - 0.65 * (y - 590) / 60 : 0.35 - 0.2 * Math.min(1, (y - 650) / 150);
    const [cx, r] = PERFIL[fila], u = (x - cx) / r;
    if (Math.abs(u) >= 1) return x;
    const a = Math.asin(u);
    return cx + r * Math.sin(a + grados * RAD * peso * Math.cos(a));
  }
  function giraY(yc, grados) {
    if (yc > 617 - CY) return yc;
    const v = (yc - (430 - CY)) / 195;
    if (Math.abs(v) >= 1) return yc;
    const b = Math.asin(v), nuevo = 430 - CY + 195 * Math.sin(b + grados * RAD * Math.cos(b));
    return yc + (nuevo - yc) * (yc + CY < 560 ? 1 : Math.max(0, 1 - (yc + CY - 560) / 57));
  }
  // Un vértice lleva su x mirando a los tres lados, su y mirando arriba, al centro y abajo, y su sitio en la imagen
  function geometria() {
    const v = [], ind = [], pieza = {};
    for (let f = 0; f <= FILAS; f++) for (let c = 0; c <= COLS; c++) {
      const x = (c / COLS - 0.5) * CUERPO[0], y = (f / FILAS - 0.5) * CUERPO[1];
      v.push(giraX(x, y, f, -15), x, giraX(x, y, f, 15), giraY(y, -9), y, giraY(y, 7.2), c / COLS, f / FILAS);
      if (f < FILAS && c < COLS) { const i = f * (COLS + 1) + c; ind.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1); }
    }
    pieza.cuerpo = [0, ind.length];
    for (const k in SITIO) {
      const [a, b, w, h] = SITIO[k], i = v.length / 8, desde = ind.length;
      for (const [s, t] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = (s - 0.5) * w, y = (t - 0.5) * h; v.push(x, x, x, y, y, y, (a + s * w) / HOJA[0], (b + t * h) / HOJA[1]); }
      ind.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); pieza[k] = [desde * 2, 6];
    }
    return { v: new Float32Array(v), ind: new Uint16Array(ind), pieza };
  }

  /* ---------- Los movimientos que van solos: respirar y parpadear (fotogramas a 60 por segundo) ---------- */
  // «entrar y salir suave», la curva (0,42, 0, 0,58, 1)
  function suave(x) {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const e = 3 * t * (1 - t) * (1 - t) * 0.42 + 3 * t * t * (1 - t) * 0.58 + t * t * t - x;
      const d = 3 * (1 - t) * (1 - t) * 0.42 + 6 * (1 - t) * t * 0.16 + 3 * t * t * 0.42;
      if (Math.abs(e) < 1e-5 || !d) break;
      t -= e / d;
    }
    return t * t * (3 - 2 * t);
  }
  function pista(claves, f) {
    for (let i = 1; i < claves.length; i++) if (f <= claves[i][0]) { const [a, va] = claves[i - 1], [b, vb] = claves[i]; return va === vb ? va : va + (vb - va) * suave((f - a) / (b - a)); }
    return claves[claves.length - 1][1];
  }
  const RESPIRA_Y = [[0, 1], [120, 1.015], [240, 1]], RESPIRA_X = [[0, 1], [120, 0.994], [240, 1]], BROTE = [[0, 2], [75, -3], [135, 0], [195, 3], [240, 2]];
  const PARPADEO = [[0, 1], [150, 1], [154, 0.1], [160, 1], [228, 1], [232, 0.1], [238, 1], [300, 1]];

  // las cuentas de sitio: mover, girar y estirar, una detrás de otra
  const pon = (m, x, y, giro, sx, sy) => {
    const c = Math.cos(giro), s = Math.sin(giro), a = c * sx, b = s * sx, d = -s * sy, e = c * sy;
    return [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * d + m[2] * e, m[1] * d + m[3] * e, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  };
  const entre = (w, v) => w[0] * v[0] + w[1] * v[1] + w[2] * v[2];

  const VERT = 'attribute vec3 x,y;attribute vec2 uv;uniform vec3 wx,wy;uniform vec4 m;uniform vec2 t;varying vec2 p;void main(){p=uv;vec2 q=vec2(dot(x,wx),dot(y,wy));gl_Position=vec4(m.xy*q.x+m.zw*q.y+t,0.,1.);}';
  const FRAG = 'precision mediump float;varying highp vec2 p;uniform sampler2D s;uniform float o;void main(){gl_FragColor=texture2D(s,p)*o;}';

  // las dos imágenes se piden y se descomprimen una vez, fuera del hilo principal, para todos los Nori de la página
  let imagenes = null;
  const pide = () => imagenes || (imagenes = Promise.all(['img/nori-piezas/cuerpo.webp', 'img/nori-piezas/piezas.webp'].map(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    return window.createImageBitmap ? createImageBitmap(i, { premultiplyAlpha: 'premultiply' }).catch(() => i) : i;
  })));

  window.NoriTitere = function NoriTitere(lienzo, { alCargar, alFallar } = {}) {
    const n = (value) => ({ value });
    const entradas = { mirarX: n(50), mirarY: n(50), ojosX: n(50), ojosY: n(50), alegre: n(false) };
    let gl = null, u = null, texturas = null, geo = null, antes = 0, tResp = 0, tParp = 0, alegre = 0, animo = false, vivo = true;
    // Cuánto hay de cada postura (izquierda o arriba, centro, derecha o abajo) en cada mirada
    const w = { mirarX: [0, 1, 0], mirarY: [0, 1, 0], ojosX: [0, 1, 0], ojosY: [0, 1, 0] };

    function prepara(ims) {
      geo = geometria();
      const prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([tipo, txt]) => { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); gl.attachShader(prog, s); });
      ['x', 'y', 'uv'].forEach((k, i) => gl.bindAttribLocation(prog, i, k));
      gl.linkProgram(prog); gl.useProgram(prog);
      u = {}; ['wx', 'wy', 'm', 't', 'o'].forEach((k) => { u[k] = gl.getUniformLocation(prog, k); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, geo.v, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.ind, gl.STATIC_DRAW);
      [[3, 0], [3, 12], [2, 24]].forEach(([num, d], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, num, gl.FLOAT, false, 32, d); });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const v2 = 'drawArraysInstanced' in gl;
      texturas = ims.map((im, i) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (v2 && !i) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, v2 && !i ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        return t;
      });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    }

    // La mezcla de Rive: en cada fotograma se acerca a las dos posturas vecinas (por eso la mirada llega suave)
    function mira(k) {
      const v = Math.max(0, Math.min(100, entradas[k].value)) / 50, i = Math.min(1, Math.floor(v)), f = v - i, p = w[k];
      for (const [j, a] of [[i, 1 - f], [i + 1, f]]) for (let q = 0; q < 3; q++) p[q] += ((q === j ? 1 : 0) - p[q]) * a;
      return p;
    }

    function pinta(ahora) {
      if (!vivo || !texturas || gl.isContextLost()) return;
      const dt = antes ? Math.min(0.1, Math.max(0, (ahora - antes) / 1000)) : 0; antes = ahora;
      tResp = (tResp + dt) % 4; tParp = (tParp + dt) % 5;
      const quiere = !!entradas.alegre.value, pasa = quiere === animo ? dt : 0; animo = quiere;    // el cambio de ánimo empieza al fotograma siguiente
      alegre = quiere ? Math.min(1, alegre + pasa / 0.18) : Math.max(0, alegre - pasa / 0.22);
      const X = mira('mirarX'), Y = mira('mirarY'), ox = entre(mira('ojosX'), [-13, 0, 13]), oy = entre(mira('ojosY'), [-9, 0, 9]);
      const fr = tResp * 60, cierra = pista(PARPADEO, tParp * 60);

      const W = lienzo.width, H = lienzo.height, e = Math.min(W / ANCHO, H / ALTO);   // entero y apoyado abajo
      const base = [e * 2 / W, 0, 0, -e * 2 / H, -ANCHO * e / W, 2 * ALTO * e / H - 1];
      const cuerpo = pon(pon(base, 280, 690, entre(X, [-2.5, 0, 2.5]) * RAD, 1, 1), 0, 0, 0, pista(RESPIRA_X, fr), pista(RESPIRA_Y, fr));
      const cara = pon(cuerpo, entre(X, [-48.217, 6, 59.899]), -328 + entre(Y, [-30.07, 0, 23.538]), 0, 1, entre(Y, [1.04, 1, 0.952]));

      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      const dibuja = (k, m, o = 1) => {
        if (o <= 0.002) return;
        gl.uniform4f(u.m, m[0], m[1], m[2], m[3]); gl.uniform2f(u.t, m[4], m[5]); gl.uniform1f(u.o, o);
        gl.drawElements(gl.TRIANGLES, geo.pieza[k][1], gl.UNSIGNED_SHORT, geo.pieza[k][0]);
      };
      gl.uniform3fv(u.wx, X); gl.uniform3fv(u.wy, Y);
      gl.bindTexture(gl.TEXTURE_2D, texturas[0]); dibuja('cuerpo', pon(cuerpo, 0.5, -281.5, 0, 1, 1));
      gl.uniform3f(u.wx, 0, 1, 0); gl.uniform3f(u.wy, 0, 1, 0);
      gl.bindTexture(gl.TEXTURE_2D, texturas[1]);
      const brote = pon(cuerpo, entre(X, [-17.457, 4, 25.406]), -554 + entre(Y, [-8.362, 0, 7.545]), entre(X, [5, 0, -5]) * RAD, 1, entre(Y, [1.075, 1, 0.94]));
      dibuja('brote', pon(pon(brote, 0, 0, pista(BROTE, fr) * RAD, 1, 1), 0, -52, 0, 1, 1));
      for (const l of ['L', 'R']) {
        const c = CARA['ojo' + l], ojo = pon(pon(cara, entre(X, c.x), c.y, 0, entre(X, c.sx), 1), ox, oy, 0, 1, cierra);
        dibuja('ojo', ojo, 1 - alegre); dibuja('arco' + l, pon(ojo, 0, -2, 0, 1, 1), alegre);
      }
      dibuja('boca', pon(cara, entre(X, CARA.boca.x), CARA.boca.y, 0, entre(X, CARA.boca.sx) * (0.82 + 0.23 * alegre), 0.7 + 0.35 * alegre));
      for (const k of ['mejL', 'mejR']) dibuja(k, pon(cara, entre(X, CARA[k].x), CARA[k].y, 0, entre(X, CARA[k].sx), 1), 0.75 + 0.25 * alegre);
    }

    // si el móvil retira el contexto (memoria), al volver se monta otra vez
    lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); texturas = null; });
    lienzo.addEventListener('webglcontextrestored', () => pide().then((ims) => { if (vivo) prepara(ims); }));
    pide().then((ims) => {
      if (!vivo) return;
      const op = { alpha: true, antialias: false, depth: false, stencil: false };
      gl = lienzo.getContext('webgl2', op) || lienzo.getContext('webgl', op);
      if (!gl) throw new Error('sin WebGL');
      prepara(ims); if (alCargar) alCargar();
    }).catch(() => { if (alFallar) alFallar(); });
    return { entradas, pinta, pausa() { antes = 0; }, fin() { vivo = false; } };
  };
})();
