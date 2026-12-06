# Worker `demanda-api` (Demanda → Turso)

Intermediario entre `Demanda.html` y Turso. Diseño y decisiones: `docs/turso_demanda_fase0.md`.

- `src/index.js`: el Worker (sin dependencias). Autoriza con el JWT de Supabase y llama a `tablero_es_dispositivo_autorizado()`.
- `schema.sql`: esquema SQLite de Turso (idempotente).
- `desplegar.sh`: despliega por la API de Cloudflare. Uso: `./desplegar.sh <cuenta_id> <archivo_token_lectura> <archivo_token_escritura> [origenes]`.
- Secretos del Worker (nunca en el repo): `TURSO_READ_TOKEN` (solo lectura) y `TURSO_WRITE_TOKEN`.
- `ORIGENES`: lista de orígenes permitidos por CORS separada por comas. Hoy `*` (la protección real es el JWT); conviene fijarla al dominio donde se publica el tablero.

Endpoints (todos piden `Authorization: Bearer <JWT de Supabase>`): `GET /estado`, `PUT /estado`, `POST /lote|limpiar|cobertura|contar|existentes|filas|borrar|resumen/{ga4|negados|busquedas}`, `GET /conteos`, `GET /health` (sin sesión).
