/* La danza de la portada: Nori de cría en el centro, las apps girando a su alrededor
   y toda la escena siguiendo al ratón, al dedo o al giroscopio.
   Las apps salen de APPS: añadir una es añadir una línea.
   Cada una lleva a su página. */
(() => {
  'use strict';

  const APPS = [
    { id: 'habits', nombre: 'Norday Habits', estado: 'En Google Play', frase: 'Marca lo que has hecho hoy y ya está. Constancia, no perfección.', icono: 'img/icono_habits.webp', pagina: '/habits' },
    { id: 'focus', nombre: 'Norday Focus', estado: 'Buscamos testers', frase: 'Para concentrarte sin pelearte con el móvil. Está a punto de salir del huevo.', icono: 'img/icono_focus.webp', pagina: '/focus' },
    { id: 'ideas', nombre: 'Norday Conocimiento', estado: 'Buscamos testers', frase: 'Una idea buena en lo que tarda el metro. Eliges, lees y se queda en tu Biblioteca.', icono: 'img/icono_ideas.webp', pagina: '/conocimiento' }
  ];

  const $ = (id) => document.getElementById(id);
  const escena = $('escena'), escenario = $('escenario'), fondo = $('fondo');
  const esfera = $('esfera'), $luz = $('luzEsfera'), halo = $('halo'), palabra = $('palabra'), sombra = $('sombra');
  const anilloAtras = $('anilloAtras'), anilloDelante = $('anilloDelante'), anilloLuz = $('anilloLuz'), luzAnillo = anilloLuz.firstElementChild;
  const noriCaja = $('nori'), lienzo = $('lienzo'), navApps = $('apps'), ficha = $('ficha');
  const notaNori = $('notaNori'), notaApps = $('notaApps'), cursor = $('cursor');
  const fondoLienzo = $('fondoLienzo'), fondoCtx = fondoLienzo.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactil = matchMedia('(pointer: coarse)').matches;
  // la bajada: el agujero, el huevo, Nori adulto y los textos que pasan
  const relato = $('relato'), huevo = $('huevo'), huevoImg = huevo.querySelector('img');
  const adulto = $('adulto'), lienzoAdulto = $('lienzoAdulto'), chispas = $('chispas'), bajar = $('bajar');
  const agAtras = $('agujeroAtras'), agDelante = $('agujeroDelante'), agLuz = $('agujeroLuz');
  const estela = $('estela'), ctxEstela = estela.getContext('2d');
  const pasos = [...document.querySelectorAll('.paso')];
  // la historia: el móvil con la app, la barra de progreso, la eclosión y los titulares que se iluminan
  const movil = $('movil'), progreso = $('progreso'), hilo = $('hilo'), eclosionC = $('eclosion');
  const mNori = $('mNori'), mNivel = $('mNivel'), mXp = $('mXp'), mRitmo = $('mRitmo'), mAviso = $('mAviso');
  const mHabitos = [$('mH0'), $('mH1'), $('mH2')], hitos = [...progreso.querySelectorAll('li')];
  const palabras = pasos.map((p) => {
    const h = p.querySelector('h2');
    const trozos = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    return trozos.map((t, i) => {
      const s = document.createElement('span'); s.className = 'pal'; s.textContent = t;
      h.append(s); if (i < trozos.length - 1) h.append(' ');
      return s;
    });
  });
  let adultoR = null, adultoIn = null, cargandoAdulto = false;
  let relatoVisto = true;
  let caido = 0, agujero = null, eclosionR = null, eclosionIn = null, cargandoEclosion = false, eclosionT = -1e9;
  const tituloEl = document.querySelector('.titulo'), pieIzq = document.querySelector('.pie > div'), estilosEl = document.querySelector('.estilos');
  const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
  const mezcla = (a, b, t) => a + (b - a) * t;
  const salida = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const conRebote = (t) => { t = clamp(t, 0, 1); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  // Escribir un estilo, aunque sea el mismo, puede obligar al navegador a repasar la página: solo se escribe lo que cambia
  const escrito = new WeakMap();
  function est(el, k, v) {
    let h = escrito.get(el); if (!h) escrito.set(el, h = {});
    if (h[k] === v) return;
    h[k] = v; if (k[0] === '-') el.style.setProperty(k, v); else el.style[k] = v;
  }
  let semilla = 11;
  const azar = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;

  /* ---------- El estilo: las identidades de la app ---------- */
  const botonesEstilo = [...document.querySelectorAll('.estilos button')];
  let estilo = 'profundidad', estiloDesde = performance.now();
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
  // Los lienzos: los Nori, hasta 3 veces su tamaño; la eclosión, hasta 2.
  const densidadRive = (tope) => Math.min(window.devicePixelRatio || 1, tope);
  // Y cada Rive solo trabaja mientras se ve
  const corriendo = new WeakMap();
  function corre(r, ver) { if (r === nori) { if (r && !ver) r.pausa(); return; } if (!r || corriendo.get(r) === ver) return; corriendo.set(r, ver); if (ver) r.play(); else r.pause(); }
  const seMuestra = (el) => (el.style.opacity === '' ? 1 : +el.style.opacity) > 0.01;
  // Dar tamaño a un lienzo lo vacía y le pide memoria otra vez, aunque sea el mismo: solo si cambia
  function tamano(c, w, h) { w = Math.round(w); h = Math.round(h); if (c.width === w && c.height === h) return false; c.width = w; c.height = h; return true; }
  function ajustaLienzo() {
    // a la resolución real de la pantalla
    const d = densidadRive(3);
    tamano(lienzo, m.nw * d, m.nh * d);
  }
  function mide() {
    const W = escena.clientWidth, H = escena.clientHeight;
    m.W = W; m.H = H;
    // el título, siempre debajo de la cabecera (con otras letras el menú puede ocupar dos líneas)
    const cabecera = document.querySelector('.arriba'), titulo = document.querySelector('.titulo');
    titulo.style.top = cabecera.offsetHeight + 4 + 'px';
    m.d = Math.min(window.devicePixelRatio || 1, 2);
    if (agujero) agujero.tam = 0;                                     // se vuelve a medir en paso()
    tamano(estela, W * m.d, H * m.d);
    relato.style.height = Math.round(H * 4.55) + 'px';               // la escena se queda fija 3,55 pantallas
    const movil = W < 640; m.movil = movil;
    m.nh = movil ? clamp(Math.min(H * 0.3, W * 0.62), 170, 280) : clamp(H * 0.4, 200, 390);
    m.nw = m.nh * 560 / 720;
    m.cx = W / 2; m.cy = clamp(H * (movil ? 0.66 : 0.68), 330, H - m.nh * 0.4);
    m.R = movil ? W * 0.41 : Math.min(W * 0.34, 500);
    m.tam = clamp(m.R * (movil ? 0.4 : 0.3), 60, 136);
    m.esfera = m.nh * (movil ? 1.4 : 1.5);
    noriCaja.style.width = m.nw + 'px'; noriCaja.style.height = m.nh + 'px';
    ajustaLienzo();
    m.eh = m.nh * 0.74; m.ew = m.eh * 383 / 560;                      // el huevo
    m.ah = m.nh * 1.3; m.aw = m.ah * 660 / 880;                       // Nori adulto (la escena de Rive es de 660 × 880)
    huevo.style.width = m.ew + 'px'; huevo.style.height = m.eh + 'px';
    adulto.style.width = m.aw + 'px'; adulto.style.height = m.ah + 'px';
    eclosionC.style.width = m.ew + 'px'; eclosionC.style.height = m.eh + 'px';
    { const d = densidadRive(2); if (tamano(eclosionC, m.ew * d, m.eh * d) && eclosionR) eclosionR.resizeToCanvas(); }
    ajustaAdulto();
    esfera.style.width = esfera.style.height = m.esfera + 'px';
    halo.style.width = halo.style.height = m.esfera * 1.7 + 'px';
    sombra.style.width = m.nw * 0.9 + 'px'; sombra.style.height = m.nw * 0.2 + 'px';
    palabra.style.fontSize = Math.min(W * 0.3, H * 0.42) + 'px';
    m.oy = m.cy - m.nh * 0.26;                                        // el centro de la órbita
    [anilloAtras, anilloDelante, anilloLuz].forEach((s) => { s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.transformOrigin = `${m.cx}px ${m.oy}px`; });
    planetas.forEach((p) => { p.el.style.setProperty('--tam', m.tam + 'px'); p.el.style.transformOrigin = `50% ${m.tam / 2}px`; });
    m.relatoTop = relato.offsetTop; m.relatoH = relato.offsetHeight;
    sitios();
  }
  // El sitio de cada cosa en la historia: el texto a la izquierda, el móvil en medio y Nori al lado.
  // Se mide aquí, y no en cada fotograma, porque preguntar por medidas obliga a recolocar la página entera.
  function sitios() {
    if (!m.W) return;
    m.mov = null;
    if (m.movil) {
      m.mov = { w: 128, h: 262, x: 14, y: Math.max(document.querySelector('.arriba').offsetHeight + 52, m.H * 0.16) };
      m.etapa = { x: m.W * 0.66, y: Math.min(m.H * 0.56, m.H - 250) };
    } else if (m.W >= 900) {
      const bordeTexto = pasos[0].offsetLeft + pasos[0].offsetWidth;
      const h = Math.min(m.H * 0.6, 560), w = h * 0.49;
      m.mov = { w, h, x: bordeTexto + 48, y: (m.H - h) / 2 - 10 };
      m.etapa = { x: Math.min(m.W - m.nw * 0.62, Math.max(m.mov.x + w + 50 + m.nw * 0.55, m.W * 0.8)), y: m.H * 0.78 };
    } else m.etapa = { x: m.W * 0.68, y: m.H * 0.78 };
  }
  // En el móvil, la barra de direcciones se esconde y vuelve al mover la página, y cada vez avisa de un cambio de tamaño.
  // La escena mide lo mismo (100svh): no hay nada que volver a medir.
  addEventListener('resize', () => { if (escena.clientWidth !== m.W || escena.clientHeight !== m.H || Math.min(window.devicePixelRatio || 1, 2) !== m.d) { const dentro = m.H && !quieto && uReal() > 0 && uReal() <= PARADAS[3] + 0.3; mide(); if (dentro) scrollTo({ top: Math.round(m.relatoTop + PARADAS[hist.i] * m.H), behavior: 'instant' }); } });
  // el alto de la cabecera (en el móvil puede ocupar dos líneas): la barra «Día 1 · Semanas · Contigo» va debajo
  const cabecera = escena.querySelector('.arriba');
  const ponCab = () => { document.documentElement.style.setProperty('--cab', cabecera.offsetHeight + 'px'); sitios(); };
  ponCab();
  if ('ResizeObserver' in window) new ResizeObserver(ponCab).observe(cabecera); else addEventListener('resize', ponCab);
  mide();

  /* ---------- Rive, solo cuando hace falta: la eclosión y Nori adulto ----------
     La portada se abre sin él (Nori de cría es nori-titere.js). Se pide al acabar de cargar la página, y quien lo
     necesita espera a esta promesa. Su .wasm se compila fuera del hilo principal. */
  const guion = (src) => new Promise((ok, mal) => { const g = document.createElement('script'); g.src = src; g.onload = ok; g.onerror = mal; document.head.appendChild(g); });
  let promesaRive = null;
  window.NordayRive = () => promesaRive || (promesaRive = guion('rive.js').then(() => {
    rive.Rive.suppressDeprecationWarnings = ['state-machine-inputs', 'state-machines-param'];
    rive.RuntimeLoader.setWasmUrl('rive.wasm');
    return rive.RuntimeLoader.awaitInstance().then((R) => {                  // al mismo paso que el resto (calidad.js)
      const pide = R.requestAnimationFrame;
      R.requestAnimationFrame = (f) => pide(function va(t) { if (window.NordayCalidad.toca(t)) f(t); else pide(va); });
      return R;
    });
  }));
  // de base64 a los bytes de la escena, sin una llamada por letra
  window.NordayB64 = (t) => {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t).buffer;
    const s = atob(t), b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b.buffer;
  };
  const deB64 = window.NordayB64;
  const enUnRato = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200));
  if (!quieto) {
    const pideRive = () => enUnRato(() => { window.NordayRive().catch(() => {}); });
    if (document.readyState === 'complete') pideRive(); else addEventListener('load', pideRive);
  }

  /* ---------- Los agujeros: uno detrás de Nori y otro delante ----------
     Son imágenes ya pintadas (tools/agujeros/exporta.mjs): al abrirse, el negro crece y gira, y el de neón se estira. Mover una imagen
     no le cuesta nada al móvil; pintarlos en directo con Rive dejaba la caída clavada. Medidas, en el tablero de 900 de la escena. */
  const AGUJEROS = {
    profundidad: { nombre: 'negro', ox: 450, oy: 450, radio: 110, atras: [120, 230, 660, 440], delante: [110, 370, 680, 180] },   // el agujero negro
    neotokyo: { nombre: 'neon', ox: 450, oy: 400, radio: 300, atras: [0, 220, 900, 350], delante: [130, 380, 640, 120] }           // el fallo de neón
  };
  function montaAgujero() {
    if (agujero && agujero.estilo === estilo) return;
    const def = AGUJEROS[estilo];
    agujero = null;
    if (!def || quieto) return;
    agujero = { estilo, def, tam: 0, partes: [[agAtras, def.atras], [agDelante, def.delante]] };
    agujero.partes.forEach(([el, trozo], i) => {
      let img = el.querySelector('img'); if (!img) { img = document.createElement('img'); img.alt = ''; img.decoding = 'async'; img.fetchPriority = 'low'; el.appendChild(img); }
      img.src = `img/agujeros/${def.nombre}_${i ? 'delante' : 'atras'}.webp`;
    });
  }
  function ponAgujero(abierto, fallo, destello, cx, cy, neo) {
    montaAgujero();
    if (!agujero) return;
    const { def, partes } = agujero, ver = abierto > 0.002 && !calidad.sin.agujeros;
    const esc = (neo ? m.nw * 0.85 : m.nh * 0.36) / def.radio;
    if (Math.abs(agujero.tam - esc) > 0.001) {
      agujero.tam = esc;
      partes.forEach(([el, [x, y, w, h]]) => {
        est(el, 'width', w * esc + 'px'); est(el, 'height', h * esc + 'px');
        est(el, 'transformOrigin', `${((def.ox - x) * esc).toFixed(1)}px ${((def.oy - y) * esc).toFixed(1)}px`);
      });
    }
    const g = 1 - abierto, tiembla = fallo > 0 && Math.random() < fallo * 0.5 ? (Math.random() - 0.5) * 14 : 0;
    const forma = neo ? `scale(${(1 + 0.22 * g).toFixed(3)}, ${Math.max(0.01, Math.pow(abierto, 1.5)).toFixed(3)})`
      : `rotate(${(-80 * Math.pow(g, 2.2)).toFixed(1)}deg) scale(${Math.pow(abierto, 0.56).toFixed(3)})`;
    // cerrado no se esconde: se queda en un punto invisible, para que el móvil ya tenga la imagen subida cuando toque
    const op = ver ? (Math.min(1, abierto * 6) * (tiembla ? 0.72 : 1)).toFixed(2) : '0.001';
    partes.forEach(([el, [x, y]]) => {
      est(el, 'transform', `translate3d(${(cx - (def.ox - x) * esc + tiembla).toFixed(1)}px, ${(cy - (def.oy - y) * esc).toFixed(1)}px, 0) ${ver ? forma : 'scale(.01)'}`);
      est(el, 'opacity', op); est(el, 'visibility', caido > 0.99 && !ver ? 'hidden' : 'visible');
    });
    // el destello, al tragárselo: un resplandor detrás y un aro que se abre
    const f = Math.sin(Math.PI * destello), R = def.radio * esc;
    est(agLuz, 'visibility', f > 0.01 ? 'visible' : 'hidden');
    if (f > 0.01) { est(agLuz, 'opacity', f.toFixed(2)); est(agLuz, 'transform', `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${(R / 100 * (1.1 + destello * 2.4)).toFixed(3)})`); }
  }

  /* ---------- La eclosión, en Rive (eclosion-riv.js): se carga cuando falta poco ---------- */
  function cargaEclosion() {
    if (cargandoEclosion || quieto) return;
    cargandoEclosion = true;
    Promise.all([window.NordayRive(), guion('js/eclosion-riv.js')]).then(() => {
      try {
        const r = new rive.Rive({
          buffer: deB64(window.NORI_ECLOSION),
          canvas: eclosionC, stateMachines: 'Eclosion', autoplay: true,
          layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.BottomCenter }),
          onLoad: () => {
            eclosionR = r; r.resizeToCanvas();
            eclosionIn = Object.fromEntries((r.stateMachineInputs('Eclosion') || []).map((i) => [i.name, i]));
          }
        });
      } catch (e) { /* sin eclosión: el brinco de siempre */ }
    }).catch(() => {});
  }

  /* ---------- Nori adulto, en Rive: se carga cuando falta poco para verlo ---------- */
  function ajustaAdulto() {
    const d = densidadRive(3);
    if (tamano(lienzoAdulto, m.aw * d, m.ah * d) && adultoR) adultoR.resizeToCanvas();
  }
  function cargaAdulto() {
    if (cargandoAdulto || quieto) return;
    cargandoAdulto = true;
    Promise.all([window.NordayRive(), guion('nori-riv.js')]).then(() => {
      try {
        const r = new rive.Rive({
          buffer: deB64(window.NORI_RIV),
          canvas: lienzoAdulto, stateMachine: 'Nori', autoplay: true,
          layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
          onLoad: () => {
            adultoR = r; ajustaAdulto(); r.resizeToCanvas();
            adultoIn = Object.fromEntries((r.stateMachineInputs('Nori') || []).map((i) => [i.name, i]));
            adulto.classList.add('rive');
          }
        });
      } catch (e) { /* se queda la imagen */ }
    }).catch(() => {});
  }

  /* ---------- Nori de cría (nori-titere.js), o la imagen, si no hay movimiento o WebGL ---------- */
  let entradas = null;
  function imagenFija() {
    const img = document.createElement('img'); img.src = 'img/nori-cria.webp'; img.alt = 'Nori, la mascota de Norday';
    lienzo.replaceWith(img);
  }
  if (quieto || !window.NoriTitere) imagenFija();
  else {
    const t = window.NoriTitere(lienzo, { alCargar: () => { nori = t; entradas = t.entradas; }, alFallar: imagenFija });
  }

  /* ---------- Entrada: el ratón, el dedo, el giroscopio ---------- */
  const raton = { x: 0, y: 0, nx: 0, ny: 0, ultimo: -1e9, cx: -100, cy: -100 };
  const suave = { x: 0, y: 0 };
  function apunta(x, y) {
    const d = scrollY - m.relatoTop;                                    // dónde está la escena, sin preguntárselo a la página (obligaría a recolocarla)
    raton.x = x; raton.y = y + (d < 0 ? d : Math.max(0, d - (m.relatoH - m.H))); raton.cx = x; raton.cy = y;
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
  const cabeza = { x: 0, y: 0 }, ojos = { x: 0, y: 0 }, caraPos = { x: 0, y: 0 };
  let miraForzada = null;
  let fase = { tipo: 'tu', hasta: 0 }, mirandoIntro = null;
  function objetivo(ahora) {
    const cara = caraPos;
    const hacia = (x, y) => ({ x: clamp((x - cara.x) / (m.W * 0.42)), y: clamp((y - cara.y) / (m.H * 0.5)) });
    if (activa_) return hacia(activa_.x, activa_.y);
    if (miraForzada) return hacia(miraForzada.x, miraForzada.y);       // mira al agujero que lo traga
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
  const trazos = new Map([anilloAtras, anilloDelante, anilloLuz].map((a) => [a, { d: '', ps: [...a.querySelectorAll('path')] }]));
  const dibuja = (svg, d) => { const t = trazos.get(svg); if (t.d === d) return; t.d = d; t.ps.forEach((p) => p.setAttribute('d', d)); };

  /* ---------- La absorción: el agujero negro se traga a Nori (como uno de verdad) ----------
     Nori no sale despedido: el agujero lo arrastra desde donde está, cada vez más deprisa y con un
     pequeño remolino en el plano del disco. Se estira hacia el centro, se aleja (encoge) y su luz se
     corre al rojo hasta apagarse; al final, la lente del agujero la dobla en dos arcos alrededor del
     anillo de fotones. La estela: los restos que le arranca y que el agujero se traga. */
  const INCL = -8 * Math.PI / 180, PLANO = 0.35;      // el disco, inclinado y visto casi de canto (como en Rive)
  const alPlano = (H, x, y) => {                       // de la pantalla al plano del disco (r, ángulo)
    const dx = x - H.x, dy = y - H.y;
    const lx = dx * Math.cos(INCL) + dy * Math.sin(INCL), ly = (-dx * Math.sin(INCL) + dy * Math.cos(INCL)) / PLANO;
    return { r: Math.hypot(lx, ly), th: Math.atan2(ly, lx) };
  };
  const dePlano = (H, r, th) => {
    const lx = r * Math.cos(th), ly = r * Math.sin(th) * PLANO;
    return { x: H.x + lx * Math.cos(INCL) - ly * Math.sin(INCL), y: H.y + lx * Math.sin(INCL) + ly * Math.cos(INCL) };
  };
  // e: 0 → 1, de donde está Nori al horizonte
  function caeNori(e, H, reposo) {
    const ini = alPlano(H, reposo.x + m.nh * 0.12, reposo.y);           // un poco a un lado: así hay remolino
    const r = ini.r * (1 - e) + m.nh * 0.32 * Math.sin(Math.PI * e) * (1 - e);
    const th = ini.th - e * Math.PI * 1.25;
    const p = dePlano(H, r, th);
    return { x: p.x, y: p.y, s: Math.pow(1 - e, 1.15) * 0.97 + 0.03, estira: Math.pow(e, 1.6) * 1.8,
             giro: e * 110, detras: false, th };                         // cae siempre por delante, hacia el horizonte
  }
  function poneEnPose(N, p, w, h, H) {
    const phi = Math.atan2(H.y - p.y, H.x - p.x) * 180 / Math.PI;        // se estira hacia el agujero
    N.transformOrigin = '50% 50%';
    N.transform = `translate3d(${(p.x - w / 2).toFixed(1)}px, ${(p.y - h / 2).toFixed(1)}px, 0) rotate(${phi.toFixed(1)}deg) ` +
      `scale(${(1 + p.estira).toFixed(3)}, ${(1 / (1 + p.estira * 0.7)).toFixed(3)}) rotate(${(-phi).toFixed(1)}deg) rotate(${p.giro.toFixed(1)}deg) scale(${p.s.toFixed(3)})`;
    N.zIndex = p.detras ? 1 : '';                                   // por detrás, lo tapa el agujero
  }
  // Los restos: los arranca a lo largo de la caída y el agujero se los traga en espiral
  const motas = Array.from({ length: 80 }, (_, i) => ({
    b: 0.05 + (i / 80) * 0.85, dr: (azar() - 0.5) * 0.5, dth: (azar() - 0.5) * 0.7, tam: 1 + azar() * 2.6, vel: 0.22 + azar() * 0.2,
    col: ['#FFF4D6', '#FFD36E', '#FFB020', '#FF8A3D', '#27C76F', '#FFE7A3'][Math.floor(azar() * 6)]
  }));
  let estelaSucia = false;
  function limpiaEstela(usa) {
    est(estela, 'visibility', usa ? '' : 'hidden');                       // vacía, no se compone
    if (estelaSucia) { ctxEstela.setTransform(1, 0, 0, 1, 0, 0); ctxEstela.clearRect(0, 0, estela.width, estela.height); estelaSucia = false; }
  }
  function dibujaEstela(e, arco, H, reposo, R) {
    limpiaEstela(true);
    if ((e <= 0 || e >= 1.6) && (arco <= 0 || arco >= 1)) return;
    ctxEstela.setTransform(m.d, 0, 0, m.d, 0, 0);
    ctxEstela.lineCap = 'round';
    motas.forEach((mo) => {
      if (e < mo.b) return;
      const p = (e - mo.b) / mo.vel;
      if (p >= 1) return;
      const q0 = caeNori(mo.b, H, reposo), nace = alPlano(H, q0.x, q0.y);
      const donde = (pp) => dePlano(H, nace.r * (1 + mo.dr) * Math.pow(1 - pp, 1.4), nace.th + mo.dth - pp * Math.PI * 1.5);
      const a = donde(p), z = donde(Math.max(0, p - 0.1));
      ctxEstela.globalAlpha = (1 - p) * 0.9;
      ctxEstela.strokeStyle = mo.col; ctxEstela.lineWidth = mo.tam * (1 - p * 0.6);
      ctxEstela.beginPath(); ctxEstela.moveTo(z.x, z.y); ctxEstela.lineTo(a.x, a.y); ctxEstela.stroke();
    });
    // la lente: la luz de Nori, doblada en dos arcos alrededor del anillo de fotones (uno a cada lado)
    if (arco > 0 && arco < 1) {
      const fuerza = Math.sin(Math.PI * arco), abre = 0.25 + arco * 2.2, rr = R * 1.05;
      const th = caeNori(1, H, reposo).th;
      const angulo = Math.atan2(Math.sin(th) * PLANO, Math.cos(th)) + INCL;
      ctxEstela.save();
      ctxEstela.shadowColor = '#FFB020'; ctxEstela.shadowBlur = 16;
      [[angulo, 1, 5], [angulo + Math.PI, 0.55, 3.5]].forEach(([a, k, g]) => {
        ctxEstela.globalAlpha = fuerza * k;
        ctxEstela.strokeStyle = '#FFF4D6'; ctxEstela.lineWidth = g * (1 - arco * 0.5);
        ctxEstela.beginPath(); ctxEstela.arc(H.x, H.y, rr, a - abre / 2, a + abre / 2); ctxEstela.stroke();
        ctxEstela.globalAlpha = fuerza * k * 0.7;
        ctxEstela.strokeStyle = '#27C76F'; ctxEstela.lineWidth = 1.4;
        ctxEstela.beginPath(); ctxEstela.arc(H.x, H.y, rr + g + 1.5, a - abre * 0.3, a + abre * 0.3); ctxEstela.stroke();
      });
      ctxEstela.restore();
    }
    ctxEstela.globalAlpha = 1;
    estelaSucia = true;
  }

  /* ---------- El móvil de la historia: lo que pasa en la app en cada momento ---------- */
  const tel = { xp: 0.1, ritmo: 0.8, marcas: [false, false, false], aviso: '', nivel: '', img: '' };
  let latidoT = -1e9;
  function ponMovil(u, ahora, P) {
    let marcas, xp, ritmo, aviso, nivel, img;
    if (u < 1.8) {                                    // Día 1: marcas tres hábitos y el huevo gana experiencia
      marcas = [u >= 1.0, u >= 1.2, u >= 1.4];
      const n = marcas.filter(Boolean).length;
      xp = u >= 1.6 ? 1 : 0.1 + n * 0.25; ritmo = 0.8; nivel = 'Nivel 1'; img = 'huevo-sonriente';
      aviso = u >= 1.6 ? '¡El huevo se mueve!' : n === 3 ? '¡Bien! Nori gana experiencia' : 'Marca lo que has hecho hoy';
    } else if (u < 2.8) {                             // unas semanas después: un día sin marcar no rompe nada
      const dia = u >= 2.05, vuelve = u >= 2.45;
      marcas = [vuelve, false, false];
      xp = vuelve ? 0.32 : 0.22; ritmo = !dia ? 0.84 : vuelve ? 0.72 : 0.62; nivel = 'Nivel 2'; img = 'cria-sonriente';
      aviso = !dia ? '¡Nori ha salido del cascarón!' : vuelve ? 'Has vuelto. Nori te esperaba' : 'Ayer no marcaste. Tu progreso sigue aquí';
    } else {                                          // contigo
      marcas = [true, true, true]; xp = 0.6; ritmo = 0.92; nivel = 'Nivel 12'; img = 'adulto-sonriente';
      aviso = '¡Todo hecho por hoy!';
    }
    marcas.forEach((v, i) => {
      if (v !== tel.marcas[i]) {
        tel.marcas[i] = v; mHabitos[i].classList.toggle('hecho', v);
        if (v && u < 1.8 && !quieto) { latidoT = ahora; chispazo(P.x, P.y - m.eh * 0.5, 6); }   // el huevo lo nota
      }
    });
    tel.xp = mezcla(tel.xp, xp, quieto ? 1 : 0.12); tel.ritmo = mezcla(tel.ritmo, ritmo, quieto ? 1 : 0.06);
    est(mXp, 'transform', `scaleX(${tel.xp.toFixed(3)})`); est(mRitmo, 'transform', `scaleX(${tel.ritmo.toFixed(3)})`);
    if (aviso !== tel.aviso) { tel.aviso = aviso; mAviso.textContent = aviso; mAviso.classList.remove('nuevo'); void mAviso.offsetWidth; mAviso.classList.add('nuevo'); }
    if (nivel !== tel.nivel) { tel.nivel = nivel; mNivel.textContent = nivel; }
    if (img !== tel.img) { tel.img = img; mNori.src = `img/nori-${img}.webp`; }
  }

  /* ---------- La bajada: las fases, las chispas y la mirada de Nori adulto ---------- */
  const ORDEN = { arriba: 0, cae: 1, huevo: 2, cria: 3, adulto: 4 };
  let faseAntes = 'arriba', popT = -1e9, ultimoScroll = 0;
  addEventListener('scroll', () => { ultimoScroll = performance.now(); if (quieto) paso(performance.now()); }, { passive: true });
  function chispazo(x, y, n = 14) {
    if (quieto) return;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'), a = (i / n) * Math.PI * 2 + azar() * 0.4, d = (n < 10 ? 30 : 50) + azar() * (n < 10 ? 40 : 80);
      e.style.left = x + 'px'; e.style.top = y + 'px';
      e.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      e.style.setProperty('--dy', (Math.sin(a) * d * 0.8 - 24).toFixed(1) + 'px');
      chispas.appendChild(e); setTimeout(() => e.remove(), 900);
    }
  }
  // Como en la web de ahora: te mira; quieto un rato, mira a otro lado; a los 15 s, se duerme
  const adMira = { x: 50, y: 50 }, adObj = { x: 50, y: 50 };
  let adProxima = 0, adDuerme = false;
  function miraAdulto(ahora, fx, fy) {
    if (!adultoIn) return;
    const q = ahora - Math.max(raton.ultimo, ultimoScroll);
    const duerme = q > 15000;
    if (duerme !== adDuerme) { adDuerme = duerme; if (adultoIn.dormido) adultoIn.dormido.value = duerme; }
    if (duerme) { adObj.x = 50; adObj.y = 55; }
    else if (q < 4000) {
      adObj.x = 50 + 50 * clamp((raton.x - fx) / Math.max(240, m.W * 0.42));
      adObj.y = 50 + 50 * clamp((raton.y - fy) / Math.max(240, m.H * 0.42));
    } else if (ahora > adProxima) { adObj.x = 15 + azar() * 70; adObj.y = 30 + azar() * 45; adProxima = ahora + 1400 + azar() * 1800; }
    adMira.x += (adObj.x - adMira.x) * 0.12; adMira.y += (adObj.y - adMira.y) * 0.12;
    if (adultoIn.mirarX && Math.abs(adultoIn.mirarX.value - adMira.x) > 0.05) adultoIn.mirarX.value = adMira.x;
    if (adultoIn.mirarY && Math.abs(adultoIn.mirarY.value - adMira.y) > 0.05) adultoIn.mirarY.value = adMira.y;
  }
  bajar.addEventListener('click', (e) => {
    e.preventDefault();
    if (quieto) scrollTo({ top: relato.offsetTop + m.H * 1.25 }); else gesto(1);
  });

  /* ---------- La historia, por escenas: arriba, «Día 1», «Semanas» y «Contigo» ----------
     Cada gesto (el dedo, la rueda o una tecla) lleva entero a la escena siguiente o a la anterior: nunca se queda a medias. La de arriba a
     «Día 1» es la caída. Lo que se ve va por tiempo, no por dónde está el dedo: por eso no da tirones aunque el móvil avise tarde del dedo.
     La escena está fija, así que la página no se mueve con ella: se coloca una sola vez, al acabar.
     En las pantallas táctiles, la escena se queda con el gesto (touch-action, css/danza.css) y la página ni lo empieza. Si algo la mueve igualmente
     (la barra, un navegador que no lo admite o venir desde abajo con inercia), paradaDe() lleva a la escena que toque. */
  const PARADAS = [0, 1.25, 2.25, 3.25], TRAMO = 950;                       // en pantallas; y ms entre dos escenas de la historia
  const hist = { i: 0, anima: false, t0: 0, u0: 0, llega: -1e9, sujeta: 0, abajo: false };
  const uReal = () => (scrollY - m.relatoTop) / m.H;
  const enMarcha = () => caida.anima || hist.anima;
  function va(j, ahora) {
    const i = hist.i;
    if (j === i || j < 0 || j > 3 || enMarcha()) return;
    hist.i = j;
    if (i === 0 || j === 0) { hist.llega = Infinity; lanzaCaida(j ? 1 : 0, ahora, true); return; }
    hist.anima = true; hist.t0 = ahora; hist.u0 = PARADAS[i]; hist.llega = Infinity;
    frena(true);
  }
  // un gesto: 1 es bajar y -1, subir. Dice si se ha quedado con él
  function gesto(sentido) {
    if (enMarcha()) return true;
    const u = uReal(), i = hist.i, suave = (top) => scrollTo({ top: Math.round(top), behavior: 'smooth' });
    if (sentido > 0) { if (i === 3) hist.sujeta = 0, suave(m.relatoTop + m.relatoH); else va(i + 1, performance.now()); return true; }
    if (u > PARADAS[3] + 0.32) { suave(m.relatoTop + PARADAS[3] * m.H); return true; }       // la escena ya se iba por arriba: vuelve entera
    if (i === 0) return false;
    va(i - 1, performance.now()); return true;
  }
  // por dónde va la historia, en pantallas; si la página se ha movido sola, decide a qué escena ir
  function paradaDe(ahora) {
    const real = uReal();
    if (hist.anima) {
      const t = clamp((ahora - hist.t0) / TRAMO, 0, 1), fin = PARADAS[hist.i];
      if (t >= 1 || real > 3.5 && hist.i < 3) { scrollTo({ top: Math.round(m.relatoTop + fin * m.H), behavior: 'instant' }); }
      if (t >= 1) { hist.anima = false; hist.llega = ahora; hist.sujeta = 2; frena(false); }
      return mezcla(hist.u0, fin, enS(t));
    }
    const i = hist.i, d = real - PARADAS[i];
    if (i === 3 ? d < -1.6 : Math.abs(d) > 1.6) {                             // un salto lejos (el menú, «Volver arriba»): directo
      const j = PARADAS.findLastIndex((x) => real >= x - 0.1);
      hist.i = Math.max(0, j); hist.llega = ahora;
      if (hist.i === 0 && i > 0) { hist.llega = Infinity; lanzaCaida(0, ahora, false); } else if (hist.i > 0) { caida.objetivo = 1; caida.k = 1; }
      return PARADAS[hist.i];
    }
    // La inercia que quede no se lleva la escena recién puesta (2), ni al volver desde las apps se pasa de «Contigo» (1)
    if (real > 3.56) hist.abajo = true; else if (hist.abajo && d < -0.02) { hist.abajo = false; if (i === 3) hist.sujeta = 1; }
    if (hist.sujeta) {
      if (ahora - ultimoScroll > 150) hist.sujeta = 0;
      else {
        if (d < -0.004 || hist.sujeta === 2 && d > 0.004) scrollTo({ top: Math.round(m.relatoTop + PARADAS[i] * m.H), behavior: 'instant' });
        return i === 3 ? Math.max(PARADAS[3], real) : PARADAS[i];
      }
    }
    if (i < 3 && d > 0.03) va(i + 1, ahora); else if (i > 0 && d < -0.05) va(i - 1, ahora);
    return i === 3 ? Math.max(PARADAS[3], real) : PARADAS[i];
  }
  // lo que cuenta cada escena una vez llegas (los tres hábitos, el día que faltas…): va sola, por tiempo
  const GUION = { 1: [[0, 0.99], [700, 1.06], [1500, 1.25], [2300, 1.45], [3300, 1.65]], 2: [[0, 1.8], [1300, 2.1], [3300, 2.5]] };
  function momento(u, ahora) {
    if (quieto) return u;
    if (caida.anima) return Math.min(u, 0.99);                               // al llegar a «Día 1» empieza de cero
    const g = GUION[hist.i], q = ahora - hist.llega;
    if (enMarcha() || !g) return hist.anima && hist.u0 === PARADAS[1] && u < 1.8 ? Math.max(u, 1.65) : u;
    return g.findLast(([t]) => q >= t)?.[1] ?? g[0][1];
  }

  /* Cuando la página se para y ya no hay dedo ni inercia: para que nada se quede a medias (también lo usa la galería, js/secciones.js) */
  const alParar = []; let dedos = 0, tParar = 0;
  window.NordayBaja = () => baja;
  window.NordayAlParar = (f) => { if (!quieto) alParar.push(f); };
  const parada = (ms) => { clearTimeout(tParar); tParar = setTimeout(() => { if (!dedos && !enMarcha()) alParar.forEach((f) => f()); }, ms); };
  addEventListener('scroll', () => parada(160), { passive: true });
  addEventListener('touchstart', (e) => { dedos = e.touches.length; clearTimeout(tParar); }, { passive: true });
  for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, (e) => { dedos = e.touches.length; if (!dedos) parada(160); }, { passive: true });
  // entre «Contigo» y las apps: o la escena entera, o las apps, según hacia dónde se iba
  let yAntes = 0, baja = true;
  addEventListener('scroll', () => { if (scrollY !== yAntes) { baja = scrollY > yAntes; yAntes = scrollY; } }, { passive: true });
  window.NordayAlParar(() => {
    const u = uReal(), fin = m.relatoH / m.H;
    if (u > 3.57 && u < fin - 0.02) scrollTo({ top: Math.round(m.relatoTop + (baja ? fin : PARADAS[3]) * m.H), behavior: 'smooth' });
  });

  // El dedo: en cuanto se ve que va hacia arriba o hacia abajo, un gesto. Uno por toque.
  let toque = null;
  escena.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && e.isPrimary) toque = { x: e.clientX, y: e.clientY }; }, { passive: true });
  addEventListener('pointermove', (e) => {
    if (!toque || !e.isPrimary || quieto) return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
    if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.2) { toque = null; arrastre = null; gesto(dy < 0 ? 1 : -1); }
  }, { passive: true });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { toque = null; }, { passive: true });

  // La rueda: un gesto por empujón. Lo que sigue llegando por inercia no cuenta
  const rueda = { t: -1e9, usada: false, suma: 0 };
  escena.addEventListener('wheel', (e) => {
    if (e.ctrlKey || quieto) return;
    const ahora = performance.now(), nueva = ahora - rueda.t > 260;
    rueda.t = ahora; if (nueva) { rueda.usada = false; rueda.suma = 0; }
    const abajo = e.deltaY > 0, dentro = uReal() <= PARADAS[3] + 0.01 && uReal() > -0.01;
    if (enMarcha() || rueda.usada && dentro) { rueda.usada = true; e.preventDefault(); return; }
    if (!dentro || (hist.i === 3 && abajo) || (hist.i === 0 && !abajo)) { rueda.usada = true; return; }     // la página, como siempre
    e.preventDefault(); rueda.suma += e.deltaY * (e.deltaMode ? 16 : 1);
    if (Math.abs(rueda.suma) > 12) { rueda.usada = true; gesto(abajo ? 1 : -1); }
  }, { passive: false });

  // k: el avance de toda la animación (0-1). Hasta KF, la caída (1,9 s); de KF a 1, el huevo se aparta y sale «Día 1».
  const KF = 0.86, U1 = 0.8, U2 = 1.25, DURA = 1900 / KF;
  const caida = { k: 0, objetivo: 0, anima: false, t0: 0, dur: 1, k0: 0, u0: 0, u: null, conScroll: true };
  const enS = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2; };
  function lanzaCaida(objetivo, ahora, conScroll) {
    caida.objetivo = objetivo; caida.anima = true; caida.t0 = ahora; caida.k0 = caida.k;
    caida.u0 = caida.u ?? Math.max(0, (scrollY - m.relatoTop) / m.H); caida.conScroll = conScroll;
    caida.dur = DURA * (objetivo ? 1 : 0.7) * Math.abs(objetivo - caida.k);
    frena(true);
  }
  function uDe(k) {                    // dónde está la página en cada momento de la animación (en pantallas)
    if (caida.objetivo === 1) return k <= KF ? mezcla(caida.u0, U1, enS(k / KF)) : mezcla(U1, U2, enS((k - KF) / (1 - KF)));
    return k >= KF ? mezcla(U1, Math.max(U1, caida.u0), enS((k - KF) / (1 - KF))) : mezcla(0, Math.min(U1, caida.u0), enS(k / KF));
  }
  function pasoCaida(ahora, u) {
    if (caida.anima) {
      const t = caida.dur > 0 ? clamp((ahora - caida.t0) / caida.dur, 0, 1) : 1;
      caida.k = mezcla(caida.k0, caida.objetivo, t);
      caida.u = caida.conScroll ? uDe(caida.k) : u;                          // por dónde va la historia, sin mover la página
      const lejos = scrollY - m.relatoTop > m.H * 3.3;                        // un tirón muy fuerte la sacaría de la escena
      if (t >= 1) { caida.anima = false; hist.llega = ahora; hist.sujeta = 2; frena(false); }
      if (caida.conScroll && (t >= 1 || lejos)) scrollTo({ top: Math.round(m.relatoTop + uDe(t >= 1 ? caida.k : 1) * m.H), behavior: 'instant' });
    } else caida.u = null;
    return Math.min(1, caida.k / KF);
  }
  // Solo mientras dura: escuchar siempre el dedo «por si acaso» obliga al móvil a esperar a la página en cada gesto
  const quietaDurante = (e) => { if (e.cancelable) e.preventDefault(); };
  function frena(si) {
    for (const ev of ['wheel', 'touchmove']) (si ? addEventListener : removeEventListener)(ev, quietaDurante, { passive: false });
  }
  addEventListener('keydown', (e) => {
    if (quieto || e.ctrlKey || e.altKey || e.metaKey) return;
    if (enMarcha()) { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) e.preventDefault(); return; }
    const u = uReal(), sentido = ['ArrowDown', 'PageDown'].includes(e.key) || e.key === ' ' && !e.shiftKey ? 1 : ['ArrowUp', 'PageUp', ' '].includes(e.key) ? -1 : 0;
    if (!sentido || u < -0.01 || u > PARADAS[3] + 0.01 || e.target.closest('input, textarea, select') || e.key === ' ' && e.target.closest('button, a')) return;
    if (sentido > 0 ? hist.i < 3 : hist.i > 0) { e.preventDefault(); gesto(sentido); }
  });

  // Las secciones de abajo aparecen al llegar
  const vigia = 'IntersectionObserver' in window && !quieto
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ve'); vigia.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' })
    : null;
  document.querySelectorAll('.aparece').forEach((el) => (vigia ? vigia.observe(el) : el.classList.add('ve')));

  /* ---------- El cristal de las fichas de la historia: el fondo de detrás, desenfocado una sola vez ---------- */
  let vidrioDe = '';
  function ponVidrio() {
    const quien = [estilo, m.W, m.H, m.d].join();
    if (vidrioDe === quien) return;
    vidrioDe = quien;
    const E = 8, borr = document.createElement('canvas'), b = borr.getContext('2d');
    borr.width = Math.ceil(m.W / E); borr.height = Math.ceil(m.H / E);
    b.filter = `blur(${(estilo === 'neotokyo' ? 10 : 16) / E}px)`;
    if (fondoCapas) fondoCapas.copia(b, borr.width, borr.height); else b.drawImage(fondoLienzo, 0, 0, borr.width, borr.height);
    pasos.forEach((el) => {
      const w = el.offsetWidth, h = el.offsetHeight, x = el.offsetLeft, y = el.offsetTop - (m.movil ? 0 : h / 2);
      const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w / E)); c.height = Math.max(2, Math.round(h / E));
      c.getContext('2d').drawImage(borr, x / E, y / E, w / E, h / E, 0, 0, c.width, c.height);
      est(el, '--vidrio', `url(${c.toDataURL()})`);
    });
  }

  /* ---------- La danza ---------- */
  const t0 = performance.now();
  const VEL = 0.13;                                 // radianes por segundo
  const caras = [];                                 // las caras del móvil y del huevo, pedidas antes de que hagan falta
  let prepara_ = false, antes = t0, vel = quieto ? 0 : VEL, listo = false;
  const cur = { x: -100, y: -100 };
  let fondoAntes = {}, fondoDe = '', fondoCapas = null;
  const calidad = window.NordayCalidad;
  let dormida = false;
  function bucle(ahora) {
    if (calidad.toca(ahora)) paso(ahora);
    if (!dormida) requestAnimationFrame(bucle);
  }
  addEventListener('scroll', () => { if (dormida && !quieto && m.relatoTop - scrollY + m.relatoH > 0) { dormida = false; escena.classList.remove('dormida'); requestAnimationFrame(bucle); } }, { passive: true });
  // quita de la vista lo que el panel de pruebas apaga
  function apagado(k, el) { const si = !!calidad.sin[k]; if (si || el.hidden) el.hidden = si; return si; }
  function paso(ahora) {
    const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
    const t = quieto ? 1e9 : ahora - t0;

    // la bajada: cuánto se ha bajado, en pantallas (u), y la caída (c, de 0 a 1 en la primera 0,8)
    const arriba = m.relatoTop - scrollY;
    const seVe = arriba + m.relatoH > 0;               // la escena, fija, se va cuando se acaba la historia
    if (seVe !== relatoVisto) {                       // fuera de la vista, los Rive de arriba descansan
      relatoVisto = seVe;
      if (!seVe) [nori, adultoR, eclosionR].forEach((r) => corre(r, false));   // al volver, los despierta paso()
    }
    if (!seVe) { dormida = true; escena.classList.add('dormida'); return; }            // ya no se ve: el bucle para hasta que se vuelva a subir
    let u = Math.max(0, -arriba / m.H);
    if (!quieto && !caida.anima) u = paradaDe(ahora);                 // la historia, de escena en escena
    const c = quieto ? (u < 0.4 ? 0 : 1) : pasoCaida(ahora, u);       // la caída: una animación entera, nunca a medias
    if (caida.u !== null) u = caida.u;
    const uh = momento(u, ahora);                                     // lo que pasa dentro de la escena
    calidad.cayendo = caida.anima;
    const neo = estilo === 'neotokyo';
    const fuera = quieto ? c : salida(c / 0.3);                              // lo de arriba se va
    const abre = salida((c - 0.08) / 0.24), cierra = salida((c - 0.8) / 0.18);
    const abierto = quieto ? 0 : abre * (1 - cierra);
    const cae = quieto ? c : Math.pow(clamp((c - 0.28) / 0.34, 0, 1), 2);    // cae cada vez más deprisa
    const sale = quieto ? c : neo ? clamp((c - 0.6) / 0.24, 0, 1) : clamp((c - 0.6) / 0.22, 0, 1);   // el huevo
    // el agujero negro se traga a Nori: un temblor, la caída (cada vez más deprisa), la lente y el destello
    const tiron = neo ? 0 : (quieto ? c : clamp((c - 0.04) / 0.1, 0, 1));
    const caeSin = (c - 0.12) / 0.4, caeBH = neo ? 0 : (quieto ? c : clamp(caeSin, 0, 1));
    const eBH = Math.pow(caeBH, 1.7), eSin = caeSin > 1 ? 1 + (caeSin - 1) * 1.7 : Math.pow(Math.max(0, caeSin), 1.7);
    const arcoBH = neo || quieto ? 0 : clamp((c - 0.38) / 0.24, 0, 1);
    const destello = neo || quieto ? 0 : clamp((c - 0.48) / 0.16, 0, 1);
    const kEtapa = quieto ? (u > 0.8 ? 1 : 0) : salida((u - 0.8) / 0.35);    // el huevo se aparta para el texto
    const colapso = neo ? 0 : (quieto ? c : salida((c - 0.04) / 0.3));       // la esfera se hunde en el agujero negro
    const bajando = u > 0.002;
    escena.classList.toggle('cayendo', bajando);
    if (activa_ && fuera > 0.2) activa(null);

    // el ratón, suavizado: la escena entera se inclina hacia él
    const sigueRaton = ahora - raton.ultimo < 4000;
    suave.x = mezcla(suave.x, sigueRaton ? raton.nx : 0, 0.06);
    suave.y = mezcla(suave.y, sigueRaton ? raton.ny : 0, 0.06);
    if (Math.abs(suave.x - (sigueRaton ? raton.nx : 0)) < 0.001) suave.x = sigueRaton ? raton.nx : 0;     // al llegar, se para de verdad
    if (Math.abs(suave.y - (sigueRaton ? raton.ny : 0)) < 0.001) suave.y = sigueRaton ? raton.ny : 0;
    const sx = quieto ? 0 : suave.x, sy = quieto ? 0 : suave.y;
    const seFue = fuera >= 1 && !quieto;               // lo de arriba (órbita, anillo, «NORDAY») ya no se ve: ni se mueve ni se pinta

    // la entrada: esfera, anillo, Nori y las apps, una a una
    const fEsfera = salida(t / 900), fAnillo = salida((t - 250) / 1000), fNori = conRebote((t - 400) / 750);
    vel = mezcla(vel, activa_ ? 0 : (quieto ? 0 : VEL), 0.05);
    if (!arrastre) { giro += (vel + velExtra) * dt; velExtra *= Math.exp(-dt * 2.2); }

    const centroEsfera = m.cy - m.nh * 0.55;
    const escEsfera = mezcla(0.7, 1, fEsfera) * (neo ? 1 + fuera * 0.25 : Math.max(0.001, 1 - colapso));
    for (const e of [esfera, halo, palabra]) est(e, 'visibility', seFue && (neo || e !== esfera || colapso >= 1) ? 'hidden' : '');
    est(esfera, 'transform', `translate3d(${m.cx - m.esfera / 2 - sx * 16}px, ${centroEsfera - m.esfera / 2 - sy * 12}px, 0) scale(${escEsfera.toFixed(4)})`);
    est(esfera, 'opacity', fEsfera * (neo ? 1 - fuera : 1));
    {                                                                        // la luz de la esfera, hacia donde miras
      const lx = 0.38 - sx * 0.12, ly = 0.28 - sy * 0.12;
      const r = Math.hypot(Math.max(lx, 1 - lx), Math.max(ly, 1 - ly));       // hasta la esquina más lejana, como un degradado de CSS
      est($luz, 'transform', `translate3d(${(lx * m.esfera).toFixed(1)}px, ${(ly * m.esfera).toFixed(1)}px, 0) scale(${(r / 0.95).toFixed(3)})`);
    }
    const tamHalo = m.esfera * 1.7;
    est(halo, 'transform', `translate3d(${m.cx - tamHalo / 2 - sx * 10}px, ${centroEsfera - tamHalo / 2 - sy * 8}px, 0)`);
    est(halo, 'opacity', fEsfera * (1 - fuera));
    est(palabra, 'transform', `translate3d(calc(${m.cx - sx * 34}px - 50%), ${centroEsfera - sy * 20}px, 0) translateY(-55%)`);
    est(palabra, 'opacity', salida((t - 200) / 1200) * (1 - fuera));

    // el anillo, más alto y más plano: rodea a Nori a la altura de la tripa
    const k = 0.2 + sy * 0.06, inclina = sx * 6 * Math.PI / 180;
    const ocx = m.cx + sx * 18, ocy = m.cy - m.nh * 0.26 + sy * 12;
    const fr = mezcla(0.4, 1, fAnillo) * (1 - colapso * 0.85);
    const md = mitades(m.cx, m.oy, m.R * fr, m.R * k * fr, 0);               // se dibuja derecho; seguir al dedo es solo moverlo
    if (!seFue) { dibuja(anilloAtras, md.atras); dibuja(anilloDelante, md.delante); }
    if (neo && !seFue && !quieto && !calidad.ligera) { dibuja(anilloLuz, md.delante); est(luzAnillo, 'strokeDashoffset', (-548 * (t / 4000 % 1)).toFixed(1)); }
    const giraAnillo = `translate3d(${(ocx - m.cx).toFixed(1)}px, ${(ocy - m.oy).toFixed(1)}px, 0) rotate(${(inclina * 180 / Math.PI).toFixed(2)}deg)`;
    for (const an of [anilloAtras, anilloDelante, anilloLuz]) { if (!seFue) est(an, 'transform', giraAnillo); est(an, 'opacity', String(fAnillo * (1 - fuera))); est(an, 'visibility', seFue ? 'hidden' : ''); }

    const nx = m.cx - m.nw / 2 + sx * 10, ny = m.cy - m.nh + sy * 6 + (1 - fNori) * 50;   // (también para la caída)
    const N = { transform: `translate3d(${nx.toFixed(2)}px, ${ny.toFixed(2)}px, 0) scale(${mezcla(0.5, 1, fNori).toFixed(4)})`, transformOrigin: '50% 100%', opacity: clamp(fNori * 2, 0, 1), clipPath: '', filter: '', zIndex: '' };
    if (!bajando) est(sombra, 'transform', `translate3d(${m.cx - m.nw * 0.45 + sx * 6}px, ${m.cy - m.nw * 0.1}px, 0) scale(${mezcla(0.3, 1, fNori)})`);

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
      let opa = p.intro <= 0 ? 0 : mezcla(0.55, 1, delante);
      if (fuera > 0) {
        if (neo) opa *= (1 - fuera) * (Math.random() < fuera * 0.6 ? 0.15 : 1);    // se van con un fallo
        else {                                                                      // el agujero negro se las traga
          const tira = Math.pow(clamp((c - 0.03) / 0.24, 0, 1), 1.6);
          p.x = mezcla(p.x, m.cx, tira); p.y = mezcla(p.y, centroEsfera, tira);
          esc *= Math.max(0.02, 1 - tira); opa *= 1 - clamp((tira - 0.7) / 0.3, 0, 1);
        }
      }
      if (seFue) return;
      est(p.el, 'transform', `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) translate(-50%, ${-m.tam / 2}px) scale(${esc.toFixed(3)})`);
      est(p.el, 'zIndex', p.prof > 0 || p === activa_ ? 5 : 2);
      est(p.el, 'opacity', opa);
      p.el.classList.toggle('sin-nombre', m.movil && p.prof < 0.55 && p !== activa_);
      est(p.el, 'filter', p.prof < 0 && p !== activa_ && !calidad.ligera && !tactil ? `blur(${(-p.prof * 1.6).toFixed(2)}px)` : 'none');
    });
    est(navApps, 'visibility', fuera >= 1 ? 'hidden' : '');
    if (activa_) {
      const izq = activa_.x > m.cx;
      est(ficha, 'left', (izq ? activa_.x - m.tam * 0.7 - 260 : activa_.x + m.tam * 0.7) + 'px');
      est(ficha, 'top', clamp(activa_.y - 60, 80, m.H - 180) + 'px');
    }

    // las notas a mano: una junto a Nori y otra junto a la órbita
    est(notaNori, 'transform', `translate3d(${m.cx + m.nw * 0.5 + 70 + sx * 14}px, ${m.cy - m.nh * 1.02 + sy * 10}px, 0)`);
    est(notaApps, 'transform', `translate3d(${Math.max(16, ocx - m.R * (m.movil ? 0.9 : 0.78)) + sx * 22}px, ${ocy + m.R * k + m.tam * 0.6 + (m.movil ? 86 : 64) + sy * 14}px, 0)`);

    // lo de arriba se va al bajar (y vuelve al subir)
    const deja = bajando ? String(1 - fuera) : '';
    { const o = bajando ? String(0.95 * (1 - fuera)) : ''; est(notaNori, 'opacity', o); est(notaApps, 'opacity', o); }
    est(tituloEl, 'opacity', deja); est(tituloEl, 'transform', bajando ? `translateY(${(-fuera * 40).toFixed(1)}px)` : '');
    est(pieIzq, 'opacity', deja); est(pieIzq, 'visibility', bajando && fuera >= 1 ? 'hidden' : '');
    est(bajar, 'opacity', deja);
    est(estilosEl, 'opacity', m.movil ? deja : '');
    est(estilosEl, 'visibility', m.movil && bajando && fuera >= 1 ? 'hidden' : '');

    // ---- la bajada: Nori cae por el agujero, sale el huevo y crece ----
    const { etapa, mov } = m;
    const P = { x: mezcla(m.cx, etapa.x, kEtapa) + sx * 8, y: mezcla(m.cy, etapa.y, kEtapa) + sy * 5 };   // los pies
    const faseAhora = !bajando ? 'arriba' : c < 0.6 ? 'cae' : u < 1.8 ? 'huevo' : u < 2.8 ? 'cria' : 'adulto';
    if (faseAhora !== faseAntes) {
      const o = ORDEN[faseAhora] - ORDEN[faseAntes];
      if (ORDEN[faseAhora] >= 2 && ORDEN[faseAntes] >= 2) {                    // de una fase a otra: brinco y chispas
        popT = ahora;
        const alto = faseAhora === 'huevo' ? m.eh : faseAhora === 'cria' ? m.nh : m.ah;
        if (faseAhora === 'cria' && faseAntes === 'huevo' && eclosionIn && eclosionIn.abierto) {
          eclosionIn.abierto.value = true; eclosionT = ahora; popT = ahora + 330;   // salta la tapa y, después, sale Nori
          setTimeout(() => chispazo(P.x, P.y - alto * 0.45), 330);
        } else chispazo(P.x, P.y - alto * 0.45);
        if (faseAhora !== 'cria' && eclosionIn && eclosionIn.abierto) eclosionIn.abierto.value = false;
      } else if (o > 0 && faseAhora === 'huevo' && !neo) chispazo(m.cx, centroEsfera);
      faseAntes = faseAhora;
    }
    // la eclosión y Nori adulto se preparan al llegar a «Día 1», en ratos libres: ni durante la caída ni al ir a verlos
    if (u > 1.1 && !enMarcha() && !prepara_) { prepara_ = true; enUnRato(() => { ['huevo-exultante', 'cria-sonriente', 'adulto-sonriente'].forEach((n) => { const i = new Image(); i.src = `img/nori-${n}.webp`; caras.push(i); }); cargaEclosion(); setTimeout(() => enUnRato(cargaAdulto), 700); }); }
    const pop = quieto ? 1 : conRebote((ahora - popT) / 600);
    let caraX = m.cx + sx * 10, caraY = m.cy - m.nh * 0.62;

    // Nori de cría: arriba, cayendo o, ya nacido, en su sitio
    if (faseAhora === 'cria') {
      N.transformOrigin = '50% 100%';
      N.transform = `translate3d(${P.x - m.nw / 2}px, ${P.y - m.nh}px, 0) scale(${mezcla(0.35, 1, pop).toFixed(3)})`;
      N.opacity = ahora < popT ? 0 : 1;
      caraX = P.x; caraY = P.y - m.nh * 0.62;
    } else if (faseAhora === 'cae' && neo && cae > 0 && cae < 1) {
      {                                                                          // cae por el suelo, con fallos
        const dy = cae * m.nh * 1.15, salto = Math.random() < 0.35 ? (Math.random() - 0.5) * 12 : 0;
        N.transformOrigin = '50% 100%';
        N.transform = `translate3d(${nx + salto}px, ${ny + dy}px, 0)`;
        N.clipPath = `inset(0 0 ${Math.max(0, ny + dy + m.nh - m.cy).toFixed(1)}px 0)`;
        N.filter = 'drop-shadow(4px 0 0 rgba(255,46,136,.75)) drop-shadow(-4px 0 0 rgba(0,229,255,.75))';
        N.opacity = 1;
      }
    } else if (faseAhora === 'cae' && !neo && tiron > 0 && caeBH < 1) {       // el agujero negro se lo traga
      const H = { x: m.cx, y: centroEsfera };
      const p = caeNori(eBH, H, { x: nx + m.nw / 2, y: ny + m.nh / 2 });
      const tiembla = tiron * (1 - clamp(eBH * 4, 0, 1));
      p.x += (Math.random() - 0.5) * 6 * tiembla; p.y += (Math.random() - 0.5) * 3 * tiembla;
      poneEnPose(N, p, m.nw, m.nh, H);
      const r = Math.pow(eBH, 0.7);                                        // la luz se corre al rojo y se apaga
      N.filter = r > 0.01
        ? `sepia(${Math.min(1, r * 1.4).toFixed(2)}) hue-rotate(${(-28 * r).toFixed(1)}deg) saturate(${(1 + 2.2 * r).toFixed(2)}) brightness(${(1 + 0.3 * r - 0.95 * Math.pow(r, 2.5)).toFixed(2)}) drop-shadow(0 0 ${(6 + 10 * r).toFixed(1)}px rgba(255,${Math.round(170 - 110 * r)},40,${(0.35 + 0.4 * r).toFixed(2)}))`
        : '';
      N.opacity = 1 - clamp((eBH - 0.7) / 0.3, 0, 1);
    } else if (faseAhora !== 'arriba' && !(faseAhora === 'cae' && (neo ? cae <= 0 : tiron <= 0))) N.opacity = 0;
    for (const k in N) est(noriCaja, k, k === 'opacity' ? String(N[k]) : N[k]);

    // los restos que se traga el agujero y la lente
    if (!neo && !quieto && faseAhora === 'cae') dibujaEstela(eSin, arcoBH, { x: m.cx, y: centroEsfera }, { x: nx + m.nw / 2, y: ny + m.nh / 2 }, m.nh * 0.36);
    else limpiaEstela(false);
    miraForzada = !neo && tiron > 0 && caeBH < 1 ? { x: m.cx, y: centroEsfera } : null;

    // el huevo: sale del agujero y espera en su sitio
    let verHuevo = 0;
    if ((faseAhora === 'cae' || faseAhora === 'huevo') && sale > 0) {
      const e = quieto ? 1 : salida(sale);
      const quiere = uh > 1.05 ? 'exultante' : 'sonriente';
      if (huevo.dataset.cara !== quiere) { huevo.dataset.cara = quiere; huevoImg.src = `img/nori-huevo-${quiere}.webp`; }
      let gira = 0;
      if (!quieto) {
        if (uh > 1.05) gira += Math.sin(ahora / 170) * 4;                                   // contento, se balancea
        const abre_ = hist.anima && hist.i === 2 ? clamp((u - 1.3) / 0.4, 0, 1) : uh > 1.6 && ahora % 2600 < 700 ? 0.5 * Math.sin(Math.PI * (ahora % 2600) / 700) : 0;
        if (abre_) gira += Math.sin(ahora / 38) * 7 * abre_;                                 // se mueve por dentro; y antes de abrirse, tiembla
      }
      const brinco = mezcla(0.35, 1, faseAntes === 'huevo' ? pop : 1) * (1 + 0.13 * Math.sin(Math.PI * clamp(1 - (ahora - latidoT) / 380, 0, 1)));   // + el latido al marcar
      if (neo) {                                                                 // sube por el agujero del suelo
        const baja = (1 - e) * m.eh;
        est(huevo, 'transformOrigin', '50% 100%');
        est(huevo, 'transform', `translate3d(${P.x - m.ew / 2}px, ${P.y - m.eh + baja}px, 0) rotate(${gira.toFixed(2)}deg) scale(${brinco.toFixed(3)})`);
        est(huevo, 'clipPath', baja > 0.5 ? `inset(0 0 ${baja.toFixed(1)}px 0)` : '');
      } else {                                                                   // nace del agujero negro y baja a su sitio
        const cy = mezcla(centroEsfera, P.y - m.eh / 2, e);
        est(huevo, 'transformOrigin', '50% 50%');
        est(huevo, 'transform', `translate3d(${P.x - m.ew / 2}px, ${cy - m.eh / 2}px, 0) rotate(${gira.toFixed(2)}deg) scale(${(mezcla(0.05, 1, quieto ? 1 : conRebote(sale)) * brinco).toFixed(3)})`);
        est(huevo, 'clipPath', '');
      }
      verHuevo = 1;
    }
    est(huevo, 'opacity', verHuevo);

    // la eclosión: la tapa salta en Rive y, después, sale Nori
    const desdeEclosion = ahora - eclosionT;
    if (faseAhora === 'cria' && eclosionR && desdeEclosion < 1150) {
      est(eclosionC, 'transformOrigin', '50% 100%');
      est(eclosionC, 'transform', `translate3d(${P.x - m.ew / 2}px, ${P.y - m.eh}px, 0)`);
      est(eclosionC, 'opacity', 1 - clamp((desdeEclosion - 800) / 350, 0, 1));
    } else est(eclosionC, 'opacity', 0);

    // Nori adulto
    if (faseAhora === 'adulto') {
      est(adulto, 'transformOrigin', '50% 100%');
      est(adulto, 'transform', `translate3d(${P.x - m.aw / 2}px, ${P.y - m.ah}px, 0) scale(${mezcla(0.35, 1, pop).toFixed(3)})`);
      est(adulto, 'opacity', 1);
      miraAdulto(ahora, P.x, P.y - m.ah * (1 - 0.444));
    } else est(adulto, 'opacity', 0);
    // cada Nori de Rive, en marcha solo si se ve: la escena en pantalla y él a la vista
    corre(nori, seMuestra(noriCaja));
    corre(eclosionR, !apagado('eclosion', eclosionC) && seMuestra(eclosionC));
    corre(adultoR, !apagado('adulto', adulto) && seMuestra(adulto));
    caraPos.x = caraX; caraPos.y = caraY;

    // la sombra, bajo quien esté
    if (bajando) {
      const ancho = faseAhora === 'adulto' ? m.aw * 0.7 : faseAhora === 'cria' ? m.nw * 0.9 : m.ew * 1.05;
      const vis = faseAhora === 'cae' ? (sale > 0 ? salida(sale) : 1 - clamp((neo ? cae : tiron) * 3, 0, 1)) : 1;
      est(sombra, 'transform', `translate3d(${P.x - m.nw * 0.45}px, ${P.y - m.nw * 0.1}px, 0) scale(${(ancho / (m.nw * 0.9)).toFixed(3)})`);
      est(sombra, 'opacity', vis);
    } else est(sombra, 'opacity', '');

    // el agujero: en Neotokyo+, con fallos mientras se abre, se cierra o cae Nori
    const fallo = neo ? (((abre > 0.02 && abre < 0.98) || (cierra > 0.02 && cierra < 0.98)) ? 1 : (cae > 0 && cae < 1 ? 0.45 : 0)) : 0;
    caido = c;
    ponAgujero(abierto, fallo, destello, m.cx, neo ? m.cy : centroEsfera, neo);

    // el móvil: la app hace lo que cuenta el texto (marcar, la experiencia, el ritmo)
    if (mov) {
      est(movil, 'width', mov.w + 'px'); est(movil, 'height', mov.h + 'px');
      est(movil, '--esc', (mov.w / 270).toFixed(3));
      est(movil, 'transform', `translate3d(${(mov.x + sx * 6).toFixed(1)}px, ${(mov.y + (1 - kEtapa) * 50 + sy * 4).toFixed(1)}px, 0) rotate(${(-3 + sx * 2).toFixed(2)}deg)`);
      est(movil, 'opacity', kEtapa);
      est(movil, 'visibility', kEtapa > 0.01 ? 'visible' : 'hidden');
      ponMovil(uh, ahora, P);
    } else est(movil, 'visibility', 'hidden');

    // la barra de progreso: Día 1 · Semanas · Contigo
    est(progreso, 'opacity', kEtapa);
    est(progreso, 'visibility', kEtapa > 0.01 ? 'visible' : 'hidden');
    est(hilo, 'transform', `scaleX(${clamp((u - 1.0) / 1.8, 0, 1).toFixed(3)})`);
    hitos.forEach((h, i) => h.classList.toggle('hecho', u >= [0.95, 1.8, 2.8][i]));

    // los titulares: se iluminan palabra a palabra al llegar
    palabras.forEach((ps, i) => {
      const lp = quieto ? 1 : clamp((u - (1.25 + i) + 0.42) / 0.3, 0, 1);
      ps.forEach((p, j) => { est(p, 'opacity', (0.16 + 0.84 * clamp(lp * ps.length - j, 0, 1)).toFixed(3)); });
    });

    // los textos de la historia: pasan por delante, de uno en uno
    pasos.forEach((el, i) => {
      let d = u - (1.25 + i);
      if (i === pasos.length - 1) d = Math.min(d, 0);                     // el último se queda
      const o = quieto ? (Math.abs(d) < 0.5 ? 1 : 0) : clamp(1.7 - Math.abs(d) * 3.4, 0, 1);
      const ty = quieto ? 0 : -d * m.H * 0.3;
      est(el, 'opacity', o); est(el, 'visibility', o > 0.02 ? 'visible' : 'hidden');
      est(el, 'transform', m.movil ? `translateY(${ty.toFixed(1)}px)` : `translateY(calc(-50% + ${ty.toFixed(1)}px))`);
    });

    // el fondo, en capas
    esporas.forEach((s) => {
      const dx = s.x * m.W + sx * 26 * s.prof, dy = s.y * m.H + sy * 18 * s.prof + Math.sin(t / 1000 * s.vel + s.fase) * 10;
      est(s.el, 'transform', `translate3d(${dx}px, ${dy}px, 0)`);
      est(s.el, 'opacity', salida((t - 600) / 1500));
    });

    // el fondo de la identidad: capas quietas que se montan una vez y solo siguen al dedo (js/fondos.js)
    if (window.NordayFondos && !apagado('fondo', fondo)) {
      const quien = [estilo, m.W, m.H, m.d].join();
      if (fondoDe !== quien) { fondoDe = quien; fondoCapas = window.NordayFondos.monta(fondo, estilo, m.W, m.H, m.d); fondoAntes = {}; tamano(fondoLienzo, fondoCapas ? 1 : m.W * m.d, fondoCapas ? 1 : m.H * m.d); }
      if (fondoCapas) {
        if (fondoAntes.sx !== sx || fondoAntes.sy !== sy) { fondoAntes = { sx, sy }; fondoCapas.mueve(sx, sy); }
      } else {
        fondoCtx.setTransform(m.d, 0, 0, m.d, 0, 0);
        window.NordayFondos.dibuja(fondoCtx, m.W, m.H, quieto ? 0 : ahora / 1000, estilo, sx, sy, quieto ? 1 : salida((ahora - estiloDesde - 200) / 2600));
      }
      if (!enMarcha() && ahora - estiloDesde > 1200) ponVidrio();
    }

    // el cursor: un aro que sigue al ratón con un poco de retraso
    cur.x = mezcla(cur.x, raton.cx, 0.25); cur.y = mezcla(cur.y, raton.cy, 0.25);
    if (!tactil) est(cursor, 'transform', `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0)`);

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
    if (nori && !apagado('cria', lienzo) && seMuestra(noriCaja)) nori.pinta(ahora);

    if (!listo && t > 1100 + n * 230 + 500) { listo = true; escena.classList.add('lista'); }
  }
  if (quieto) { paso(performance.now()); addEventListener('resize', () => paso(performance.now())); }
  else requestAnimationFrame(bucle);
})();
