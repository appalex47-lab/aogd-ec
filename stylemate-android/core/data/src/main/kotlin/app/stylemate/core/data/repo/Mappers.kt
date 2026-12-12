package app.stylemate.core.data.repo

import app.stylemate.core.data.db.GarmentEntity
import app.stylemate.core.data.db.ItemAttributeEntity
import app.stylemate.core.data.db.ItemPhotoEntity
import app.stylemate.core.model.Attr
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Material
import app.stylemate.core.model.PhotoKind
import app.stylemate.core.model.ItemPhoto
import app.stylemate.core.model.Source

internal const val GARMENT = "GARMENT"

internal inline fun <reified E : Enum<E>> String?.toEnumOrNull(): E? =
    this?.let { name -> enumValues<E>().firstOrNull { it.name == name } }

/** Reconstruye un atributo con procedencia a partir de la columna y su fila de `item_attribute`. */
internal fun <T : Any> attrOf(value: T?, row: ItemAttributeEntity?, fallbackConfirmedAt: Long): Attr<T> = when {
    value != null && row?.source == Source.AI.name -> Attr.ai(value, (row.confidence ?: 0.0).toFloat().coerceIn(0f, 1f))
    value != null -> Attr.user(value, row?.confirmedAt ?: fallbackConfirmedAt)
    row?.confirmedAt != null -> Attr.userUnknown(row.confirmedAt)
    else -> Attr.unknown()
}

internal fun <T : Any> Attr<T>.toRow(itemId: String, name: String): ItemAttributeEntity = ItemAttributeEntity(
    id = "$itemId:$name",
    itemType = GARMENT,
    itemId = itemId,
    attribute = name,
    source = source.name,
    confidence = confidence?.toDouble(),
    confirmedAt = confirmedAt,
)

internal fun ItemPhotoEntity.toDomain() = ItemPhoto(
    id = id,
    kind = PhotoKind.valueOf(kind),
    relativePath = relativePath,
    width = width,
    height = height,
    isPrimary = isPrimary,
)

/** Composición como JSON mínimo `{"COTTON":60,"POLYESTER":40}` (claves de enum, enteros). */
internal fun Map<Material, Int>.toJson(): String =
    entries.joinToString(prefix = "{", postfix = "}", separator = ",") { "\"${it.key.name}\":${it.value}" }

internal fun String.toComposition(): Map<Material, Int>? {
    val body = trim().removePrefix("{").removeSuffix("}").trim()
    if (body.isEmpty()) return null
    return body.split(',').associate { pair ->
        val (k, v) = pair.split(':').map { it.trim().trim('"') }
        Material.valueOf(k) to v.toInt()
    }.takeIf { it.isNotEmpty() }
}

internal data class LabTriple(val l: Double?, val a: Double?, val b: Double?)

internal fun labOf(rgb: Int?): LabTriple =
    if (rgb == null) LabTriple(null, null, null) else ColorLab.rgbToLab(rgb).let { LabTriple(it.l, it.a, it.b) }

internal fun GarmentEntity.isMissingColor(): Boolean = primaryRgb == null
