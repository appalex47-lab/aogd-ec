package app.stylemate.core.model.engine

import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Availability
import app.stylemate.core.model.ColorClass
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Fit
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.Lab
import app.stylemate.core.model.Material
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Season
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.Texture

enum class Volume { SLIM, REGULAR, WIDE }

/** Vista normalizada de una prenda o accesorio para el motor. Todo lo derivado se calcula una sola vez. */
data class Piece(
    val id: String,
    val role: Role,
    val accessory: AccessoryCategory? = null,
    val name: String,
    val subcategory: String? = null,
    val tags: Set<String> = emptySet(),
    val rgb: Int? = null,
    val secondaryRgb: List<Int> = emptyList(),
    val pattern: Pattern? = null,
    val material: Material? = null,
    val texture: Texture? = null,
    val fit: Fit? = null,
    /** Efectiva (la del usuario o la inferida del catálogo); `null` solo en accesorios sin dato. */
    val formality: Int? = 2,
    val formalityInferred: Boolean = false,
    val warmth: Int = 0,
    val length: String? = null,
    val catalogVolume: String? = null,
    /** `null` = sin temporada definida (pasa cualquier clima). */
    val seasons: Set<Season>? = null,
    val isFavorite: Boolean = false,
    val lastWornAt: Long? = null,
    val createdAt: Long = 0,
    val available: Boolean = true,
) {
    val lab: Lab? = rgb?.let(ColorLab::rgbToLab)
    val colorClass: ColorClass? = lab?.let { ColorLab.classify(it, isDenimMaterial = material == Material.DENIM) }

    /** Croma relativo aproximado: C* / 80 acotado (Reglas §2.3; aproximación de C*max, a calibrar). */
    val saturation: Double? = lab?.let { (it.chroma / 80.0).coerceIn(0.0, 1.0) }

    fun has(tag: String) = tag in tags
    val isPatterned: Boolean get() = pattern != null && pattern != Pattern.SOLID
    val isNeutral: Boolean get() = colorClass != null && colorClass != ColorClass.CHROMATIC
    val volume: Volume?
        get() = when (fit) {
            Fit.SLIM -> Volume.SLIM
            Fit.REGULAR -> Volume.REGULAR
            Fit.RELAXED, Fit.OVERSIZE -> Volume.WIDE
            null -> when (catalogVolume) { "AJUSTADO" -> Volume.SLIM; "REGULAR" -> Volume.REGULAR; "AMPLIO" -> Volume.WIDE; else -> null }
        }
    val isMain: Boolean get() = role != Role.ACCESSORY
}

object PieceFactory {
    fun fromGarment(g: Garment, catalog: SubcategoryCatalog): Piece {
        val sub = catalog[g.subcategory.value]
        val own = g.formality.value
        val role = when (g.category) {
            GarmentCategory.TOP -> Role.TOP
            GarmentCategory.BOTTOM -> Role.BOTTOM
            GarmentCategory.FULL_BODY -> Role.FULL_BODY
            GarmentCategory.OUTERWEAR -> Role.OUTERWEAR
            GarmentCategory.FOOTWEAR -> Role.FOOTWEAR
        }
        val material = g.material.value
        val baseWarmth = sub?.warmth ?: if (role == Role.OUTERWEAR) 1 else 0
        val warmth = baseWarmth + if (material == Material.WOOL || material == Material.KNIT) 1 else 0
        return Piece(
            id = g.id, role = role, name = g.name?.takeIf { it.isNotBlank() } ?: sub?.nameEs ?: g.category.labelEs,
            subcategory = sub?.code, tags = sub?.tags?.toSet().orEmpty(), rgb = g.primaryColor.value,
            secondaryRgb = g.secondaryColors, pattern = g.pattern.value, material = material, texture = g.texture.value,
            fit = g.fit.value, formality = own ?: sub?.defaultFormality ?: 2, formalityInferred = own == null,
            warmth = warmth, length = sub?.length, catalogVolume = sub?.volume,
            seasons = g.seasons.value?.takeIf { it.isNotEmpty() }, isFavorite = g.isFavorite,
            lastWornAt = g.lastWornAt, createdAt = g.createdAt,
            available = g.availability == Availability.AVAILABLE && g.deletedAt == null,
        )
    }

    fun fromAccessory(a: Accessory): Piece = Piece(
        id = a.id, role = Role.ACCESSORY, accessory = a.category, name = a.displayName, rgb = a.primaryColor,
        formality = a.formality, formalityInferred = false, isFavorite = a.isFavorite, lastWornAt = a.lastWornAt,
        createdAt = a.createdAt, available = a.availability == Availability.AVAILABLE && a.deletedAt == null,
    )
}
