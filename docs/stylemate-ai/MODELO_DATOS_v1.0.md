# STYLEMATE AI — Modelo de datos v1.0

- **Estado:** Línea base para aprobación (Fase 0)
- **Base:** [PRD_v1.0.md](PRD_v1.0.md) §14.4, §16 y [UX_UI_v1.0.md](UX_UI_v1.0.md)
- **Motor:** Room sobre SQLite (local, offline-first) + DataStore para preferencias de aplicación
- **Fecha:** 2026-12-12

Este documento detalla el esquema que el PRD §16 enumera a nivel de entidad. Donde el PRD omitía algo necesario para cumplir sus propias reglas (por ejemplo, que un outfit pueda contener accesorios, o que una prenda eliminada se muestre como "no disponible"), aquí se resuelve y se marca como **Ajuste al PRD** en §13.

---

## 1. Principios de modelado

1. **El armario es la fuente de verdad.** Ningún proceso de IA escribe en tablas de armario sin pasar por validación y, si el dato es incierto, confirmación del usuario (PRD §15.3).
2. **Procedencia explícita.** Todo atributo de prenda guarda su origen (`USER`, `AI`, `UNKNOWN`) y confianza (PRD §6.4).
3. **Identificadores estables.** UUID v4 en texto; nunca se reutilizan; sirven de clave en respaldos.
4. **Fotos fuera de la base.** La base guarda rutas relativas; los archivos viven en almacenamiento privado (PRD §14.4).
5. **Historial resistente a borrados.** Eliminar una prenda no rompe outfits: la referencia queda nula y el outfit conserva un resumen textual (PRD §12.4).
6. **Valores de dominio cerrados.** Categorías, estados, etc. son enumeraciones con código estable (texto) y se validan en el dominio y con `CHECK`.
7. **Sin datos innecesarios.** No se guardan coordenadas, nombres de proveedores de IA ni contenido de respuestas de IA salvo lo que el usuario confirmó (PRD §18).
8. **Migrables.** Todo cambio de esquema incrementa versión con migración probada; el formato de respaldo tiene su propia versión.

## 2. Convenciones técnicas

| Aspecto | Regla |
| --- | --- |
| Claves primarias | `TEXT` UUID v4 en minúsculas (`id`) |
| Fechas y horas | `INTEGER` milisegundos Unix UTC (`*_at`); fechas de uso como `INTEGER` ms del instante elegido |
| Booleanos | `INTEGER` 0/1 con `CHECK (x IN (0,1))` |
| Colores | `INTEGER` sRGB `0xRRGGBB` más campos derivados en **CIELAB** (`L`, `a`, `b` como `REAL`) para comparar de forma consistente (PRD §9.4) |
| Listas pequeñas (estilos, colores secundarios) | Tabla de unión; no JSON en columnas consultables. JSON solo para blobs no consultados (p. ej. preferencias de ajustes) |
| Enumeraciones | `TEXT` con código en MAYÚSCULAS_SNAKE; `CHECK` con valores válidos |
| Borrado | Definido por relación (§5); soft delete **no** se usa salvo en "papelera de prendas" (§6.3) |
| Nulos | Un campo desconocido es `NULL` con `*_source = 'UNKNOWN'`; nunca cadenas vacías ni "N/A" |
| Zona horaria | Se guarda UTC; la presentación usa la del dispositivo |
| Claves foráneas | `PRAGMA foreign_keys = ON` siempre |

## 3. Enumeraciones

```
GarmentCategory   TOP | BOTTOM | FULL_BODY | OUTERWEAR | FOOTWEAR
AccessoryCategory WATCH | BELT | BAG | BACKPACK | GLASSES | JEWELRY | SCARF | CAP | HAT
Subcategory       (texto libre normalizado contra catálogo por categoría; ver §9)
Pattern           SOLID | STRIPES | CHECK | PLAID | DOTS | FLORAL | GRAPHIC | PRINT_OTHER
Material          COTTON | LINEN | WOOL | POLYESTER | VISCOSE | DENIM | LEATHER | SYNTHETIC_LEATHER | KNIT | SILK | NYLON | BLEND | OTHER   (+ NULL = desconocido)
Texture           SMOOTH | RIBBED | KNITTED | ROUGH | TEXTURED | SHINY
Fit               SLIM | REGULAR | RELAXED | OVERSIZE
Formality         1..5   (1 deportivo/informal · 2 casual · 3 smart casual / business casual · 4 formal · 5 etiqueta)
Season            WARM | MILD | COLD   (varios por prenda; ninguno = cualquier temporada)
Availability      AVAILABLE | LAUNDRY | OUT_OF_SEASON | LENT | UNAVAILABLE
Source            USER | AI | UNKNOWN
Mood              CONFIDENT | RELAXED | ELEGANT | ENERGETIC | CREATIVE | BOLD | PROFESSIONAL | ROMANTIC | MINIMALIST
Occasion          WORK | OFFICE | MEETING | INTERVIEW | DATE | CASUAL_OUTING | DINNER | PARTY | WEDDING | FORMAL_EVENT | TRAVEL | SPORT | OUTDOOR | EVERYDAY | CUSTOM
Experimentation   CONSERVATIVE | BALANCED | BOLD
OutfitRole        TOP | BOTTOM | FULL_BODY | OUTERWEAR | FOOTWEAR | ACCESSORY
FeedbackType      LOVE | LIKE | WOULD_CHANGE | DISLIKE | WORN
OutfitCategory    FAVORITES | WORK | CASUAL | FORMAL | EVENTS | TRAVEL | OTHER
ClothingProfile   TRADITIONAL_MASCULINE | TRADITIONAL_FEMININE | MIXED | NO_PREFERENCE | PREFER_NOT_TO_SAY
HairLength        VERY_SHORT | SHORT | MEDIUM | LONG | VERY_LONG
HairTexture       STRAIGHT | WAVY | CURLY | COILY
```

`ClothingProfile` solo reordena sugerencias iniciales; **no** filtra categorías (PRD §5.2). Las etiquetas de interfaz son neutras (UX/UI S-05).

## 4. Esquema (DDL de referencia)

El DDL siguiente es la definición normativa; las entidades Room (§8) deben producir un esquema equivalente y verificarse con tests de esquema exportado.

```sql
PRAGMA foreign_keys = ON;

-- 4.1 Perfil (una sola fila)
CREATE TABLE user_profile (
  id                    TEXT PRIMARY KEY,
  display_name          TEXT,
  age_range             TEXT CHECK (age_range IN ('U18','18_24','25_34','35_44','45_54','55_PLUS') OR age_range IS NULL),
  clothing_profile      TEXT NOT NULL CHECK (clothing_profile IN
                          ('TRADITIONAL_MASCULINE','TRADITIONAL_FEMININE','MIXED','NO_PREFERENCE','PREFER_NOT_TO_SAY')),
  fit_preference        TEXT CHECK (fit_preference IN ('SLIM','REGULAR','RELAXED','OVERSIZE') OR fit_preference IS NULL),
  comfort_level         INTEGER CHECK (comfort_level BETWEEN 1 AND 5 OR comfort_level IS NULL), -- 1 prioriza apariencia · 5 prioriza comodidad
  hair_length           TEXT,
  hair_texture          TEXT,
  hair_style_habitual   TEXT,
  use_proportion_rules  INTEGER NOT NULL DEFAULT 1 CHECK (use_proportion_rules IN (0,1)),  -- PRD §9.6
  created_at            INTEGER NOT NULL,
  updated_at            INTEGER NOT NULL
);

CREATE TABLE profile_style (            -- estilos preferidos (≥1 obligatorio, validado en dominio)
  profile_id  TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
  style_code  TEXT NOT NULL,            -- CASUAL, SMART_CASUAL, … (15 del PRD §5.3)
  weight      INTEGER NOT NULL DEFAULT 3 CHECK (weight BETWEEN 1 AND 5),
  PRIMARY KEY (profile_id, style_code)
);

CREATE TABLE profile_color_pref (       -- favoritos y evitados
  profile_id  TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
  color_rgb   INTEGER NOT NULL,         -- 0xRRGGBB del color nombrado del catálogo
  kind        TEXT NOT NULL CHECK (kind IN ('FAVORITE','AVOID')),
  PRIMARY KEY (profile_id, color_rgb)   -- un color no puede estar en ambas listas
);

CREATE TABLE hair_reference_photo (     -- opcional
  id          TEXT PRIMARY KEY,
  profile_id  TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
  image_path  TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

-- 4.2 Armario
CREATE TABLE garment (
  id               TEXT PRIMARY KEY,
  name             TEXT,
  category         TEXT NOT NULL CHECK (category IN ('TOP','BOTTOM','FULL_BODY','OUTERWEAR','FOOTWEAR')),
  subcategory      TEXT,
  primary_rgb      INTEGER,
  primary_lab_l    REAL, primary_lab_a REAL, primary_lab_b REAL,
  pattern          TEXT,
  material         TEXT,
  composition_json TEXT,                -- {"COTTON":60,"POLYESTER":40}; solo si el usuario lo confirmó
  texture          TEXT,
  fit              TEXT,
  formality        INTEGER CHECK (formality BETWEEN 1 AND 5 OR formality IS NULL),
  availability     TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (availability IN
                     ('AVAILABLE','LAUNDRY','OUT_OF_SEASON','LENT','UNAVAILABLE')),
  is_favorite      INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1)),
  notes            TEXT,
  times_worn       INTEGER NOT NULL DEFAULT 0 CHECK (times_worn >= 0),
  last_worn_at     INTEGER,
  deleted_at       INTEGER,             -- papelera §6.3; NULL = activa
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);

CREATE TABLE accessory (
  id           TEXT PRIMARY KEY,
  name         TEXT,
  category     TEXT NOT NULL CHECK (category IN
                 ('WATCH','BELT','BAG','BACKPACK','GLASSES','JEWELRY','SCARF','CAP','HAT')),
  primary_rgb  INTEGER,
  primary_lab_l REAL, primary_lab_a REAL, primary_lab_b REAL,
  material     TEXT,
  formality    INTEGER CHECK (formality BETWEEN 1 AND 5 OR formality IS NULL),
  availability TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (availability IN
                 ('AVAILABLE','LAUNDRY','OUT_OF_SEASON','LENT','UNAVAILABLE')),
  is_favorite  INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1)),
  notes        TEXT,
  times_worn   INTEGER NOT NULL DEFAULT 0 CHECK (times_worn >= 0),
  last_worn_at INTEGER,
  deleted_at   INTEGER,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);

CREATE TABLE garment_season (
  garment_id TEXT NOT NULL REFERENCES garment(id) ON DELETE CASCADE,
  season     TEXT NOT NULL CHECK (season IN ('WARM','MILD','COLD')),
  PRIMARY KEY (garment_id, season)
);

CREATE TABLE garment_secondary_color (
  garment_id TEXT NOT NULL REFERENCES garment(id) ON DELETE CASCADE,
  rgb        INTEGER NOT NULL,
  lab_l REAL, lab_a REAL, lab_b REAL,
  position   INTEGER NOT NULL,          -- orden por área aproximada
  PRIMARY KEY (garment_id, position)
);

-- Procedencia y confianza por atributo (PRD §6.4)
CREATE TABLE item_attribute (
  id            TEXT PRIMARY KEY,
  item_type     TEXT NOT NULL CHECK (item_type IN ('GARMENT','ACCESSORY')),
  item_id       TEXT NOT NULL,          -- integridad referencial reforzada por triggers (§5.3)
  attribute     TEXT NOT NULL,          -- 'category','subcategory','primary_color','pattern','material','texture','fit','formality','season'
  source        TEXT NOT NULL CHECK (source IN ('USER','AI','UNKNOWN')),
  confidence    REAL CHECK (confidence BETWEEN 0 AND 1 OR confidence IS NULL),  -- solo si source='AI'
  confirmed_at  INTEGER,                -- cuando el usuario aceptó o editó
  UNIQUE (item_type, item_id, attribute)
);

CREATE TABLE item_photo (
  id            TEXT PRIMARY KEY,
  item_type     TEXT NOT NULL CHECK (item_type IN ('GARMENT','ACCESSORY')),
  item_id       TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('ORIGINAL','CATALOG','THUMBNAIL')),
  relative_path TEXT NOT NULL,          -- relativa al directorio privado de fotos
  width         INTEGER, height INTEGER,
  bytes         INTEGER,
  is_primary    INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0,1)),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);

-- 4.3 Outfits
CREATE TABLE outfit (
  id                   TEXT PRIMARY KEY,
  name                 TEXT,
  occasion             TEXT NOT NULL,
  mood                 TEXT,
  desired_image        TEXT,
  formality            INTEGER CHECK (formality BETWEEN 1 AND 5 OR formality IS NULL),
  experimentation      TEXT NOT NULL CHECK (experimentation IN ('CONSERVATIVE','BALANCED','BOLD')),
  category             TEXT NOT NULL DEFAULT 'OTHER',
  compatibility_score  REAL NOT NULL CHECK (compatibility_score BETWEEN 0 AND 1),
  score_breakdown_json TEXT NOT NULL,   -- por criterio; sustenta el detalle expandible
  engine_version       TEXT NOT NULL,   -- versión de reglas/ponderaciones usadas
  explanation          TEXT,
  explanation_origin   TEXT CHECK (explanation_origin IN ('TEMPLATE','AI') OR explanation_origin IS NULL),
  weather_snapshot_id  TEXT REFERENCES weather_snapshot(id) ON DELETE SET NULL,
  is_saved             INTEGER NOT NULL DEFAULT 0 CHECK (is_saved IN (0,1)),
  is_favorite          INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1)),
  last_used_at         INTEGER,
  times_used           INTEGER NOT NULL DEFAULT 0 CHECK (times_used >= 0),
  created_at           INTEGER NOT NULL,
  updated_at           INTEGER NOT NULL
);

CREATE TABLE outfit_item (
  id             TEXT PRIMARY KEY,
  outfit_id      TEXT NOT NULL REFERENCES outfit(id) ON DELETE CASCADE,
  role           TEXT NOT NULL CHECK (role IN ('TOP','BOTTOM','FULL_BODY','OUTERWEAR','FOOTWEAR','ACCESSORY')),
  garment_id     TEXT REFERENCES garment(id)   ON DELETE SET NULL,
  accessory_id   TEXT REFERENCES accessory(id) ON DELETE SET NULL,
  snapshot_label TEXT NOT NULL,         -- "Camisa Oxford azul marino" al momento de crear; base del estado "no disponible"
  display_order  INTEGER NOT NULL,
  CHECK (NOT (garment_id IS NOT NULL AND accessory_id IS NOT NULL)),
  CHECK (role <> 'ACCESSORY' OR garment_id IS NULL),
  CHECK (role =  'ACCESSORY' OR accessory_id IS NULL)
);

CREATE TABLE outfit_note (               -- nota libre opcional del usuario
  outfit_id TEXT PRIMARY KEY REFERENCES outfit(id) ON DELETE CASCADE,
  text      TEXT NOT NULL
);

CREATE TABLE hair_recommendation (
  id                 TEXT PRIMARY KEY,
  outfit_id          TEXT NOT NULL REFERENCES outfit(id) ON DELETE CASCADE,
  hairstyle          TEXT NOT NULL,
  description        TEXT,
  suitability_reason TEXT,
  based_on_profile   INTEGER NOT NULL CHECK (based_on_profile IN (0,1))  -- 0 = sugerencia genérica por falta de datos
);

CREATE TABLE outfit_usage (              -- historial de uso (PRD §11.5)
  id         TEXT PRIMARY KEY,
  outfit_id  TEXT NOT NULL REFERENCES outfit(id) ON DELETE CASCADE,
  used_at    INTEGER NOT NULL
);

-- 4.4 Aprendizaje
CREATE TABLE style_feedback (
  id            TEXT PRIMARY KEY,
  outfit_id     TEXT REFERENCES outfit(id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('LOVE','LIKE','WOULD_CHANGE','DISLIKE','WORN')),
  reason_code   TEXT CHECK (reason_code IN ('COLORS','PIECES','FORMALITY','OTHER') OR reason_code IS NULL),
  created_at    INTEGER NOT NULL
);

CREATE TABLE preference_signal (         -- agregados con decaimiento temporal; nunca reglas permanentes (PRD §11.4)
  id          TEXT PRIMARY KEY,
  dimension   TEXT NOT NULL,            -- 'COLOR','STYLE','FOOTWEAR_TYPE','ACCESSORY_CATEGORY','PAIRING'
  key         TEXT NOT NULL,            -- p. ej. código de color, estilo, par "garmentA|garmentB"
  score       REAL NOT NULL,            -- [-1, 1]
  evidence_n  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  UNIQUE (dimension, key)
);

-- 4.5 Contexto
CREATE TABLE weather_snapshot (
  id           TEXT PRIMARY KEY,
  location_label TEXT,                  -- ciudad elegida; sin coordenadas
  temperature_c REAL, feels_like_c REAL, temp_min_c REAL, temp_max_c REAL,
  precip_probability REAL CHECK (precip_probability BETWEEN 0 AND 1 OR precip_probability IS NULL),
  humidity     REAL, wind_speed_kmh REAL,
  condition_code TEXT,
  fetched_at   INTEGER NOT NULL
);

-- 4.6 Borradores y soporte
CREATE TABLE garment_draft (             -- recuperación ante cierre inesperado (UX/UI §5)
  id          TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  photo_path  TEXT,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE local_metric (               -- instrumentación local, nunca sale del dispositivo (UX/UI §9)
  id TEXT PRIMARY KEY, name TEXT NOT NULL, value REAL NOT NULL, at INTEGER NOT NULL
);

CREATE TABLE schema_meta (
  key TEXT PRIMARY KEY, value TEXT NOT NULL    -- 'schema_version', 'catalog_version', 'rules_version'
);
```

### 4.7 Índices

```sql
CREATE INDEX idx_garment_cat_avail ON garment(category, availability) WHERE deleted_at IS NULL;
CREATE INDEX idx_garment_last_worn ON garment(last_worn_at);
CREATE INDEX idx_garment_fav        ON garment(is_favorite) WHERE deleted_at IS NULL;
CREATE INDEX idx_accessory_cat      ON accessory(category, availability) WHERE deleted_at IS NULL;
CREATE INDEX idx_attr_item          ON item_attribute(item_type, item_id);
CREATE INDEX idx_photo_item         ON item_photo(item_type, item_id, kind);
CREATE UNIQUE INDEX idx_photo_primary ON item_photo(item_type, item_id, kind) WHERE is_primary = 1;
CREATE INDEX idx_outfit_saved       ON outfit(is_saved, is_favorite, created_at DESC);
CREATE INDEX idx_outfit_item_outfit ON outfit_item(outfit_id, display_order);
CREATE INDEX idx_outfit_item_garment ON outfit_item(garment_id);
CREATE INDEX idx_outfit_usage_time  ON outfit_usage(used_at DESC);
CREATE INDEX idx_feedback_outfit    ON style_feedback(outfit_id);
```

## 5. Relaciones y reglas de borrado

### 5.1 Diagrama lógico

```
user_profile 1─* profile_style
             1─* profile_color_pref
             1─* hair_reference_photo

garment   1─* garment_season
          1─* garment_secondary_color
garment/accessory 1─* item_attribute · 1─* item_photo   (polimórficas por item_type)

outfit 1─* outfit_item *─0..1 garment | accessory
       1─* hair_recommendation · 1─* outfit_usage · 1─* style_feedback
       *─0..1 weather_snapshot
```

### 5.2 Política de borrado

| Relación | Acción | Efecto observable |
| --- | --- | --- |
| profile → profile_style / color_pref / hair_reference_photo | CASCADE | Se borran con el perfil |
| garment → garment_season / secondary_color | CASCADE | Se borran con la prenda |
| garment → item_attribute / item_photo | Borrado por trigger y por repositorio | Se borran filas y **archivos** de foto |
| garment → outfit_item.garment_id | SET NULL | El outfit permanece; la pieza muestra `snapshot_label` como "No disponible" (UX/UI S-33) |
| outfit → outfit_item / hair_recommendation / usage / feedback | CASCADE | Se borra todo el outfit y su historial |
| weather_snapshot → outfit | SET NULL | El outfit conserva su explicación |
| Borrado de "historial y feedback" | Borra `style_feedback`, `outfit_usage`, `preference_signal`, reinicia contadores | Prendas y outfits no se tocan |

### 5.3 Integridad de las relaciones polimórficas

`item_attribute` e `item_photo` apuntan a dos tablas (`garment` y `accessory`), lo que SQLite no valida con FK. Se compensa con:

- **Triggers** `AFTER DELETE ON garment` y `AFTER DELETE ON accessory` que eliminan sus filas en `item_attribute` e `item_photo`.
- **Triggers** `BEFORE INSERT` en ambas tablas que abortan si `item_id` no existe en la tabla indicada por `item_type`.
- **Verificador de integridad** (§11) que busca huérfanos.

*Alternativa evaluada:* tablas de atributos y fotos separadas por entidad (`garment_attribute`, `accessory_attribute`, …). Duplica DAOs y consultas; se rechaza para el MVP y se reconsidera si el verificador detecta problemas recurrentes.

## 6. Invariantes de negocio (verificables)

### 6.1 Armario
- I-01: Toda prenda tiene `category`; todo lo demás puede ser `NULL`.
- I-02: Si `item_attribute.source = 'USER'`, `confirmed_at` no es nulo. Si `source = 'AI'`, `confidence` no es nulo. Si `source = 'UNKNOWN'`, el valor de la columna correspondiente es `NULL`.
- I-03: Una edición del usuario sobre un atributo fija `source = 'USER'` y nunca vuelve a `AI` por una reevaluación posterior (la corrección manual manda, PRD §6.6).
- I-04: `composition_json` solo se escribe cuando la procedencia de `material` o `composition` es `USER`; una composición nunca llega de IA (PRD §6.4).
- I-05: Cada prenda tiene como máximo una foto `ORIGINAL` primaria y una `THUMBNAIL` primaria; la `CATALOG` es opcional.
- I-06: `times_worn` y `last_worn_at` se derivan de `outfit_usage` o de registros manuales; se recalculan si se borra historial.

### 6.2 Outfits
- I-07: Un outfit guardado tiene al menos una pieza de vestuario (superior, inferior o completa) y **no** mezcla `FULL_BODY` con `TOP`/`BOTTOM` salvo `OUTERWEAR`.
- I-08: Como máximo un `FOOTWEAR` por outfit y como máximo una pieza por rol excepto `ACCESSORY` y, si se define, accesorios de la misma categoría no repetidos.
- I-09: Un outfit recién generado **solo** referencia piezas con `availability = 'AVAILABLE'` y `deleted_at IS NULL` en el momento de generarse (AC-07). Un outfit guardado puede referenciar piezas que luego cambien de estado; la UI lo avisa.
- I-10: `score_breakdown_json` debe sumar la puntuación total según los pesos de `engine_version`.
- I-11: Si `explanation_origin = 'AI'`, la explicación fue revalidada contra los IDs reales del outfit (sin mencionar prendas inexistentes).

### 6.3 Papelera de prendas
Eliminar una prenda la marca con `deleted_at` y la oculta de toda consulta durante **7 días** (equivale al snackbar "Deshacer", UX/UI F-07, extendido a un periodo de gracia). Al expirar, una tarea de WorkManager hace el borrado definitivo (filas + archivos). Las consultas de motor y UI siempre filtran `deleted_at IS NULL`. "Eliminar datos" (S-57) y "Borrado definitivo" saltan la papelera.

### 6.4 Perfil y preferencias
- I-12: `profile_style` tiene ≥ 1 fila una vez completado el onboarding (validado en dominio).
- I-13: `preference_signal.score` se actualiza con decaimiento temporal y se acota; ninguna señal puede excluir una prenda del armario (PRD §11.4). Las exclusiones duras provienen **solo** de `profile_color_pref.kind = 'AVOID'` y de estados de disponibilidad.

## 7. Datos estáticos del dominio (catálogos versionados)

No son tablas de usuario; se distribuyen con la app como assets versionados (`catalog_version`) y se cargan en memoria:

| Catálogo | Contenido |
| --- | --- |
| `subcategories` | Subcategorías por categoría con nombre en español y código estable |
| `named_colors` | ~60 colores nombrados con sRGB y Lab (para elegir y para convertir a nombre legible) |
| `style_definitions` | Los 15 estilos con rangos de formalidad y atributos típicos |
| `occasion_rules` | Formalidad mínima/máxima y restricciones por ocasión (se detalla en el documento de reglas de estilismo) |
| `weather_rules` | Umbrales de temperatura, lluvia y viento y su efecto en capas, calzado y materiales |
| `compatibility_rules` | Compatibilidad de categorías, roles y colisiones físicas |
| `scoring_weights` | Ponderaciones del PRD §7.7, con `engine_version` |

Los catálogos se versionan por separado del esquema: cambiarlos no requiere migración de datos de usuario, pero una nueva versión puede invalidar sugerencias cacheadas (se regeneran).

## 8. Entidades Room (Kotlin)

Estructura de paquetes: `core-database` contiene entidades, DAOs, convertidores, migraciones y `AppDatabase`. Los modelos de dominio (`domain-*`) **no** dependen de Room; se mapean en la capa de datos.

```kotlin
@Entity(
  tableName = "garment",
  indices = [Index("category", "availability"), Index("last_worn_at"), Index("is_favorite")]
)
data class GarmentEntity(
  @PrimaryKey val id: String,
  val name: String?,
  val category: String,            // GarmentCategory.code
  val subcategory: String?,
  @ColumnInfo(name = "primary_rgb") val primaryRgb: Int?,
  @ColumnInfo(name = "primary_lab_l") val primaryLabL: Double?,
  @ColumnInfo(name = "primary_lab_a") val primaryLabA: Double?,
  @ColumnInfo(name = "primary_lab_b") val primaryLabB: Double?,
  val pattern: String?, val material: String?,
  @ColumnInfo(name = "composition_json") val compositionJson: String?,
  val texture: String?, val fit: String?, val formality: Int?,
  val availability: String,
  @ColumnInfo(name = "is_favorite") val isFavorite: Boolean,
  val notes: String?,
  @ColumnInfo(name = "times_worn") val timesWorn: Int,
  @ColumnInfo(name = "last_worn_at") val lastWornAt: Long?,
  @ColumnInfo(name = "deleted_at") val deletedAt: Long?,
  @ColumnInfo(name = "created_at") val createdAt: Long,
  @ColumnInfo(name = "updated_at") val updatedAt: Long
)

@Entity(
  tableName = "outfit_item",
  foreignKeys = [
    ForeignKey(OutfitEntity::class, ["id"], ["outfit_id"], onDelete = CASCADE),
    ForeignKey(GarmentEntity::class, ["id"], ["garment_id"], onDelete = SET_NULL),
    ForeignKey(AccessoryEntity::class, ["id"], ["accessory_id"], onDelete = SET_NULL)
  ],
  indices = [Index("outfit_id", "display_order"), Index("garment_id"), Index("accessory_id")]
)
data class OutfitItemEntity(/* ver DDL 4.3 */)
```

Reglas de implementación:
- `@Database(version = N, exportSchema = true)`; esquemas JSON versionados en el repositorio.
- Operaciones compuestas (crear prenda + atributos + fotos; guardar outfit + piezas) en `@Transaction`.
- Los DAOs devuelven `Flow` para listas observables y funciones `suspend` para escrituras; ninguna se ejecuta en el hilo principal.
- Triggers y `CHECK` se crean vía `RoomDatabase.Callback`/migraciones SQL porque Room no los genera.
- Convertidores de tipo solo para `enum ↔ String` de dominio; los códigos de texto del esquema son el contrato estable.

## 9. Almacenamiento de fotografías

```
files/photos/
  garments/{garmentId}/original/{photoId}.jpg
  garments/{garmentId}/catalog/{photoId}.webp
  garments/{garmentId}/thumb/{photoId}.webp
  accessories/{accessoryId}/…
  hair_reference/{photoId}.jpg
files/drafts/{draftId}.jpg
```

- Almacenamiento privado de la app (`filesDir`), no accesible por otras apps ni visible en galería. Las fotos tomadas con cámara no se guardan en la galería del sistema.
- `relative_path` es siempre relativo a `files/photos/`, para que respaldos y restauraciones no dependan de rutas absolutas.
- Original: JPEG con lado mayor ≤ 2048 px (calidad ~90); miniatura: WebP lado mayor 384 px; ambos eliminan metadatos EXIF de ubicación al importar.
- Escritura en dos pasos: archivo temporal → `rename` atómico → inserción en base de datos; si falla la base se elimina el archivo. Una tarea de mantenimiento borra archivos sin fila y detecta filas sin archivo.
- Si una foto desaparece (fallo de disco), la prenda sigue existiendo con una imagen de reemplazo y la opción "Volver a fotografiar".

## 10. Preferencias de aplicación (DataStore)

No van en Room porque no se relacionan ni se consultan:

| Clave | Tipo | Valor por defecto |
| --- | --- | --- |
| `theme` | Enum (SYSTEM, LIGHT, DARK) | SYSTEM |
| `language` | String | `es-MX` |
| `onboarding_completed` | Boolean | false |
| `ai_recognition_consent` | Enum (NONE, ONCE, ALWAYS) | NONE |
| `ai_explanations_consent` | Enum (NONE, ALWAYS) | NONE |
| `ai_consent_updated_at` | Long | — |
| `weather_mode` | Enum (DEVICE_LOCATION, MANUAL_CITY, DISABLED) | MANUAL_CITY |
| `weather_city` | String? | null |
| `last_experimentation` | Enum | BALANCED |
| `last_occasion` | String? | null |
| `backup_last_at` | Long? | null |
| `debug_show_score` | Boolean | false |

`ai_recognition_consent = ONCE` no persiste: se resuelve en memoria para la operación en curso. El consentimiento se evalúa **antes** de cada envío (AC-19) y se registra solo el estado y la fecha, nunca el contenido enviado.

## 11. Integridad, consistencia y mantenimiento

Un verificador local (`IntegrityCheck`) corre al abrir la app tras actualización o restauración y bajo demanda desde S-56:

1. Filas `item_attribute`/`item_photo` huérfanas.
2. Archivos de foto sin fila y filas sin archivo.
3. `outfit_item` con rol `ACCESSORY` y `garment_id` no nulo (o viceversa).
4. Atributos con `source = 'AI'` sin `confidence`.
5. Prendas con `deleted_at` anterior a 7 días (se purgan).
6. Outfits guardados sin piezas.

Resultado: repara lo seguro automáticamente (huérfanos, purga) y reporta lo demás en un registro local. Nunca borra datos de usuario sin una de las rutas de borrado definidas.

## 12. Migraciones y respaldo

### 12.1 Migraciones de esquema
- Versión inicial `1`. Cada cambio incrementa la versión; migración manual SQL con test `MigrationTestHelper` desde **todas** las versiones previas hasta la actual.
- Prohibidas las migraciones destructivas (`fallbackToDestructiveMigration`). Si una migración falla, la app conserva la base original, entra en modo solo lectura de armario y ofrece exportar respaldo.
- Antes de migrar se copia la base a un archivo `pre_migration_vN.db` que se elimina tras el primer arranque exitoso.

### 12.2 Formato de respaldo
Archivo `.stylemate` (ZIP):

```
manifest.json     { formatVersion, schemaVersion, catalogVersion, createdAt, appVersion, counts, checksums }
data.json         export lógico de las tablas (no copia binaria de SQLite)
photos/…          estructura de §9
```

- `formatVersion` independiente de `schemaVersion`; la restauración acepta versiones anteriores del formato y rechaza posteriores con mensaje claro (UX/UI S-56).
- Integridad: SHA-256 por archivo en el manifiesto; se valida antes de aplicar y la restauración es transaccional (todo o nada).
- Cifrado opcional con contraseña del usuario (AES-256-GCM, clave derivada con PBKDF2/Argon2 con sal aleatoria); sin contraseña el archivo no se puede recuperar y la app lo advierte.
- La restauración **reemplaza** el contenido actual tras confirmación explícita; no existe fusión en el MVP.
- IDs conservados: los outfits restaurados mantienen sus referencias.

## 13. Ajustes al PRD §16 derivados de este modelo

| # | PRD §16 decía | Modelo v1.0 | Motivo |
| --- | --- | --- | --- |
| 1 | `OutfitItem` con `garmentId` | Añade `accessory_id` y `snapshot_label`, y `ON DELETE SET NULL` | Un outfit incluye accesorios (PRD §7.6) y debe sobrevivir al borrado de prendas (PRD §12.4) |
| 2 | `GarmentAttribute` sin tipo de ítem | `item_attribute` polimórfica (`item_type`) con `confirmed_at` | Accesorios también tienen procedencia de datos |
| 3 | Fotos como `imagePath` en `Garment` | Tabla `item_photo` (original, catálogo, miniatura, varias por prenda) | Varias fotos por prenda y miniaturas (PRD §6 y §19) |
| 4 | `Garment.season` valor único | Tabla `garment_season` | Una prenda puede servir en varias temporadas |
| 5 | `Garment.secondaryColors` | Tabla `garment_secondary_color` con Lab | Comparación consistente de color (PRD §9.4) |
| 6 | `Outfit.usedAt` | `outfit_usage` + `last_used_at`/`times_used` | Historial de usos para evitar repeticiones (PRD §11.5) |
| 7 | `Outfit.compatibilityScore` | Añade `score_breakdown_json`, `engine_version`, `explanation_origin` | Explicabilidad, reproducibilidad y trazabilidad IA/plantilla |
| 8 | Sin papelera | `deleted_at` con 7 días de gracia | Deshacer eliminaciones (UX/UI F-07) |
| 9 | Sin aprendizaje detallado | `preference_signal` con decaimiento | PRD §11.4: preferencias temporales no son reglas permanentes |
| 10 | `AppPreferences` en la base | DataStore | Sin relaciones ni consultas; PRD §14.4 |
| 11 | Sin borradores | `garment_draft` | Recuperación tras cierre inesperado (UX/UI §5) |
| 12 | `UserProfile.clothingPreferences` genérico | `clothing_profile` enumerado, neutral y no restrictivo | PRD §5.2 |

## 14. Trazabilidad con la matriz de aceptación

| AC | Cobertura del modelo |
| --- | --- |
| AC-01 | `user_profile`, `profile_style` (≥1 en dominio), campos opcionales nulos |
| AC-02, AC-03 | `garment`, `item_photo`, `garment_draft` |
| AC-04 | `item_attribute.source/confirmed_at` (I-02, I-03) |
| AC-05 | `material = NULL` con `source = 'UNKNOWN'` |
| AC-06 | Room + transacciones + borradores; migraciones sin destrucción |
| AC-07 | `availability` y `deleted_at` filtrados en la consulta del motor; I-09 |
| AC-08 | Índice `idx_garment_cat_avail` |
| AC-09, AC-10 | `outfit`, `outfit_item`, I-07, I-08 |
| AC-11 | `item_photo` (original/catálogo) |
| AC-12 | Reemplazo de `outfit_item` con revalidación |
| AC-13 | `accessory` + `outfit_item.accessory_id` |
| AC-14 | `hair_recommendation.based_on_profile` |
| AC-15 | `weather_snapshot.fetched_at` |
| AC-16 | `outfit.is_saved/is_favorite` |
| AC-17 | `style_feedback`, `preference_signal` |
| AC-18 | Todo local; ninguna tabla requiere red |
| AC-19 | `ai_*_consent` en DataStore evaluado antes de cada envío |
| AC-20 | Política de borrado §5.2, papelera §6.3, borrado de archivos §9 |

## 15. Plan de pruebas del modelo

1. **Esquema:** el esquema exportado de Room coincide con el DDL normativo (diff automatizado).
2. **Restricciones:** pruebas por cada `CHECK` y por cada FK (inserciones inválidas fallan).
3. **Borrado:** borrar prenda → outfits intactos, `garment_id = NULL`, `snapshot_label` presente, fotos eliminadas.
4. **Papelera:** restaurar dentro de 7 días; purga a los 7 días.
5. **Procedencia:** I-02, I-03, I-04 como pruebas de propiedad sobre el repositorio.
6. **Migraciones:** `MigrationTestHelper` desde todas las versiones.
7. **Respaldo:** exportar → borrar → restaurar → comparar conteos, IDs y checksums; archivo alterado debe rechazarse; versión futura rechazada con mensaje.
8. **Rendimiento:** 1 000 prendas y 2 000 outfits; consulta del motor (disponibles por categoría) y rejilla paginada dentro del presupuesto que se fije en pruebas de dispositivo (PRD §19).
9. **Integridad:** `IntegrityCheck` detecta huérfanos inyectados artificialmente.

## 16. Decisiones tomadas y puntos a validar

**Tomadas (alineadas con el PRD y la delegación del usuario):**
- Accesorios en tabla propia; calzado dentro de `garment` con `FOOTWEAR`.
- Relaciones polimórficas con triggers y verificador (§5.3).
- Preferencias de aplicación en DataStore, datos relacionales en Room.
- Respaldo lógico (JSON + fotos), no copia binaria de la base.
- Papelera de 7 días.

**A validar en el prototipo o en la primera iteración técnica:**
1. Si el rendimiento de las relaciones polimórficas es suficiente o conviene separar tablas (§5.3).
2. Parámetros de decaimiento de `preference_signal`; se calibran con uso real (PRD §7.7).
3. Tamaños y calidad de imágenes frente al espacio disponible en dispositivos de gama baja.
4. Algoritmo de cifrado del respaldo según disponibilidad de librerías estables al iniciar la Fase 1.
