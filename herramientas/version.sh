#!/usr/bin/env bash
# Sube el número de versión (?v=...) de todos los <script src> locales de los tableros, para que el navegador no mezcle
# un .js nuevo con otro viejo guardado en caché. Ejecutar SIEMPRE que cambie un .js de herramientas/.
# Uso: bash herramientas/version.sh        (usa la fecha y hora actuales)
set -euo pipefail
cd "$(dirname "$0")"
v="$(date -u +%Y%m%d%H%M)"
n=0
for f in *.html; do
  if grep -qE '<script[^>]+src="[^":]+\.js\?v=[0-9A-Za-z]+"' "$f"; then
    sed -i -E "s#(<script[^>]+src=\"[^\":]+\.js)\?v=[0-9A-Za-z]+\"#\1?v=$v\"#g" "$f"; n=$((n+1))
  fi
done
echo "Versión $v aplicada en $n archivo(s) .html"
