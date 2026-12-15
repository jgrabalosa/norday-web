# Prototipo: la danza

La primera pantalla de la web: Nori de cría en el centro y las apps girando a su alrededor.

**Desde el 15-dic-2026 está en la raíz** (`index.html`, `css/`, `js/` y `fonts/`), con la CSP estricta y las apps bajando a su tarjeta. Este prototipo queda de archivo: lo que cambie, se cambia en la raíz.

- **Nori te mira:** primero los ojos y después la cabeza, que gira en falso 3D (el cuerpo es una malla). Si dejas el ratón quieto, mira a la app que pasa por delante y de vez en cuando vuelve a mirarte.
- **Al abrir:** la esfera se enciende, la órbita se dibuja, Nori aparece y las apps salen de él una a una.
- **Al pasar por una app:** la órbita se para, la app crece, sale su ficha y Nori la mira con los ojos de alegría.
- **Al pulsarla:** se abre su página, y la app pasa de la órbita a la página con una transición (`@view-transition`, en Chrome, Edge y Safari recientes).
- **En el móvil:** los ojos siguen al dedo, la órbita se gira arrastrando (con inercia) y el botón «Mover con el móvil» enciende el giroscopio.
- **«Reducir movimiento»:** Nori quieto (la imagen, sin Rive) y la órbita parada. Sin WebGL, también la imagen.

Las apps salen de `APPS`, al principio de `danza.js`: añadir una es añadir una línea.

**Dos estilos** (abajo a la derecha): Profundidad y Neotokyo+, enteras como en el core (`IdentidadPaleta`); Profundidad, por defecto, como en la app: cambian la letra, la forma, el fondo y el ritmo, no solo el color. Se recuerda el último elegido en ese navegador.

| Estilo | Letra | Forma | Fondo (`fondos.js`) |
|---|---|---|---|
| Profundidad | Space Grotesk y Manrope | cristal, con luz de borde verde | el cielo: nebulosas, la vía láctea, estrellas que parpadean, destacadas con destello, la constelación, una fugaz y el horizonte de un planeta |
| Neotokyo+ | Chakra Petch (mayúsculas) e IBM Plex Sans | esquina cortada con filo de neón | la ciudad de la app, con las ventanas que se encienden al entrar |
| Dulce (fuera por ahora: sin botón; su código sigue en `identidades.css` y `fondos.js`) | Quicksand y Caveat | píldora, trazo a lápiz y cinta washi | burbujas a lápiz de colores que se acumulan, los garabatos del cuaderno, el sol y una colina con flores que crecen |

Los números de los fondos son los del core (`fondo_estelar.dart`, `fondo_ciudad.dart`, `fondo_burbujas.dart`). Las letras de `fonts/` son de Google Fonts (licencia OFL), sacadas de Fontsource.

**La escena, por capas:** el fondo de la identidad, «NORDAY» enorme detrás, el halo y la esfera, la mitad de atrás del anillo, Nori, la mitad de delante del anillo, las apps, las notas a mano y un grano de papel por encima. Cada capa se mueve distinto con el ratón.

**Al bajar** (`relato.css`, `agujeros-riv.js` y la parte de «la bajada» de `danza.js`): la escena se queda fija 3,55 pantallas. **La caída es una animación entera, nunca a medias:** se dispara al empezar a bajar, cae en 1,9 s (los dos estilos) y en 0,3 s más la página queda colocada en «Día 1» (el huevo apartado y el primer texto entero); al subir desde «Día 1» se deshace entera hasta arriba; mientras dura, la rueda, el dedo y las teclas no mueven la página (un salto lejos, con el menú, la da por hecha). Lo demás (el huevo que se aparta, los textos y las fases) va con el scroll.

| Pantallas bajadas | Qué pasa |
|---|---|
| 0 – 0,8 (la animación) | Se va lo de arriba y se abre el agujero. **Profundidad:** un agujero negro de Rive, con su disco dorado girando (las órbitas de dentro, más deprisa), polvo, el anillo de fotones y la luz doblada por encima; la mitad de delante del disco pasa por delante de Nori; se traga la esfera y las apps. A Nori, como uno de verdad: tiembla y mira al agujero, que lo arrastra desde donde está, cada vez más deprisa y con un pequeño remolino; se estira hacia el centro, encoge (se aleja) y su luz se corre al rojo hasta apagarse, mientras el agujero se traga los restos que le arranca; la lente dobla su última luz en dos arcos alrededor del anillo de fotones, el anillo da un destello suave y sale una onda leve por el disco. **Neotokyo+:** un fallo de neón de Rive en el suelo, que se abre como una raja, con un túnel que baja sin fin y barras de fallo; las apps se apagan a saltos y Nori se hunde. Sale el huevo y el agujero se cierra |
| 0,8 – 1,8 | El huevo se aparta para el texto «Al principio, Nori es un huevo»; contento, se balancea, y antes de abrirse tiembla |
| 1,8 – 2,8 | Nace: el mismo Nori de cría de arriba (con chispas), con «Y un día sale del cascarón» |
| 2,8 – | Nori adulto, el de Rive de la web de ahora (`nori-riv.js`, que se carga al pasar de 2,3): te mira y, a los 15 s quieto, se duerme. «Crece contigo» se queda |

**La historia** («Día 1», «Y un día sale del cascarón», «Crece contigo»): a la izquierda, el texto (su titular se ilumina palabra a palabra); en medio, un móvil con la app que hace lo que cuenta (marcar tres hábitos, la experiencia que sube, un día sin marcar que solo baja un poco el ritmo, «¡Todo hecho por hoy!»; los hábitos y los avisos del móvil son de ejemplo, adaptados el 15-dic a lo que enseñan otras apps de hábitos: hábitos pequeños y concretos, y avisos que dicen lo que pasa); y Nori al lado. Arriba, la barra «Día 1 · Semanas · Contigo». El huevo se abre en Rive (`eclosion-riv.js`, 173 KB, se carga al llegar): se agrieta, salta la tapa con el brote y sale Nori.

**Las secciones de abajo** (`secciones.css` y `secciones.js`): los titulares se iluminan palabra a palabra al llegar. **Las apps**, en un bento: Habits a lo ancho con una demo que se puede tocar (marcas y Nori salta; con los tres, «¡Todo hecho por hoy!»), Focus con un foco de 25 minutos que corre deprisa y Ideas con un libro que pasa páginas; un brillo sigue al ratón por el borde y las celdas se inclinan. **La constancia**, día a día durante dos semanas (con un deslizador; solo, si no lo tocas): la racha de otras apps se rompe a 0 en rojo al irte unos días; tu ritmo en Norday baja un poco y Nori se pone triste, y al volver se alegra. **Las ideas**: la sección se queda fija, las piezas salen como una baraja, se abren y corren de lado, con «Ideas de libros · cada semana» enorme detrás. **La persona**: Nori adulto de Rive te mira (y se duerme) y la firma «Quim» (de la letra Caveat) se escribe sola. **El cierre**: Nori de cría de Rive mira el botón de Google Play y celebra cuando pasas por él; el botón se deja atraer por el ratón. **El pie**: la órbita pequeña. Nori de cría dormido (respira y suelta «z») en la esfera de la portada, en pequeño, y las tres apps girando a su alrededor (por delante y por detrás de la esfera); al pasar por una, o llegar con el teclado, la órbita se para y Nori se despierta a mirarla, y al tocarla se abre su página. Al lado, «Norday» con su lema y «Volver arriba con Nori» (un salto arriba del todo: la caída se deshace y Nori sale del agujero), y la lista de las apps con su estado y las redes en iconos. Abajo, Ideas de libros, Quién la hace, Privacidad y Borrar cuenta (las dos en `api.norday.app`) y el correo. Con «Reducir movimiento», las apps quedan quietas en la órbita.

Antes, las secciones de la web de ahora con los mismos textos: la familia de apps, «Constancia, no perfección», las ideas de libros, «La hace una persona», el cierre y el pie. Las imágenes son las de `img/` de la raíz. Con «Reducir movimiento», sin agujero ni Rive: se pasa de una fase a otra sin animación.

No es la web y no se publica. Se prueba con un servidor estático en la raíz del repo:

```
python3 -m http.server 8000
```

y abriendo `http://localhost:8000/prototipos/danza/`.

## Cómo se rehacen los agujeros

`python3 scripts/agujeros.py <carpeta>` escribe las cuatro escenas (`negro_atras`, `negro_delante`, `neon_atras` y `neon_delante`) para `riv_create` de rive-mcp-server 0.13.1. Cada agujero va en dos `.riv`, uno detrás de Nori y otro delante, con la máquina `Agujero` y dos entradas (0-100): `abierto`, que la mueve el scroll, y `fallo`. Los cuatro `.riv`, en base64, en `agujeros-riv.js` (`window.NORDAY_AGUJEROS`). Son unos 25 KB.

## Cómo se rehace la eclosión

`python3 scripts/eclosion.py ../../img/nori-huevo-exultante.webp <carpeta>` corta el huevo (la tapa con el brote y el resto, con un borde en zigzag), dibuja la grieta, saca seis trozos de cáscara y escribe la escena para `riv_create`: tablero `Eclosion`, máquina `Eclosion`, entrada `abierto` (bool). El `.riv`, en base64 en `eclosion-riv.js` (`window.NORI_ECLOSION`).

## Cómo se rehace Nori

1. `python3 scripts/piezas_cria.py <carpeta> piezas`, con las tres piezas canónicas de la cría sonriente del core (`assets/mascota/canonica/Nori_cria_sonriente_{cuerpo,brote,pantalla}.png`).
2. `python3 scripts/escena_cria.py piezas escena.json nori_cria.riv`: la escena para `riv_create` de rive-mcp-server 0.13.1. Máquina `Nori`, entradas `mirarX`, `mirarY`, `ojosX`, `ojosY` (0-100) y `alegre`.
3. El `.riv`, en base64 en `nori-cria-riv.js` (`window.NORI_CRIA_RIV="…"`).

Las letras son las de `fonts/` (las mismas que la web). Los iconos de las apps son los de `icono-<app>-512.png` (marketing, 4 y 8-dic).
