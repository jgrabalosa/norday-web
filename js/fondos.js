/* Los fondos de las identidades de la app, en un lienzo detrás de la escena:
   Profundidad, el cielo (nebulosas, estrellas que parpadean, destacadas con destello y una fugaz);
   Neotokyo+, la ciudad (el perfil de la app, con ventanas que se encienden);
   Dulce, las burbujas a lápiz que se acumulan y los garabatos del cuaderno.
   Mismos números que en el core (lib/widgets/fondo_estelar.dart, fondo_ciudad.dart, fondo_burbujas.dart). */
(() => {
  'use strict';
  const azarCon = (s) => () => (s = (s * 9301 + 49297) % 233280) / 233280;

  /* ---------- Profundidad: el cielo ---------- */
  const r1 = azarCon(7);
  const estrellas = Array.from({ length: 104 }, (_, i) => ({
    x: r1(), y: r1(), r: i < 44 ? 0.9 + r1() * 1.1 : 0.5 + r1() * 0.6, a: 0.55 + r1() * 0.45, col: ['#FFF4D6', '#FFE7A3', '#FFD36E', '#FFF9EC'][Math.floor(r1() * 4)],
    fase: r1(), ciclo: 3 + r1() * 4, capa: i < 44 ? 1 : 0.5
  }));
  const destacadas = Array.from({ length: 9 }, () => ({ x: 0.06 + r1() * 0.88, y: 0.05 + r1() * 0.8, fase: r1(), ciclo: 4 + r1() * 3 }));
  const constelacion = [[0.74, 0.16], [0.79, 0.12], [0.85, 0.15], [0.88, 0.22], [0.82, 0.25]];
  let fugaz = { cuando: 6 + r1() * 6, x: 0, y: 0 };
  // la vía láctea: polvo de estrellas a lo largo de una banda en diagonal
  const gauss = () => (r1() + r1() + r1() - 1.5) / 1.5;
  const lactea = Array.from({ length: 700 }, () => { const u = r1(); return { u, v: gauss() * 0.08, r: 0.3 + r1() * 0.7, a: 0.2 + r1() * 0.55 }; });
  /* Lo que no cambia de un fotograma a otro (el fondo con las nebulosas y la vía láctea, y el planeta con su
     resplandor) se pinta una vez en dos lienzos aparte y en cada fotograma solo se coloca, con su paralaje.
     Así el móvil no repite cada vez cientos de trazos, degradados a pantalla completa y el desenfoque del
     planeta, que es lo más caro (15-dic). Lo que se mueve (las estrellas que parpadean, las destacadas,
     la constelación y la fugaz) se sigue dibujando en cada fotograma, igual que antes. */
  const MARGEN = 24;                                   // px de más por cada lado, para el paralaje (como mucho 20)
  let capas = null;
  function lienzoAparte(an, al, d) {
    const k = document.createElement('canvas');
    k.width = Math.ceil(an * d); k.height = Math.ceil(al * d);
    const x = k.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    return [k, x];
  }
  function preparaCielo(w, h, d) {
    const an = w + MARGEN * 2, al = h + MARGEN * 2;
    // el fondo lejano: el color, las tres nebulosas, la banda de la vía láctea y su polvo
    const [lejos, c] = lienzoAparte(an, al, d);
    c.translate(MARGEN, MARGEN);
    c.fillStyle = '#070D19'; c.fillRect(-MARGEN, -MARGEN, an, al);
    const neb = (x, y, rad, col, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
      c.fillStyle = g; c.fillRect(-MARGEN, -MARGEN, an, al);
    };
    neb(w * 0.22, h * 0.32, w * 0.42, 'rgba(64,96,170,A)', 0.2);
    neb(w * 0.82, h * 0.12, w * 0.35, 'rgba(58,91,208,A)', 0.18);
    neb(w * 0.62, h * 0.78, w * 0.4, 'rgba(91,75,196,A)', 0.18);
    const bx0 = -0.1 * w, by0 = 0.95 * h, bx1 = 1.1 * w, by1 = 0.02 * h, nx = -(by1 - by0), ny = bx1 - bx0, nl = Math.hypot(nx, ny);
    c.save(); c.translate((bx0 + bx1) / 2, (by0 + by1) / 2); c.rotate(Math.atan2(by1 - by0, bx1 - bx0));
    const gb = c.createLinearGradient(0, -h * 0.16, 0, h * 0.16);
    gb.addColorStop(0, 'rgba(120,150,230,0)'); gb.addColorStop(0.5, 'rgba(190,175,220,.14)'); gb.addColorStop(1, 'rgba(120,150,230,0)');
    c.fillStyle = gb; c.fillRect(-w, -h * 0.16, w * 2, h * 0.32); c.restore();
    c.fillStyle = '#FFF1CF';
    for (const p of lactea) {
      const x = bx0 + (bx1 - bx0) * p.u + nx / nl * p.v * h, y = by0 + (by1 - by0) * p.u + ny / nl * p.v * h;
      c.globalAlpha = p.a; c.fillRect(x, y, p.r * 1.6, p.r * 1.6);
    }
    c.globalAlpha = 1;
    // el planeta: solo la franja de abajo, donde asoma su horizonte
    const R = w * 1.6, cima = h * 0.9 - 90, alP = h - cima + MARGEN * 2;
    const [planeta, cp] = lienzoAparte(an, alP, d);
    cp.translate(MARGEN, MARGEN - cima);
    const cxp = w * 0.5, cyp = h * 0.9 + R;
    const gp = cp.createRadialGradient(cxp, cyp - R * 0.2, R * 0.6, cxp, cyp, R);
    gp.addColorStop(0, '#0B1424'); gp.addColorStop(1, '#101B2F');
    cp.fillStyle = gp; cp.beginPath(); cp.arc(cxp, cyp, R, 0, 7); cp.fill();
    cp.save(); cp.shadowColor = 'rgba(39,199,111,.9)'; cp.shadowBlur = 30;
    cp.strokeStyle = 'rgba(39,199,111,.55)'; cp.lineWidth = 2; cp.beginPath(); cp.arc(cxp, cyp, R, Math.PI * 1.2, Math.PI * 1.8); cp.stroke();
    cp.shadowColor = 'rgba(120,160,255,.8)'; cp.strokeStyle = 'rgba(160,190,255,.25)'; cp.lineWidth = 6; cp.beginPath(); cp.arc(cxp, cyp, R + 4, Math.PI * 1.25, Math.PI * 1.75); cp.stroke();
    cp.restore();
    capas = { w, h, d, lejos, planeta, cima, an, al, alP }; capasCiudad = null;
  }
  function cielo(c, w, h, t, sx, sy) {
    const d = c.getTransform().a || 1;
    if (!capas || capas.w !== w || capas.h !== h || capas.d !== d) preparaCielo(w, h, d);
    // el fondo lejano, con el paralaje medio de lo que lleva (nebulosas de 8 a 14 px; la vía láctea, 8)
    c.globalAlpha = 1;
    c.drawImage(capas.lejos, -MARGEN - sx * 10, -MARGEN - sy * 7, capas.an, capas.al);
    for (const e of estrellas) {
      const p = 0.75 + 0.25 * (0.5 + 0.5 * Math.sin((t / e.ciclo + e.fase) * Math.PI * 2));
      c.globalAlpha = e.a * p; c.fillStyle = e.col;
      c.beginPath(); c.arc(e.x * w - sx * 12 * e.capa, e.y * h - sy * 8 * e.capa, e.r, 0, 7); c.fill();
    }
    for (const d of destacadas) {
      const x = d.x * w - sx * 16, y = d.y * h - sy * 10;
      const p = 0.85 + 0.15 * Math.sin((t / d.ciclo + d.fase) * Math.PI * 2);
      const g = c.createRadialGradient(x, y, 0, x, y, 14);
      g.addColorStop(0, 'rgba(255,190,70,.6)'); g.addColorStop(1, 'rgba(255,176,32,0)');
      c.globalAlpha = p; c.fillStyle = g; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill();
      c.globalAlpha = 0.6 * p; c.strokeStyle = '#FFD36E'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.moveTo(x, y - 9); c.lineTo(x, y + 9); c.stroke();
      c.globalAlpha = p; c.fillStyle = '#FFF4D6'; c.beginPath(); c.arc(x, y, 1.7, 0, 7); c.fill();
    }
    // la constelación del día
    c.globalAlpha = 0.35; c.strokeStyle = '#FFB020'; c.lineWidth = 0.8; c.beginPath();
    constelacion.forEach(([x, y], i) => { const px = x * w - sx * 16, py = y * h - sy * 10; i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.stroke(); c.globalAlpha = 0.95; c.fillStyle = '#FFD36E';
    constelacion.forEach(([x, y]) => { c.beginPath(); c.arc(x * w - sx * 16, y * h - sy * 10, 1.8, 0, 7); c.fill(); });
    // la estrella fugaz, cada 14 a 22 s
    if (t > fugaz.cuando + 0.9) { fugaz = { cuando: t + 14 + r1() * 8, x: 0.15 + r1() * 0.6, y: 0.05 + r1() * 0.25 }; }
    const f = (t - fugaz.cuando) / 0.9;
    if (f >= 0 && f <= 1) {
      const x = (fugaz.x + f * 0.22) * w, y = (fugaz.y + f * 0.12) * h;
      const g = c.createLinearGradient(x, y, x - 70 * 0.88, y - 70 * 0.48);
      g.addColorStop(0, 'rgba(255,236,170,.95)'); g.addColorStop(1, 'rgba(255,176,32,0)');
      c.globalAlpha = Math.sin(f * Math.PI); c.strokeStyle = g; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 70 * 0.88, y - 70 * 0.48); c.stroke();
    }
    // el horizonte del planeta, ya pintado, con su paralaje (20 y 10)
    c.globalAlpha = 1;
    c.drawImage(capas.planeta, -MARGEN - sx * 20, capas.cima - MARGEN - sy * 10, capas.an, capas.alP);
  }

  /* ---------- Neotokyo+: la ciudad ---------- */
  const bloques = [[-0.02, 0.1007, 0.6918], [0.0998, 0.1019, 0.6555], [0.2168, 0.0766, 0.6583], [0.3089, 0.1314, 0.3659],
    [0.4519, 0.0682, 0.8668], [0.5364, 0.0638, 0.9875], [0.6198, 0.1189, 0.7309], [0.7485, 0.0614, 0.6699],
    [0.8186, 0.0771, 0.4694], [0.9041, 0.1018, 0.6084]];
  const r2 = azarCon(23);
  const umbral = Array.from({ length: 4000 }, () => r2());
  // lo de detrás: el cielo, el resplandor del horizonte y las estrellas tenues
  function ciudadLejos(c, w, h, de, a, dx) {
    const banda = h * 0.42, base = h, cima = base - banda;
    c.fillStyle = '#090614'; c.fillRect(de, 0, a - de, h);
    const g = c.createLinearGradient(0, cima - h * 0.25, 0, base);
    g.addColorStop(0, 'rgba(255,46,136,0)'); g.addColorStop(0.55, 'rgba(255,46,136,.16)'); g.addColorStop(1, 'rgba(0,229,255,.10)');
    c.fillStyle = g; c.fillRect(de, cima - h * 0.25, a - de, banda + h * 0.25);
    c.fillStyle = '#F5EEFF';
    for (let i = 0; i < 60; i++) { c.globalAlpha = 0.15 + umbral[i] * 0.35; c.fillRect(umbral[i + 100] * w + dx, umbral[i + 200] * cima * 0.9, 1.2, 1.2); }
    c.globalAlpha = 1;
  }
  // los edificios, con sus ventanas (4 x 6 px cada 10 x 14), que se encienden con la entrada
  function ciudadBloques(c, w, h, dx, dy, intro) {
    const banda = h * 0.42, base = h;
    let k = 300;
    for (const [bx, bw, bh] of bloques) {
      const x = bx * w + dx, ww = bw * w, alto = bh * banda, y = base - alto + dy;
      c.fillStyle = '#160F28'; c.fillRect(x, y, ww, alto + 20);
      c.fillStyle = 'rgba(255,46,136,.55)'; c.fillRect(x, y, ww, 1.2);                      // el filo de neón
      for (let vy = y + 8; vy < base - 6; vy += 14) {
        for (let vx = x + 5; vx < x + ww - 9; vx += 10) {
          if (umbral[k++ % umbral.length] < 0.34 * intro) {
            c.fillStyle = 'rgba(255,227,71,.10)'; c.fillRect(vx - 2, vy - 2, 8, 10);
            c.fillStyle = 'rgba(255,227,71,.62)'; c.fillRect(vx, vy, 4, 6);
          } else { c.fillStyle = 'rgba(255,227,71,.04)'; c.fillRect(vx, vy, 4, 6); }
        }
      }
    }
  }
  /* Con las ventanas ya encendidas, la ciudad no cambia: se pinta una vez en dos lienzos aparte, como el cielo, y en
     cada fotograma solo se coloca. Encima van las luces de las antenas, los coches y la bruma, que sí se mueven. */
  let capasCiudad = null;
  function ciudad(c, w, h, t, sx, sy, intro) {
    const banda = h * 0.42, base = h, cima = base - banda, dx = -sx * 18, dy = -sy * 6;
    if (intro < 1) { ciudadLejos(c, w, h, 0, w, -sx * 6); ciudadBloques(c, w, h, dx, dy, intro); }
    else {
      const d = c.getTransform().a || 1, an = w + MARGEN * 2;
      if (!capasCiudad || capasCiudad.w !== w || capasCiudad.h !== h || capasCiudad.d !== d) {
        const [lejos, cl] = lienzoAparte(an, h, d), alB = Math.ceil(banda + 20);
        cl.translate(MARGEN, 0); ciudadLejos(cl, w, h, -MARGEN, w + MARGEN, 0);
        const [cerca, cc] = lienzoAparte(an, alB, d);
        cc.translate(MARGEN, alB - 8 - h); ciudadBloques(cc, w, h, 0, 0, 1);
        capasCiudad = { w, h, d, lejos, cerca, alB }; capas = null;
      }
      c.drawImage(capasCiudad.lejos, -MARGEN - sx * 6, 0, an, h);
      c.drawImage(capasCiudad.cerca, -MARGEN + dx, h - capasCiudad.alB + 8 + dy, an, capasCiudad.alB);
    }
    // la luz de la antena, en las torres altas
    for (const [bx, bw, bh] of bloques) if (bh > 0.85) {
      const x = bx * w + dx, ww = bw * w, y = base - bh * banda + dy, p = 0.5 + 0.5 * Math.sin(t * 3 + bx * 20);
      c.fillStyle = `rgba(255,46,136,${(0.45 * p).toFixed(2)})`; c.beginPath(); c.arc(x + ww / 2, y - 6, 3, 0, 7); c.fill();
      c.fillStyle = '#160F28'; c.fillRect(x + ww / 2 - 0.6, y - 6, 1.2, 6);
    }
    // los coches voladores: dos luces que cruzan la ciudad de vez en cuando, con su estela
    for (let k = 0; k < 3; k++) {
      const periodo = 7 + k * 3.3, f = ((t + k * 2.7) % periodo) / periodo * 1.6 - 0.3;
      if (f < -0.1 || f > 1.1) continue;
      const dir = k % 2 ? -1 : 1, x = dir > 0 ? f * w : (1 - f) * w, y = cima + banda * (0.18 + k * 0.14) + dy;
      const col = k === 1 ? '0,229,255' : '255,46,136';
      const eg = c.createLinearGradient(x, y, x - dir * 120, y);
      eg.addColorStop(0, `rgba(${col},.85)`); eg.addColorStop(1, `rgba(${col},0)`);
      c.strokeStyle = eg; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - dir * 120, y); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill();
    }
    // la bruma de abajo: que el texto del pie se lea sobre la ciudad
    const g = c.createLinearGradient(0, base - 160, 0, base);
    g.addColorStop(0, 'rgba(9,6,20,0)'); g.addColorStop(1, 'rgba(9,6,20,.85)');
    c.fillStyle = g; c.fillRect(0, base - 160, w, 160);
  }

  /* ---------- Dulce: las burbujas a lápiz y los garabatos ---------- */
  const r3 = azarCon(11);
  const coloresDulce = ['#E53F80', '#E86A58', '#E0A325', '#B85E9F'];
  const tintaBurbuja = ['#E53F80', '#E53F80', '#E53F80', '#E86A58', '#E0A325', '#B85E9F'];
  const burbujas = Array.from({ length: 110 }, () => ({ x: r3(), y: r3() * 0.8, r: 6 + r3() * 22, s: r3() * 1000, col: tintaBurbuja[Math.floor(r3() * 6)] }));
  const flores = Array.from({ length: 7 }, (_, i) => ({ u: 0.06 + i * 0.145 + r3() * 0.04, col: coloresDulce[i % 4], t: 11 + r3() * 6 }));
  const hierbas = Array.from({ length: 70 }, () => ({ u: r3(), l: 6 + r3() * 10, g: (r3() - 0.5) * 0.6 }));
  const garabatos = [['estrella', 0.07, 0.12, 24, -0.3], ['corazon', 0.92, 0.06, 20, 0.25], ['espiral', 0.08, 0.45, 26, 0.6],
    ['nube', 0.89, 0.30, 30, -0.1], ['estrella', 0.36, 0.035, 18, 0.4], ['flecha', 0.92, 0.62, 28, -0.5],
    ['corazon', 0.07, 0.78, 22, -0.2], ['estrella', 0.66, 0.03, 20, 0.15]];
  function trazoLapiz(c, puntos, cerrado, semilla, ancho) {
    // dos pasadas que tiemblan un poco, como el lápiz de la app
    for (let pasada = 0; pasada < 2; pasada++) {
      c.lineWidth = ancho * (pasada ? 0.6 : 1); c.globalAlpha *= pasada ? 0.7 : 1;
      c.beginPath();
      puntos.forEach(([x, y], i) => {
        const o = Math.sin(i * 0.9 + semilla + pasada * 2) * 0.9;
        i ? c.lineTo(x + o, y - o * 0.6) : c.moveTo(x + o, y);
      });
      if (cerrado) c.closePath();
      c.stroke();
    }
  }
  function forma(tipo, lado) {
    const p = [], n = 48, l = lado / 2;
    if (tipo === 'estrella') for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? l * 0.45 : l; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    else if (tipo === 'corazon') for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push([l * 0.06 * 16 * Math.pow(Math.sin(a), 3), -l * 0.06 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
    else if (tipo === 'espiral') for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 5, r = l * i / n; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    else if (tipo === 'nube') for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = l * (0.75 + 0.18 * Math.abs(Math.sin(a * 3))); p.push([Math.cos(a) * r, Math.sin(a) * r * 0.6]); }
    else { p.push([-l, l * 0.3], [l * 0.6, -l * 0.3], [l * 0.2, -l * 0.6], [l * 0.6, -l * 0.3], [l * 0.3, l * 0.1]); }
    return p;
  }
  function burbujasDulce(c, w, h, t, sx, sy, intro) {
    c.fillStyle = '#FFFCF5'; c.fillRect(0, 0, w, h);
    // las líneas del cuaderno
    c.strokeStyle = 'rgba(126,58,103,.06)'; c.lineWidth = 1;
    for (let y = 36; y < h; y += 36) { c.beginPath(); c.moveTo(0, y - sy * 4); c.lineTo(w, y - sy * 4); c.stroke(); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    const visibles = Math.floor(110 * 0.4 * intro);   // menos que en la app: aquí hay mucho más dibujo
    for (let i = 0; i < visibles; i++) {
      const b = burbujas[i];
      c.strokeStyle = b.col;
      const x = b.x * w - sx * 14, y = b.y * h - sy * 10 + Math.sin(t * 0.4 + b.s) * 3;
      const pts = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI * 2; pts.push([x + Math.cos(a) * b.r, y + Math.sin(a) * b.r]); }
      c.globalAlpha = 0.17; trazoLapiz(c, pts, true, b.s, 1.6);
    }
    // el sol, arriba a la derecha
    const solx = w * 0.88 - sx * 16, soly = h * 0.2 - sy * 10, solr = Math.min(w, h) * 0.05;
    c.strokeStyle = '#E0A325'; c.globalAlpha = 0.55 * Math.min(1, intro * 2);
    const sol = []; for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI * 2; sol.push([solx + Math.cos(a) * solr, soly + Math.sin(a) * solr]); }
    trazoLapiz(c, sol, true, 3, 2);
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2 + t * 0.05;
      trazoLapiz(c, [[solx + Math.cos(a) * solr * 1.35, soly + Math.sin(a) * solr * 1.35], [solx + Math.cos(a) * solr * 1.75, soly + Math.sin(a) * solr * 1.75]], false, k, 1.8);
    }
    // la colina dibujada, abajo, con hierba y flores
    const colina = (u) => h * 0.9 - Math.sin(u * Math.PI * 1.3 + 0.4) * h * 0.035 - sy * 8;
    const borde = []; for (let k = 0; k <= 60; k++) { const u = k / 60; borde.push([u * w - sx * 12, colina(u)]); }
    c.globalAlpha = 1; c.fillStyle = '#FFF0F5'; c.beginPath(); c.moveTo(-10, h + 10);
    borde.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(w + 10, h + 10); c.closePath(); c.fill();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(229,63,128,.14)'; c.lineWidth = 1.4;
    for (let x = -h; x < w; x += 9) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * 0.5, h * 0.5); c.stroke(); }
    c.restore();
    c.strokeStyle = '#7E3A67'; c.globalAlpha = 0.5 * Math.min(1, intro * 2); trazoLapiz(c, borde, false, 5, 2);
    c.strokeStyle = '#5E9E5A'; c.globalAlpha = 0.45 * Math.min(1, intro * 2);
    for (const hb of hierbas) { const x = hb.u * w - sx * 12, y = colina(hb.u); trazoLapiz(c, [[x, y], [x + hb.g * hb.l, y - hb.l]], false, hb.u * 9, 1.3); }
    for (const f of flores) {
      const crece = Math.min(1, Math.max(0, intro * 1.6 - f.u * 0.5));
      if (!crece) continue;
      const x = f.u * w - sx * 12, y0 = colina(f.u), alto = h * 0.075 * crece, y = y0 - alto;
      c.globalAlpha = 0.55; c.strokeStyle = '#5E9E5A'; trazoLapiz(c, [[x, y0], [x + 2, y]], false, f.t, 1.5);
      c.strokeStyle = f.col; c.globalAlpha = 0.7;
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2 + t * 0.1, px = x + 2 + Math.cos(a) * f.t * crece * 0.9, py = y + Math.sin(a) * f.t * crece * 0.9;
        const pet = []; for (let q = 0; q <= 14; q++) { const b = q / 14 * Math.PI * 2; pet.push([px + Math.cos(b) * f.t * 0.55 * crece, py + Math.sin(b) * f.t * 0.55 * crece]); }
        trazoLapiz(c, pet, true, k + f.t, 1.4);
      }
      c.fillStyle = '#E0A325'; c.globalAlpha = 0.8; c.beginPath(); c.arc(x + 2, y, f.t * 0.35 * crece, 0, 7); c.fill();
    }
    c.strokeStyle = '#7E3A67';
    for (const [tipo, gx, gy, lado, giro] of garabatos) {
      const x = gx * w - sx * 10, y = gy * h + 70 - sy * 8;
      const pts = forma(tipo, lado).map(([px, py]) => [x + px * Math.cos(giro) - py * Math.sin(giro), y + px * Math.sin(giro) + py * Math.cos(giro)]);
      c.globalAlpha = 0.18 * Math.min(1, intro * 1.5); trazoLapiz(c, pts, tipo !== 'espiral' && tipo !== 'flecha', gx * 50, 1.4);
    }
    c.globalAlpha = 1;
  }

  window.NordayFondos = {
    // ¿hay algo que corra tanto que se note si se pinta a la mitad de fotogramas? Solo la estrella fugaz
    deprisa: (t, estilo) => estilo === 'profundidad' && t >= fugaz.cuando && t <= fugaz.cuando + 0.9,
    dibuja(c, w, h, t, estilo, sx, sy, intro) {
      if (estilo === 'profundidad') cielo(c, w, h, t, sx, sy);
      else if (estilo === 'neotokyo') ciudad(c, w, h, t, sx, sy, intro);
      else if (estilo === 'dulce') burbujasDulce(c, w, h, t, sx, sy, intro);
      else c.clearRect(0, 0, w, h);
    }
  };
})();
