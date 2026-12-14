/* La danza de la portada: Nori de cría en el centro, las apps girando a su alrededor
   y toda la escena siguiendo al ratón, al dedo o al giroscopio.
   Las apps salen de APPS: añadir una es añadir una línea. */
(() => {
  'use strict';

  const APPS = [
    { id: 'habits', nombre: 'Norday Habits', estado: 'En Google Play', frase: 'Marca lo que has hecho hoy y ya está. Constancia, no perfección.', icono: 'img/icono_habits.webp', pagina: 'habits.html' },
    { id: 'focus', nombre: 'Norday Focus', estado: 'En camino', frase: 'Para concentrarte sin pelearte con el móvil. Todavía está en el huevo.', icono: 'img/icono_focus.webp', pagina: 'focus.html' },
    { id: 'ideas', nombre: 'Norday Ideas', estado: 'Más adelante', frase: 'Las ideas de los libros, de una en una y fáciles de llevar a tu día.', icono: 'img/icono_ideas.webp', pagina: 'ideas.html' }
  ];

  const $ = (id) => document.getElementById(id);
  const escena = $('escena'), escenario = $('escenario'), fondo = $('fondo');
  const esfera = $('esfera'), halo = $('halo'), palabra = $('palabra'), sombra = $('sombra');
  const anilloAtras = $('anilloAtras'), anilloDelante = $('anilloDelante');
  const noriCaja = $('nori'), lienzo = $('lienzo'), navApps = $('apps'), ficha = $('ficha');
  const notaNori = $('notaNori'), notaApps = $('notaApps'), cursor = $('cursor');
  const fondoLienzo = $('fondoLienzo'), fondoCtx = fondoLienzo.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactil = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
  const mezcla = (a, b, t) => a + (b - a) * t;
  const salida = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const conRebote = (t) => { t = clamp(t, 0, 1); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  let semilla = 11;
  const azar = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;

  /* ---------- El estilo: las identidades de la app ---------- */
  const botonesEstilo = [...document.querySelectorAll('.estilos button')];
  let estilo = 'norday', estiloDesde = performance.now();
  function ponEstilo(nombre) {
    document.documentElement.dataset.estilo = nombre;
    estilo = nombre; estiloDesde = performance.now();
    if (quieto) setTimeout(() => paso(performance.now()), 0);
    if (document.fonts) document.fonts.ready.then(() => mide());
    setTimeout(() => mide(), 0);
    botonesEstilo.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.estilo === nombre)));
    try { localStorage.setItem('norday-estilo', nombre); } catch (e) { /* sin almacenamiento */ }
  }
  botonesEstilo.forEach((b) => b.addEventListener('click', () => ponEstilo(b.dataset.estilo)));
  try { const guardado = localStorage.getItem('norday-estilo'); if (guardado && botonesEstilo.some((b) => b.dataset.estilo === guardado)) ponEstilo(guardado); } catch (e) { /* nada */ }

  /* ---------- Las apps: un enlace de verdad por app ---------- */
  const planetas = APPS.map((app) => {
    const a = document.createElement('a');
    a.className = 'planeta';
    a.href = app.pagina;
    a.setAttribute('aria-label', `${app.nombre}: ${app.estado}`);
    const bola = document.createElement('span'); bola.className = 'bola';
    bola.style.viewTransitionName = `app-${app.id}`;
    const img = document.createElement('img'); img.src = app.icono; img.alt = ''; img.decoding = 'async';
    bola.appendChild(img);
    const nombre = document.createElement('span'); nombre.className = 'nombre'; nombre.textContent = app.nombre;
    a.append(bola, nombre);
    navApps.appendChild(a);
    const p = { app, el: a, x: 0, y: 0, prof: 0, intro: quieto ? 1 : 0 };
    a.addEventListener('pointerenter', () => activa(p));
    a.addEventListener('pointerleave', () => activa(null));
    a.addEventListener('focus', () => activa(p));
    a.addEventListener('blur', () => activa(null));
    a.addEventListener('click', () => escena.classList.add('tocada'));
    return p;
  });

  /* ---------- El fondo: nubes (de día), estrellas (de noche) y esporas ---------- */
  const nubes = Array.from({ length: tactil ? 4 : 6 }, (_, i) => {
    const n = document.createElement('div'); n.className = 'nube';
    const w = 160 + azar() * 220;
    n.style.width = w + 'px'; n.style.height = w * 0.45 + 'px';
    [[0.05, 0.35, 0.42], [0.28, 0.08, 0.5], [0.55, 0.22, 0.4], [0.2, 0.42, 0.58]].forEach(([x, y, s]) => {
      const b = document.createElement('i');
      b.style.left = x * w + 'px'; b.style.top = y * w * 0.45 + 'px'; b.style.width = b.style.height = s * w + 'px';
      n.appendChild(b);
    });
    fondo.appendChild(n);
    return { el: n, x: azar(), y: 0.12 + azar() * 0.6, prof: 0.2 + azar() * 0.8, vel: 4 + azar() * 6, w };
  });
  const esporas = Array.from({ length: tactil ? 12 : 22 }, () => {
    const s = document.createElement('span'); s.className = 'espora ' + (azar() < 0.4 ? 'e1' : 'e2');
    const tam = 3 + azar() * 8;
    s.style.width = s.style.height = tam + 'px';
    s.style.zIndex = azar() < 0.35 ? 6 : 0;
    escenario.appendChild(s);
    return { el: s, x: azar(), y: azar(), prof: 0.3 + azar() * 1.6, fase: azar() * 6.28, vel: 0.3 + azar() * 0.6 };
  });

  /* ---------- Medidas: se recalculan al cambiar el tamaño ---------- */
  const m = {};
  let nori = null;
  function ajustaLienzo() {
    // A la resolución real de la pantalla (resizeDrawingSurfaceToCanvas mide con la transformación
    // de la entrada, a media escala, y Nori salía borroso).
    const d = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.round(m.nw * d), h = Math.round(m.nh * d);
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    if (nori) nori.resizeToCanvas();
  }
  function mide() {
    const W = escena.clientWidth, H = escena.clientHeight;
    m.W = W; m.H = H;
    // el título, siempre debajo de la cabecera (con otras letras el menú puede ocupar dos líneas)
    const cabecera = document.querySelector('.arriba'), titulo = document.querySelector('.titulo');
    titulo.style.top = cabecera.offsetHeight + 4 + 'px';
    m.d = Math.min(window.devicePixelRatio || 1, 2);
    fondoLienzo.width = Math.round(W * m.d); fondoLienzo.height = Math.round(H * m.d);
    const movil = W < 640; m.movil = movil;
    m.nh = movil ? clamp(Math.min(H * 0.3, W * 0.62), 170, 280) : clamp(H * 0.4, 200, 390);
    m.nw = m.nh * 560 / 720;
    m.cx = W / 2; m.cy = clamp(H * (movil ? 0.66 : 0.68), 330, H - m.nh * 0.4);
    m.R = movil ? W * 0.41 : Math.min(W * 0.34, 500);
    m.tam = clamp(m.R * (movil ? 0.4 : 0.3), 60, 136);
    m.esfera = m.nh * (movil ? 1.4 : 1.5);
    noriCaja.style.width = m.nw + 'px'; noriCaja.style.height = m.nh + 'px';
    ajustaLienzo();
    esfera.style.width = esfera.style.height = m.esfera + 'px';
    halo.style.width = halo.style.height = m.esfera * 1.7 + 'px';
    sombra.style.width = m.nw * 0.9 + 'px'; sombra.style.height = m.nw * 0.2 + 'px';
    palabra.style.fontSize = Math.min(W * 0.3, H * 0.42) + 'px';
    [anilloAtras, anilloDelante].forEach((s) => s.setAttribute('viewBox', `0 0 ${W} ${H}`));
    planetas.forEach((p) => { p.el.style.setProperty('--tam', m.tam + 'px'); p.el.style.transformOrigin = `50% ${m.tam / 2}px`; });
  }
  addEventListener('resize', mide);
  mide();

  /* ---------- Nori en Rive (o la imagen, si no hay movimiento o WebGL) ---------- */
  let entradas = null;
  const conWebGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  function imagenFija() {
    const img = document.createElement('img'); img.src = 'img/nori-cria.webp'; img.alt = 'Nori, la mascota de Norday';
    lienzo.replaceWith(img);
  }
  if (quieto || !conWebGL || !window.rive || !window.NORI_CRIA_RIV) imagenFija();
  else {
    try {
      const datos = Uint8Array.from(atob(window.NORI_CRIA_RIV), (c) => c.charCodeAt(0)).buffer;
      rive.RuntimeLoader.setWasmUrl('../../rive.wasm');
      const r = new rive.Rive({
        buffer: datos, canvas: lienzo, stateMachine: 'Nori', autoplay: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.BottomCenter }),
        onLoad: () => {
          nori = r; ajustaLienzo();
          const ins = r.stateMachineInputs('Nori') || [];
          entradas = Object.fromEntries(ins.map((i) => [i.name, i]));
        },
        onLoadError: imagenFija
      });
    } catch (e) { imagenFija(); }
  }

  /* ---------- Entrada: el ratón, el dedo, el giroscopio ---------- */
  const raton = { x: 0, y: 0, nx: 0, ny: 0, ultimo: -1e9, cx: -100, cy: -100 };
  const suave = { x: 0, y: 0 };
  function apunta(x, y) {
    const b = escena.getBoundingClientRect();
    raton.x = x - b.left; raton.y = y - b.top; raton.cx = x; raton.cy = y;
    raton.nx = clamp((raton.x / m.W - 0.5) * 2); raton.ny = clamp((raton.y / m.H - 0.5) * 2);
    raton.ultimo = performance.now();
  }
  escena.addEventListener('pointermove', (e) => {
    apunta(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') cursor.classList.add('ver');
  }, { passive: true });
  escena.addEventListener('pointerleave', () => cursor.classList.remove('ver'));

  // Arrastrar gira la órbita (con inercia)
  let giro = 0, velExtra = 0, arrastre = null;
  escena.addEventListener('pointerdown', (e) => {
    apunta(e.clientX, e.clientY);
    if (e.target.closest('.planeta, button, a')) return;
    arrastre = { x: e.clientX, t: performance.now() };
  });
  addEventListener('pointermove', (e) => {
    if (!arrastre) return;
    const ahora = performance.now(), dx = e.clientX - arrastre.x, dt = Math.max(8, ahora - arrastre.t);
    giro += dx / m.R; velExtra = mezcla(velExtra, (dx / m.R) / (dt / 1000), 0.5);
    if (Math.abs(dx) > 2) escena.classList.add('tocada');
    arrastre = { x: e.clientX, t: ahora };
  });
  const suelta = () => { arrastre = null; };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);

  // Giroscopio (en el móvil, al pulsar el botón)
  let gir = null;
  const botonGiro = $('giro');
  if (tactil && 'DeviceOrientationEvent' in window && !quieto) botonGiro.hidden = false;
  botonGiro.addEventListener('click', async () => {
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function' && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0;
      addEventListener('deviceorientation', (e) => {
        if (e.gamma == null) return;
        if (!gir) gir = { g: e.gamma, b: e.beta };
        gir.g += (e.gamma - gir.g) * 0.003; gir.b += (e.beta - gir.b) * 0.003;
        raton.nx = clamp((e.gamma - gir.g) / 20); raton.ny = clamp((e.beta - gir.b) / 16);
        raton.x = m.W / 2 + raton.nx * m.W / 2; raton.y = m.H / 2 + raton.ny * m.H / 2;
        raton.ultimo = performance.now();
      });
      botonGiro.hidden = true;
    } catch (e) { botonGiro.textContent = 'Sin permiso: usa el dedo'; }
  });

  /* ---------- La app activa (ratón encima o con el teclado) ---------- */
  let activa_ = null;
  function activa(p) {
    activa_ = p;
    planetas.forEach((q) => q.el.classList.toggle('activo', q === p));
    if (p) {
      ficha.querySelector('b').textContent = p.app.nombre;
      ficha.querySelector('small').textContent = p.app.estado;
      ficha.querySelector('span').textContent = p.app.frase;
    }
    ficha.classList.toggle('ver', !!p);
    cursor.classList.toggle('sobre', !!p);
    if (entradas && entradas.alegre) entradas.alegre.value = !!p;
  }

  /* ---------- La atención de Nori: a quién mira ---------- */
  const cabeza = { x: 0, y: 0 }, ojos = { x: 0, y: 0 };
  let fase = { tipo: 'tu', hasta: 0 }, mirandoIntro = null;
  function objetivo(ahora) {
    const cara = { x: m.cx, y: m.cy - m.nh * 0.62 };
    const hacia = (x, y) => ({ x: clamp((x - cara.x) / (m.W * 0.42)), y: clamp((y - cara.y) / (m.H * 0.5)) });
    if (activa_) return hacia(activa_.x, activa_.y);
    if (mirandoIntro) return hacia(mirandoIntro.x, mirandoIntro.y);
    if (ahora - raton.ultimo < 2500) return hacia(raton.x, raton.y);
    // Quieto: mira a la app que pasa por delante y, de vez en cuando, a ti
    if (ahora > fase.hasta) fase = fase.tipo === 'tu' ? { tipo: 'app', hasta: ahora + 2600 } : { tipo: 'tu', hasta: ahora + 1500 };
    if (fase.tipo === 'app') {
      const delante = planetas.reduce((a, b) => (b.prof > a.prof ? b : a));
      return hacia(delante.x, delante.y);
    }
    return { x: 0, y: 0 };
  }

  /* ---------- El anillo: la mitad de atrás pasa por detrás de Nori; la de delante, por delante ---------- */
  function mitades(cx, cy, rx, ry, rot) {
    const c = Math.cos(rot), s = Math.sin(rot), g = (rot * 180 / Math.PI).toFixed(2);
    const L = [cx - rx * c, cy - rx * s], D = [cx + rx * c, cy + rx * s];
    const arco = (a, b) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} ${g} 0 1 ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    return { atras: arco(L, D), delante: arco(D, L) };
  }
  const dibuja = (svg, d) => svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));

  /* ---------- La danza ---------- */
  const t0 = performance.now();
  const VEL = 0.13;                                 // radianes por segundo
  let antes = t0, vel = quieto ? 0 : VEL, listo = false;
  const cur = { x: -100, y: -100 };
  function paso(ahora) {
    const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
    const t = quieto ? 1e9 : ahora - t0;

    // el ratón, suavizado: la escena entera se inclina hacia él
    const sigueRaton = ahora - raton.ultimo < 4000;
    suave.x = mezcla(suave.x, sigueRaton ? raton.nx : 0, 0.06);
    suave.y = mezcla(suave.y, sigueRaton ? raton.ny : 0, 0.06);
    const sx = quieto ? 0 : suave.x, sy = quieto ? 0 : suave.y;

    // la entrada: esfera, anillo, Nori y las apps, una a una
    const fEsfera = salida(t / 900), fAnillo = salida((t - 250) / 1000), fNori = conRebote((t - 400) / 750);
    vel = mezcla(vel, activa_ ? 0 : (quieto ? 0 : VEL), 0.05);
    if (!arrastre) { giro += (vel + velExtra) * dt; velExtra *= Math.exp(-dt * 2.2); }

    const centroEsfera = m.cy - m.nh * 0.55;
    esfera.style.transform = `translate3d(${m.cx - m.esfera / 2 - sx * 16}px, ${centroEsfera - m.esfera / 2 - sy * 12}px, 0) scale(${mezcla(0.7, 1, fEsfera)})`;
    esfera.style.opacity = fEsfera;
    esfera.style.setProperty('--sx', `${38 - sx * 12}%`); esfera.style.setProperty('--sy', `${28 - sy * 12}%`);
    const tamHalo = m.esfera * 1.7;
    halo.style.transform = `translate3d(${m.cx - tamHalo / 2 - sx * 10}px, ${centroEsfera - tamHalo / 2 - sy * 8}px, 0)`;
    halo.style.opacity = fEsfera;
    palabra.style.transform = `translate3d(calc(${m.cx - sx * 34}px - 50%), ${centroEsfera - sy * 20}px, 0) translateY(-55%)`;
    palabra.style.opacity = salida((t - 200) / 1200);
    escena.style.setProperty('--lx', `${50 + sx * 30}%`); escena.style.setProperty('--ly', `${35 + sy * 25}%`);

    // el anillo, más alto y más plano: rodea a Nori a la altura de la tripa
    const k = 0.2 + sy * 0.06, inclina = sx * 6 * Math.PI / 180;
    const ocx = m.cx + sx * 18, ocy = m.cy - m.nh * 0.26 + sy * 12;
    const fr = mezcla(0.4, 1, fAnillo);
    const md = mitades(ocx, ocy, m.R * fr, m.R * k * fr, inclina);
    dibuja(anilloAtras, md.atras); dibuja(anilloDelante, md.delante);
    anilloAtras.style.opacity = anilloDelante.style.opacity = fAnillo;

    const nx = m.cx - m.nw / 2 + sx * 10, ny = m.cy - m.nh + sy * 6 + (1 - fNori) * 50;
    noriCaja.style.transform = `translate3d(${nx}px, ${ny}px, 0) scale(${mezcla(0.5, 1, fNori)})`;
    noriCaja.style.transformOrigin = '50% 100%';
    noriCaja.style.opacity = clamp(fNori * 2, 0, 1);
    sombra.style.transform = `translate3d(${m.cx - m.nw * 0.45 + sx * 6}px, ${m.cy - m.nw * 0.1}px, 0) scale(${mezcla(0.3, 1, fNori)})`;

    // las apps en órbita (al principio salen de Nori)
    const n = planetas.length;
    mirandoIntro = null;
    planetas.forEach((p, i) => {
      const a = giro + i * 2 * Math.PI / n + Math.PI / 2;
      const ex = m.R * Math.cos(a), ey = m.R * k * Math.sin(a);
      let ox = ocx + ex * Math.cos(inclina) - ey * Math.sin(inclina);
      let oy = ocy + ex * Math.sin(inclina) + ey * Math.cos(inclina);
      oy += quieto ? 0 : Math.sin(t / 1000 * 1.3 + i * 2.1) * 4;         // flotan un poco
      if (p === activa_ && !tactil) {                                       // y se dejan atraer por el ratón
        ox += clamp((raton.x - ox) * 0.15, -14, 14); oy += clamp((raton.y - oy) * 0.15, -14, 14);
      }
      p.prof = Math.sin(a);
      const inicio = 1100 + i * 230;
      p.intro = quieto ? 1 : clamp((t - inicio) / 900, 0, 1);
      if (p.intro > 0 && p.intro < 1) mirandoIntro = p;
      const f = conRebote(p.intro);
      p.x = mezcla(m.cx, ox, f); p.y = mezcla(m.cy - m.nh * 0.5, oy, f);
      const delante = (p.prof + 1) / 2;
      let esc = mezcla(0.66, 1.08, delante) * mezcla(0.2, 1, salida(p.intro));
      if (p === activa_) esc *= 1.18;
      p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, ${-m.tam / 2}px) scale(${esc.toFixed(3)})`;
      p.el.style.zIndex = p.prof > 0 || p === activa_ ? 5 : 2;
      p.el.style.opacity = p.intro <= 0 ? 0 : mezcla(0.55, 1, delante);
      p.el.classList.toggle('sin-nombre', m.movil && p.prof < 0.55 && p !== activa_);
      p.el.style.filter = p.prof < 0 && p !== activa_ ? `blur(${(-p.prof * 1.6).toFixed(2)}px)` : 'none';
    });
    if (activa_) {
      const izq = activa_.x > m.cx;
      ficha.style.left = (izq ? activa_.x - m.tam * 0.7 - 260 : activa_.x + m.tam * 0.7) + 'px';
      ficha.style.top = clamp(activa_.y - 60, 80, m.H - 180) + 'px';
    }

    // las notas a mano: una junto a Nori y otra junto a la órbita
    notaNori.style.transform = `translate3d(${m.cx + m.nw * 0.5 + 70 + sx * 14}px, ${m.cy - m.nh * 1.02 + sy * 10}px, 0)`;
    notaApps.style.transform = `translate3d(${Math.max(16, ocx - m.R * (m.movil ? 0.9 : 0.78)) + sx * 22}px, ${ocy + m.R * k + m.tam * 0.6 + (m.movil ? 86 : 64) + sy * 14}px, 0)`;

    // el fondo, en capas
    nubes.forEach((c) => {
      c.x += c.vel * dt / Math.max(m.W, 1) * (quieto ? 0 : 1);
      if (c.x > 1.15) c.x = -0.25;
      c.el.style.transform = `translate3d(${c.x * m.W - sx * 40 * c.prof}px, ${c.y * m.H - sy * 20 * c.prof}px, 0)`;
    });
    fondo.style.transform = `translate3d(${-sx * 8}px, ${-sy * 6}px, 0)`;
    esporas.forEach((s) => {
      const dx = s.x * m.W + sx * 26 * s.prof, dy = s.y * m.H + sy * 18 * s.prof + Math.sin(t / 1000 * s.vel + s.fase) * 10;
      s.el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      s.el.style.opacity = salida((t - 600) / 1500);
    });

    // el fondo de la identidad (cielo, ciudad o burbujas), en su lienzo
    if (window.NordayFondos) {
      fondoCtx.setTransform(m.d, 0, 0, m.d, 0, 0);
      const introFondo = quieto ? 1 : salida((ahora - estiloDesde - 200) / 2600);
      window.NordayFondos.dibuja(fondoCtx, m.W, m.H, (quieto ? 0 : ahora) / 1000, estilo, sx, sy, introFondo);
    }

    // el cursor: un aro que sigue al ratón con un poco de retraso
    cur.x = mezcla(cur.x, raton.cx, 0.25); cur.y = mezcla(cur.y, raton.cy, 0.25);
    cursor.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;

    // los ojos llegan antes; la cabeza, después
    const obj = t < 400 ? { x: 0, y: 0 } : objetivo(ahora);
    ojos.x = mezcla(ojos.x, obj.x, 0.22); ojos.y = mezcla(ojos.y, obj.y, 0.22);
    cabeza.x = mezcla(cabeza.x, obj.x, 0.05); cabeza.y = mezcla(cabeza.y, obj.y, 0.05);
    if (entradas) {
      const pon = (n, v) => { const e = entradas[n]; if (e && Math.abs(e.value - v) > 0.05) e.value = v; };
      pon('mirarX', 50 + 50 * clamp(cabeza.x * 0.9));
      pon('mirarY', 50 + 50 * clamp(cabeza.y * 0.8));
      pon('ojosX', 50 + 50 * clamp(ojos.x * 0.55 + (ojos.x - cabeza.x) * 1.4));
      pon('ojosY', 50 + 50 * clamp(ojos.y * 0.55 + (ojos.y - cabeza.y) * 1.4));
    }

    if (!listo && t > 1100 + n * 230 + 500) { listo = true; escena.classList.add('lista'); }
    if (!quieto) requestAnimationFrame(paso);
  }
  if (quieto) { paso(performance.now()); addEventListener('resize', () => paso(performance.now())); }
  else requestAnimationFrame(paso);
})();
