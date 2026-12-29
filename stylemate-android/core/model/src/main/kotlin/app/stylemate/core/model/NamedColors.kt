package app.stylemate.core.model

data class NamedColor(val name: String, val rgb: Int)

/** Paleta nombrada que el usuario elige al registrar una prenda (Modelo de datos §7, versión inicial reducida). */
object NamedColors {
    val all: List<NamedColor> = listOf(
        NamedColor("Negro", 0x111111), NamedColor("Blanco", 0xFFFFFF), NamedColor("Gris claro", 0xCFCFCF),
        NamedColor("Gris", 0x8A8A8A), NamedColor("Gris oscuro", 0x4A4A4A),
        NamedColor("Crema", 0xF1E8D0), NamedColor("Beige", 0xD9C7A8), NamedColor("Arena", 0xD9CBB8),
        NamedColor("Camel", 0xB98A53), NamedColor("Caqui", 0xA89B6B), NamedColor("Café", 0x6B4A2F),
        NamedColor("Café oscuro", 0x3B2A1E),
        NamedColor("Azul marino", 0x1F2A44), NamedColor("Azul", 0x2F5DA8), NamedColor("Azul claro", 0x8DB6E3),
        NamedColor("Mezclilla", 0x4F6D8F), NamedColor("Turquesa", 0x2AA7A0),
        NamedColor("Verde", 0x3E8E4E), NamedColor("Verde oliva", 0x6B6B2F), NamedColor("Verde oscuro", 0x1F4D36),
        NamedColor("Menta", 0xA8D8C0),
        NamedColor("Amarillo", 0xE8C547), NamedColor("Mostaza", 0xC99A1E), NamedColor("Naranja", 0xE07B2E),
        NamedColor("Terracota", 0xB8553A), NamedColor("Rojo", 0xC62828), NamedColor("Vino", 0x6D1F2F),
        NamedColor("Rosa", 0xE8A0B5), NamedColor("Rosa fuerte", 0xD81B7A),
        NamedColor("Morado", 0x6A3FA0), NamedColor("Lila", 0xB9A2D9),
        NamedColor("Dorado", 0xC9A227), NamedColor("Plateado", 0xC0C0C0),
    )

    fun nameOf(rgb: Int): String? = all.firstOrNull { it.rgb == (rgb and 0xFFFFFF) }?.name

    /** Nombre del color nombrado más cercano (para colores que no vienen de la paleta). */
    fun nearestName(rgb: Int): String {
        val target = ColorLab.rgbToLab(rgb)
        return all.minBy { ColorLab.deltaE76(target, ColorLab.rgbToLab(it.rgb)) }.name
    }
}
