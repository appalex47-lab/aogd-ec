-- Esquema de Demanda en Turso (ver docs/turso_demanda_fase0.md, §5). Idempotente.
CREATE TABLE IF NOT EXISTS demanda_ga4_productos (
  fecha TEXT NOT NULL, canal TEXT NOT NULL DEFAULT 'Web', sku TEXT NOT NULL,
  producto TEXT NOT NULL DEFAULT '', vistas INTEGER NOT NULL DEFAULT 0,
  carritos INTEGER NOT NULL DEFAULT 0, checkouts INTEGER NOT NULL DEFAULT 0,
  compras INTEGER NOT NULL DEFAULT 0, ingreso REAL,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, canal, sku)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_ga4_sku_fecha ON demanda_ga4_productos (sku, fecha);

CREATE TABLE IF NOT EXISTS demanda_ga4_campanas (
  fecha TEXT NOT NULL, canal TEXT NOT NULL DEFAULT 'Web', grupo TEXT NOT NULL DEFAULT '', campana TEXT NOT NULL, sku TEXT NOT NULL,
  producto TEXT NOT NULL DEFAULT '', vistas INTEGER NOT NULL DEFAULT 0,
  carritos INTEGER NOT NULL DEFAULT 0, checkouts INTEGER NOT NULL DEFAULT 0,
  compras INTEGER NOT NULL DEFAULT 0, ingreso REAL,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, canal, grupo, campana, sku)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_ga4c_campana_fecha ON demanda_ga4_campanas (campana, fecha);

CREATE TABLE IF NOT EXISTS demanda_negados (
  fecha TEXT NOT NULL, sucursal TEXT NOT NULL DEFAULT '', sku TEXT NOT NULL,
  producto TEXT NOT NULL DEFAULT '', categoria TEXT NOT NULL DEFAULT 'Sin categoría',
  veces INTEGER NOT NULL DEFAULT 0, piezas REAL NOT NULL DEFAULT 0,
  monto REAL, sustancia TEXT,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, sucursal, sku)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_neg_sku_fecha ON demanda_negados (sku, fecha);

-- Id de cliente de los negados (opcional): solo el código irreversible calculado en el navegador, nunca el Id. No se exporta ni entra en respaldos.
CREATE TABLE IF NOT EXISTS demanda_negados_cli (
  fecha TEXT NOT NULL, sucursal TEXT NOT NULL DEFAULT '', sku TEXT NOT NULL, cliente TEXT NOT NULL,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, sucursal, sku, cliente)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_negcli_sku_fecha ON demanda_negados_cli (sku, fecha);

CREATE TABLE IF NOT EXISTS demanda_busquedas (
  fecha TEXT NOT NULL, canal TEXT NOT NULL DEFAULT 'Web', termino TEXT NOT NULL,
  veces INTEGER NOT NULL DEFAULT 0, sin_resultado INTEGER NOT NULL DEFAULT 0,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, canal, termino)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS demanda_estado (
  id TEXT PRIMARY KEY CHECK (id = 'principal'),
  acciones TEXT NOT NULL DEFAULT '[]', config TEXT NOT NULL DEFAULT '{}',
  version INTEGER NOT NULL DEFAULT 1,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS demanda_cache (
  clave TEXT PRIMARY KEY, calculado TEXT NOT NULL, datos TEXT NOT NULL
);

-- Réplica de Comercial (opción A): mismas columnas que en Supabase.
CREATE TABLE IF NOT EXISTS comercial_lineas (
  id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, canal TEXT NOT NULL, pedido_id TEXT NOT NULL,
  cliente_id TEXT NOT NULL DEFAULT '', sku TEXT NOT NULL, producto TEXT NOT NULL DEFAULT '',
  categoria TEXT NOT NULL DEFAULT 'Sin categoría', unidades REAL NOT NULL, venta REAL NOT NULL,
  actualizado_en TEXT
);
CREATE INDEX IF NOT EXISTS ix_lin_fecha ON comercial_lineas (fecha);
CREATE INDEX IF NOT EXISTS ix_lin_sku_fecha ON comercial_lineas (sku, fecha);
CREATE INDEX IF NOT EXISTS ix_lin_cli_fecha ON comercial_lineas (cliente_id, fecha);

CREATE TABLE IF NOT EXISTS comercial_registros (
  fecha TEXT NOT NULL, canal TEXT NOT NULL, sku TEXT NOT NULL, producto TEXT NOT NULL DEFAULT '',
  categoria TEXT NOT NULL DEFAULT 'Sin categoría', unidades REAL NOT NULL DEFAULT 0,
  venta REAL NOT NULL DEFAULT 0, pedidos INTEGER NOT NULL DEFAULT 0, actualizado_en TEXT,
  PRIMARY KEY (fecha, canal, sku)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_reg_sku_fecha ON comercial_registros (sku, fecha);

CREATE TABLE IF NOT EXISTS trafico_fuentes_dia (
  fecha TEXT NOT NULL, canal TEXT NOT NULL, fuente TEXT NOT NULL, sesiones INTEGER NOT NULL DEFAULT 0, pedidos INTEGER NOT NULL DEFAULT 0, actualizado_en TEXT,
  PRIMARY KEY (fecha, canal, fuente)
) WITHOUT ROWID;

-- Control de la sincronización y de la migración (conteos para verificar contra Supabase).
CREATE TABLE IF NOT EXISTS sync_meta (
  tabla TEXT PRIMARY KEY, filas INTEGER NOT NULL DEFAULT 0, fecha_max TEXT, sincronizado TEXT
);

-- Promociones onsite (herramientas/Promociones.html): una fila por promoción; la imagen subida como archivo va en otra tabla.
CREATE TABLE IF NOT EXISTS promociones (
  id TEXT PRIMARY KEY, nombre TEXT NOT NULL, tipo TEXT NOT NULL, espacio TEXT NOT NULL, canal TEXT NOT NULL,
  desde TEXT NOT NULL, hasta TEXT NOT NULL, objetivo TEXT NOT NULL DEFAULT '', oferta TEXT NOT NULL DEFAULT '',
  alcance TEXT NOT NULL DEFAULT '', ga4_nombre TEXT NOT NULL DEFAULT '', responsable TEXT NOT NULL DEFAULT '', lectura TEXT NOT NULL DEFAULT '',
  img_url TEXT, tiene_archivo INTEGER NOT NULL DEFAULT 0,
  ga4_imp REAL, ga4_clics REAL, ga4_ped REAL, ga4_ing REAL, ga4_cap TEXT,
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_promo_desde ON promociones (desde);

CREATE TABLE IF NOT EXISTS promociones_imagenes (
  id TEXT PRIMARY KEY, datos TEXT NOT NULL,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) WITHOUT ROWID;

-- Migración para bases que ya tenían `promociones` sin la columna (SQLite no admite ADD COLUMN IF NOT EXISTS: ejecutar una sola vez):
-- ALTER TABLE promociones ADD COLUMN ga4_nombre TEXT NOT NULL DEFAULT '';

-- Ofertas de producto (tablero Promociones, vista «Ofertas de producto»). Una fila por producto en oferta; las ventas se leen de Comercial.
CREATE TABLE IF NOT EXISTS ofertas_producto (
  id TEXT PRIMARY KEY, sku TEXT NOT NULL, producto TEXT NOT NULL DEFAULT '', categoria TEXT NOT NULL DEFAULT 'Sin categoría',
  descuento REAL NOT NULL, desde TEXT NOT NULL, hasta TEXT NOT NULL DEFAULT '',
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS ix_oferta_sku ON ofertas_producto (sku);
CREATE INDEX IF NOT EXISTS ix_oferta_desde ON ofertas_producto (desde);

-- Plan comercial (tablero Calendario comercial): lo que se piensa promocionar y cuándo. Puede venir del archivo de marketing o capturarse a mano.
CREATE TABLE IF NOT EXISTS plan_comercial (
  id TEXT PRIMARY KEY, nivel TEXT NOT NULL, categoria TEXT NOT NULL DEFAULT '', sku TEXT NOT NULL DEFAULT '', producto TEXT NOT NULL DEFAULT '',
  accion TEXT NOT NULL, mecanica TEXT NOT NULL DEFAULT '', descuento REAL, canal TEXT NOT NULL DEFAULT 'Todos', desde TEXT NOT NULL, hasta TEXT NOT NULL DEFAULT '',
  objetivo TEXT NOT NULL DEFAULT '', responsable TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL DEFAULT 'Planeado', notas TEXT NOT NULL DEFAULT '', origen TEXT NOT NULL DEFAULT 'propio',
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS ix_plan_desde ON plan_comercial (desde);

-- Fotos semanales del Resumen de Promociones: una lectura por semana (lunes) para ver la tendencia. `datos` es un JSON corto con números.
CREATE TABLE IF NOT EXISTS resumen_foto (
  semana TEXT PRIMARY KEY, datos TEXT NOT NULL,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Search Console (export de Looker Studio): una fila por semana (lunes), consulta y página. `pos_imp` = Σ(posición × impresiones) para poder
-- promediar la posición ponderada por impresiones al sumar semanas. Se guarda solo en Turso.
CREATE TABLE IF NOT EXISTS demanda_seo (
  fecha TEXT NOT NULL, consulta TEXT NOT NULL, pagina TEXT NOT NULL DEFAULT '',
  clics INTEGER NOT NULL DEFAULT 0, impresiones INTEGER NOT NULL DEFAULT 0, pos_imp REAL NOT NULL DEFAULT 0,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, consulta, pagina)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ix_seo_consulta_fecha ON demanda_seo (consulta, fecha);
