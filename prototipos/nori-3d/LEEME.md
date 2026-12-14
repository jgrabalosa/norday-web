# Prototipo: Nori en 3D

Compara tres Noris que siguen el ratón, el dedo o el giroscopio:

1. **La de ahora:** la escena de Rive de la portada (`../../nori-riv.js`).
2. **Rive 3D:** la misma escena, pero el cuerpo es una malla que gira como una bola (falso 3D) y la cara se recoloca sobre ella (`nori3d-riv.js`).
3. **bot-avatar:** Nori como pack de [bot-avatar](https://github.com/Jaciezyt/bot-avatar) (`nori-pack.json`; `bot-avatar.js` es su código, MIT, ver `bot-avatar.LICENSE.txt`).

No es la web y no se publica. Se prueba con un servidor estático en la raíz del repo:

```
python3 -m http.server 8000
```

y abriendo `http://localhost:8000/prototipos/nori-3d/`. El giroscopio pide HTTPS o `localhost`.

## Cómo se rehace

1. `python3 scripts/piezas.py ../../nori-riv.js piezas`: saca las piezas de Nori.
2. `python3 scripts/escena3d.py piezas escena.json nori3d.riv 18 10`: escribe la escena (giro de 18° a los lados y 10° arriba y abajo) para `riv_create` de rive-mcp-server 0.13.1, que crea el `.riv`.
3. `python3 scripts/pack_bot.py piezas nori-pack.json`: el pack de bot-avatar.
4. El `.riv` se pasa a base64 en `nori3d-riv.js` (`window.NORI3D_RIV="…"`).
