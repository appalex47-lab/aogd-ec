#!/usr/bin/env bash
# Sube el número de versión (?v=...) de todos los <script src> locales de los tableros, para que el navegador no mezcle
# un .js nuevo con otro viejo guardado en caché. Ejecutar SIEMPRE que cambie un .js de herramientas/.
# También sube el ?v= de las hojas de estilo locales que ya lo traen (<link href="tailwind.css?v=...">), para que el CSS y el JS que lo usa cambien juntos.
# Solo actualiza referencias que ya llevan ?v=; para versionar un recurso nuevo, ponle ?v=0 una vez y este script lo mantiene.
# Uso: bash herramientas/version.sh        (usa la fecha y hora actuales)
set -euo pipefail
cd "$(dirname "$0")"
v="$(date -u +%Y%m%d%H%M)"
n=0
for f in *.html; do
  t=0
  if grep -qE '<script[^>]+src="[^":]+\.js\?v=[0-9A-Za-z]+"' "$f"; then
    sed -i -E "s#(<script[^>]+src=\"[^\":]+\.js)\?v=[0-9A-Za-z]+\"#\1?v=$v\"#g" "$f"; t=1
  fi
  if grep -qE '<link[^>]+href="[^":]+\.css\?v=[0-9A-Za-z]+"' "$f"; then
    sed -i -E "s#(<link[^>]+href=\"[^\":]+\.css)\?v=[0-9A-Za-z]+\"#\1?v=$v\"#g" "$f"; t=1
  fi
  n=$((n+t))
done
echo "Versión $v aplicada en $n archivo(s) .html"
