/* Las páginas interiores. Se carga en la cabecera: pone el estilo guardado antes de pintar nada (el mismo que
   la portada) y lo demás espera a que la página esté. Sin escuchas de scroll: lo que depende de lo que se ve
   va con IntersectionObserver, y solo se mueven transform y opacity (en css/paginas.css). */
(() => {
  'use strict';
  const raiz = document.documentElement;
  const ESTILOS = { profundidad: '#070D19', neotokyo: '#090614' };
  let estilo = 'profundidad';
  try { const g = localStorage.getItem('norday-estilo'); if (g in ESTILOS) estilo = g; } catch (e) { /* sin almacenamiento */ }
  raiz.dataset.estilo = estilo;
  raiz.classList.add('js');

  const listo = () => {
    const uno = (s, d = document) => d.querySelector(s), todos = (s, d = document) => [...d.querySelectorAll(s)];
    const alCambiar = [];

    /* ---------- El estilo ---------- */
    const botones = todos('.estilos button');
    const pon = (nombre, guarda) => {
      estilo = nombre; raiz.dataset.estilo = nombre;
      uno('meta[name=theme-color]').content = ESTILOS[nombre];
      botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pon === nombre)));
      if (guarda) { try { localStorage.setItem('norday-estilo', nombre); } catch (e) { /* nada */ } }
      alCambiar.forEach((f) => f());
    };
    botones.forEach((b) => b.addEventListener('click', () => pon(b.dataset.pon, true)));

    /* ---------- Lo que aparece al llegar ---------- */
    const conVista = 'IntersectionObserver' in window;
    const llegan = todos('.llega');
    if (conVista) {
      const mira = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('ve'); mira.unobserve(e.target); }
      }), { rootMargin: '0px 0px -10% 0px' });
      llegan.forEach((el) => mira.observe(el));
    } else llegan.forEach((el) => el.classList.add('ve'));

    /* ---------- Lo que se mueve arriba, en pausa cuando ya no se ve ---------- */
    // (con la API de animaciones y no con una clase: así no se recalculan los estilos al bajar)
    const hero = uno('.hero'), cielo = uno('.cielo');
    if (hero && conVista && hero.getAnimations) {
      new IntersectionObserver((es) => es.forEach((e) => [hero, cielo].forEach((x) => x.getAnimations({ subtree: true }).forEach((an) => {
        if (an.effect.getTiming().iterations === Infinity) { if (e.isIntersecting) an.play(); else an.pause(); }
      })))).observe(hero);
    }

    /* ---------- La barra de descarga: solo cuando no se ve ninguna de las dos insignias de la página ---------- */
    const barra = uno('.barra');
    if (barra && conVista) {
      const vistas = new Map();
      const ojo = new IntersectionObserver((es) => {
        es.forEach((e) => vistas.set(e.target, e.isIntersecting));
        barra.classList.toggle('ve', ![...vistas.values()].some(Boolean));
      });
      todos('.descarga, .pie-web').forEach((el) => ojo.observe(el));
    }

    /* ---------- La prueba: tocar el círculo en las pantallas de la app ---------- */
    const prueba = uno('.prueba');
    if (prueba) {
      const pantalla = uno('.pantalla', prueba), nori = uno('.junto'), texto = uno('#dice'), otra = uno('#otraVez'), toca = uno('.toca');
      const DICE = ['Toca el círculo: ya has leído 10 páginas.', 'Uno. Ahora, el vaso de agua.', 'Dos. Te queda la caminata.', { profundidad: 'Día completo: se dibuja tu constelación.', neotokyo: 'Día completo: se enciende el letrero.' }];
      let n = 0;
      const capa = (k) => {
        const clase = estilo === 'neotokyo' ? 'neo' : 'prof';
        let im = uno(`.capa[data-c="${clase}-${k}"]`, pantalla);
        if (!im) {
          im = new Image(560, 1149); im.className = 'capa'; im.alt = ''; im.dataset.c = `${clase}-${k}`; im.decoding = 'async';
          im.src = `img/pag/hoy-${clase}-${k}.webp`; pantalla.insertBefore(im, toca);
        }
        return im;
      };
      const pinta = () => {
        const im = capa(n), k = n, e = estilo;
        const muestra = () => { if (k === n && e === estilo) todos('.capa', pantalla).forEach((c) => c.classList.toggle('ve', c === im)); };
        if (im.complete) muestra(); else im.decode().then(muestra, muestra);
        prueba.dataset.n = n;
        texto.textContent = n === 3 ? DICE[3][estilo] : DICE[n];
        otra.hidden = n !== 3;
        nori.classList.toggle('fiesta', n === 3);
      };
      const prepara = () => { if (n < 3) capa(n + 1); };          // la siguiente, ya bajada para el toque
      toca.addEventListener('click', () => {
        if (n === 3) return;
        n++; pinta(); prepara();
        nori.classList.remove('salta'); requestAnimationFrame(() => requestAnimationFrame(() => nori.classList.add('salta')));
        if (n === 3) otra.focus({ preventScroll: true });
      });
      otra.addEventListener('click', () => { n = 0; pinta(); toca.focus({ preventScroll: true }); });
      alCambiar.push(pinta);
      if (estilo !== 'profundidad') pinta();
      const calma = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
      addEventListener('load', () => calma(prepara), { once: true });
    }

    /* ---------- Focus: las técnicas y las rondas ---------- */
    const linea = uno('.linea');
    if (linea) {
      const T = {
        pomodoro: { m: 25, d: 5, t: 'Lo clásico: ratos cortos y un respiro entre uno y otro. Para arrancar cuando cuesta.' },
        profundo: { m: 50, d: 10, t: 'Para lo que pide entrar de lleno: estudiar un tema, escribir, programar.' },
        libre: { m: 40, d: 8, t: 'Tú pones el tiempo, de 10 a 120 minutos, y el descanso que quieras. Este es un ejemplo.' },
        limite: { t: 'Un cronómetro. Empieza a contar a los 10 minutos y llega hasta las 2 horas.' }
      };
      const fichas = todos('.fichas button'), rondas = uno('.rondas'), cuantas = uno('.rondas output'), cuenta = uno('#tecnicaTxt');
      const menos = uno('[data-paso="-1"]'), mas = uno('[data-paso="1"]');
      let cual = 'pomodoro', r = 2;
      const trozo = (clase, min, txt) => { const i = document.createElement('i'); i.className = clase; i.style.setProperty('--m', min); i.textContent = txt; return i; };
      const dibuja = () => {
        const t = T[cual], partes = [];
        if (t.m) for (let k = 0; k < r; k++) { partes.push(trozo('', t.m, t.m)); if (k < r - 1) partes.push(trozo('d', t.d, t.d)); }
        else partes.push(trozo('sin', 1, 'Hasta que pares'));
        linea.replaceChildren(...partes);
        const total = t.m ? t.m * r + t.d * (r - 1) : 0;
        linea.setAttribute('aria-label', t.m ? `${r} ${r === 1 ? 'ronda' : 'rondas'} de ${t.m} minutos${r > 1 ? `, con ${t.d} de descanso` : ''}: ${total} minutos` : 'Sin límite');
        cuenta.textContent = t.t;
        cuantas.textContent = r === 1 ? '1 ronda' : `${r} rondas`;
        rondas.hidden = !t.m; menos.disabled = r === 1; mas.disabled = r === 4;
        fichas.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.t === cual)));
      };
      fichas.forEach((f) => f.addEventListener('click', () => { cual = f.dataset.t; dibuja(); }));
      [menos, mas].forEach((b) => b.addEventListener('click', () => { r = Math.min(4, Math.max(1, r + Number(b.dataset.paso))); dibuja(); }));
      dibuja();
    }

    /* ---------- Las tiras: los posts que se pasan de lado con el dedo, con un punto por cada uno ---------- */
    if (conVista) todos('.tira').forEach((tira) => {
      const cosas = [...tira.children], puntos = document.createElement('div');
      puntos.className = 'puntos'; puntos.setAttribute('role', 'group'); puntos.setAttribute('aria-label', 'Ir a uno');
      const bs = cosas.map((c, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${i + 1} de ${cosas.length}`);
        b.addEventListener('click', () => tira.scrollTo({ left: c.offsetLeft - tira.offsetLeft - (tira.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }));
        puntos.append(b); return b;
      });
      tira.after(puntos); bs[0].setAttribute('aria-current', 'true');
      const ojo = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) bs.forEach((b, i) => (cosas[i] === e.target ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      }), { root: tira, threshold: 0.7 });
      cosas.forEach((c) => ojo.observe(c));
    });

    /* ---------- Prensa: copiar la frase ---------- */
    const copia = uno('#copiar');
    if (copia && navigator.clipboard) {
      copia.hidden = false;
      copia.addEventListener('click', () => navigator.clipboard.writeText(uno('.frase').textContent.trim()).then(() => {
        copia.textContent = 'Copiada'; setTimeout(() => { copia.textContent = 'Copiar la frase'; }, 2000);
      }, () => { copia.textContent = 'No se ha podido copiar'; }));
    }

    pon(estilo, false);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();
})();
