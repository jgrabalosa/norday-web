#!/usr/bin/env bash
# Pone la web en https://prueba.norday.app (VPS, como root). No toca norday.app, ni la API, ni staging.
# Uso: bash poner-prueba.sh [commit]   Se puede repetir: la segunda vez solo cambia los ficheros.
set -euo pipefail
CADDYFILE=${CADDYFILE:-/etc/caddy/Caddyfile}; WWW=${WWW:-/var/www/norday-web-prueba}; LOGS=${LOGS:-/var/log/caddy}
DOMINIO=prueba.norday.app
AQUI=$(cd "$(dirname "$0")/../.." && pwd)
para() { echo; echo "PARADO: $*"; echo "No se ha cambiado nada más."; exit 1; }

[ "$(id -u)" = 0 ] || para "hay que ser root."
[ -f "$CADDYFILE" ] || para "no encuentro $CADDYFILE."
if [ $# -ge 1 ]; then
  case "$(git -C "$AQUI" rev-parse HEAD)" in "$1"*) ;; *) para "la descarga no es la versión $1.";; esac
fi

echo "1/4 El nombre $DOMINIO"
if [ -z "${SIN_DNS:-}" ]; then
  ip() { getent ahostsv4 "$1" | awk 'NR==1{print $1}' || true; }
  alli=$(ip $DOMINIO)
  [ -n "$alli" ] || para "$DOMINIO todavía no existe en Cloudflare, o tarda en verse: espera 5 minutos y repite."
  case " $(hostname -I) $(ip api.norday.app) " in *" $alli "*) ;; *) para "$DOMINIO no apunta a este servidor. En Cloudflare, la nube tiene que estar gris.";; esac
fi
echo "    bien"

echo "2/4 Los ficheros"
nuevo="$WWW.nuevo"; rm -rf "$nuevo"; mkdir -p "$nuevo"
for f in index habits focus conocimiento ideas prensa 404; do cp "$AQUI/$f.html" "$nuevo/"; done
cp "$AQUI"/{robots.txt,sitemap.xml,rive.js,rive.wasm,nori-riv.js} "$nuevo/"
cp -r "$AQUI"/{css,js,img,fonts} "$nuevo/"
# sin el contador de visitas: que las pruebas no cuenten como visitas de norday.app
sed -i '/static\.cloudflareinsights\.com\/beacon/d' "$nuevo"/*.html
grep -q '</html>' "$nuevo/index.html" || para "la portada no está entera."
chown -R root:root "$nuevo"; find "$nuevo" -type d -exec chmod 755 {} +; find "$nuevo" -type f -exec chmod 644 {} +
rm -rf "$WWW.antes"; if [ -d "$WWW" ]; then mv "$WWW" "$WWW.antes"; fi; mv "$nuevo" "$WWW"; rm -rf "$WWW.antes"
echo "    $(find "$WWW" -type f | wc -l) ficheros en $WWW"

echo "3/4 Caddy"
if grep -q "^$DOMINIO {" "$CADDYFILE"; then
  echo "    ya estaba: no se toca"
else
  copia="$CADDYFILE.antes-prueba-$(date +%Y%m%d-%H%M%S)"; cp -p "$CADDYFILE" "$copia"
  vuelta() { cp -p "$copia" "$CADDYFILE"; para "$* El Caddyfile ha vuelto a como estaba."; }
  { echo; cat "$AQUI/tools/servir/prueba.caddy"; } >> "$CADDYFILE"
  # el registro, de caddy antes de validar: si lo crea root, Caddy no puede escribir en él
  [ -e "$LOGS/prueba-access.log" ] || install -o caddy -g caddy -m 640 /dev/null "$LOGS/prueba-access.log"
  caddy validate --config "$CADDYFILE" --adapter caddyfile >/tmp/caddy-validar.txt 2>&1 || { tail -5 /tmp/caddy-validar.txt; vuelta "Caddy no acepta el cambio."; }
  chown caddy:caddy "$LOGS/prueba-access.log"
  ajenos=$(find "$LOGS" -type f ! -user caddy); [ -z "$ajenos" ] || vuelta "hay registros que no son de caddy: $ajenos."
  ${RECARGA:-systemctl reload caddy} || { cp -p "$copia" "$CADDYFILE"; ${RECARGA:-systemctl reload caddy} || true; para "Caddy no ha recargado. El Caddyfile ha vuelto a como estaba."; }
  echo "    bien (copia en $copia)"
fi

echo "4/4 Comprobar"
[ -n "${SIN_DNS:-}" ] && exit 0
ver() { r=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$1" || true); if [ "$r" = "$2" ]; then echo "    bien  $r  $1"; else echo "    MAL   $r (debía ser $2)  $1"; fi; }
for i in $(seq 1 20); do [ "$(curl -s -o /dev/null -m 5 -w '%{http_code}' https://$DOMINIO/ || true)" = 200 ] && break; sleep 3; done
for r in / /habits /focus /conocimiento /ideas /prensa /rive.wasm; do ver "https://$DOMINIO$r" 200; done
ver "https://$DOMINIO/no-existe" 404
echo "  Y lo de siempre, que sigue igual:"
ver https://norday.app/ 200; ver https://api.norday.app/api/habitos 401; ver https://staging-api.norday.app/api/habitos 401
echo; echo "Lista: https://$DOMINIO  (con contador de fotogramas: https://$DOMINIO/?prueba)"
