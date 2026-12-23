#!/usr/bin/env node
/* Las imágenes de los agujeros de la caída (img/agujeros), sacadas de su escena de Rive (agujeros-riv.js), abiertos del todo.
     node tools/agujeros/exporta.mjs
   La portada ya no los pinta en directo: dos lienzos casi del tamaño de la pantalla, con decenas de degradados por fotograma,
   dejaban la caída clavada en el móvil. Al abrirse, el negro solo crece y gira, y el de neón solo se estira: eso lo hace
   js/danza.js (ponAgujero) moviendo estas imágenes. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { servidor, chrome, movil } from '../medir.mjs';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const s = await servidor(RAIZ, false), n = await chrome(), p = await movil(n, {});
await p.abre(s.url + '404.html');
const r = JSON.parse(await p.evalua(`(async () => {
  const guion = (x) => new Promise((ok) => { const e = document.createElement('script'); e.src = '/' + x; e.onload = ok; document.head.append(e); });
  await guion('rive.js'); await guion('tools/agujeros/agujeros-riv.js');
  rive.RuntimeLoader.setWasmUrl('/rive.wasm'); await rive.RuntimeLoader.awaitInstance();
  const bytes = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const E = 1.8, sale = {};
  // qué trozo del tablero (900 de ancho) se guarda
  const TROZOS = { negro_atras: [120, 230, 660, 440, 900], negro_delante: [110, 370, 680, 180, 900], neon_atras: [0, 220, 900, 350, 700], neon_delante: [130, 380, 640, 120, 700] };
  for (const [k, [x, y, w, h, alto]] of Object.entries(TROZOS)) {
    const c = document.createElement('canvas'); c.width = 900 * E; c.height = alto * E; document.body.append(c);
    let r; await new Promise((ok) => { r = new rive.Rive({ buffer: bytes(NORDAY_AGUJEROS[k]), canvas: c, stateMachines: 'Agujero', autoplay: true, onLoad: ok }); });
    r.stateMachineInputs('Agujero').forEach((i) => { if (i.name === 'abierto') i.value = 100; });
    await new Promise((ok) => setTimeout(ok, 2500));
    const t = document.createElement('canvas'); t.width = w * E; t.height = h * E; const g = t.getContext('2d'); g.drawImage(c, -x * E, -y * E);
    sale[k] = t.toDataURL('image/png'); r.cleanup(); c.remove();
  }
  return JSON.stringify(sale);
})()`));
for (const [k, v] of Object.entries(r)) {                                      // el resplandor tenue, fuera: lo pone el css, sin escalones. Pillow, porque el webp de Chrome guarda la transparencia sin comprimir
  const f = path.join(RAIZ, 'img/agujeros', k + '.webp');
  execFileSync('python3', ['-c', "import sys, io; from PIL import Image; im = Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA'); a = im.getchannel('A').point(lambda v: int(v * min(1, max(0, (v - 40) / 60)))); im.putalpha(a); im.save(sys.argv[1], quality=84, alpha_quality=90, method=6)", f], { input: Buffer.from(v.split(',')[1], 'base64') });
  console.log(path.relative(RAIZ, f), fs.statSync(f).size);
}
await n.cierra(); s.cierra();
