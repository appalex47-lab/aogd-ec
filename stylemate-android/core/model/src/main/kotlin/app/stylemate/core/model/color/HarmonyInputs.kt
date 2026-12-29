package app.stylemate.core.model.color

import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.Source

/**
 * Adaptadores de los modelos existentes al motor de armonía. No leen la base ni la red: reciben la medición ya recuperada.
 *
 * Regla de color (I-03), sin mezclas: **cada artículo se evalúa con UNA sola fuente de color**.
 * 1. Color confirmado por la persona (`Attr` con `Source.USER`): es el color. La medición no aporta nada (ni secundarios
 *    ni proporciones): si difiere mucho, solo se deja un aviso. Los secundarios que la persona declaró a mano se conservan.
 * 2. La persona dijo «no sé» (`Attr.userUnknown`): sin color; no se usa la medición.
 * 3. Sin confirmar: manda la medición de C1 (con sus secundarios y proporciones); si la persona declaró secundarios,
 *    esos reemplazan a los medidos. Sin medición, la sugerencia automática, con su confianza.
 * 4. Sin nada: sin color.
 */
object HarmonyInputs {
    /** Reparto que se supone cuando la persona declara secundarios sin proporciones: 70 % el principal, 30 % entre los demás. */
    const val ASSUMED_PRIMARY_SHARE = 0.7
    /** ΔE desde el cual se avisa de que la medición contradice el color confirmado. */
    private const val MEASUREMENT_DISAGREES_DE = 20.0

    fun role(c: GarmentCategory) = when (c) {
        GarmentCategory.TOP -> HarmonyRole.TOP; GarmentCategory.BOTTOM -> HarmonyRole.BOTTOM; GarmentCategory.FULL_BODY -> HarmonyRole.FULL_BODY
        GarmentCategory.OUTERWEAR -> HarmonyRole.OUTERWEAR; GarmentCategory.FOOTWEAR -> HarmonyRole.FOOTWEAR
    }

    fun role(c: AccessoryCategory) = when (c) {
        AccessoryCategory.WATCH -> HarmonyRole.WATCH; AccessoryCategory.BELT -> HarmonyRole.BELT
        AccessoryCategory.BAG, AccessoryCategory.BACKPACK -> HarmonyRole.BAG; AccessoryCategory.GLASSES -> HarmonyRole.GLASSES
        AccessoryCategory.JEWELRY -> HarmonyRole.JEWELRY; AccessoryCategory.SCARF -> HarmonyRole.SCARF
        AccessoryCategory.CAP, AccessoryCategory.HAT -> HarmonyRole.HEADWEAR
    }

    fun of(g: Garment, detection: ColorDetection? = null): HarmonyItem {
        val attr = g.primaryColor; val r = role(g.category); val label = g.name
        val declared = g.secondaryColors.distinct()
        return when {
            attr.source == Source.USER && attr.value != null -> {
                val notes = mutableListOf<String>()
                disagreement(attr.value!!, detection)?.let { notes += it }
                HarmonyItem(g.id, r, withDeclared(attr.value!!, ColorOrigin.USER_CONFIRMED, 1f, declared, notes), label, notes)
            }
            attr.lockedByUser && attr.value == null ->
                HarmonyItem(g.id, r, emptyList(), label, listOf("la persona indicó que no sabe el color; no se usa la medición automática"))
            detection != null -> {
                val m = HarmonyItem.fromDetection(g.id, r, detection, label)
                if (declared.isEmpty()) m
                else HarmonyItem(g.id, r, withDeclared(detection.primary.rgb, ColorOrigin.MEASURED, detection.confidence, declared, null), label,
                    listOf("el color principal es el medido; los secundarios son los que la persona declaró (se ignoran los medidos)"))
            }
            attr.value != null -> HarmonyItem(g.id, r, withDeclared(attr.value!!, ColorOrigin.AI_SUGGESTED, attr.confidence ?: 0.5f, declared, null), label)
            declared.isNotEmpty() -> HarmonyItem(g.id, r, withDeclared(declared.first(), ColorOrigin.USER_DECLARED, 1f, declared.drop(1), null), label)
            else -> HarmonyItem(g.id, r, emptyList(), label)
        }
    }

    fun of(a: Accessory, detection: ColorDetection? = null): HarmonyItem {
        val r = role(a.category); val label = a.name
        return when {
            a.primaryColor != null && a.colorSource == Source.USER -> {
                val notes = listOfNotNull(disagreement(a.primaryColor!!, detection))
                HarmonyItem(a.id, r, listOf(WeightedColor(a.primaryColor!!, 1.0, 1f, ColorOrigin.USER_CONFIRMED)), label, notes)
            }
            detection != null -> HarmonyItem.fromDetection(a.id, r, detection, label)
            a.primaryColor != null -> HarmonyItem.fromRgb(
                a.id, r, a.primaryColor, a.colorConfidence ?: 0.5f, label,
                if (a.colorSource == Source.AI) ColorOrigin.AI_SUGGESTED else ColorOrigin.UNKNOWN,
            )
            else -> HarmonyItem(a.id, r, emptyList(), label)
        }
    }

    private fun withDeclared(primary: Int, origin: ColorOrigin, conf: Float, declared: List<Int>, notes: MutableList<String>?): List<WeightedColor> {
        val extra = declared.filter { (it and 0xFFFFFF) != (primary and 0xFFFFFF) }
        if (extra.isEmpty()) return listOf(WeightedColor(primary, 1.0, conf, origin))
        notes?.add("la persona declaró ${extra.size} color(es) secundario(s) sin proporciones; se supone ${Math.round(ASSUMED_PRIMARY_SHARE * 100)} % / ${Math.round((1 - ASSUMED_PRIMARY_SHARE) * 100)} %")
        val each = (1.0 - ASSUMED_PRIMARY_SHARE) / extra.size
        return listOf(WeightedColor(primary, ASSUMED_PRIMARY_SHARE, conf, origin, true)) +
            extra.map { WeightedColor(it, each, 1f, ColorOrigin.USER_DECLARED, true) }
    }

    /** Aviso (no cambia el color) cuando la medición automática contradice el color confirmado. */
    private fun disagreement(confirmed: Int, d: ColorDetection?): String? {
        if (d == null) return null
        val de = ColorLab.deltaE76(ColorLab.rgbToLab(confirmed), ColorLab.rgbToLab(d.primary.rgb))
        return if (de >= MEASUREMENT_DISAGREES_DE) "la medición automática (${NamedColors.nearestName(d.primary.rgb).lowercase()}) difiere del color confirmado; se usó el confirmado" else null
    }
}
