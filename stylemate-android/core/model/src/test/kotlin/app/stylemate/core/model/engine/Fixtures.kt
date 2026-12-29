package app.stylemate.core.model.engine

import app.stylemate.core.model.Attr
import app.stylemate.core.model.Availability
import app.stylemate.core.model.Fit
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.Material
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Season
import app.stylemate.core.model.StyleCode
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.Texture

internal val catalog = SubcategoryCatalog.fromResources()

object C {
    const val BLACK = 0x111111; const val WHITE = 0xFFFFFF; const val NAVY = 0x1F2A44; const val GRAY = 0x8A8A8A
    const val BEIGE = 0xD9C7A8; const val RED = 0xC62828; const val BLUE = 0x2F5DA8; const val ORANGE = 0xE07B2E
    const val BROWN = 0x6B4A2F; const val DENIM = 0x4F6D8F; const val GREEN = 0x3E8E4E; const val PINK = 0xD81B7A
}

/** Atajo para armar prendas de prueba; solo lo indicado queda como dato del usuario. */
internal fun piece(
    id: String, category: GarmentCategory, sub: String, rgb: Int?, formality: Int? = null,
    material: Material? = null, pattern: Pattern? = null, texture: Texture? = null, fit: Fit? = null,
    favorite: Boolean = false, seasons: Set<Season>? = null, availability: Availability = Availability.AVAILABLE,
): Piece {
    val g = Garment(
        id = id, category = category,
        subcategory = Attr.user(sub, 0), primaryColor = rgb?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        pattern = pattern?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        material = material?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        texture = texture?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        fit = fit?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        formality = formality?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        seasons = seasons?.let { Attr.user(it, 0) } ?: Attr.unknown(),
        availability = availability, isFavorite = favorite, createdAt = 0, updatedAt = 0,
    )
    return PieceFactory.fromGarment(g, catalog)
}

internal fun top(id: String, sub: String, rgb: Int?, vararg o: Pair<String, Any?>) = piece(id, GarmentCategory.TOP, sub, rgb)
internal fun bottom(id: String, sub: String, rgb: Int?) = piece(id, GarmentCategory.BOTTOM, sub, rgb)
internal fun shoes(id: String, sub: String, rgb: Int?) = piece(id, GarmentCategory.FOOTWEAR, sub, rgb)
internal fun outer(id: String, sub: String, rgb: Int?) = piece(id, GarmentCategory.OUTERWEAR, sub, rgb)

internal val engine = OutfitEngine()
internal fun generate(wardrobe: List<Piece>, req: StyleRequest, profile: StyleProfile = StyleProfile(), usage: List<UsageEntry> = emptyList()) =
    engine.generate(wardrobe, profile, req, usage)

internal val styles = { s: StyleCode -> StyleProfile(styles = setOf(s)) }
