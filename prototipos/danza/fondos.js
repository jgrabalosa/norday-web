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
    x: r1(), y: r1(), r: i < 44 ? 0.7 + r1() * 0.9 : 0.4 + r1() * 0.5, a: 0.35 + r1() * 0.55,
    fase: r1(), ciclo: 3 + r1() * 4, capa: i < 44 ? 1 : 0.5
  }));
  const destacadas = Array.from({ length: 6 }, () => ({ x: 0.06 + r1() * 0.88, y: 0.05 + r1() * 0.8, fase: r1(), ciclo: 4 + r1() * 3 }));
  const constelacion = [[0.74, 0.16], [0.79, 0.12], [0.85, 0.15], [0.88, 0.22], [0.82, 0.25]];
  let fugaz = { cuando: 6 + r1() * 6, x: 0, y: 0 };
  function cielo(c, w, h, t, sx, sy) {
    c.fillStyle = '#070D19'; c.fillRect(0, 0, w, h);
    const neb = (x, y, rad, col, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    };
    neb(w * 0.22 - sx * 10, h * 0.32 - sy * 8, w * 0.42, 'rgba(64,96,170,A)', 0.2);
    neb(w * 0.82 - sx * 14, h * 0.12 - sy * 8, w * 0.35, 'rgba(58,91,208,A)', 0.18);
    neb(w * 0.62 - sx * 8, h * 0.78 - sy * 6, w * 0.4, 'rgba(91,75,196,A)', 0.18);
    for (const e of estrellas) {
      const p = 0.75 + 0.25 * (0.5 + 0.5 * Math.sin((t / e.ciclo + e.fase) * Math.PI * 2));
      c.globalAlpha = e.a * p; c.fillStyle = '#EEF2F6';
      c.beginPath(); c.arc(e.x * w - sx * 12 * e.capa, e.y * h - sy * 8 * e.capa, e.r, 0, 7); c.fill();
    }
    for (const d of destacadas) {
      const x = d.x * w - sx * 16, y = d.y * h - sy * 10;
      const p = 0.85 + 0.15 * Math.sin((t / d.ciclo + d.fase) * Math.PI * 2);
      const g = c.createRadialGradient(x, y, 0, x, y, 10);
      g.addColorStop(0, 'rgba(238,242,246,.35)'); g.addColorStop(1, 'rgba(238,242,246,0)');
      c.globalAlpha = p; c.fillStyle = g; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
      c.globalAlpha = 0.55 * p; c.strokeStyle = '#EEF2F6'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x + 7, y); c.moveTo(x, y - 7); c.lineTo(x, y + 7); c.stroke();
      c.globalAlpha = p; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill();
    }
    // la constelación del día
    c.globalAlpha = 0.28; c.strokeStyle = '#A3B3C9'; c.lineWidth = 0.8; c.beginPath();
    constelacion.forEach(([x, y], i) => { const px = x * w - sx * 16, py = y * h - sy * 10; i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.stroke(); c.globalAlpha = 0.9; c.fillStyle = '#EEF2F6';
    constelacion.forEach(([x, y]) => { c.beginPath(); c.arc(x * w - sx * 16, y * h - sy * 10, 1.8, 0, 7); c.fill(); });
    // la estrella fugaz, cada 14 a 22 s
    if (t > fugaz.cuando + 0.9) { fugaz = { cuando: t + 14 + r1() * 8, x: 0.15 + r1() * 0.6, y: 0.05 + r1() * 0.25 }; }
    const f = (t - fugaz.cuando) / 0.9;
    if (f >= 0 && f <= 1) {
      const x = (fugaz.x + f * 0.22) * w, y = (fugaz.y + f * 0.12) * h;
      const g = c.createLinearGradient(x, y, x - 70 * 0.88, y - 70 * 0.48);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = Math.sin(f * Math.PI); c.strokeStyle = g; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 70 * 0.88, y - 70 * 0.48); c.stroke();
    }
    c.globalAlpha = 1;
  }

  /* ---------- Neotokyo+: la ciudad ---------- */
  const bloques = [[-0.02, 0.1007, 0.6918], [0.0998, 0.1019, 0.6555], [0.2168, 0.0766, 0.6583], [0.3089, 0.1314, 0.3659],
    [0.4519, 0.0682, 0.8668], [0.5364, 0.0638, 0.9875], [0.6198, 0.1189, 0.7309], [0.7485, 0.0614, 0.6699],
    [0.8186, 0.0771, 0.4694], [0.9041, 0.1018, 0.6084]];
  const r2 = azarCon(23);
  const umbral = Array.from({ length: 4000 }, () => r2());
  function ciudad(c, w, h, t, sx, sy, intro) {
    c.fillStyle = '#090614'; c.fillRect(0, 0, w, h);
    // el resplandor del horizonte
    const banda = h * 0.42, base = h, cima = base - banda;
    let g = c.createLinearGradient(0, cima - h * 0.25, 0, base);
    g.addColorStop(0, 'rgba(255,46,136,0)'); g.addColorStop(0.55, 'rgba(255,46,136,.16)'); g.addColorStop(1, 'rgba(0,229,255,.10)');
    c.fillStyle = g; c.fillRect(0, cima - h * 0.25, w, banda + h * 0.25);
    // estrellas tenues arriba
    c.fillStyle = '#F5EEFF';
    for (let i = 0; i < 60; i++) { c.globalAlpha = 0.15 + umbral[i] * 0.35; c.fillRect(umbral[i + 100] * w - sx * 6, umbral[i + 200] * cima * 0.9, 1.2, 1.2); }
    c.globalAlpha = 1;
    const dx = -sx * 18, dy = -sy * 6;
    let k = 300;
    for (const [bx, bw, bh] of bloques) {
      const x = bx * w + dx, ww = bw * w, alto = bh * banda, y = base - alto + dy;
      c.fillStyle = '#160F28'; c.fillRect(x, y, ww, alto + 20);
      c.fillStyle = 'rgba(255,46,136,.55)'; c.fillRect(x, y, ww, 1.2);                      // el filo de neón
      // las ventanas: 4 x 6 px cada 10 x 14, que se encienden con la entrada
      for (let vy = y + 8; vy < base - 6; vy += 14) {
        for (let vx = x + 5; vx < x + ww - 9; vx += 10) {
          const u = umbral[k++ % umbral.length];
          const encendida = u < 0.34 * intro;
          const parpadeo = u > 0.985 ? (Math.sin(t * 2 + u * 40) > 0.6 ? 0 : 1) : 1;
          if (encendida && parpadeo) {
            c.fillStyle = 'rgba(255,227,71,.10)'; c.fillRect(vx - 2, vy - 2, 8, 10);
            c.fillStyle = 'rgba(255,227,71,.62)'; c.fillRect(vx, vy, 4, 6);
          } else { c.fillStyle = 'rgba(255,227,71,.04)'; c.fillRect(vx, vy, 4, 6); }
        }
      }
      // la luz de la antena, en las torres altas
      if (bh > 0.85) {
        const p = 0.5 + 0.5 * Math.sin(t * 3 + bx * 20);
        c.fillStyle = `rgba(255,46,136,${(0.45 * p).toFixed(2)})`; c.beginPath(); c.arc(x + ww / 2, y - 6, 3, 0, 7); c.fill();
        c.fillStyle = '#160F28'; c.fillRect(x + ww / 2 - 0.6, y - 6, 1.2, 6);
      }
    }
    // la bruma de abajo: que el texto del pie se lea sobre la ciudad
    g = c.createLinearGradient(0, base - 160, 0, base);
    g.addColorStop(0, 'rgba(9,6,20,0)'); g.addColorStop(1, 'rgba(9,6,20,.85)');
    c.fillStyle = g; c.fillRect(0, base - 160, w, 160);
    // el suelo con la rejilla
    c.strokeStyle = 'rgba(0,229,255,.10)'; c.lineWidth = 1;
    for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(w / 2 + i * 60 + dx, base); c.lineTo(w / 2 + i * 180 + dx * 2, base + 200); c.stroke(); }
  }

  /* ---------- Dulce: las burbujas a lápiz y los garabatos ---------- */
  const r3 = azarCon(11);
  const burbujas = Array.from({ length: 110 }, () => ({ x: r3(), y: r3(), r: 6 + r3() * 22, s: r3() * 1000 }));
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
    const visibles = Math.floor(110 * 0.8 * intro);
    c.strokeStyle = '#E53F80';
    for (let i = 0; i < visibles; i++) {
      const b = burbujas[i];
      const x = b.x * w - sx * 14, y = b.y * h - sy * 10 + Math.sin(t * 0.4 + b.s) * 3;
      const pts = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI * 2; pts.push([x + Math.cos(a) * b.r, y + Math.sin(a) * b.r]); }
      c.globalAlpha = 0.15; trazoLapiz(c, pts, true, b.s, 1.6);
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
    dibuja(c, w, h, t, estilo, sx, sy, intro) {
      if (estilo === 'profundidad') cielo(c, w, h, t, sx, sy);
      else if (estilo === 'neotokyo') ciudad(c, w, h, t, sx, sy, intro);
      else if (estilo === 'dulce') burbujasDulce(c, w, h, t, sx, sy, intro);
      else c.clearRect(0, 0, w, h);
    }
  };
})();
