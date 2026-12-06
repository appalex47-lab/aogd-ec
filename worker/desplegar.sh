#!/usr/bin/env bash
# Despliega el Worker por la API de Cloudflare. El token de Cloudflare lo inyecta el proxy de la sesión
# (o exporta CLOUDFLARE_API_TOKEN si lo corres en tu equipo). Los secretos se leen de archivos, no se imprimen.
# Uso: ./desplegar.sh <cuenta_id> <archivo_token_lectura> <archivo_token_escritura> [origenes]  (por defecto https://appalex47-lab.github.io)
set -euo pipefail
CUENTA="$1"; LEC="$2"; ESC="$3"; ORIG="${4:-https://appalex47-lab.github.io}"; DIR="$(cd "$(dirname "$0")" && pwd)"
AUTH=(); [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN")
ANON=$(grep -o "eyJ[A-Za-z0-9_.-]*" "$DIR/../herramientas/Demanda.html" | head -1)
META=$(LEC="$LEC" ESC="$ESC" ORIG="$ORIG" ANON="$ANON" python3 -I - <<'PY'
import json, os
rd = lambda p: open(p).read().strip()
print(json.dumps({"main_module": "index.js", "compatibility_date": "2026-11-01", "bindings": [
 {"type": "plain_text", "name": "TURSO_URL", "text": "https://demanda-appalex47-lab.aws-us-west-2.turso.io"},
 {"type": "plain_text", "name": "SUPABASE_URL", "text": "https://vwbhwiivynuzzxsosjgd.supabase.co"},
 {"type": "plain_text", "name": "SUPABASE_ANON_KEY", "text": os.environ["ANON"]},
 {"type": "plain_text", "name": "ORIGENES", "text": os.environ["ORIG"]},
 {"type": "secret_text", "name": "TURSO_READ_TOKEN", "text": rd(os.environ["LEC"])},
 {"type": "secret_text", "name": "TURSO_WRITE_TOKEN", "text": rd(os.environ["ESC"])}]}))
PY
)
curl -sS -X PUT "https://api.cloudflare.com/client/v4/accounts/$CUENTA/workers/scripts/demanda-api" "${AUTH[@]}" \
  -F "metadata=$META;type=application/json" -F "index.js=@$DIR/src/index.js;filename=index.js;type=application/javascript+module" | python3 -I -c "import sys,json;d=json.load(sys.stdin);print('desplegado' if d.get('success') else d.get('errors'))"
curl -sS -X POST "https://api.cloudflare.com/client/v4/accounts/$CUENTA/workers/scripts/demanda-api/subdomain" "${AUTH[@]}" -H 'Content-Type: application/json' -d '{"enabled":true,"previews_enabled":false}' | python3 -I -c "import sys,json;print('workers.dev activo' if json.load(sys.stdin).get('success') else 'revisar subdominio')"
