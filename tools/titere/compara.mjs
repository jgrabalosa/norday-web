#!/usr/bin/env node
/* Compara Nori de cría en Rive (nori-cria-riv.js) con su versión sin Rive (js/nori-titere.js), píxel a píxel, en
   varias miradas y con el mismo reloj.

     node tools/titere/compara.mjs [carpeta para guardar las parejas de imágenes] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servidor, chrome, movil } from '../medir.mjs';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), sal = process.argv[2];
const s = await servidor(raiz, false), nav = await chrome(), p = await movil(nav, { ancho: 900, alto: 700, dpr: 1, tactil: false });
await p.abre(s.url + 'img/grano.png');
const r = await p.evalua(`(async () => {
  const guion = (src) => new Promise((ok) => { const g = document.createElement('script'); g.src = '/' + src; g.onload = ok; document.head.append(g); });
  history.replaceState(0, '', '/');                       // las rutas de la portada son relativas
  for (const g of ['rive.js', 'tools/titere/nori-cria-riv.js', 'js/nori-titere.js']) await guion(g);
  rive.RuntimeLoader.setWasmUrl('/rive.wasm');
  const R = await rive.RuntimeLoader.awaitInstance(), f = await R.load(Uint8Array.from(atob(NORI_CRIA_RIV), (c) => c.charCodeAt(0)));
  const crea = () => { const c = document.createElement('canvas'); c.width = 596; c.height = 766; return c; };   // 412 px a densidad 3
  const sale = [];
  for (const [nombre, x, y, ox, oy, al, n] of [['centro', 50, 50, 50, 50, 0, 30], ['izquierda', 10, 50, 0, 50, 0, 60], ['derecha y abajo', 95, 90, 100, 90, 0, 90], ['arriba', 60, 0, 55, 0, 0, 130], ['alegre', 30, 70, 40, 60, 1, 180], ['parpadeo', 50, 50, 50, 50, 0, 152], ['a medio alegrarse', 50, 50, 50, 50, 2, 200]]) {
    const cr = crea(), ct = crea(), a = f.defaultArtboard(), m = new R.StateMachineInstance(a.stateMachineByName('Nori'), a), en = {};
    for (let i = 0; i < m.inputCount(); i++) { const q = m.input(i); en[q.name] = q.type === R.SMIInput.number ? q.asNumber() : q.asBool(); }
    const rr = R.makeRenderer(cr); let t;
    await new Promise((ok, mal) => { t = NoriTitere(ct, { alCargar: ok, alFallar: () => mal(new Error('el títere no carga')) }); });
    const pon = (e) => { e.mirarX.value = x; e.mirarY.value = y; e.ojosX.value = ox; e.ojosY.value = oy; };
    pon(en); pon(t.entradas);
    m.advance(0); a.advance(0); t.pinta(1000);
    for (let i = 1; i <= n; i++) {
      if (al === 1 || (al === 2 && i > n - 6)) { en.alegre.value = true; t.entradas.alegre.value = true; }
      m.advance(1 / 60); a.advance(1 / 60); t.pinta(1000 + i * 1000 / 60);
    }
    const b = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); b.canvas.width = 596; b.canvas.height = 766;
    const lee = (c) => { b.fillStyle = '#1E2E4C'; b.fillRect(0, 0, 596, 766); b.drawImage(c, 0, 0); return [b.getImageData(0, 0, 596, 766).data, b.canvas.toDataURL()]; };
    const T = lee(ct);
    rr.clear(); rr.save(); rr.align(R.Fit.contain, R.Alignment.bottomCenter, { minX: 0, minY: 0, maxX: 596, maxY: 766 }, a.bounds); a.draw(rr); rr.restore(); rr.flush(); R.resolveAnimationFrame();
    const V = lee(cr);
    let suma = 0, peor = 0, muy = 0; for (let i = 0; i < V[0].length; i += 4) { const d = Math.max(Math.abs(V[0][i] - T[0][i]), Math.abs(V[0][i + 1] - T[0][i + 1]), Math.abs(V[0][i + 2] - T[0][i + 2])); suma += d; peor = Math.max(peor, d); if (d > 24) muy++; }
    sale.push({ nombre, media: suma / (V[0].length / 4), peor, muy: 100 * muy / (V[0].length / 4), rive: V[1], titere: T[1] }); t.fin();
  }
  return sale;
})()`);
console.log('diferencia por píxel (de 0 a 255): media, la mayor y % de píxeles que difieren en más de 24');
for (const x of r) {
  console.log(`${x.nombre.padEnd(18)} media ${x.media.toFixed(2)}  mayor ${x.peor}  >24: ${x.muy.toFixed(2)} %`);
  if (sal) { fs.mkdirSync(sal, { recursive: true }); for (const k of ['rive', 'titere']) fs.writeFileSync(path.join(sal, `${x.nombre.replace(/ /g, '-')}-${k}.png`), Buffer.from(x[k].split(',')[1], 'base64')); }
}
if (p.errores.length) console.log(p.errores);
await nav.cierra(); s.cierra();
