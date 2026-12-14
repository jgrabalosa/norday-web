/* El agujero por el que cae Nori al bajar. Se dibuja en dos lienzos: el de atrás (bajo Nori)
   y el de delante (sobre Nori), para que Nori quede dentro.
   Profundidad: un agujero negro con su disco dorado (la mitad de delante pasa por delante de Nori).
   Neotokyo+: un fallo de neón que se abre en el suelo, con un túnel dentro. */
(() => {
  'use strict';

  function limpia(c, W, H) { c.clearRect(0, 0, W, H); }

  // Un trozo de elipse inclinada: de a0 a a1 (radianes)
  function arco(c, x, y, rx, ry, rot, a0, a1) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot, a0, a1); c.stroke();
  }

  function agujeroNegro(atras, delante, t, o) {
    const R = o.r * o.abierto;
    if (R < 0.5) return;
    const { x, y } = o, rot = -0.12;

    // atrás: el resplandor, la mitad de atrás del disco, el agujero y el anillo de luz
    let g = atras.createRadialGradient(x, y, R * 0.9, x, y, R * 3.4);
    g.addColorStop(0, 'rgba(255,190,80,.30)'); g.addColorStop(0.4, 'rgba(255,150,40,.10)'); g.addColorStop(1, 'rgba(255,150,40,0)');
    atras.fillStyle = g; atras.beginPath(); atras.arc(x, y, R * 3.4, 0, 7); atras.fill();

    const disco = (c, a0, a1) => {
      for (let i = 0; i < 14; i++) {
        const rx = R * (1.45 + i * 0.12), ry = rx * 0.2;
        c.globalAlpha = Math.max(0, 0.8 - i * 0.05);
        c.strokeStyle = i < 3 ? '#FFF1C9' : i < 8 ? '#FFC24D' : '#FF8A1F';
        c.lineWidth = i < 3 ? 2.2 : 1.4;
        c.setLineDash([R * (0.3 + i * 0.03), R * 0.14]);
        c.lineDashOffset = -t * 70 * (1.4 - i * 0.05);
        arco(c, x, y, rx, ry, rot, a0, a1);
      }
      c.setLineDash([]); c.globalAlpha = 1;
    };
    disco(atras, Math.PI, Math.PI * 2);

    // la luz del disco, doblada por encima y por debajo del agujero
    atras.save();
    atras.shadowColor = '#FFB020'; atras.shadowBlur = 22;
    atras.globalAlpha = 0.6; atras.strokeStyle = '#FFD36E'; atras.lineWidth = Math.max(2, R * 0.1);
    arco(atras, x, y - R * 0.05, R * 1.3, R * 1.2, rot, Math.PI * 1.05, Math.PI * 1.95);
    atras.globalAlpha = 0.25; atras.lineWidth = Math.max(1.5, R * 0.06);
    arco(atras, x, y + R * 0.05, R * 1.2, R * 1.12, rot, Math.PI * 0.1, Math.PI * 0.9);
    atras.restore();

    atras.fillStyle = '#000'; atras.beginPath(); atras.arc(x, y, R, 0, 7); atras.fill();
    atras.save(); atras.shadowColor = '#FFB020'; atras.shadowBlur = 14;
    atras.strokeStyle = '#FFE7A3'; atras.lineWidth = 1.6; atras.beginPath(); atras.arc(x, y, R * 1.04, 0, 7); atras.stroke();
    atras.restore();

    // delante: la mitad de delante del disco
    delante.save(); delante.shadowColor = 'rgba(255,176,32,.8)'; delante.shadowBlur = 10;
    disco(delante, 0, Math.PI);
    delante.restore();
  }

  function falloNeon(atras, delante, t, o) {
    const rx = o.r * o.abierto, ry = rx * 0.27;
    if (rx < 0.5) return;
    const { x, y } = o;

    // atrás: el resplandor del suelo, el agujero con su túnel y el borde de atrás
    let g = atras.createRadialGradient(x, y, rx * 0.4, x, y, rx * 1.6);
    g.addColorStop(0, 'rgba(255,46,136,.28)'); g.addColorStop(1, 'rgba(255,46,136,0)');
    atras.fillStyle = g; atras.beginPath(); atras.ellipse(x, y, rx * 1.6, ry * 1.9, 0, 0, 7); atras.fill();

    atras.save();
    atras.beginPath(); atras.ellipse(x, y, rx, ry, 0, 0, 7); atras.clip();
    atras.fillStyle = '#04020A'; atras.fillRect(x - rx, y - ry, rx * 2, ry * 2 + 2);
    const avance = (t * 1.3) % 1;
    atras.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const k = i + avance, f = Math.max(0.05, 1 - k * 0.11);
      atras.globalAlpha = Math.max(0, 0.6 - k * 0.07);
      atras.strokeStyle = i % 2 ? '#00E5FF' : '#FF2E88';
      atras.beginPath(); atras.ellipse(x, y + k * ry * 0.45, rx * f, ry * f, 0, 0, 7); atras.stroke();
    }
    atras.globalAlpha = 0.2; atras.strokeStyle = '#00E5FF';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      atras.beginPath(); atras.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); atras.lineTo(x, y + ry * 3.2); atras.stroke();
    }
    atras.restore();

    atras.save(); atras.shadowColor = '#00E5FF'; atras.shadowBlur = 12;
    atras.strokeStyle = '#00E5FF'; atras.lineWidth = 2;
    arco(atras, x, y, rx, ry, 0, Math.PI, Math.PI * 2);
    atras.restore();

    // delante: el borde de delante, en rosa
    delante.save(); delante.shadowColor = '#FF2E88'; delante.shadowBlur = 18;
    delante.strokeStyle = '#FF2E88'; delante.lineWidth = 3;
    arco(delante, x, y, rx, ry, 0, 0, Math.PI);
    delante.restore();

    // el fallo: barras que saltan mientras se abre o se cierra
    if (o.fallo > 0) {
      const n = Math.round(9 * o.fallo);
      for (let i = 0; i < n; i++) {
        const bx = x - rx * 1.3 + Math.random() * rx * 1.6, by = y - ry * 4 + Math.random() * ry * 6;
        delante.globalAlpha = 0.35 + Math.random() * 0.4;
        delante.fillStyle = Math.random() < 0.5 ? '#FF2E88' : '#00E5FF';
        delante.fillRect(bx, by, rx * (0.3 + Math.random()), 1.5 + Math.random() * 5);
      }
      delante.globalAlpha = 1;
    }
  }

  let sucio = false;
  window.NordayAgujero = {
    // o: { x, y, r, abierto (0..1), fallo (0..1) }
    dibuja(atras, delante, W, H, t, estilo, o) {
      if (!o || o.abierto <= 0) {
        if (sucio) { limpia(atras, W, H); limpia(delante, W, H); sucio = false; }
        return;
      }
      limpia(atras, W, H); limpia(delante, W, H); sucio = true;
      if (estilo === 'neotokyo') falloNeon(atras, delante, t, o);
      else agujeroNegro(atras, delante, t, o);
    }
  };
})();
