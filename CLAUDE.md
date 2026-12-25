# norday-web — la web de Norday (`norday.app`)

La web de Norday: la casa de las apps de Norday (Norday Habits, Norday Focus
y Norday Conocimiento; las dos últimas buscan testers), con Nori como protagonista. Es HTML, CSS y
JavaScript **estáticos, sin compilar y sin framework** (Astro, descartado).
La sirve **Caddy directamente** desde el VPS, fuera del backend.

**Estado:** en `norday.app` desde el 23-dic-2026, servida desde `/var/www/norday-web` con
`tools/servir/publicar.sh` (cómo, en el `README.md`). Publicar es cosa de Quim. La landing
antigua sigue dentro del backend (`habitos-app`), pero ya no se enseña.

## Qué hay en el repo

| Ruta | Qué es | ¿Es la web? |
|---|---|---|
| `index.html` | La portada. Las apps de la órbita llevan a su página | Sí |
| `habits`, `focus`, `conocimiento`, `ideas`, `prensa` y `404` (`.html`) | Las páginas interiores, con `css/paginas.css`, `js/paginas.js`, `img/pag`, `img/og` e `img/prensa`. No comparten css con la portada: un color que cambie, en los dos sitios. Se enlazan sin `.html` | Sí |
| `css/` y `js/` | `danza`, `identidades`, `relato` y `secciones`; `fondos.js`, Nori de cría (`nori-titere.js`), la red de seguridad (`calidad.js`), el panel de `?prueba` (`prueba.js`) y las escenas de Rive en base64 (`*-riv.js`) | Sí |
| `fonts/` | Las letras de los dos estilos, propias | Sí |
| `rive.js`, `rive.wasm`, `nori-riv.js` | El motor de Rive y Nori adulto (en base64); se cargan después de abrir | Sí |
| `tools/` | Publicarla (`servir/`), comprobar la CSP, medir la fluidez (`medir.mjs`), juntar la portada en un fichero y las piezas de Nori de cría | No |
| `img/`, `media/` | Imágenes (`media/`, el vídeo del borrador, sin usar) | Sí |
| `prototipos/danza/` | El prototipo de la portada y `scripts/`, que generan sus escenas de Rive (rive-mcp-server). Archivo | No |
| `prototipos/borrador-v1/` | Las páginas del borrador v1 (`habits`, `apps`, `ideas`, `focus`, `prensa` y la portada de antes). Base para las páginas de cada app; sus rutas ya no funcionan | No |
| `scripts-rive/` | `extraer.py` y `escena.py`: cómo se hizo la escena de Rive de Nori adulto (660×880, máquina `Nori`, entradas `mirarX`, `mirarY` y `dormido`). Archivo | No |
| `prototipos/nori-te-mira/` | El prototipo del 21-nov (Nori que sigue el cursor). Archivo | No |

**El repo es público.** Nada interno aquí: ni notas de trabajo, ni
decisiones, ni claves. Lo que hace falta saber de cada tarea va en su ficha.

**Lo que no es la web no se toca** salvo que la tarea lo pida: ni
`scripts-rive/` ni `prototipos/`. Las comprobaciones
de la web (CSP, enlaces, pesos) miran **solo las páginas de la raíz y lo que
cargan**; el prototipo lleva JavaScript y estilos en línea y no se publica.

## Cómo se prueba

Con un servidor estático en la raíz del repo (con `file://` el `.wasm` no
carga):

```
python3 tools/servir.py 8000
```

y abrir `http://localhost:8000/`. Sin errores en la consola. **Móvil
primero:** mirar también a 360 px de ancho.

## Reglas que no se rompen

- **Solo español.** `lang="es"` en todas las páginas.
- **CSP estricta** (la pone Caddy): `script-src 'self'` y `style-src` sin
  `'unsafe-inline'`.
  - **Nada de JavaScript en línea:** todo `<script>` lleva `src`. La única
    excepción es el JSON-LD (`<script type="application/ld+json">`), que es un
    dato y no se ejecuta.
  - **Nada de `style="…"`** en lo nuevo (los que quedan del borrador los quita
    una tarea).
  - **Nada de terceros** (scripts, letras, iframes) sin que la tarea lo diga.
    La única excepción, desde el 2-dic-2026: **Cloudflare Web Analytics**, que
    cuenta las visitas sin cookies. Su fragmento va tal cual justo antes de
    `</body>` en **todas** las páginas de la raíz (también en las nuevas), y
    Caddy lo permite con `script-src https://static.cloudflareinsights.com` y
    `connect-src https://cloudflareinsights.com`.
- **Las letras son propias** (`fonts/`, de Fontsource): nada de Google Fonts.
- **Ligera y móvil primero.** Casi todo el tráfico llega desde las redes, en el
  móvil. Imágenes en `webp`; las escenas grandes de Rive (la eclosión y Nori adulto)
  se cargan al bajar, no al abrir. Antes de añadir algo que se mueva, «Que vaya fluida» en el `README.md`.
- **«Reducir movimiento»** (`prefers-reduced-motion`) para todas las
  animaciones, y Rive no se carga.
- **Accesible:** textos alternativos, botones con nombre, contraste suficiente.

## Textos y marca

- **Nori es chico** («Nori está contento», «él»). La moneda se llama
  **monedas** (siempre la palabra entera).
- La web es de **Norday**, no solo de Norday Habits, y **sí habla de las otras
  apps** (Norday Focus y Norday Conocimiento).
- **La web no dice dónde están los datos** («se quedan en Europa» ni nada
  parecido). **Sin promesas científicas** ni valoraciones inventadas.
- **La insignia de Google Play, oficial y sin cambiar**, con los enlaces cortos
  `https://norday.app/web` (botón) y `https://norday.app/qr` (QR).
- **Las páginas legales** siguen en `api.norday.app` (`privacidad.html` y
  `eliminar-cuenta.html`): se enlazan, no se copian.
- El autor: su LinkedIn y la letra «Q», sin foto.
- Los textos marcados como provisionales los decide Quim: no se inventan.

## Git

- Se trabaja en ramas (`robot/**` el robot, `wip-*` Claude), nunca en `main`.
  Quim decide cuándo se mergea y cuándo se publica.
- **`git diff` y `git log` abren paginador**: `git --no-pager`.
- Un PR por tarea, con lo que cambia página a página.
