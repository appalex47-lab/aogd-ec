# Worker `demanda-api` (Demanda → Turso)

Intermediario entre `Demanda.html` y Turso. Diseño y decisiones: `docs/turso_demanda_fase0.md`.

- `src/index.js`: el Worker (sin dependencias). Autoriza con el JWT de Supabase y llama a `tablero_es_dispositivo_autorizado()`.
- `schema.sql`: esquema SQLite de Turso (idempotente).
- `desplegar.sh`: despliega por la API de Cloudflare. Uso: `./desplegar.sh <cuenta_id> <archivo_token_lectura> <archivo_token_escritura> [origenes]`.
- Secretos del Worker (nunca en el repo): `TURSO_READ_TOKEN` (solo lectura) y `TURSO_WRITE_TOKEN`.
- `ORIGENES`: lista de orígenes permitidos por CORS separada por comas. Hoy `*` (la protección real es el JWT); conviene fijarla al dominio donde se publica el tablero.

Endpoints (todos piden `Authorization: Bearer <JWT de Supabase>`): `GET /estado`, `PUT /estado`, `POST /lote|limpiar|cobertura|contar|existentes|filas|borrar|resumen/{ga4|negados|busquedas}`, `GET /conteos`, `GET /health` (sin sesión).

## Promociones onsite (`herramientas/Promociones.html`)

Una fila por promoción en Turso (`promociones`); la imagen subida como archivo va aparte (`promociones_imagenes`) para que la lista sea ligera. Esquema en `schema.sql` (idempotente: aplicarlo antes de desplegar el Worker).

- `GET /promociones`: lista (sin los datos de las imágenes subidas como archivo; solo la bandera `tieneArchivo`).
- `PUT /promociones/{id}`: crea o actualiza una promoción. La imagen solo se toca si el cuerpo trae `img` (`''` la quita; URL `https`; o archivo `data:image/jpeg|png|webp;base64,…` de hasta 400 000 caracteres).
- `DELETE /promociones/{id}`.
- `GET /promociones/{id}/imagen`: devuelve `{ img }` con el archivo.

## Ofertas de producto

Una fila por producto en oferta en Turso (`ofertas_producto`: SKU, producto, categoría, % de descuento, fecha de oferta y fecha fin opcional). Las ventas no se guardan: el tablero las lee de Comercial. Esquema en `schema.sql` (idempotente: aplicarlo antes de desplegar el Worker).

- `GET /ofertas`: lista.
- `PUT /ofertas` con `{ ofertas: [{ id, sku, producto, categoria, descuento, desde, hasta }] }`: crea o actualiza hasta 500 ofertas en un envío; si una fila es inválida se rechaza todo el lote.
- `DELETE /ofertas/{id}`.

Validación en el Worker: listas cerradas de tipo, canal y objetivo; fechas; clics no mayores que impresiones; ids alfanuméricos. Cada fila se guarda de forma independiente (gana el último en escribir); no hay control de versión global como en `/estado`.

