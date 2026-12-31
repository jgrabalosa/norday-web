# norday-web

La web de Norday (`norday.app`): la casa de las apps de Norday, con Nori.
HTML, CSS y JavaScript estáticos, sin compilar. La sirve Caddy desde el VPS.

**Estado:** en `norday.app` desde el 23-dic-2026.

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
el estilo va a una clase de `css/` y el código a un `.js` de `js/`. También avisa si algo carga letras de Google. Las pruebas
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
mover la página con `scrollTo` en cada fotograma; repintar en cada fotograma un lienzo del tamaño de la pantalla (el fondo de
estrellas era más de la mitad del trabajo de la gráfica: ahora son capas quietas, `monta()` en `js/fondos.js`); pintar en directo
con Rive algo casi tan grande como la pantalla (los agujeros son imágenes que se mueven, `tools/agujeros/exporta.mjs`); atar lo
que se ve a por dónde va el dedo; escuchar siempre `touchmove` sin `passive`; y dar tamaño a un lienzo
en cada `resize` (en el móvil, la barra de direcciones lo dispara al bajar).

**Nada se queda a medias.** Cada gesto (dedo, rueda o tecla) lleva entero a la escena siguiente de la historia (`PARADAS` y `gesto()`
en `js/danza.js`); entre «Contigo» y las apps, y en la galería de ideas, la página se posa sola al parar (`NordayAlParar`).

## Las páginas

| Página | Qué es |
|---|---|
| `index.html` | Norday: Nori de cría en el centro con las apps en órbita; al bajar, cae por un agujero, sale del huevo y crece con un móvil que enseña la app; después, la familia de apps, la constancia, las ideas de libros, quién la hace y el pie. Dos estilos, Profundidad y Neotokyo+ |
| `habits.html` | Norday Habits, con la insignia de Google Play |
| `focus.html` y `conocimiento.html` | Las dos que buscan testers: qué hace cada una y «Quiero probarla» (`#probar`). En Focus lleva al formulario de Tally (dos enlaces a `tally.so/r/aO0xqv`, arriba y en `#probar`); en Conocimiento abre un correo ya escrito a hola@norday.app. El formulario se enlaza, no se incrusta: la CSP no deja cargar nada de fuera. En la web no se guarda nada |
| `ideas.html` | Las ideas de libros que salen en las redes |
| `prensa.html` | Datos e imágenes para quien escriba sobre Norday |
| `404.html` | La página que no existe |

Cada app de la órbita lleva a su página. **El estado de una app** («En Google Play», «Buscamos testers») está en varios sitios: el pie de las siete
páginas, las tarjetas de `index.html`, `APPS` en `js/danza.js`, la etiqueta de arriba de su página, `prensa.html` y la imagen que
sale al compartir el enlace (`img/og/`). Al cambiarlo, en todos; y la imagen, con otro nombre de fichero, para que las redes no enseñen la que ya
tienen guardada.

| Carpeta | Qué hay |
|---|---|
| `css/`, `js/` | Los estilos y el comportamiento de la portada |
| `fonts/` | Las letras, propias (Google Fonts, licencia OFL, de Fontsource): no se carga nada de Google |
| `rive.js`, `rive.wasm` | El motor de Rive (se carga después de abrir); `js/eclosion-riv.js` y `nori-riv.js`, las escenas en base64. Nori de cría no usa Rive: `js/nori-titere.js` y `img/nori-piezas/` |
| `img/`, `media/` | Imágenes (y el vídeo del borrador, sin usar ahora) |

## Qué no es la web

- `scripts-rive/`: cómo se hizo la escena de Rive de Nori adulto.
- `prototipos/danza/`: el prototipo de la portada, con los scripts que generan sus escenas de Rive.
- `prototipos/borrador-v1/`: las páginas del borrador v1 (23-nov), de base para las páginas de cada app.
- `prototipos/nori-te-mira/`: el prototipo del 21-nov.

Nada de eso se publica.

## Para quien trabaje en el repo

Las reglas (CSP, solo español, Nori, textos) están en `CLAUDE.md`.

## Publicarla en `norday.app`

La sirve Caddy desde el VPS (compresión, CSP, rutas sin `.html` y `404.html` con su código). Con los cambios ya en `main`, en el VPS y como `root`:

```bash
rm -rf /root/norday-web
git clone --depth 1 https://github.com/jgrabalosa/norday-web.git /root/norday-web
bash /root/norday-web/tools/servir/publicar.sh <commit>
```

La primera vez cambia también el bloque de Caddy (`tools/servir/norday.app.caddy`); después, solo los ficheros. Comprueba las páginas y
que los enlaces cortos (`/web`, `/qr`, `/ig`, `/probar`…) siguen llevando al mismo sitio, en Android y en iPhone; si algo falla, lo deja todo como estaba.
`bash /root/norday-web/tools/servir/publicar.sh --volver` devuelve la web de antes
(ojo: también el Caddyfile de antes, sin `/probar`, que lleva al formulario de testers de Focus desde el 29-dic-2026).
