package app.stylemate.core.data.db

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

/*
 * Esquema de la Fase 1 (Modelo de datos §4). Las restricciones CHECK del DDL normativo no las genera Room:
 * se aplican con triggers (SchemaTriggers.kt). Las tablas de outfits, clima y aprendizaje llegan con la
 * Fase 2 mediante una migración 1→2.
 */

@Entity(tableName = "user_profile")
data class UserProfileEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "display_name") val displayName: String?,
    @ColumnInfo(name = "age_range") val ageRange: String?,
    @ColumnInfo(name = "clothing_profile") val clothingProfile: String,
    @ColumnInfo(name = "fit_preference") val fitPreference: String?,
    @ColumnInfo(name = "comfort_level") val comfortLevel: Int?,
    @ColumnInfo(name = "hair_length") val hairLength: String?,
    @ColumnInfo(name = "hair_texture") val hairTexture: String?,
    @ColumnInfo(name = "hair_style_habitual") val hairStyleHabitual: String?,
    @ColumnInfo(name = "use_proportion_rules", defaultValue = "1") val useProportionRules: Boolean,
    @ColumnInfo(name = "created_at") val createdAt: Long,
    @ColumnInfo(name = "updated_at") val updatedAt: Long,
)

@Entity(
    tableName = "profile_style",
    primaryKeys = ["profile_id", "style_code"],
    foreignKeys = [ForeignKey(UserProfileEntity::class, ["id"], ["profile_id"], onDelete = ForeignKey.CASCADE)],
)
data class ProfileStyleEntity(
    @ColumnInfo(name = "profile_id") val profileId: String,
    @ColumnInfo(name = "style_code") val styleCode: String,
    @ColumnInfo(defaultValue = "3") val weight: Int = 3,
)

@Entity(
    tableName = "profile_color_pref",
    primaryKeys = ["profile_id", "color_rgb"],
    foreignKeys = [ForeignKey(UserProfileEntity::class, ["id"], ["profile_id"], onDelete = ForeignKey.CASCADE)],
)
data class ProfileColorPrefEntity(
    @ColumnInfo(name = "profile_id") val profileId: String,
    @ColumnInfo(name = "color_rgb") val colorRgb: Int,
    /** FAVORITE | AVOID */
    val kind: String,
)

@Entity(
    tableName = "garment",
    indices = [
        Index(value = ["category", "availability"], name = "idx_garment_cat_avail"),
        Index(value = ["last_worn_at"], name = "idx_garment_last_worn"),
        Index(value = ["is_favorite"], name = "idx_garment_fav"),
    ],
)
data class GarmentEntity(
    @PrimaryKey val id: String,
    val name: String?,
    val category: String,
    val subcategory: String?,
    @ColumnInfo(name = "primary_rgb") val primaryRgb: Int?,
    @ColumnInfo(name = "primary_lab_l") val primaryLabL: Double?,
    @ColumnInfo(name = "primary_lab_a") val primaryLabA: Double?,
    @ColumnInfo(name = "primary_lab_b") val primaryLabB: Double?,
    val pattern: String?,
    val material: String?,
    @ColumnInfo(name = "composition_json") val compositionJson: String?,
    val texture: String?,
    val fit: String?,
    val formality: Int?,
    @ColumnInfo(defaultValue = "AVAILABLE") val availability: String,
    @ColumnInfo(name = "is_favorite", defaultValue = "0") val isFavorite: Boolean,
    val notes: String?,
    @ColumnInfo(name = "times_worn", defaultValue = "0") val timesWorn: Int,
    @ColumnInfo(name = "last_worn_at") val lastWornAt: Long?,
    @ColumnInfo(name = "deleted_at") val deletedAt: Long?,
    @ColumnInfo(name = "created_at") val createdAt: Long,
    @ColumnInfo(name = "updated_at") val updatedAt: Long,
)

/** Tabla creada ya en la v1 para que los triggers polimórficos y futuros respaldos no cambien; sin UI en la Fase 1. */
@Entity(tableName = "accessory")
data class AccessoryEntity(
    @PrimaryKey val id: String,
    val name: String?,
    val category: String,
    @ColumnInfo(name = "primary_rgb") val primaryRgb: Int?,
    @ColumnInfo(name = "primary_lab_l") val primaryLabL: Double?,
    @ColumnInfo(name = "primary_lab_a") val primaryLabA: Double?,
    @ColumnInfo(name = "primary_lab_b") val primaryLabB: Double?,
    val material: String?,
    val formality: Int?,
    @ColumnInfo(defaultValue = "AVAILABLE") val availability: String,
    @ColumnInfo(name = "is_favorite", defaultValue = "0") val isFavorite: Boolean,
    val notes: String?,
    @ColumnInfo(name = "times_worn", defaultValue = "0") val timesWorn: Int,
    @ColumnInfo(name = "last_worn_at") val lastWornAt: Long?,
    @ColumnInfo(name = "deleted_at") val deletedAt: Long?,
    @ColumnInfo(name = "created_at") val createdAt: Long,
    @ColumnInfo(name = "updated_at") val updatedAt: Long,
)

@Entity(
    tableName = "garment_season",
    primaryKeys = ["garment_id", "season"],
    foreignKeys = [ForeignKey(GarmentEntity::class, ["id"], ["garment_id"], onDelete = ForeignKey.CASCADE)],
)
data class GarmentSeasonEntity(
    @ColumnInfo(name = "garment_id") val garmentId: String,
    val season: String,
)

@Entity(
    tableName = "garment_secondary_color",
    primaryKeys = ["garment_id", "position"],
    foreignKeys = [ForeignKey(GarmentEntity::class, ["id"], ["garment_id"], onDelete = ForeignKey.CASCADE)],
)
data class GarmentSecondaryColorEntity(
    @ColumnInfo(name = "garment_id") val garmentId: String,
    val rgb: Int,
    @ColumnInfo(name = "lab_l") val labL: Double?,
    @ColumnInfo(name = "lab_a") val labA: Double?,
    @ColumnInfo(name = "lab_b") val labB: Double?,
    val position: Int,
)

/** Procedencia y confianza por atributo. Polimórfica (GARMENT | ACCESSORY): integridad por triggers. */
@Entity(
    tableName = "item_attribute",
    indices = [
        Index(value = ["item_type", "item_id", "attribute"], unique = true, name = "idx_attr_unique"),
        Index(value = ["item_type", "item_id"], name = "idx_attr_item"),
    ],
)
data class ItemAttributeEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "item_type") val itemType: String,
    @ColumnInfo(name = "item_id") val itemId: String,
    val attribute: String,
    val source: String,
    val confidence: Double?,
    @ColumnInfo(name = "confirmed_at") val confirmedAt: Long?,
)

@Entity(
    tableName = "item_photo",
    indices = [Index(value = ["item_type", "item_id", "kind"], name = "idx_photo_item")],
)
data class ItemPhotoEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "item_type") val itemType: String,
    @ColumnInfo(name = "item_id") val itemId: String,
    val kind: String,
    @ColumnInfo(name = "relative_path") val relativePath: String,
    val width: Int?,
    val height: Int?,
    val bytes: Long?,
    @ColumnInfo(name = "is_primary", defaultValue = "0") val isPrimary: Boolean,
    @ColumnInfo(name = "sort_order", defaultValue = "0") val sortOrder: Int,
    @ColumnInfo(name = "created_at") val createdAt: Long,
)

@Entity(tableName = "schema_meta")
data class SchemaMetaEntity(
    @PrimaryKey val key: String,
    val value: String,
)

/** Outfit guardado (Modelo de datos §8, reducido a lo que el motor v1.0.0 produce). */
@Entity(tableName = "outfit", indices = [Index("created_at"), Index("worn_at")])
data class OutfitEntity(
    @PrimaryKey val id: String,
    val occasion: String,
    val mood: String?,
    @ColumnInfo(name = "desired_image") val desiredImage: String?,
    @ColumnInfo(name = "weather_temp") val weatherTemp: Double?,
    @ColumnInfo(name = "rain_prob") val rainProb: Double?,
    val total: Double,
    val quality: String,
    val scheme: String,
    val explanation: String?,
    @ColumnInfo(name = "engine_version") val engineVersion: String,
    @ColumnInfo(name = "is_favorite", defaultValue = "0") val isFavorite: Boolean,
    @ColumnInfo(name = "worn_at") val wornAt: Long?,
    @ColumnInfo(name = "created_at") val createdAt: Long,
)

/**
 * Pieza de un outfit. No lleva clave foránea a la prenda: si se borra, el outfit se conserva y la pieza se
 * muestra como "No disponible" con su etiqueta guardada (Reglas G-18).
 */
@Entity(
    tableName = "outfit_item",
    primaryKeys = ["outfit_id", "display_order"],
    foreignKeys = [ForeignKey(OutfitEntity::class, ["id"], ["outfit_id"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("item_id")],
)
data class OutfitItemEntity(
    @ColumnInfo(name = "outfit_id") val outfitId: String,
    @ColumnInfo(name = "display_order") val displayOrder: Int,
    val role: String,
    /** `GARMENT` o `ACCESSORY`. */
    @ColumnInfo(name = "item_type") val itemType: String,
    @ColumnInfo(name = "item_id") val itemId: String,
    @ColumnInfo(name = "snapshot_label") val snapshotLabel: String,
)

/** Calificación de un outfit guardado (Modelo de datos §4.4). Se conserva la última por outfit. */
@Entity(
    tableName = "style_feedback",
    foreignKeys = [ForeignKey(OutfitEntity::class, ["id"], ["outfit_id"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("outfit_id")],
)
data class StyleFeedbackEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "outfit_id") val outfitId: String,
    @ColumnInfo(name = "feedback_type") val feedbackType: String,
    @ColumnInfo(name = "reason_code") val reasonCode: String?,
    @ColumnInfo(name = "created_at") val createdAt: Long,
)

/**
 * Revisión de un estilista sobre una propuesta generada (panel de calibración, Reglas §17). Sin clave foránea:
 * guarda una copia de lo evaluado para que siga valiendo aunque se borren prendas.
 */
@Entity(tableName = "stylist_review", indices = [Index("created_at")])
data class StylistReviewEntity(
    @PrimaryKey val id: String,
    val reviewer: String,
    val rating: Int,
    @ColumnInfo(name = "engine_total") val engineTotal: Double,
    val quality: String,
    val occasion: String,
    val scheme: String,
    val pieces: String,
    val criteria: String,
    val issues: String,
    val comment: String,
    @ColumnInfo(name = "rules_version") val rulesVersion: String,
    @ColumnInfo(name = "created_at") val createdAt: Long,
)

/**
 * Resultado MEDIDO de la detección cromática (C1) de una prenda o accesorio. Es independiente de los atributos
 * que ve y corrige la persona (`primary_rgb`, `item_attribute`): una nueva detección actualiza esta fila, nunca
 * un atributo confirmado (I-03). Guarda lo que las columnas existentes no pueden: proporciones, secundarios de
 * accesorios, confianza y calidad. `secondary` es `rgb:share;rgb:share`.
 */
@Entity(tableName = "item_color_analysis", primaryKeys = ["item_type", "item_id"])
data class ItemColorAnalysisEntity(
    @ColumnInfo(name = "item_type") val itemType: String,
    @ColumnInfo(name = "item_id") val itemId: String,
    @ColumnInfo(name = "primary_rgb") val primaryRgb: Int,
    @ColumnInfo(name = "primary_share") val primaryShare: Double,
    val secondary: String,
    val confidence: Double,
    val quality: Double,
    val multicolor: Boolean,
    @ColumnInfo(name = "analyzer_version") val analyzerVersion: Int,
    @ColumnInfo(name = "analyzed_at") val analyzedAt: Long,
)

/**
 * C3.3 — Perfil cromático personal **derivado** (una sola fila, id = "self"). Contiene únicamente valores calculados: enums codificados,
 * índices y confianzas numéricos, datos que la persona declaró y la versión del algoritmo. **Nunca** guarda fotografía, miniatura,
 * píxeles ni estadísticas por región. La paleta no se guarda: se regenera de los valores efectivos. Cada atributo
 * (`subtone`…`sub_season`) es `VALOR|PROCEDENCIA|CONFIANZA|DETECTADO` (ver `PersonalColorCodec`).
 */
@Entity(tableName = "personal_color_profile")
data class PersonalColorProfileEntity(
    @PrimaryKey val id: String,
    val subtone: String,
    val depth: String,
    val intensity: String,
    val contrast: String,
    val season: String,
    @ColumnInfo(name = "sub_season") val subSeason: String,
    val declared: String,
    val confidence: Double,
    @ColumnInfo(name = "algorithm_version") val algorithmVersion: String,
    val provisional: Boolean,
    @ColumnInfo(name = "analyzed_at") val analyzedAt: Long,
    @ColumnInfo(name = "palette_scope") val paletteScope: String?,
    @ColumnInfo(name = "eff_warmth") val effWarmth: Double?,
    @ColumnInfo(name = "eff_warmth_conf") val effWarmthConf: Double,
    @ColumnInfo(name = "eff_depth") val effDepth: Double?,
    @ColumnInfo(name = "eff_depth_conf") val effDepthConf: Double,
    @ColumnInfo(name = "eff_intensity") val effIntensity: Double?,
    @ColumnInfo(name = "eff_intensity_conf") val effIntensityConf: Double,
    @ColumnInfo(name = "eff_contrast") val effContrast: Double?,
    @ColumnInfo(name = "eff_contrast_conf") val effContrastConf: Double,
)
