/* Las secciones de abajo: titulares que se iluminan, el bento de las apps (con su demo, el reloj de Focus
   y el libro de Ideas), la constancia día a día, la galería que se abre como una baraja y corre de lado,
   la firma, Nori adulto que mira, el cierre con Nori que celebra y el pie con la órbita pequeña (Nori dormido y las apps girando). */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactil = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
  const mezcla = (a, b, t) => a + (b - a) * t;
  const salida = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const conRive = !quieto && !!window.NordayRive;

  /* ---------- Los titulares: cada palabra en su caja, para que se iluminen una tras otra ---------- */
  document.querySelectorAll('.ilumina').forEach((h) => {
    let n = 0;
    const parte = (nodo) => {
      [...nodo.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(t); return; }
            const s = document.createElement('span'); s.className = 'pal'; s.textContent = t;
            s.style.transitionDelay = (n++ * 70) + 'ms';
            frag.append(s);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1) parte(c);
      });
    };
    parte(h);
  });

  /* ---------- Lo que se activa al llegar ---------- */
  const alVer = (el, hacer, margen = '0px 0px -12% 0px') => {
    if (!el) return;
    if (quieto || !('IntersectionObserver' in window)) { hacer(true); return; }
    new IntersectionObserver((es) => es.forEach((e) => hacer(e.isIntersecting)), { rootMargin: margen }).observe(el);
  };
  document.querySelectorAll('.ilumina, .firma, .c-ideas').forEach((el) => alVer(el, (si) => { if (si) el.classList.add('ve'); }));

  // Chispas, como las de la historia (los estilos son los de .chispas)
  function chispas(caja, x, y, n = 10) {
    if (quieto) return;
    let capa = caja.querySelector(':scope > .chispas');
    if (!capa) { capa = document.createElement('div'); capa.className = 'chispas'; caja.appendChild(capa); }
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = 34 + Math.random() * 46;
      e.style.left = x + 'px'; e.style.top = y + 'px';
      e.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); e.style.setProperty('--dy', (Math.sin(a) * d * 0.8 - 18).toFixed(1) + 'px');
      capa.appendChild(e); setTimeout(() => e.remove(), 900);
    }
  }

  /* ---------- El bento: brillo que sigue al ratón y celdas que se inclinan ---------- */
  document.querySelectorAll('.celda').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      if (tactil || quieto) return;
      c.classList.add('mueve');
      c.style.setProperty('--rx', (-(y / b.height - 0.5) * 7).toFixed(2) + 'deg');
      c.style.setProperty('--ry', ((x / b.width - 0.5) * 9).toFixed(2) + 'deg');
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('mueve'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  // La demo de Habits: se marca de verdad, como en la app
  const demo = document.querySelector('.demo'), demoNori = $('demoNori'), demoXp = $('demoXp'), demoPista = $('demoPista');
  if (demo) {
    const botones = [...demo.querySelectorAll('button')];
    const pon = () => {
      const n = botones.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
      demoXp.style.transform = `scaleX(${(0.12 + n * 0.29).toFixed(2)})`;
      demoNori.src = `img/nori-cria-${n === 3 ? 'exultante' : n === 0 ? 'sonriente' : 'sonriente'}.webp`;
      demoPista.textContent = n === 3 ? '¡Todo hecho por hoy!' : n === 0 ? 'Tócalos para marcarlos' : `Llevas ${n} de 3`;
    };
    botones.forEach((b) => b.addEventListener('click', () => {
      const si = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(si));
      if (si) {
        demoNori.classList.remove('salta'); void demoNori.offsetWidth; demoNori.classList.add('salta');
        setTimeout(() => demoNori.classList.remove('salta'), 420);
        const bd = demo.getBoundingClientRect(), bb = b.querySelector('b').getBoundingClientRect();
        chispas(demo, bb.left - bd.left + bb.width / 2, bb.top - bd.top + bb.height / 2, 8);
      }
      pon();
    }));
    pon();
  }

  // El reloj de Focus: un foco de 25 minutos, a toda prisa, mientras se ve
  const aro = $('relojAro'), relojTxt = $('relojTxt');
  if (aro) {
    let corre = false, t0 = 0, tPinta = 0;
    const L = 2 * Math.PI * 52;
    const paso = (t) => {
      if (!corre) return;
      const k = ((t - t0) / 12000) % 1;                     // 25 minutos en 12 s
      const resta = Math.ceil(25 * 60 * (1 - k));
      if (t - tPinta > 30) {                                 // 30 veces por segundo: el aro avanza menos de 1 px cada vez
        tPinta = t;
        relojTxt.textContent = `${String(Math.floor(resta / 60)).padStart(2, '0')}:${String(resta % 60).padStart(2, '0')}`;
        aro.style.strokeDashoffset = (L * k).toFixed(1);
      }
      requestAnimationFrame(paso);
    };
    alVer(aro.closest('.celda'), (si) => {
      if (quieto) return;
      if (si && !corre) { corre = true; t0 = performance.now(); requestAnimationFrame(paso); } else if (!si) corre = false;
    }, '0px');
  }

  /* ---------- La constancia: dos semanas, día a día ---------- */
  const rango = $('cpRango');
  if (rango) {
    const FALTA = new Set([6, 7, 8]);                        // te vas unos días
    const diasA = $('cpDiasA'), diasB = $('cpDiasB');
    for (let i = 0; i < 14; i++) { diasA.appendChild(document.createElement('i')); diasB.appendChild(document.createElement('i')); }
    const racha = $('cpRacha'), ritmo = $('cpRitmo'), dice = $('cpDice'), nori = $('cpNori'), cpDia = $('cpDia');
    let antes = 1;
    const pon = (d) => {
      let r = 0, rit = 0.45;
      for (let i = 1; i <= d; i++) {
        if (FALTA.has(i)) { r = 0; rit = Math.max(0.3, rit - 0.06); } else { r++; rit = Math.min(0.95, rit + 0.06); }
      }
      racha.textContent = r;
      racha.classList.toggle('rota', FALTA.has(d));
      ritmo.style.transform = `scaleX(${rit.toFixed(3)})`;
      [diasA, diasB].forEach((fila) => [...fila.children].forEach((c, i) => {
        const dia = i + 1;
        c.className = dia > d ? '' : FALTA.has(dia) ? 'no' : 'si';
        if (dia === d) c.classList.add('hoy');
      }));
      const cara = FALTA.has(d) ? 'triste' : (d === 9 || d === 10) ? 'exultante' : 'sonriente';
      const quiere = `img/nori-cria-${cara}.webp`;
      if (!nori.src.endsWith(quiere.slice(5))) {
        nori.src = quiere;
        if (cara === 'exultante') { nori.classList.remove('salta'); void nori.offsetWidth; nori.classList.add('salta'); }
      }
      dice.textContent = FALTA.has(d) ? 'Si faltas unos días, Nori se pone triste…' : (d === 9 || d === 10) ? '…y cuando vuelves, se alegra' : `Día ${d}`;
      cpDia.textContent = d;
      antes = d;
    };
    let tocado = false, vivo = null;
    rango.addEventListener('input', () => { tocado = true; pon(+rango.value); });
    alVer(rango.closest('.compara'), (si) => {
      if (quieto || tocado) return;
      if (si && !vivo) vivo = setInterval(() => { if (tocado) { clearInterval(vivo); return; } rango.value = (+rango.value % 14) + 1; pon(+rango.value); }, 750);
      else if (!si && vivo) { clearInterval(vivo); vivo = null; }
    }, '0px');
    pon(1);
  }

  /* ---------- Las ideas: la baraja se abre y la galería corre de lado ---------- */
  const galeria = $('ideas'), pista = $('gfPista'), marquesina = $('marquesina');
  /* En las pantallas táctiles o estrechas, los posts se pasan de lado con el dedo: una tira normal, que mueve el propio navegador (sin guion, no
     puede dar tirones), con parada en cada uno. Empieza como baraja y se abre al llegar. En pantallas grandes, corre al bajar, como siempre. */
  const deLado = matchMedia('(max-width:899px),(pointer:coarse)');
  if (galeria && pista) {
    const cosas = [...pista.children], puntos = document.createElement('div');
    puntos.className = 'gf-puntos'; puntos.setAttribute('role', 'group'); puntos.setAttribute('aria-label', 'Ir a uno');
    const bs = cosas.map((c, i) => {
      c.style.setProperty('--i', i);
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${i + 1} de ${cosas.length}`);
      b.addEventListener('click', () => pista.scrollTo({ left: c.offsetLeft - (pista.clientWidth - c.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' }));
      puntos.append(b); return b;
    });
    pista.after(puntos); bs[0].setAttribute('aria-current', 'true');
    let actual = 0;
    pista.addEventListener('scroll', () => {
      if (!deLado.matches) return;
      const paso = (pista.scrollWidth - pista.clientWidth) / (cosas.length - 1), i = Math.max(0, Math.min(cosas.length - 1, Math.round(pista.scrollLeft / Math.max(1, paso))));
      if (i !== actual) { bs[actual].removeAttribute('aria-current'); bs[i].setAttribute('aria-current', 'true'); actual = i; }
    }, { passive: true });
    if (!quieto) { pista.classList.add('cerrada'); alVer(pista, (si) => { if (si) pista.classList.remove('cerrada'); }, '0px 0px -35% 0px'); }
  }
  if (galeria && pista && !quieto) {
    const piezas = [...pista.children], pies = piezas.map((el) => el.querySelector('figcaption'));
    let pie = -1;
    // las medidas se toman al cambiar el tamaño, y se pinta una vez por fotograma como mucho
    let med = null, pedido = false;
    const mideG = () => { med = { W: innerWidth, H: innerHeight, alto: galeria.offsetHeight, cw: piezas[0].offsetWidth, mq: marquesina.offsetWidth }; };
    // si la ventana pasa de grande a estrecha, la tira se queda sin lo que ponía la otra
    const suelta = () => { med = null; pie = -1; piezas.forEach((el, i) => { el.style.transform = el.style.zIndex = ''; if (pies[i]) pies[i].style.opacity = ''; }); marquesina.style.transform = ''; };
    deLado.addEventListener('change', () => { suelta(); pide(); });
    const pinta = () => {
      pedido = false;
      if (deLado.matches) return;
      const caja = galeria.getBoundingClientRect();
      if (caja.bottom < -50 || caja.top > innerHeight + 50) return;
      if (!med) mideG();
      const { W, cw } = med, total = med.alto - innerHeight;
      const p = clamp(-caja.top / total, 0, 1);
      const hueco = cw * 0.16, giroMax = 22;
      const x0 = Math.max(24, (W - 1160) / 2 + 24);
      const ultimo = x0 + (piezas.length - 1) * (cw + hueco) + cw;
      const corre = Math.max(0, ultimo - W + x0) * salida(clamp((p - 0.22) / 0.7, 0, 1));
      const abre = salida(clamp(p / 0.2, 0, 1));
      // los pies, amontonados, no se leen: salen al abrirse la baraja
      const verPie = clamp((abre - 0.6) / 0.4, 0, 1);
      if (verPie !== pie) { pie = verPie; pies.forEach((f) => { if (f) f.style.opacity = pie.toFixed(2); }); }
      piezas.forEach((el, i) => {
        const fila = x0 + i * (cw + hueco) - corre;
        const baraja = W / 2 - cw / 2 + (i - 2) * 7;
        const x = mezcla(baraja, fila, abre);
        const giro = mezcla((i - 2) * 5, 0, abre);
        const y = mezcla(-i * 3 + Math.abs(i - 2) * 6, 0, abre);
        const inclina = clamp(((x + cw / 2) - W / 2) / W, -1, 1) * -giroMax * abre;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(900px) rotateY(${inclina.toFixed(2)}deg) rotate(${giro.toFixed(2)}deg)`;
        el.style.zIndex = abre < 0.5 ? 10 - Math.abs(i - 2) : '';
      });
      marquesina.style.transform = `translate3d(${(-p * 0.45 * med.mq).toFixed(1)}px, 0, 0)`;
    };
    const alReves = (c) => 1 - Math.cbrt(1 - c);                             // salida(), al revés
    const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(pinta); } };
    addEventListener('scroll', pide, { passive: true });
    /* Al parar, se posa sola en una pieza (o en la baraja cerrada): nunca se queda con dos a medias */
    window.NordayAlParar(() => {
      if (deLado.matches) return;
      const caja = galeria.getBoundingClientRect(), total = galeria.offsetHeight - innerHeight, y = -caja.top;
      if (y <= 2 || y >= total - 2) return;
      if (!med) mideG();
      const { W, cw } = med, hueco = cw * 0.16, x0 = Math.max(24, (W - 1160) / 2 + 24);
      const max = Math.max(1, 2 * x0 + (piezas.length - 1) * (cw + hueco) + cw - W);
      // en qué punto de la bajada queda centrada cada una: la cuenta de `corre`, al revés
      const sitios = [0, ...piezas.map((_, j) => 0.22 + 0.7 * alReves(clamp((x0 + j * (cw + hueco) - (W - cw) / 2) / max, 0, 1))), 1];
      // la siguiente en el sentido del gesto; si apenas se ha movido, vuelve a la que estaba
      const p = y / total, k = Math.max(0, sitios.findLastIndex((x) => x <= p)), a = sitios[k], b = sitios[Math.min(k + 1, sitios.length - 1)], va = b > a ? (p - a) / (b - a) : 0;
      const cerca = window.NordayBaja() ? (va > 0.12 ? b : a) : (va < 0.88 ? a : b);
      if (Math.abs(cerca - p) * total < 3) return;
      scrollTo({ top: Math.round(scrollY + (cerca - p) * total), behavior: 'smooth' });
    });
    addEventListener('resize', () => { med = null; pide(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { med = null; pide(); }).observe(marquesina);   // al llegar la letra o cambiar el estilo
    pinta();
  }

  /* ---------- La firma: el largo del trazo, para dibujarla ---------- */
  const firma = $('firma');
  if (firma) { const p = firma.querySelector('path'); try { firma.style.setProperty('--largo', Math.ceil(p.getTotalLength())); } catch (e) { /* nada */ } }

  /* ---------- Rive: Nori adulto que mira (la persona) y Nori de cría que celebra (el cierre) ---------- */
  const raton = { x: innerWidth / 2, y: innerHeight / 2, t: -1e9 };
  addEventListener('pointermove', (e) => { raton.x = e.clientX; raton.y = e.clientY; raton.t = performance.now(); }, { passive: true });

  function enRive(caja, lienzo, buffer, maquina, alinea, alCargar) {
    const d = Math.min(window.devicePixelRatio || 1, 3);
    const mide = () => {                                                    // solo si cambia: dar tamaño a un lienzo lo vacía
      const w = Math.round(caja.clientWidth * d), h = Math.round(caja.clientHeight * d);
      if (lienzo.width === w && lienzo.height === h) return false;
      lienzo.width = w; lienzo.height = h; return true;
    };
    mide();
    const r = new rive.Rive({
      buffer, canvas: lienzo, stateMachines: maquina, autoplay: true,
      layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: alinea }),
      onLoad: () => { r.resizeToCanvas(); caja.classList.add('rive'); alCargar(Object.fromEntries((r.stateMachineInputs(maquina) || []).map((i) => [i.name, i]))); }
    });
    addEventListener('resize', () => { if (mide()) r.resizeToCanvas(); });
    alVer(caja, (si) => { if (si) r.play(); else r.pause(); }, '100px');
    return r;
  }
  const deB64 = window.NordayB64;
  const pon = (e, v) => { if (e && Math.abs(e.value - v) > 0.05) e.value = v; };

  // Nori adulto, en «La hace una persona»: te mira y, quieto un rato, se duerme
  const qCaja = document.querySelector('.q-nori'), qLienzo = $('quienRive');
  if (qCaja && conRive) {
    let ins = null, lento = { x: 50, y: 50 }, duerme = false;
    const arranca = () => {
      if (!window.NORI_RIV) return;
      enRive(qCaja, qLienzo, deB64(window.NORI_RIV), 'Nori', rive.Alignment.Center, (i) => { ins = i; });
      const mira = () => {
        if (!qVisible) return;
        if (ins) {
          const b = qLienzo.getBoundingClientRect(), fx = b.left + b.width * 0.503, fy = b.top + b.height * 0.444;
          const q = performance.now() - raton.t;
          const zz = q > 15000;
          if (zz !== duerme) { duerme = zz; if (ins.dormido) ins.dormido.value = zz; }
          const ox = zz ? 50 : 50 + 50 * clamp((raton.x - fx) / Math.max(240, innerWidth * 0.42));
          const oy = zz ? 55 : 50 + 50 * clamp((raton.y - fy) / Math.max(240, innerHeight * 0.42));
          lento.x += (ox - lento.x) * 0.12; lento.y += (oy - lento.y) * 0.12;
          pon(ins.mirarX, lento.x); pon(ins.mirarY, lento.y);
        }
        requestAnimationFrame(mira);
      };
      alVer(qCaja, (si) => { const era = qVisible; qVisible = si; if (si && !era) requestAnimationFrame(mira); }, '100px');
    };
    let pedido = false, qVisible = false;
    alVer(qCaja, (si) => {
      if (!si || pedido) return;
      pedido = true;
      const datos = window.NORI_RIV ? null : new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'nori-riv.js'; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
      Promise.all([window.NordayRive(), datos]).then(arranca).catch(() => {});
    }, '300px 0px 300px 0px');
  }

  // Nori de cría, en el cierre: mira el botón y celebra cuando pasas por él
  const fCaja = document.querySelector('.f-nori'), fLienzo = $('finRive'), insignia = $('insignia');
  if (fCaja && insignia) {
    let ins = null, alegre = false;
    if (!quieto && window.NoriTitere) {
      let titere = null, visible = false;
      const mideFin = () => {
        const d = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(fCaja.clientWidth * d), h = Math.round(fCaja.clientHeight * d);
        if (fLienzo.width !== w || fLienzo.height !== h) { fLienzo.width = w; fLienzo.height = h; }
      };
      alVer(fCaja, (si) => {
        const era = visible; visible = si;
        if (titere) { if (si && !era) requestAnimationFrame(mira); return; }
        if (!si) return;
        mideFin(); addEventListener('resize', mideFin);
        titere = window.NoriTitere(fLienzo, { alCargar: () => { ins = titere.entradas; fCaja.classList.add('rive'); } });
        requestAnimationFrame(mira);
      }, '200px 0px 200px 0px');
      const lento = { x: 0, y: 0 }, ojos = { x: 0, y: 0 };
      const mira = (ahora) => {
        if (!visible) { titere.pausa(); return; }
        if (ins) {
          const b = fLienzo.getBoundingClientRect(), fx = b.left + b.width / 2, fy = b.top + b.height * 0.38;
          const ox = clamp((raton.x - fx) / (innerWidth * 0.42)), oy = clamp((raton.y - fy) / (innerHeight * 0.5));
          ojos.x = mezcla(ojos.x, ox, 0.22); ojos.y = mezcla(ojos.y, oy, 0.22);
          lento.x = mezcla(lento.x, ox, 0.05); lento.y = mezcla(lento.y, oy, 0.05);
          pon(ins.mirarX, 50 + 50 * clamp(lento.x * 0.9)); pon(ins.mirarY, 50 + 50 * clamp(lento.y * 0.8));
          pon(ins.ojosX, 50 + 50 * clamp(ojos.x * 0.55 + (ojos.x - lento.x) * 1.4)); pon(ins.ojosY, 50 + 50 * clamp(ojos.y * 0.55 + (ojos.y - lento.y) * 1.4));
          ins.alegre.value = alegre;
          if (window.NordayCalidad.toca(ahora)) titere.pinta(ahora);
        }
        requestAnimationFrame(mira);
      };
    }
    const celebra = (si) => {
      alegre = si;
      if (si) { const b = fCaja.getBoundingClientRect(); chispas(fCaja, b.width / 2, b.height * 0.4, 14); }
      if (!ins) { fCaja.querySelector('img').src = `img/nori-cria-${si ? 'exultante' : 'sonriente'}.webp`; }
    };
    insignia.addEventListener('pointerenter', () => celebra(true));
    insignia.addEventListener('pointerleave', () => { celebra(false); insignia.style.transform = ''; });
    insignia.addEventListener('focus', () => celebra(true));
    insignia.addEventListener('blur', () => celebra(false));
    // el botón se deja atraer por el ratón
    if (!tactil && !quieto) {
      insignia.closest('.final').addEventListener('pointermove', (e) => {
        const b = insignia.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
        const d = Math.hypot(dx, dy);
        insignia.style.transform = d < 160 ? `translate3d(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px, 0)` : '';
      });
    }
  }

  /* ---------- El pie: la órbita pequeña. Las apps giran alrededor de Nori dormido;
     al pasar por una (o con el teclado), la órbita se para y Nori se despierta a mirarla. ---------- */
  const pOrbita = $('pieOrbita');
  if (pOrbita) {
    const lunas = [...pOrbita.querySelectorAll('.p-luna')], pNori = $('pieNori').querySelector('img');
    const RX = 150, RY = 42, GIRO = -10 * Math.PI / 180, VUELTA = 26000;
    const cos = Math.cos(GIRO), sin = Math.sin(GIRO);
    let fase = 0, antes = 0, parada = false, visible = false;
    const coloca = () => lunas.forEach((l, i) => {
      const a = fase + i * (Math.PI * 2 / lunas.length), x = RX * Math.cos(a), y = RY * Math.sin(a);
      const delante = Math.sin(a), esc = 0.82 + 0.26 * (delante + 1) / 2;
      l.style.transform = `translate(${(150 + x * cos - y * sin).toFixed(1)}px, ${(150 + x * sin + y * cos).toFixed(1)}px) scale(${esc.toFixed(3)})`;
      l.style.zIndex = delante > 0 ? 5 : 1;
      l.style.opacity = delante > 0 ? 1 : (0.75 + 0.25 * (1 + delante)).toFixed(2);
    });
    const vuelta = (t) => {
      if (!visible) { antes = 0; return; }
      if (antes && !parada) fase += ((t - antes) / VUELTA) * Math.PI * 2;
      antes = t; coloca(); requestAnimationFrame(vuelta);
    };
    const despierta = (si) => {
      parada = si; pOrbita.classList.toggle('despierto', si);
      pNori.src = `img/nori-cria-${si ? 'sonriente' : 'dormido'}.webp`;
      pNori.alt = si ? 'Nori, despierto' : 'Nori, dormido';
    };
    lunas.forEach((l) => {
      l.addEventListener('pointerenter', () => despierta(true));
      l.addEventListener('pointerleave', () => despierta(false));
      l.addEventListener('focus', () => despierta(true));
      l.addEventListener('blur', () => despierta(false));
    });
    if (!quieto) {
      fase = 0.6; coloca();
      alVer(pOrbita, (si) => { const era = visible; visible = si; if (si && !era) requestAnimationFrame(vuelta); }, '0px');
    }
  }

  /* ---------- «Volver arriba con Nori»: un salto arriba del todo; la caída se deshace y Nori sale del agujero ---------- */
  const pieArriba = $('pieArriba');
  if (pieArriba) pieArriba.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: 'instant' });
    const marca = document.querySelector('.arriba .marca');
    if (marca) marca.focus({ preventScroll: true });
  });
})();
