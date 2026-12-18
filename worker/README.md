# Worker `demanda-api` (Demanda → Turso)

Intermediario entre `Demanda.html` y Turso. Diseño y decisiones: `docs/turso_demanda_fase0.md`.

- `src/index.js`: el Worker (sin dependencias). Autoriza con el JWT de Supabase y llama a `tablero_es_dispositivo_autorizado()`.
- `schema.sql`: esquema SQLite de Turso (idempotente).
- `desplegar.sh`: despliega por la API de Cloudflare. Uso: `./desplegar.sh <cuenta_id> <archivo_token_lectura> <archivo_token_escritura> [origenes]`.
- Secretos del Worker (nunca en el repo): `TURSO_READ_TOKEN` (solo lectura) y `TURSO_WRITE_TOKEN`.
- `ORIGENES`: lista de orígenes permitidos por CORS separada por comas. Hoy `*` (la protección real es el JWT); conviene fijarla al dominio donde se publica el tablero.

Endpoints (todos piden `Authorization: Bearer <JWT de Supabase>`): `GET /estado`, `PUT /estado`, `POST /lote|limpiar|cobertura|contar|existentes|filas|borrar|resumen/{ga4|negados|busquedas|campanas}`, `GET /conteos`, `GET /health` (sin sesión).

## Promociones onsite (`herramientas/Promociones.html`)

Una fila por promoción en Turso (`promociones`); la imagen subida como archivo va aparte (`promociones_imagenes`) para que la lista sea ligera. Esquema en `schema.sql` (idempotente: aplicarlo antes de desplegar el Worker).

- `GET /promociones`: lista (sin los datos de las imágenes subidas como archivo; solo la bandera `tieneArchivo`).
- `PUT /promociones/{id}`: crea o actualiza una promoción. La imagen solo se toca si el cuerpo trae `img` (`''` la quita; URL `https`; o archivo `data:image/jpeg|png|webp;base64,…` de hasta 400 000 caracteres).
- `DELETE /promociones/{id}`.
- `GET /promociones/{id}/imagen`: devuelve `{ img }` con el archivo.

## Calendario comercial (`herramientas/Calendario.html`)

Dos lecturas de solo consulta sobre el espejo `comercial_registros` y una tabla de plan.

- `POST /calc/temporada` con `{ top_skus? }` (1–1000, por defecto 400): venta y unidades por categoría y mes, por canal y mes, y por SKU y mes para los SKU de mayor venta. Devuelve también `primera` y `ultima` fecha con datos. Se guarda en caché como los demás cálculos.
- `POST /calc/campanas-productos` con `{ desde, hasta }`: los 5 productos con más vistas de cada campaña en el rango (vistas, carritos, pagos iniciados, compras y total de vistas de la campaña), sin las campañas que empiezan con «(» (direct, organic, not set, referral), más la cobertura (`desde`, `hasta`) de la tabla `demanda_ga4_campanas`. Se guarda en caché y se invalida al cargar o borrar. Las filas sin ID (`sku` = `nombre:…`) traen además `cruce` (`nombre`, `ambiguo` o `sin`) y, si es `nombre`, `comercial` `{ sku, unidades, venta }` del mismo periodo en `comercial_registros` (nombre exacto sin acentos ni mayúsculas); ese cruce se calcula en cada consulta, fuera de la caché.
- `POST /calc/ventas-sku` con `{ skus: [hasta 500], desde }`: unidades y venta por día, canal y SKU (máximo 60 000 filas). Sirve para medir las exclusivas e-commerce contra los canales de control.
- `GET /plan`, `PUT /plan` con `{ plan: [{ id, nivel, categoria, sku, producto, accion, mecanica, descuento, canal, desde, hasta, objetivo, responsable, estado, notas, origen }] }` (hasta 500, todo o nada) y `DELETE /plan/{id}`. Tabla `plan_comercial` en `schema.sql` (aplicar antes de desplegar el Worker). Listas cerradas: nivel (Categoría / Producto / Fecha clave), mecánica, canal (Todos / Web / App / Exclusivo e-commerce), estado, origen (marketing / propio).

Comprobaciones: `node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-calendario.mjs`.

## Ofertas de producto

Una fila por producto en oferta en Turso (`ofertas_producto`: SKU, producto, categoría, % de descuento, fecha de oferta y fecha fin opcional). Las ventas no se guardan: el tablero las lee de Comercial. Esquema en `schema.sql` (idempotente: aplicarlo antes de desplegar el Worker).

- `GET /ofertas`: lista.
- `PUT /ofertas` con `{ ofertas: [{ id, sku, producto, categoria, descuento, desde, hasta }] }`: crea o actualiza hasta 500 ofertas en un envío; si una fila es inválida se rechaza todo el lote.
- `DELETE /ofertas/{id}`.
- `POST /ofertas/borrar` con `{ ids: [hasta 500] }`: borra en bloque (para vaciar la lista sin una llamada por fila). Igual en `POST /promociones/borrar` (borra también las imágenes). Si el Worker es anterior, el tablero cae a `DELETE` por id.

Validación en el Worker: listas cerradas de tipo, canal y objetivo; fechas; clics no mayores que impresiones; ids alfanuméricos. Cada fila se guarda de forma independiente (gana el último en escribir); no hay control de versión global como en `/estado`.

