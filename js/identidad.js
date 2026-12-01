/* Norday — aplica la identidad guardada antes de pintar (sin parpadeo). */
try {
  var v = localStorage.getItem('norday-identidad');
  if (v === 'profundidad' || v === 'neotokyo' || v === 'dulce') document.documentElement.dataset.id = v;
} catch (e) { /* sin acceso: la web se ve como siempre */ }
