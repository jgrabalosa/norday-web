# norday-web

La web de Norday (`norday.app`): la casa de las apps de Norday, con Nori.
HTML, CSS y JavaScript estáticos, sin compilar. La servirá Caddy desde el VPS.

**Estado:** la portada nueva («la danza») en la raíz, sin publicar.

## Verla en local

```
python3 tools/servir.py 8000
```

en la raíz del repo, y abrir `http://localhost:8000/`. Con `file://` no
funciona: el `.wasm` de Rive no carga.

## Antes de subir un cambio

```
python3 tools/comprobar.py
```

en la raíz del repo. Comprueba que las páginas de la raíz no llevan nada en
línea que la CSP estricta de Caddy bloquearía: atributos `style="…"`, bloques
`<style>`, `<script>` sin `src` (salvo el JSON-LD), atributos de evento
(`onclick`…) ni enlaces `javascript:`. Si sale `MAL`, dice la página y la línea;
el estilo va a una clase de `css/` y el código a un `.js` de `js/`. Las pruebas
del propio comprobador: `python3 -m unittest discover -s tools`.

## Que vaya fluida

- `http://localhost:8000/?prueba` abre la portada con un panel: fotogramas por segundo, el peor y los perdidos, por
  tramos, e interruptores para apagar piezas de una en una. Es lo que hay que mirar en un móvil de verdad.
- `node tools/medir.mjs` baja la portada con el dedo en un móvil simulado y dice cuánto trabaja en cada tramo (Node 22 y
  Chrome; mejor con Xvfb y Mesa: sin ellos, sin tarjeta gráfica, Chrome pinta por otro camino y las cifras engañan).
- `python3 tools/portada_en_un_fichero.py salida.html` junta la portada y el panel en un solo HTML, sin servidor.
- `node tools/titere/compara.mjs` compara a Nori de cría (`js/nori-titere.js`) con su escena de Rive, píxel a píxel.

Lo que no se hace, porque es lo que daba tirones: `mix-blend-mode` o `backdrop-filter` sobre algo que se mueve; preguntar
medidas (`offsetHeight`, `getBoundingClientRect`) dentro del bucle; escribir un estilo que no ha cambiado (`est()`);
mover la página con `scrollTo` en cada fotograma; escuchar siempre `touchmove` sin `passive`; y dar tamaño a un lienzo
en cada `resize` (en el móvil, la barra de direcciones lo dispara al bajar).

## Las páginas

| Página | Qué es |
|---|---|
| `index.html` | Norday: Nori de cría en el centro con las apps en órbita; al bajar, cae por un agujero, sale del huevo y crece con un móvil que enseña la app; después, la familia de apps, la constancia, las ideas de libros, quién la hace y el pie. Dos estilos, Profundidad y Neotokyo+ |

Las páginas de cada app vendrán después; mientras, cada app de la órbita baja a su tarjeta (`#app-habits`, `#app-focus`, `#app-ideas`).

| Carpeta | Qué hay |
|---|---|
| `css/`, `js/` | Los estilos y el comportamiento de la portada |
| `fonts/` | Las letras, propias (Google Fonts, licencia OFL, de Fontsource): no se carga nada de Google |
| `rive.js`, `rive.wasm` | El motor de Rive (se carga después de abrir); `js/agujeros-riv.js`, `js/eclosion-riv.js` y `nori-riv.js`, las escenas en base64. Nori de cría no usa Rive: `js/nori-titere.js` y `img/nori-piezas/` |
| `img/`, `media/` | Imágenes (y el vídeo del borrador, sin usar ahora) |

## Qué no es la web

- `scripts-rive/`: cómo se hizo la escena de Rive de Nori adulto.
- `prototipos/danza/`: el prototipo de la portada, con los scripts que generan sus escenas de Rive.
- `prototipos/borrador-v1/`: las páginas del borrador v1 (23-nov), de base para las páginas de cada app.
- `prototipos/nori-te-mira/`: el prototipo del 21-nov.

Nada de eso se publica.

## Para quien trabaje en el repo

Las reglas (CSP, solo español, Nori, textos) están en `CLAUDE.md`.
