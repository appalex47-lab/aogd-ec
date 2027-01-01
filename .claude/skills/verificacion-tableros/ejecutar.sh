#!/usr/bin/env bash
# Corre todas las verificaciones de los tableros. Uso: bash .claude/skills/verificacion-tableros/ejecutar.sh [--sin-navegador]
# Sale con 1 si algo falla. El navegador necesita Playwright (en Claude Code ya viene; en CI se instala).
cd "$(dirname "$0")" || exit 1
AQUI="$PWD"; RAIZ="$(cd ../../.. && pwd)"; SIN_NAV=0; [ "${1:-}" = "--sin-navegador" ] && SIN_NAV=1
fallas=0; total=0
paso() {   # paso "nombre" comando...  → pasa si el comando sale con 0 y no imprime líneas «FALLA» ni «HAY FALLAS»
  local nombre="$1"; shift; total=$((total+1)); local sal; sal="$("$@" 2>&1)"; local cod=$?
  if [ $cod -ne 0 ] || echo "$sal" | grep -qE '^(FALLA|HAY FALLAS)|[1-9][0-9]* fallas'; then fallas=$((fallas+1)); echo "✗ $nombre"; echo "$sal" | grep -E 'FALLA|fallas|Error' | head -6 | sed 's/^/    /'; else echo "✓ $nombre"; fi
}
echo "== Sintaxis"; paso "sintaxis de .js, Worker y scripts en línea" node "$AQUI/verificar-sintaxis.js"
echo "== Cálculo"; for f in calculo-ofertas calculo-conciliacion-sku calculo-calendario calculo-calendario-copiar calculo-calendario-parrilla calculo-calendario-config calculo-calendario-antecedente calculo-calendario-sku calculo-calendario-unidades calculo-calendario-cierre calculo-calendario-parrilla-cobertura calculo-calendario-acuerdos calculo-calendario-tendencia calculo-resumen calculo-centro calculo-hallazgos-hoy calculo-seo calculo-oportunidades calculo-clientes calculo-seo-evolucion calculo-seo-anual; do paso "$f" node "$AQUI/$f.js"; done
echo "== Worker (SQLite local)"; for f in promociones ofertas calendario resumen campanas seo clientes; do paso "worker: $f" node --no-warnings "$RAIZ/.claude/skills/worker-turso-endpoints/ejemplo-$f.mjs"; done
if [ $SIN_NAV -eq 0 ]; then
  if NODE_PATH="${NODE_PATH:-$(npm root -g 2>/dev/null)}" node -e "require('playwright')" 2>/dev/null; then
    export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
    echo "== Navegador"; for f in "$AQUI"/navegador/*.js; do paso "navegador: $(basename "$f" .js)" node "$f"; done
  else echo "== Navegador: Playwright no está instalado, se omite (npm i -g playwright)"; fi
fi
echo; echo "$((total-fallas)) de $total verificaciones pasaron"; [ $fallas -eq 0 ]
