/* El panel de pruebas de la portada: solo se carga con ?prueba (lo pide calidad.js). Enseña los fotogramas por segundo,
   el peor y los perdidos, tramo a tramo, y apaga piezas de una en una para ver cuál pesa en este móvil. */
(() => {
  'use strict';
  const C = window.NordayCalidad, raiz = document.documentElement;
  const caja = document.createElement('aside');
  caja.className = 'prueba'; caja.setAttribute('aria-label', 'Panel de pruebas');
  const crea = (tag, txt, clase, padre = caja) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (clase) e.className = clase; padre.append(e); return e; };
  const cifras = crea('div', '', 'cifras');
  const cifra = (n, clase) => { crea('span', n, '', cifras); return crea('b', '–', clase, cifras); };
  const vFps = cifra('Por segundo', 'grande'), vPeor = cifra('El peor (5 s)'), vPerd = cifra('Perdidos (5 s)'), vHz = cifra('Pantalla'), vRed = cifra('Red de seguridad');
  const mas = crea('div', '', 'mas');
  const tabla = crea('table', '', '', mas);

  const PIEZAS = [['fondo', 'Fondo'], ['cria', 'Nori de cría'], ['agujeros', 'Agujero (Rive)'], ['eclosion', 'Eclosión (Rive)'], ['adulto', 'Nori adulto (Rive)'], ['desenfoque', 'Desenfoques'], ['tope', 'Tope de 60'], ['red', 'Red de seguridad']];
  PIEZAS.forEach(([k, nombre]) => {
    const l = crea('label', '', '', mas), i = document.createElement('input');
    i.type = 'checkbox'; i.checked = true; l.append(i, nombre);
    i.addEventListener('change', () => {
      if (k === 'tope') C.tope = i.checked;
      else if (k === 'red') { C.red = i.checked; if (!i.checked) { C.ligera = false; delete raiz.dataset.ligera; } }
      else if (k === 'desenfoque') { if (i.checked) delete raiz.dataset.sinDesenfoque; else raiz.dataset.sinDesenfoque = ''; }
      else C.sin[k] = !i.checked;
      borra();
    });
  });
  const botones = crea('div', '', 'botones', mas);
  crea('button', 'Aligerar', '', botones).addEventListener('click', () => C.aligera());
  crea('button', 'A cero', '', botones).addEventListener('click', () => borra());
  const cierra = crea('button', 'Ocultar', '', crea('div', '', 'botones'));
  const pliega = (si) => { caja.classList.toggle('cerrado', si); cierra.textContent = si ? 'Tramos y piezas' : 'Ocultar'; };
  cierra.addEventListener('click', () => pliega(!caja.classList.contains('cerrado')));
  // que tocar el panel no arrastre la órbita
  for (const e of ['pointerdown', 'pointermove']) caja.addEventListener(e, (x) => x.stopPropagation());
  document.body.append(caja); pliega(true);

  /* ---------- Las cuentas ---------- */
  const TRAMOS = ['Portada', 'Caída', 'Historia', 'Apps', 'Constancia', 'Ideas', 'Quim', 'Final'];
  const ids = [['familia', 'Apps'], ['constancia', 'Constancia'], ['ideas', 'Ideas'], ['quien', 'Quim'], ['empieza', 'Final']];
  let tops = [];
  const mide = () => { tops = ids.map(([id, n]) => [document.getElementById(id).getBoundingClientRect().top + scrollY, n]); };
  mide(); setTimeout(mide, 2500); addEventListener('resize', mide);
  let cuenta = {}, ult = [], antes = 0, pinto = 0;
  function borra() { cuenta = {}; ult = []; tabla.textContent = ''; }
  function tramo() {
    const y = scrollY + innerHeight * 0.5;
    let n = '';
    for (const [t, k] of tops) if (y >= t) n = k;
    return n || (C.cayendo ? 'Caída' : scrollY < innerHeight * 0.5 ? 'Portada' : 'Historia');
  }
  const mira = (t) => {
    requestAnimationFrame(mira);
    C.toca(t);
    const h = t - antes; antes = t;
    if (h <= 0 || h > 1000) return;                                            // otra pestaña
    const perdidos = Math.max(0, Math.round(h * Math.max(60, C.hz) / 1000) - 1);
    ult.push([t, h, perdidos]); while (ult.length && t - ult[0][0] > 5000) ult.shift();
    const k = cuenta[tramo()] ||= { n: 0, ms: 0, peor: 0, perdidos: 0 };
    k.n++; k.ms += h; k.peor = Math.max(k.peor, h); k.perdidos += perdidos;
    if (t - pinto < 500) return;                                               // el panel, dos veces por segundo: que no pese él
    pinto = t;
    const seg = ult.filter((x) => t - x[0] < 1000);
    vFps.textContent = Math.round(1000 * seg.length / Math.max(1, seg.reduce((s, x) => s + x[1], 0)));
    vPeor.textContent = Math.round(Math.max(...ult.map((x) => x[1]))) + ' ms';
    vPerd.textContent = ult.reduce((s, x) => s + x[2], 0);
    vHz.textContent = `${C.hz} Hz ×${+devicePixelRatio.toFixed(2)}`;
    vRed.textContent = !C.red ? 'apagada' : C.ligera ? 'ACTIVA' : 'sin usar';
    if (caja.classList.contains('cerrado')) return;
    tabla.textContent = '';
    const fila = (tag, v) => { const f = crea('tr', '', '', tabla); v.forEach((x) => crea(tag, String(x), '', f)); };
    fila('th', ['Tramo', 'fps', 'peor', '% perd.']);
    TRAMOS.forEach((n) => { const c = cuenta[n]; if (c) fila('td', [n, Math.round(1000 * c.n / c.ms), Math.round(c.peor), Math.round(100 * c.perdidos / (c.n + c.perdidos))]); });
  };
  requestAnimationFrame(mira);
})();
