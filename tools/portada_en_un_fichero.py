#!/usr/bin/env python3
"""Junta la portada en un solo HTML, con el panel de pruebas a la vista, para abrirla sin servidor.

    python3 tools/portada_en_un_fichero.py salida.html      (desde la raíz del repo)

Mete dentro estilos, letras, imágenes, guiones y el .wasm de Rive. No es la web: lleva todo en línea, que la CSP de
producción no deja. No pide nada a la red (fuera el contador de visitas). Los guiones que la portada pide sobre la
marcha y las imágenes que cambian por el camino salen de una tabla (window.DENTRO).
"""
import base64, glob, json, mimetypes, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
mimetypes.add_type('image/webp', '.webp'); mimetypes.add_type('font/woff2', '.woff2')
lee = lambda f: open(os.path.join(RAIZ, f), encoding='utf-8').read()


def dato(f):
    return f"data:{mimetypes.guess_type(f)[0]};base64," + base64.b64encode(open(os.path.join(RAIZ, f), 'rb').read()).decode()


def estilo(f):
    css = lee(f)
    return re.sub(r'url\((\.\./[^)]+)\)', lambda m: f"url({dato(os.path.normpath(os.path.join('css', m.group(1))))})", css)


def guion(f):
    return lee(f).replace('</script', '<\\/script').replace('<!--', '<\\!--')


html = lee('index.html')
html = re.sub(r'<!-- Cloudflare Web Analytics -->.*?<!-- End Cloudflare Web Analytics -->', '', html, flags=re.S)
html = re.sub(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>\n?', '', html)
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: f'<style>{estilo(m.group(1))}</style>', html)
html = html.replace('</head>', f'<style>{estilo("css/prueba.css")}</style>\n</head>').replace('<html ', '<html data-prueba ', 1)

# las imágenes, una sola vez: el HTML y los guiones las piden por su nombre y la tabla las sirve
fotos = {f: dato(f) for f in sorted(os.path.relpath(x, RAIZ) for x in glob.glob(os.path.join(RAIZ, 'img', '**', '*.*'), recursive=True))
         if re.search(r'img/(icono_|idea-(arrancar|quien|capitulo|rindes)|nori-|insignia)', f)}
html = re.sub(r'<img([^>]*?) src="(img/[^"]+)"', lambda m: f'<img{m.group(1)} data-foto="{m.group(2)}"', html)

tarde = ['rive.js', 'js/agujeros-riv.js', 'js/eclosion-riv.js', 'nori-riv.js']   # la portada los pide cuando le hacen falta
tabla = {**fotos, 'rive.wasm': base64.b64encode(open(os.path.join(RAIZ, 'rive.wasm'), 'rb').read()).decode()}
arranque = """
window.DENTRO = JSON.parse(document.getElementById('dentro').textContent);
(() => {
  const D = window.DENTRO, src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  // una imagen pedida por su nombre: sale de la tabla, y al leerla sigue diciendo su nombre
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    get() { return this._nombre || src.get.call(this); },
    set(v) { this._nombre = D[v] ? v : ''; src.set.call(this, D[v] || v); } });
  document.querySelectorAll('img[data-foto]').forEach((i) => { i.src = i.dataset.foto; });
  // un guion pedido sobre la marcha: su texto ya está en la página
  const mete = Element.prototype.appendChild;
  document.head.appendChild = function (n) {
    const dentro = n.tagName === 'SCRIPT' && document.querySelector(`script[type="text/plain"][data-guion="${n.getAttribute('src')}"]`);
    if (!dentro) return mete.call(this, n);
    const g = document.createElement('script'); g.textContent = dentro.textContent; mete.call(this, g);
    setTimeout(() => n.onload && n.onload(), 0); return n;
  };
  document.head.append = function (...ns) { ns.forEach((n) => { if (n.tagName !== 'LINK') this.appendChild(n); }); };
  // y el .wasm de Rive, sin pasar por la red
  const pide = window.fetch;
  window.fetch = (u, o) => (String(u).endsWith('rive.wasm')
    ? Promise.resolve(new Response(Uint8Array.from(atob(D['rive.wasm']), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'application/wasm' } })) : pide(u, o));
  // guardar el estilo elegido puede estar prohibido dentro de un marco: no pasa nada
})();
"""
cuerpo = f'<script type="application/json" id="dentro">{json.dumps(tabla)}</script>\n'
cuerpo += ''.join(f'<script type="text/plain" data-guion="{f}">{guion(f)}</script>\n' for f in tarde + ['js/prueba.js'])
cuerpo += f'<script>{arranque}</script>\n'
primero = html.index('<script src="js/')
html = html[:primero] + cuerpo + re.sub(r'<script src="(js/[^"]+)"></script>', lambda m: f'<script>{guion(m.group(1))}</script>', html[primero:])

quedan = [x for x in re.findall(r'(?:src|href)="((?!data:|#|https?:|mailto:|/(?:habits|focus|conocimiento|ideas|prensa)")[^"]+)"', html.split('id="dentro"')[0]) if x != 'index.html']
if quedan:
    sys.exit(f'Se han quedado fuera: {quedan}')
html = html.replace('href="index.html"', 'href="#escena"')
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[1])), exist_ok=True)
open(sys.argv[1], 'w', encoding='utf-8').write(html)
print(f'{sys.argv[1]}: {len(html.encode()) / 1e6:.1f} MB')
