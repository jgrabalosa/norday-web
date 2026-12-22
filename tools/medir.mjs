#!/usr/bin/env node
/* Mide la fluidez de la portada en un móvil simulado, de forma repetible.

     node tools/medir.mjs                         (la carpeta del repo, 412 px, densidad 3, CPU 4 veces más lenta)
     node tools/medir.mjs --dpr 1                 (con la gráfica descargada: lo fino del hilo principal)
     node tools/medir.mjs --cpu 6 --ancho 360 --alto 780
     node tools/medir.mjs --apaga fondo,cria      (apaga piezas para saber cuánto cuesta cada una)
     node tools/medir.mjs --raiz /otra/copia --json salida.json --fases quieta,caida

   Mide sin la red de seguridad (js/calidad.js), para comparar lo mismo con lo mismo; con --red, la deja puesta.

   Node 22 y Chrome; sin dependencias (habla con Chrome por su protocolo). Sirve la carpeta con la CSP de
   producción y con gzip, baja con el dedo (gestos de verdad, no scrollTo) y guarda una traza por tramo.

   Qué vale y qué no: sin tarjeta gráfica, un Chrome normal pinta por otro camino (los lienzos se copian enteros en
   cada fotograma) y sus cifras engañan. Por eso, si están Xvfb y Mesa, se abre con pantalla virtual y OpenGL por
   programa: así Chrome va por el camino del móvil (lienzos, WebGL y composición «en la gráfica»). El trabajo del hilo
   principal se parece entonces al de un móvil; el de la gráfica lo hace el procesador, y solo sirve para comparar una
   versión con otra, no para saber los fotogramas de un móvil de verdad. */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', wasm: 'application/wasm', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', mp4: 'video/mp4' };

export function servidor(raiz, conCsp = true) {
  const faltan = [];
  const s = http.createServer((q, r) => {
    let f = path.join(raiz, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (!q.url.includes('favicon.ico')) faltan.push(q.url); r.writeHead(404); r.end(); return; }
    const ext = path.extname(f).slice(1), cab = { 'content-type': TIPOS[ext] || 'application/octet-stream' };
    if (conCsp) cab['content-security-policy'] = CSP;
    let datos = fs.readFileSync(f);
    if (['html', 'js', 'css', 'svg', 'wasm'].includes(ext)) { datos = zlib.gzipSync(datos); cab['content-encoding'] = 'gzip'; }
    r.writeHead(200, cab); r.end(datos);
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, faltan, cierra: () => s.close() })));
}

async function pantallaVirtual() {                                        // Xvfb elige él mismo un número libre
  if (process.env.SIN_XVFB || !fs.existsSync('/usr/bin/Xvfb')) return null;
  const x = spawn('/usr/bin/Xvfb', ['-displayfd', '3', '-screen', '0', '2000x2000x24', '+extension', 'GLX'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  return { num: await new Promise((ok) => { let t = ''; x.stdio[3].on('data', (d) => { t += d; if (t.includes('\n')) ok(t.trim()); }); }), cierra: () => x.kill() };
}

export async function chrome() {
  const bin = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((b) => fs.existsSync(b)) || 'google-chrome';
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'medir-'));
  const xv = await pantallaVirtual();
  const p = spawn(bin, [...(xv ? ['--use-gl=angle', '--use-angle=gl'] : ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--hide-scrollbars', '--no-first-run', '--disable-extensions',
    '--disable-background-networking', '--mute-audio', '--disable-dev-shm-usage',
    '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--window-size=1600,1200', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...(xv ? { DISPLAY: ':' + xv.num } : {}) } });
  const ws = await new Promise((ok, mal) => { let t = ''; p.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); p.on('exit', () => mal(new Error('Chrome no arranca:\n' + t))); });
  const con = new WebSocket(ws); await new Promise((ok) => { con.onopen = ok; });
  let n = 0; const espera = new Map(), oyentes = [];
  con.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const [ok, mal] = espera.get(m.id); espera.delete(m.id); m.error ? mal(new Error(m.error.message)) : ok(m.result); } else oyentes.slice().forEach((f) => f(m)); };
  const manda = (method, params = {}, sessionId) => new Promise((ok, mal) => { espera.set(++n, [ok, mal]); con.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const grafica = (await manda('SystemInfo.getInfo')).gpu;
  return { grafica: `${grafica.auxAttributes?.glRenderer}; lienzos ${grafica.featureStatus['2d_canvas']}, composición ${grafica.featureStatus.gpu_compositing}`, manda, oye: (f) => oyentes.push(f), calla: (f) => oyentes.splice(oyentes.indexOf(f), 1),
    async cierra() { try { await manda('Browser.close'); } catch (e) { /* ya está */ } await new Promise((ok) => (p.exitCode === null ? p.on('exit', ok) : ok())); if (xv) xv.cierra(); fs.rmSync(perfil, { recursive: true, force: true }); } };
}

export const duerme = (ms) => new Promise((ok) => setTimeout(ok, ms));

/* Una pestaña de móvil. `antes` se ejecuta antes que la página. */
export async function movil(nav, { ancho = 412, alto = 915, dpr = 3, cpu = 1, tactil = true, reduce = false, antes = '' } = {}) {
  const { targetId } = await nav.manda('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await nav.manda('Target.attachToTarget', { targetId, flatten: true });
  const m = (a, b) => nav.manda(a, b, sessionId), errores = [];
  nav.oye((e) => {
    if (e.sessionId !== sessionId) return;
    if (e.method === 'Runtime.exceptionThrown') errores.push(e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text);
    if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error' && !/cloudflareinsights/.test(e.params.entry.url || e.params.entry.text)) errores.push(e.params.entry.text + ' ' + (e.params.entry.url || ''));
    if (e.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(e.params.type)) { const t = e.params.args.map((a) => a.value || a.description).join(' '); if (!/^\[Rive: state-machine/.test(t)) errores.push(t); }
  });
  await Promise.all([m('Page.enable'), m('Runtime.enable'), m('Log.enable'), m('Network.enable'), m('Performance.enable')]);
  await m('Network.setBlockedURLs', { urls: ['*static.cloudflareinsights.com*'] });
  await m('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: dpr, mobile: tactil });
  if (tactil) await m('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (reduce) await m('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (antes) await m('Page.addScriptToEvaluateOnNewDocument', { source: antes });
  if (cpu > 1) await m('Emulation.setCPUThrottlingRate', { rate: cpu });
  const evalua = async (x) => { const r = await m('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const abre = async (url) => { const carga = new Promise((ok) => { const f = (e) => { if (e.sessionId === sessionId && e.method === 'Page.loadEventFired') { nav.calla(f); ok(); } }; nav.oye(f); }); await m('Page.navigate', { url }); await carga; };
  const dedo = (tipo, x, y) => m('Input.dispatchTouchEvent', { type: tipo, touchPoints: tipo === 'touchEnd' ? [] : [{ x, y }] });
  // un deslizamiento de verdad, con el dedo: baja, se mueve a esa velocidad (px por segundo) y se levanta en marcha
  const desliza = async (px, vel = 1200, inercia = false) => {
    const y0 = px > 0 ? alto * 0.62 : alto * 0.25, x = ancho * 0.93, dura = Math.abs(px) / vel * 1000, t0 = performance.now();
    await dedo('touchStart', x, y0);
    for (;;) { const k = Math.min(1, (performance.now() - t0) / dura); await dedo('touchMove', x, y0 - px * k); if (k >= 1) break; await duerme(8); }
    if (!inercia) { await duerme(120); await dedo('touchMove', x, y0 - px - 0.5); await duerme(60); }
    await dedo('touchEnd');
  };
  return { m, evalua, abre, dedo, desliza, errores, ancho, alto, sessionId, cierra: () => nav.manda('Target.closeTarget', { targetId }) };
}

/* Lo que se puede apagar, para atribuir el coste */
export const APAGA = {
  fondo: { js: "Object.defineProperty(window,'NordayFondos',{set(){},get(){}});" },
  cria: { js: "Object.defineProperty(window,'NORI_CRIA_RIV',{set(){},get(){}});Object.defineProperty(window,'NoriTitere',{set(){},get(){}});" },
  adulto: { js: "Object.defineProperty(window,'NORI_RIV',{set(){},get(){return ''}});" },
  eclosion: { js: "Object.defineProperty(window,'NORI_ECLOSION',{set(){},get(){return ''}});" },
  agujeros: { js: "Object.defineProperty(window,'NORDAY_AGUJEROS',{set(){},get(){}});" },
  rive: { js: "Object.defineProperty(window,'rive',{set(){},get(){}});" },
  cristal: { css: '*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}' },
  grano: { css: '.grano{display:none!important}' },
  sombras: { css: '*,*::before,*::after{box-shadow:none!important}' },
  filtros: { css: '*,*::before,*::after{filter:none!important}' },
  anillos: { css: '.anillo{display:none!important}' },
  esfera: { css: '.esfera,.halo{display:none!important}' },
  esporas: { css: '.espora{display:none!important}' },
  letras: { css: '.ilumina .pal,.paso h2 .pal{filter:none!important;will-change:auto!important;opacity:1!important}' }
};
export function apagado(lista) {
  const css = lista.map((k) => APAGA[k].css || '').join('');
  return lista.map((k) => APAGA[k].js || '').join('') + (css ? `addEventListener('DOMContentLoaded',()=>{const s=new CSSStyleSheet();s.replaceSync(${JSON.stringify(css)});document.adoptedStyleSheets=[...document.adoptedStyleSheets,s];});` : '');
}

/* Reparte el tiempo propio de cada evento de la traza */
const GRUPO = { FunctionCall: 'guion', FireAnimationFrame: 'guion', EvaluateScript: 'guion', TimerFire: 'guion', EventDispatch: 'guion', RunMicrotasks: 'guion', 'v8.run': 'guion', 'v8.compile': 'guion', MajorGC: 'guion', MinorGC: 'guion', 'V8.GCScavenger': 'guion',
  UpdateLayoutTree: 'estilo', RecalculateStyles: 'estilo', Layout: 'colocacion', PrePaint: 'pintado', Paint: 'pintado', Layerize: 'capas', UpdateLayer: 'capas', Commit: 'capas', CompositeLayers: 'capas', IntersectionObserverController: 'guion', 'IntersectionObserverController::computeIntersections': 'guion' };
export function resume(ev, ini, fin) {
  const hilos = new Map(); ev.forEach((e) => { if (e.name === 'thread_name') hilos.set(e.pid + ':' + e.tid, e.args.name); });
  const pids = {}; ev.forEach((e) => { if (e.name === 'Paint' || e.name === 'FireAnimationFrame') pids[e.pid] = (pids[e.pid] || 0) + 1; });
  const pid = +Object.entries(pids).sort((a, b) => b[1] - a[1])[0]?.[0];
  const r = { guion: 0, estilo: 0, colocacion: 0, pintado: 0, capas: 0, otros: 0, raster: 0, gpu: 0, compositor: 0, largas: 0, peor: 0, tareas: 0, fps: 0, tirones: 0, cojo: 0 };
  const porHilo = new Map();
  ev.forEach((e) => { if (e.ph !== 'X' || !e.dur) return; const k = e.pid + ':' + e.tid; if (!porHilo.has(k)) porHilo.set(k, []); porHilo.get(k).push(e); });
  for (const [k, es] of porHilo) {
    const nombre = hilos.get(k) || '', suyo = +k.split(':')[0] === pid;
    if (nombre === 'CrGpuMain') { es.filter((e) => e.name === 'ThreadControllerImpl::RunTask').forEach((e) => { r.gpu += e.dur / 1000; }); continue; }
    if (!suyo) continue;
    if (/ThreadPool|CompositorTileWorker/.test(nombre)) { es.filter((e) => e.name === 'RasterTask' || e.name === 'Decode Image' || e.name === 'ImageDecodeTask').forEach((e) => { r.raster += e.dur / 1000; }); continue; }
    if (nombre === 'Compositor') { es.filter((e) => e.name === 'ThreadControllerImpl::RunTask').forEach((e) => { r.compositor += e.dur / 1000; }); continue; }
    if (nombre !== 'CrRendererMain') continue;
    es.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    const pila = [];
    const saca = () => { const e = pila.pop(); r[e.g] += Math.max(0, e.dur - e.hijos) / 1000; };
    for (const e of es) {
      while (pila.length && pila.at(-1).ts + pila.at(-1).dur <= e.ts) saca();
      if (e.name === 'ThreadControllerImpl::RunTask') { const d = e.dur / 1000; r.tareas += d; r.peor = Math.max(r.peor, d); if (d > 50) r.largas++; }
      const x = { ts: e.ts, dur: e.dur, hijos: 0, g: GRUPO[e.name] || pila.at(-1)?.g || 'otros' };
      if (pila.length) pila.at(-1).hijos += e.dur;
      pila.push(x);
    }
    while (pila.length) saca();
  }
  // por fotograma: el hilo principal, entre los suyos; la gráfica, entre los que llega a pintar
  const cuenta = (n, suyo) => ev.filter((e) => e.name === n && e.ph !== 'E' && (!suyo || e.pid === pid)).length;
  const fPag = Math.max(1, cuenta('ProxyMain::BeginMainFrame', true)), fPan = Math.max(1, cuenta('SkiaOutputSurfaceImplOnGpu::FinishPaintCurrentFrame') || cuenta('DrawFrame', true));
  const seg = (fin - ini) / 1000, t = ev.filter((e) => e.name === 'ProxyMain::BeginMainFrame' && e.pid === pid).map((e) => e.ts / 1000).sort((x, y) => x - y);
  const huecos = t.slice(1).map((x, i) => x - t[i]);
  r.fps = fPag / seg; r.tirones = 100 * huecos.filter((h) => h > 34).length / Math.max(1, huecos.length); r.cojo = Math.max(0, ...huecos);
  for (const k of ['guion', 'estilo', 'colocacion', 'pintado', 'capas', 'otros', 'tareas']) r[k] /= fPag;
  r.gpu /= fPan; r.raster /= fPan; r.teselas = cuenta('RasterTask', true) / fPan; r.pasadas = cuenta('DirectRenderer::DrawRenderPass') / fPan;
  return r;
}

export async function traza(nav, hacer) {
  const ev = []; let fin;
  const f = (m) => { if (m.method === 'Tracing.dataCollected') ev.push(...m.params.value); if (m.method === 'Tracing.tracingComplete') fin(); };
  nav.oye(f);
  await nav.manda('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'devtools.timeline.frame', 'disabled-by-default-devtools.timeline.frame', 'toplevel', 'v8', 'blink.user_timing', 'viz', 'cc', 'gpu'] } });
  const a = performance.now(); await hacer(); const b = performance.now();
  const listo = new Promise((ok) => { fin = ok; });
  await nav.manda('Tracing.end'); await listo; nav.calla(f);
  return { ev, r: resume(ev, a, b) };
}

/* Los tramos de la portada, de arriba abajo */
export const FASES = {
  abrir: null,
  quieta: async () => duerme(4000),
  dedo: async (p) => {                                                    // el dedo dando vueltas sobre la escena, sin bajar
    await p.dedo('touchStart', p.ancho * 0.5, 330);
    for (let i = 0; i < 100; i++) { await p.dedo('touchMove', p.ancho * (0.5 + 0.38 * Math.sin(i / 7)), 330 + 8 * Math.sin(i / 5)); await duerme(16); }
    await p.dedo('touchEnd'); await duerme(300);
  },
  caida: async (p) => { await p.desliza(p.alto * 0.35, 900, true); await duerme(3200); },
  historia: async (p) => { for (let i = 0; i < 6; i++) { await p.desliza(p.alto * 0.45, 900); await duerme(350); } },
  familia: async (p) => baja(p, '#familia', '#constancia'),
  constancia: async (p) => baja(p, '#constancia', '#ideas'),
  ideas: async (p) => baja(p, '#ideas', '#quien'),
  final: async (p) => { await p.desliza(p.alto * 0.5, 900); for (let i = 0; i < 6; i++) { await p.desliza(p.alto * 0.5, 900); await duerme(300); } }
};
async function baja(p, desde, hasta) {                                     // con el dedo, hasta que `hasta` asome arriba
  for (let i = 0; i < 14; i++) {
    const y = await p.evalua(`document.querySelector('${hasta}').getBoundingClientRect().top/innerHeight`);
    if (y < 0.25) return;
    await p.desliza(p.alto * Math.min(0.5, y), 1000); await duerme(250);
  }
}

async function corrida(o) {
  const srv = await servidor(path.resolve(o.raiz)), nav = await chrome();
  const antes = (o.red ? '' : "addEventListener('DOMContentLoaded',()=>{if(window.NordayCalidad)NordayCalidad.red=false});") + apagado(o.apaga) + (o.estilo ? `try{localStorage.setItem('norday-estilo','${o.estilo}')}catch(e){}` : '');
  const p = await movil(nav, { ancho: o.ancho, alto: o.alto, dpr: o.dpr, cpu: o.cpu, antes });
  const res = {};
  const abrir = await traza(nav, async () => { await p.abre(srv.url + (o.consulta || '')); await duerme(3500); });
  if (o.fases.includes('abrir')) res.abrir = abrir.r;
  for (const f of Object.keys(FASES)) {
    if (f === 'abrir') continue;
    const t = await traza(nav, () => FASES[f](p));
    if (o.fases.includes(f)) res[f] = t.r;
    if (o.trazas) fs.writeFileSync(path.join(o.trazas, f + '.json'), JSON.stringify(t.ev));
    if (f === o.fases.at(-1)) break;
  }
  await p.m('HeapProfiler.collectGarbage');
  const met = Object.fromEntries((await p.m('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const lienzos = await p.evalua('[...document.querySelectorAll("canvas")].reduce((s,c)=>s+c.width*c.height*4,0)/1048576');
  const errores = [...p.errores, ...srv.faltan.map((x) => '404 ' + x)];
  await nav.cierra(); srv.cierra();
  return { res, js: met.JSHeapUsedSize / 1048576, lienzos, errores, grafica: nav.grafica };
}

const mediana = (v) => v.slice().sort((a, b) => a - b)[v.length >> 1];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), v = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
  const o = { raiz: v('raiz', path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), ancho: +v('ancho', 412), alto: +v('alto', 915), dpr: +v('dpr', 3), cpu: +v('cpu', 4), estilo: v('estilo', ''), consulta: v('consulta', ''),
    apaga: v('apaga', '').split(',').filter(Boolean), fases: v('fases', Object.keys(FASES).join(',')).split(','), veces: +v('veces', 1), json: v('json', ''), trazas: v('trazas', ''), red: a.includes('--red') };
  const mal = o.apaga.filter((k) => !APAGA[k]); if (mal.length) { console.error('No sé apagar: ' + mal + '. Se puede: ' + Object.keys(APAGA)); process.exit(2); }
  const cs = []; for (let i = 0; i < o.veces; i++) cs.push(await corrida(o));
  const res = {}; for (const f of Object.keys(cs[0].res)) { res[f] = {}; for (const k of Object.keys(cs[0].res[f])) res[f][k] = +mediana(cs.map((c) => c.res[f][k])).toFixed(1); }
  const cab = ['guion', 'estilo', 'colocacion', 'pintado', 'capas', 'tareas', 'gpu', 'teselas', 'pasadas', 'largas', 'peor', 'fps', 'tirones', 'cojo'];
  console.log(`${o.ancho}×${o.alto} @${o.dpr}, CPU ÷${o.cpu}${o.apaga.length ? ', sin ' + o.apaga : ''}. Por fotograma: de «guion» a «tareas», ms del hilo principal; gpu, ms de la gráfica por programa; teselas repintadas y pasadas. Largas: tareas de más de 50 ms; peor y cojo (el mayor hueco), en ms; tirones: % de huecos de más de 34 ms.`);
  console.log(cs[0].grafica);
  console.log(['tramo', ...cab].map((x) => x.slice(0, 8).padStart(10)).join(''));
  for (const [f, r] of Object.entries(res)) console.log([f, ...cab.map((k) => r[k])].map((x) => String(x).padStart(10)).join(''));
  console.log(`memoria: JS ${cs[0].js.toFixed(1)} MB; lienzos ${cs[0].lienzos.toFixed(1)} MB. Errores: ${cs.flatMap((c) => c.errores).join(' | ') || 'ninguno'}`);
  if (o.json) fs.writeFileSync(o.json, JSON.stringify({ opciones: o, res, js: cs[0].js, lienzos: cs[0].lienzos }, null, 1));
}
