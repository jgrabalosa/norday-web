#!/usr/bin/env bash
# Publica la web en https://norday.app (VPS, como root). No toca api.norday.app, ni staging, ni el backend.
#   bash publicar.sh <commit>    La primera vez cambia también el bloque de Caddy; después, solo los ficheros.
#   bash publicar.sh --volver    Deja Caddy como estaba antes de la primera vez (vuelve la web de antes).
# Solo cambia el bloque de Caddy si es exactamente el que se revisó. Si algo falla, lo deja todo como estaba.
set -euo pipefail
CADDYFILE=${CADDYFILE:-/etc/caddy/Caddyfile}; WWW=${WWW:-/var/www/norday-web}; ENLACES=${ENLACES:-/var/www/norday-enlaces}; LOGS=${LOGS:-/var/log/caddy}
RECARGA=${RECARGA:-systemctl reload caddy}; read -ra CURL <<<"${CURL:-curl}"; WEB=${WEB:-https://norday.app}; API=${API:-https://api.norday.app}; STAGING=${STAGING:-https://staging-api.norday.app}; VIEJA=${VIEJA:-http://localhost:8080}
BLOQUE_DE_ANTES=825e8c1803963806039cd9af34b101672ff27bffabdfb16ed47a0f69cfc22ead
ANTES="$CADDYFILE.antes-web-nueva"
AQUI=$(cd "$(dirname "$0")/../.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
para() { echo; echo "PARADO: $*"; exit 1; }
recarga() { $RECARGA; }
[ "$(id -u)" = 0 ] || para "hay que ser root."

if [ "${1:-}" = --volver ]; then
  [ -f "$ANTES" ] || para "no hay copia de antes ($ANTES)."
  cp -p "$CADDYFILE" "$CADDYFILE.web-nueva"; cp -p "$ANTES" "$CADDYFILE"; recarga; echo "Hecho: norday.app vuelve a enseñar la web de antes."; exit 0
fi
[ $# = 1 ] || para "falta la versión: bash publicar.sh <commit>"
case "$(git -C "$AQUI" rev-parse HEAD)" in "$1"*) ;; *) para "la descarga no es la versión $1. No se ha cambiado nada.";; esac

# Los enlaces cortos, en Android y en iPhone: adónde llevan. Se apunta antes y se compara después.
enlaces() {
  for r in ig threads tiktok pinterest youtube x ig-app threads-app descargar web qr invitar probar linkedin linkedin.png iphone; do
    for ua in "Mozilla/5.0 (Linux; Android 16)" "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)"; do
      "${CURL[@]}" -s -m 15 -A "$ua" -o "$T/cuerpo" -w "/$r %{http_code} %{redirect_url} " "$WEB/$r" || true; sha256sum <"$T/cuerpo" | cut -c1-12
    done
  done
}

echo "1/5 Cómo está ahora"
enlaces >"$T/antes"; echo "    apuntados $(wc -l <"$T/antes") enlaces cortos (Android y iPhone)"

echo "2/5 Los ficheros"
nuevo="$WWW.nuevo"; rm -rf "$nuevo"; mkdir -p "$nuevo"
for f in index habits focus conocimiento ideas prensa 404; do cp "$AQUI/$f.html" "$nuevo/"; done
cp "$AQUI"/{robots.txt,sitemap.xml,rive.js,rive.wasm,nori-riv.js} "$nuevo/"; cp -r "$AQUI"/{css,js,img,fonts} "$nuevo/"
# las páginas de los enlaces (linkedin y iphone) pueden usar imágenes o letras de la web de antes: se guardan también aquí
{ grep -hoE "[\"'(](https://norday\.app)?/(img|js)/[A-Za-z0-9_./-]+" "$ENLACES"/*.html || true; } | sed -E "s#^.(https://norday\.app)?/##" | sort -u | while read -r f; do
  if [ ! -e "$nuevo/$f" ]; then mkdir -p "$nuevo/$(dirname "$f")"; "${CURL[@]}" -sf -m 15 -o "$nuevo/$f" "$VIEJA/$f" && echo "    guardado de la web de antes: $f" || { echo "    aviso: no encuentro $f"; }; fi
done
chown -R root:root "$nuevo"; find "$nuevo" -type d -exec chmod 755 {} +; find "$nuevo" -type f -exec chmod 644 {} +
rm -rf "$WWW.antes"; if [ -d "$WWW" ]; then mv "$WWW" "$WWW.antes"; fi; mv "$nuevo" "$WWW"
echo "    $(find "$WWW" -type f | wc -l) ficheros en $WWW"
deshaz_ficheros() { if [ -d "$WWW.antes" ]; then rm -rf "$WWW"; mv "$WWW.antes" "$WWW"; fi; }

echo "3/5 Caddy"
cambiado=no
if grep -q '^(norday_web_cabeceras) {' "$CADDYFILE"; then
  echo "    ya tiene el bloque nuevo: no se toca"
else
  python3 -I - "$CADDYFILE" "$AQUI/tools/servir/norday.app.caddy" "$T/Caddyfile" "$BLOQUE_DE_ANTES" <<'PY' || { deshaz_ficheros; para "el bloque de norday.app no es el que se revisó. No se ha cambiado."; }
import hashlib, re, sys
viejo, nuevo, sale, huella = sys.argv[1:]
t = open(viejo, encoding='utf-8').read()
b = re.findall(r'^norday\.app \{\n.*?^\}\n?', t, re.S | re.M)
if len(b) != 1 or hashlib.sha256(' '.join(b[0].split()).encode()).hexdigest() != huella: sys.exit(1)
open(sale, 'w', encoding='utf-8').write(t.replace(b[0], open(nuevo, encoding='utf-8').read()))
PY
  cp -p "$CADDYFILE" "$ANTES"; cat "$T/Caddyfile" >"$CADDYFILE"; cambiado=si
  vuelta() { cat "$ANTES" >"$CADDYFILE"; [ -z "${1:-}" ] || recarga || true; }
  caddy validate --config "$CADDYFILE" --adapter caddyfile >"$T/validar" 2>&1 || { tail -4 "$T/validar"; vuelta; deshaz_ficheros; para "Caddy no acepta el cambio. Todo vuelve a como estaba."; }
  ajenos=$(find "$LOGS" -type f ! -user caddy); [ -z "$ajenos" ] || chown caddy:caddy $ajenos
  recarga || { vuelta si; deshaz_ficheros; para "Caddy no ha recargado. Todo vuelve a como estaba."; }
  echo "    bien (copia en $ANTES)"
fi
sleep 2

echo "4/5 La web"
mal=0
ver() { r=$("${CURL[@]}" -s -o /dev/null -m 15 -w '%{http_code} %{redirect_url}' "$1" || true); if [ "${r% }" = "$2" ]; then echo "    bien  $1  ${r% }"; else echo "    MAL   $1  ${r% }  (debía ser $2)"; mal=1; fi; }
for r in / /habits /focus /conocimiento /ideas /prensa /rive.wasm /robots.txt /sitemap.xml /favicon.ico; do ver "$WEB$r" 200; done
ver "$WEB/no-existe" 404; ver "$WEB/habits.html" "301 $WEB/habits"; ver "$WEB/web/" "302 $WEB/web"
ver "$WEB/privacidad.html" "301 https://api.norday.app/privacidad.html"
"${CURL[@]}" -s -m 15 "$WEB/" | cmp -s - "$WWW/index.html" && echo "    bien  la portada es la nueva" || { echo "    MAL   la portada no es la nueva"; mal=1; }
"${CURL[@]}" -sI -m 15 "$WEB/" | grep -qi "content-security-policy: .*wasm-unsafe-eval" && echo "    bien  las cabeceras" || { echo "    MAL   faltan las cabeceras"; mal=1; }

echo "5/5 Lo de siempre"
enlaces >"$T/despues"
if diff "$T/antes" "$T/despues" >"$T/dif"; then echo "    bien  los enlaces cortos llevan al mismo sitio"; else echo "    MAL   han cambiado enlaces cortos:"; cat "$T/dif"; mal=1; fi
ver "$API/privacidad.html" 200; ver "$API/eliminar-cuenta.html" 200; ver "$API/api/habitos" 401; ver "$STAGING/api/habitos" 401

echo
if [ $mal = 1 ]; then
  if [ $cambiado = si ]; then vuelta si; echo "HA FALLADO ALGO: norday.app vuelve a enseñar la web de antes. Pega esto en el chat."; else deshaz_ficheros; echo "HA FALLADO ALGO: vuelven los ficheros de antes. Pega esto en el chat."; fi
  exit 1
fi
echo "PUBLICADA: $WEB"
