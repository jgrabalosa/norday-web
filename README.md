# norday-web

La web de Norday (`norday.app`): la casa de las apps de Norday, con Nori.
HTML, CSS y JavaScript estáticos, sin compilar. La servirá Caddy desde el VPS.

**Estado:** la portada nueva («la danza») en la raíz, sin publicar.

## Verla en local

```
python3 -m http.server 8000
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

## Las páginas

| Página | Qué es |
|---|---|
| `index.html` | Norday: Nori de cría en el centro con las apps en órbita; al bajar, cae por un agujero, sale del huevo y crece con un móvil que enseña la app; después, la familia de apps, la constancia, las ideas de libros, quién la hace y el pie. Dos estilos, Profundidad y Neotokyo+ |

Las páginas de cada app vendrán después; mientras, cada app de la órbita baja a su tarjeta (`#app-habits`, `#app-focus`, `#app-ideas`).

| Carpeta | Qué hay |
|---|---|
| `css/`, `js/` | Los estilos y el comportamiento de la portada |
| `fonts/` | Las letras, propias (Google Fonts, licencia OFL, de Fontsource): no se carga nada de Google |
| `rive.js`, `rive.wasm` | El motor de Rive; `js/nori-cria-riv.js`, `js/agujeros-riv.js`, `js/eclosion-riv.js` y `nori-riv.js`, las escenas en base64 |
| `img/`, `media/` | Imágenes (y el vídeo del borrador, sin usar ahora) |

## Qué no es la web

- `scripts-rive/`: cómo se hizo la escena de Rive de Nori adulto.
- `prototipos/danza/`: el prototipo de la portada, con los scripts que generan sus escenas de Rive.
- `prototipos/borrador-v1/`: las páginas del borrador v1 (23-nov), de base para las páginas de cada app.
- `prototipos/nori-te-mira/`: el prototipo del 21-nov.

Nada de eso se publica.

## Para quien trabaje en el repo

Las reglas (CSP, solo español, Nori, textos) están en `CLAUDE.md`.
