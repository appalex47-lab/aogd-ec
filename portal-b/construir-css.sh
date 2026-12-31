#!/usr/bin/env bash
# Compila portal-b/herramientas/tailwind.css (solo las clases que usa el Calendario de Portal B). Ejecutar si cambia Calendario.html de B.
set -euo pipefail
cd "$(dirname "$0")/herramientas"
printf '%s\n' "module.exports = { content: ['./*.html', './*.js'], theme: { extend: {} } };" > /tmp/tailwind.portal-b.config.js
npx --yes tailwindcss@3.4.17 -c /tmp/tailwind.portal-b.config.js -i ../../herramientas/tailwind.in.css -o tailwind.css --minify
