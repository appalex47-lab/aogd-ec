package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory

/** Dónde va una pieza sobre el maniquí. Coordenadas relativas a un lienzo de ancho 1.0 y alto [MannequinLayout.HEIGHT]. */
data class Slot(val x: Float, val y: Float, val w: Float, val h: Float, val z: Int, val alignTop: Boolean = true) {
    val right get() = x + w
    val bottom get() = y + h
}

/**
 * Maniquí 2D en capas: cada rol de pieza tiene una zona fija sobre una figura de ~7.5 cabezas de alto. Es un collage
 * ordenado con los recortes de la persona, no una simulación de tela: no deforma ni ajusta la prenda al cuerpo.
 * Orden de capas: pantalón, calzado, parte de arriba o vestido, capa exterior, accesorios.
 */
object MannequinLayout {
    const val HEIGHT = 2.2f

    private val top = Slot(0.20f, 0.46f, 0.60f, 0.66f, z = 3)
    private val bottom = Slot(0.29f, 1.02f, 0.42f, 0.98f, z = 1)
    private val fullBody = Slot(0.20f, 0.46f, 0.60f, 1.45f, z = 3)
    private val outer = Slot(0.15f, 0.44f, 0.70f, 0.88f, z = 4)
    private val footwear = Slot(0.295f, 1.91f, 0.41f, 0.22f, z = 2, alignTop = false)

    /** Zona de la pieza, o `null` si no tiene un lugar claro en la figura (va en la tira de accesorios). */
    fun slot(role: Role, accessory: AccessoryCategory? = null): Slot? = when (role) {
        Role.TOP -> top
        Role.BOTTOM -> bottom
        Role.FULL_BODY -> fullBody
        Role.OUTERWEAR -> outer
        Role.FOOTWEAR -> footwear
        Role.ACCESSORY -> when (accessory) {
            AccessoryCategory.HAT, AccessoryCategory.CAP -> Slot(0.36f, 0.00f, 0.28f, 0.18f, z = 6, alignTop = false)
            AccessoryCategory.GLASSES -> Slot(0.41f, 0.17f, 0.18f, 0.08f, z = 6)
            AccessoryCategory.SCARF -> Slot(0.36f, 0.38f, 0.28f, 0.22f, z = 6)
            AccessoryCategory.BELT -> Slot(0.30f, 1.00f, 0.40f, 0.10f, z = 5)
            AccessoryCategory.WATCH -> Slot(0.15f, 1.14f, 0.10f, 0.12f, z = 5)
            AccessoryCategory.BAG -> Slot(0.70f, 1.05f, 0.22f, 0.40f, z = 5)
            AccessoryCategory.BACKPACK -> Slot(0.68f, 0.52f, 0.24f, 0.56f, z = 5)
            AccessoryCategory.JEWELRY, null -> null
        }
    }

    class Placed(val piece: Piece, val slot: Slot)

    class Plan(val placed: List<Placed>, val strip: List<Piece>)

    /**
     * Reparte las piezas. [hasCutout] dice qué piezas tienen recorte con fondo transparente: solo esas se dibujan sobre la
     * figura; las demás (y las que no tienen zona) van a la tira de abajo para que no se vean con su fondo encima del cuerpo.
     * Si hay vestido/enterizo, la parte de arriba y la de abajo no se dibujan. [showOuterwear] permite ver lo que hay debajo.
     */
    fun plan(pieces: List<Piece>, hasCutout: (Piece) -> Boolean, showOuterwear: Boolean = true, allowPhotos: Boolean = false): Plan {
        val hasFull = pieces.any { it.role == Role.FULL_BODY }
        val placed = mutableListOf<Placed>()
        val strip = mutableListOf<Piece>()
        for (p in pieces) {
            val s = slot(p.role, p.accessory)
            val drawable = s != null && (hasCutout(p) || (allowPhotos && p.role != Role.ACCESSORY))
            when {
                p.role == Role.OUTERWEAR && !showOuterwear -> Unit
                hasFull && (p.role == Role.TOP || p.role == Role.BOTTOM) && drawable -> Unit
                drawable -> placed += Placed(p, s!!)
                else -> strip += p
            }
        }
        // Una sola pieza por zona: si hay dos del mismo rol, la segunda va a la tira.
        val seen = mutableSetOf<Slot>()
        val unique = placed.filter { seen.add(it.slot) || run { strip += it.piece; false } }
        return Plan(unique.sortedBy { it.slot.z }, strip)
    }
}
