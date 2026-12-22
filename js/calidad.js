/* La red de seguridad: el único sitio donde se decide cuánto trabaja la portada.

   1. A 60 por segundo: en pantallas de 120 o más, las escenas se pintan un fotograma sí y otro no. 60 constantes se ven
      mejor que 120 a ratos, y es la mitad de trabajo y de calor. (Bajar la página sigue yendo a lo que dé la pantalla.)
   2. Si el móvil no llega: se mira el tiempo entre fotogramas mientras se ve la portada. Si uno de cada cuatro llega
      tarde, se pone data-ligera en <html> y se van, poco a poco, los adornos caros (css/danza.css, «ligera») y el fondo
      parpadea más despacio. La nitidez no se toca nunca, y no hay vuelta atrás: que no vaya y venga.

   Con ?prueba en la dirección carga además el panel de pruebas (js/prueba.js), que apaga piezas con `sin`. */
(() => {
  'use strict';
  const raiz = document.documentElement;
  const C = window.NordayCalidad = {
    ligera: false, tope: true, red: true, hz: 60, sin: {}, oye: null,
    // ¿toca pintar en este fotograma? Todas las escenas preguntan lo mismo y van a la vez
    toca(t) {
      if (t === ultimo) return vale;
      // el ritmo de la pantalla: el hueco más corto de los últimos fotogramas (muchos móviles pasan de 60 a 120 al tocarlos)
      const h = t - ultimo; corto = Math.min(corto * 1.01, h > 3 ? h : corto, 50); C.hz = Math.round(1000 / corto);
      ultimo = t; vale = !(C.tope && C.hz > 105) || t - pintado > 1.5 * corto;
      if (vale) pintado = t;
      return vale;
    },
    aligera() { if (!C.ligera) { C.ligera = true; raiz.dataset.ligera = ''; } }
  };
  let ultimo = -1, vale = true, pintado = -1e9, corto = 16.7;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Se mide desde el segundo hasta que la portada lleva 20 s a la vista, en tandas de 90 fotogramas
  let antes = 0, visto = 0, tanda = [];
  const mira = (t) => {
    const h = t - antes; antes = t;
    if (h > 0 && h < 250) {                                                   // más es haber cambiado de pestaña
      visto += h;
      if (visto > 1500) tanda.push(h);
      if (tanda.length >= 90) {
        const tarde = tanda.filter((x) => x > 25).length / tanda.length;
        tanda = [];
        if (tarde > 0.25 && C.red) { C.aligera(); return; }
      }
    }
    if (visto < 20000) requestAnimationFrame(mira);
  };
  requestAnimationFrame(mira);

  if (/[?&]prueba\b/.test(location.search) || 'prueba' in raiz.dataset) {
    const g = document.createElement('script'), l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'css/prueba.css'; g.src = 'js/prueba.js';
    document.head.append(l, g);
  }
})();
