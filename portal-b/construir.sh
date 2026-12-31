#!/usr/bin/env bash
# Regenera Portal B (ver construir.js). Uso: bash portal-b/construir.sh [--sellar]
set -euo pipefail
cd "$(dirname "$0")/.."
node portal-b/construir.js "$@"
bash portal-b/construir-css.sh
