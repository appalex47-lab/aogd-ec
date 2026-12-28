---
name: worker-turso-endpoints
description: Cómo agregar o cambiar endpoints en el Worker demanda-api (worker/src/index.js) para que un tablero guarde en Turso, con esquema idempotente, validación, despliegue sin tocar secretos y pruebas locales con SQLite. Úsala al crear tablas en Turso, al añadir una ruta al Worker o al migrar el guardado de un tablero de Supabase a Turso.
---

# Endpoints del Worker hacia Turso

Contexto: `worker/README.md` y `docs/turso_demanda_fase0.md`. El navegador **nunca** habla con Turso (un token en el HTML sería público y daría lectura y escritura total). Pasa por el Worker `demanda-api`, que valida la sesión de Supabase y guarda los tokens de Turso como secretos.

## Reglas

1. **Endpoints con nombre, nunca SQL del navegador.** Cada operación es una ruta con parámetros validados. Sin concatenar valores en el SQL: siempre `args` posicionales (`?`). Los únicos fragmentos dinámicos permitidos son nombres de columna tomados de una lista fija del propio Worker.
2. **Autorización primero.** Toda ruta salvo `/health` pasa por `autorizar()` (RPC `tablero_es_dispositivo_autorizado`). No saltarla ni siquiera en rutas de solo lectura.
3. **Validar en el Worker aunque el navegador ya valide.** Listas cerradas para campos categóricos, fechas `YYYY-MM-DD` reales, longitudes máximas, números finitos y no negativos donde aplique, identificadores `[A-Za-z0-9]{1,24}`. Rechazar con 400 y mensaje en español que nombre el problema.
4. **Una fila por entidad** y operaciones por id, no un bloque JSON que se reescribe completo. Para datos pesados (imágenes), tabla aparte y ruta de descarga aparte; la lista no los incluye, solo una bandera.
5. **`PUT` por id es un upsert** (`INSERT … ON CONFLICT(id) DO UPDATE`). Un campo opcional pesado solo se toca si el cuerpo trae esa clave (`img` ausente = no tocar, `''` = quitar). Gana el último en escribir; si la entidad necesita control de versión, copiar el patrón de `/estado` (`version` + 409).
6. **Esquema idempotente** en `worker/schema.sql`: solo `CREATE TABLE IF NOT EXISTS` y `CREATE INDEX IF NOT EXISTS`. Fechas como `TEXT` ISO, `WITHOUT ROWID` con clave primaria, `strftime('%Y-%m-%dT%H:%M:%fZ','now')` para marcas de tiempo.
7. **CORS:** si se añade un método HTTP nuevo, incluirlo en `access-control-allow-methods` de `cabeceras()`.
8. **Documentar** cada ruta nueva en `worker/README.md` en la misma entrega.
9. El tablero que consume el Worker **debe seguir funcionando sin él**: respaldo en `localStorage`, aviso visible («guardado solo en este equipo») y reintento. Un 404 significa «Worker sin actualizar» y se trata como modo local, no como error fatal.

## Flujo de cambio

1. Escribir las tablas en `worker/schema.sql` y la ruta en `worker/src/index.js`.
2. **Probar en local** con el arnés de esta skill (abajo) y correr `bash .claude/skills/verificacion-tableros/ejecutar.sh`: revisa el Worker como módulo (`node --check` sobre un `.js` con `export` puede pasar por alto una declaración repetida tras una fusión). Cubrir como mínimo: lista vacía, crear, editar sin tocar el campo pesado, quitar el campo pesado, borrar, valores inválidos (400), id con caracteres raros, y sin sesión (401).
3. Revisar el cambio con el propietario **antes** de tocar producción: aplicar esquema y desplegar cambian infraestructura compartida con Demanda.
4. Con su aprobación: **primero el esquema, después el Worker** (un Worker nuevo sobre tablas ausentes devuelve 502).
   - Si el cambio **agrega una columna a una tabla que ya existe**, SQLite no tiene `ADD COLUMN IF NOT EXISTS`: deja la columna en el `CREATE TABLE` de `schema.sql` (para bases nuevas) y la migración como `ALTER TABLE … ADD COLUMN …` comentada justo debajo, para ejecutarla una sola vez. Orden obligatorio: **ALTER, luego Worker, luego el tablero**. Un Worker que escribe una columna que no existe falla en cada guardado; un tablero que manda un campo que un Worker viejo ignora lo pierde sin avisar.
5. Verificar lo que se pueda sin sesión: `/health`, preflight `OPTIONS` y 401 sin sesión. El guardado real de punta a punta requiere un dispositivo autorizado; pedirle al propietario que abra el tablero y confirme «Sincronizado».

## Producción: cómo aplicar (la sesión de Claude tiene credenciales de Cloudflare y de la API de Turso inyectadas por el proxy)

**Esquema.** La API de Turso (`api.turso.tech`) solo administra bases, no ejecuta SQL. Se pide un token de base de **corta duración** y se ejecuta el esquema por `POST <TURSO_URL>/v2/pipeline` (el mismo protocolo que usa el Worker):

- Token: `POST https://api.turso.tech/v1/organizations/<org>/databases/<base>/auth/tokens?expiration=1h&authorization=full-access` (la respuesta trae `jwt`; no imprimirlo ni guardarlo).
- Antes de escribir, listar `sqlite_master` y confirmar que las tablas no existen o que el cambio es compatible. Aplicar **solo el bloque nuevo** del esquema, no todo el archivo. Después volver a listar y contar filas.
- No invalidar los tokens de la base: rompería los secretos del Worker.

**Worker.** Subir solo el código y conservar variables y secretos con `keep_bindings`, así no hace falta manejar los tokens de Turso:

```bash
curl -sS -X PUT "https://api.cloudflare.com/client/v4/accounts/<cuenta>/workers/scripts/demanda-api" \
  -F 'metadata={"main_module":"index.js","compatibility_date":"2026-11-01","keep_bindings":["plain_text","secret_text"]};type=application/json' \
  -F "index.js=@worker/src/index.js;filename=index.js;type=application/javascript+module"
```

`worker/desplegar.sh` reemplaza todos los bindings y pide los dos tokens de Turso en archivos; usarlo solo si se cambian variables o secretos. Tras desplegar, comparar `…/workers/scripts/demanda-api/settings` con lo anterior: los bindings deben ser los mismos.

## Arnés de pruebas local

- `arnes-turso.mjs`: monta el Worker real contra un SQLite en memoria (`node:sqlite`, Node 22 o superior) que imita el protocolo Hrana de Turso, aplica `worker/schema.sql` y simula la RPC de Supabase. Exporta `montar()` que devuelve `{ llamar, db, env }`.
- `ejemplo-promociones.mjs`: las 19 comprobaciones del Worker de promociones. Sirve de plantilla para otro tablero.

Uso, desde la raíz del repo:

```bash
node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-promociones.mjs
```

El arnés copia `worker/src/index.js` a un `.mjs` temporal porque el repo no declara `"type": "module"`. No toca Turso ni Supabase reales.

## Qué no hacer

- No poner tokens de Turso, claves de Cloudflare ni JWT en el repo, en el HTML ni en la salida de la sesión.
- No usar `INSERT OR REPLACE` sobre entidades con columnas que el cuerpo puede omitir: borra lo omitido.
- No devolver al navegador mensajes de error crudos de la base; el Worker ya los recorta a 200 caracteres y los envuelve.
- No ampliar el esquema de una tabla existente de Demanda sin un documento de diseño previo.

Otro ejemplo, con carga por lotes (`PUT /ofertas` de hasta 500 filas, todo o nada): `node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-ofertas.mjs`. Para cálculos de lectura (`/calc/temporada`, `/calc/ventas-sku`) junto con un CRUD (`/plan`): `ejemplo-calendario.mjs`.

## Cuida las filas leídas (plan gratuito de Turso)

Turso cobra por filas **leídas**, no devueltas, y al llegar al límite mensual del plan gratuito bloquea todas las lecturas (el Worker responde 503 con aviso). Antes de agregar una consulta:

- Evita `count(*)` y `count(DISTINCT …)` sobre tablas grandes (`demanda_seo` tiene ≈ 646 mil filas) cuando el dato no se usa; `min(fecha)` y `max(fecha)` sí salen del índice.
- Una consulta con varias partes (consultas, totales, página principal) debe leer la tabla **una sola vez**: usa un `WITH` que se reutilice y verifica con `EXPLAIN QUERY PLAN` que `demanda_seo` aparece una vez.
- Todo cálculo caro pasa por `conCache`; el resultado se guarda hasta que cambian los datos de origen.
- `GET /uso` devuelve las filas leídas por ruta de cálculo y día (llamadas, total y máximo de una llamada); úsalo para ver qué ruta consume el plan antes de optimizar.
