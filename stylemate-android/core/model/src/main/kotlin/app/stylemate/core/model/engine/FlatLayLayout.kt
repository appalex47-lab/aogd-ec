package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory

/** Zona de una pieza en el lienzo flat lay (ancho 1.0, alto [FlatLayLayout.HEIGHT]). La pieza se ajusta dentro sin deformarse. */
data class FlatSlot(val x: Float, val y: Float, val w: Float, val h: Float, val z: Int, val rotation: Float = 0f, val pair: Boolean = false) {
    val right get() = x + w
    val bottom get() = y + h
    /** Caja que ocupa la zona ya girada (la pieza dibujada siempre queda dentro de ella). */
    val rotatedBounds: FloatArray get() {
        val r = Math.toRadians(rotation.toDouble()); val c = Math.abs(Math.cos(r)).toFloat(); val s = Math.abs(Math.sin(r)).toFloat()
        val bw = w * c + h * s; val bh = w * s + h * c
        val cx = x + w / 2; val cy = y + h / 2
        return floatArrayOf(cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2)
    }
}

/**
 * Composición «flat lay»: las prendas vistas desde arriba sobre una superficie, ordenadas por tipo.
 * Pantalón a la izquierda, parte de arriba a la derecha (con capa exterior: la capa arriba y la prenda debajo, sin encimarse),
 * calzado abajo y accesorios en una columna al borde derecho. Es automática y determinista: la misma lista de piezas da siempre la misma composición.
 */
object FlatLayLayout {
    /** Alto del lienzo (el ancho es 1.0): proporción 1 : 1.45, más alta para aprovechar la pantalla. El diseño se pensó en alto 1.25 y se estira por [K]. */
    const val HEIGHT = 1.45f
    private const val K = HEIGHT / 1.25f
    private fun fs(x: Float, y: Float, w: Float, h: Float, z: Int, rotation: Float = 0f, pair: Boolean = false): FlatSlot = FlatSlot(x, y * K, w, h * K, z, rotation, pair)

    class Placed(val piece: Piece, val slot: FlatSlot)

    /** Máximo de accesorios que se dibujan (criterio de asesoría de imagen: más de 6 satura el lienzo y resta). */
    const val MAX_ACCESSORIES = 6
    /** Hasta este número de accesorios van en una fila centrada; con más se usan las casillas fijas. */
    const val CENTERED_MAX = 3

    // Sin capa exterior: pantalón alto a la izquierda; a la derecha la prenda de arriba, el calzado y la bolsa; accesorios chicos bajo el pantalón y bajo el calzado.
    private val bottom = fs(0.04f, 0.06f, 0.38f, 0.86f, z = 1)
    private val top = fs(0.42f, 0.06f, 0.54f, 0.50f, z = 2)
    private val footwear = fs(0.46f, 0.58f, 0.32f, 0.28f, z = 2, pair = true)
    // Con capa exterior ninguna prenda se encima: capa exterior arriba, debajo la prenda de arriba y luego el calzado.
    private val bottomNarrow = fs(0.03f, 0.08f, 0.38f, 0.88f, z = 1)
    private val outer = fs(0.46f, 0.04f, 0.50f, 0.34f, z = 2)
    private val topBelowOuter = fs(0.46f, 0.40f, 0.50f, 0.30f, z = 2)
    private val footwearBelow = fs(0.46f, 0.73f, 0.32f, 0.24f, z = 2, pair = true)
    private val fullBody = bottom

    private enum class Cell { BAG, WATCH, BELT, GLASSES, CAP, SCARF, JEWEL1, JEWEL2 }

    /** Casillas de accesorios (fijas, sin traslape entre sí ni con las prendas). */
    private fun cells(hasOuter: Boolean): Map<Cell, FlatSlot> = if (!hasOuter) mapOf(
        Cell.BAG to fs(0.80f, 0.58f, 0.17f, 0.28f, z = 4),
        Cell.BELT to fs(0.04f, 0.97f, 0.34f, 0.10f, z = 4),
        Cell.WATCH to fs(0.04f, 1.09f, 0.10f, 0.14f, z = 4, rotation = -8f),
        Cell.JEWEL1 to fs(0.16f, 1.09f, 0.11f, 0.12f, z = 4),
        Cell.JEWEL2 to fs(0.29f, 1.09f, 0.10f, 0.12f, z = 4),
        Cell.GLASSES to fs(0.46f, 0.95f, 0.26f, 0.11f, z = 4),
        Cell.CAP to fs(0.46f, 1.08f, 0.22f, 0.14f, z = 4),
        Cell.SCARF to fs(0.70f, 1.08f, 0.20f, 0.15f, z = 4),
    ) else mapOf(
        Cell.BAG to fs(0.80f, 0.72f, 0.17f, 0.26f, z = 4),
        Cell.BELT to fs(0.03f, 1.01f, 0.38f, 0.09f, z = 4),
        Cell.WATCH to fs(0.03f, 1.11f, 0.10f, 0.13f, z = 4, rotation = -8f),
        Cell.JEWEL1 to fs(0.15f, 1.12f, 0.11f, 0.11f, z = 4),
        Cell.JEWEL2 to fs(0.28f, 1.12f, 0.11f, 0.11f, z = 4),
        Cell.GLASSES to fs(0.46f, 1.01f, 0.28f, 0.11f, z = 4),
        Cell.CAP to fs(0.46f, 1.12f, 0.22f, 0.12f, z = 4),
        Cell.SCARF to fs(0.76f, 1.02f, 0.20f, 0.20f, z = 4),
    )

    /** Casillas posibles por categoría, en orden de preferencia. Bolsa y mochila comparten casilla (no van juntas). */
    private fun cellsFor(c: AccessoryCategory?): List<Cell> = when (c) {
        AccessoryCategory.BAG, AccessoryCategory.BACKPACK -> listOf(Cell.BAG)
        AccessoryCategory.WATCH -> listOf(Cell.WATCH)
        AccessoryCategory.BELT -> listOf(Cell.BELT)
        AccessoryCategory.GLASSES -> listOf(Cell.GLASSES)
        AccessoryCategory.CAP, AccessoryCategory.HAT -> listOf(Cell.CAP)
        AccessoryCategory.SCARF -> listOf(Cell.SCARF)
        AccessoryCategory.JEWELRY, null -> listOf(Cell.JEWEL1, Cell.JEWEL2)
    }

    /** Importancia al decidir cuáles accesorios se dibujan si hay más de [MAX_ACCESSORIES]. */
    private fun priority(c: AccessoryCategory?): Int = when (c) {
        AccessoryCategory.BAG, AccessoryCategory.BACKPACK -> 0
        AccessoryCategory.WATCH -> 1
        AccessoryCategory.BELT -> 2
        AccessoryCategory.GLASSES -> 3
        AccessoryCategory.JEWELRY, null -> 4
        AccessoryCategory.CAP, AccessoryCategory.HAT -> 5
        AccessoryCategory.SCARF -> 6
    }

    /** [omitted]: accesorios que no se dibujan (pasan de [MAX_ACCESSORIES] o repiten una casilla, p. ej. bolsa y mochila). */
    class Plan(val placed: List<Placed>, val omitted: List<Piece>)

    fun plan(pieces: List<Piece>, showOuterwear: Boolean = true): Plan {
        val out = ArrayList<Placed>()
        val omitted = ArrayList<Piece>()
        val hasOuter = showOuterwear && pieces.any { it.role == Role.OUTERWEAR }
        for (p in pieces) {
            val slot = when (p.role) {
                Role.TOP -> if (hasOuter) topBelowOuter else top
                Role.OUTERWEAR -> if (hasOuter) outer else null
                Role.FULL_BODY -> if (hasOuter) bottomNarrow else fullBody
                Role.BOTTOM -> if (hasOuter) bottomNarrow else bottom
                Role.FOOTWEAR -> if (hasOuter) footwearBelow else footwear
                Role.ACCESSORY -> continue
            } ?: continue
            out += Placed(p, slot)
        }
        val free = cells(hasOuter); val used = HashSet<Cell>()
        val chosen = ArrayList<Pair<Piece, Cell>>()
        for (p in pieces.filter { it.role == Role.ACCESSORY }.sortedBy { priority(it.accessory) }) {
            val cell = cellsFor(p.accessory).firstOrNull { it !in used }
            if (cell == null || chosen.size >= MAX_ACCESSORIES) { omitted += p; continue }
            used += cell; chosen += p to cell
        }
        if (chosen.size <= CENTERED_MAX) {
            // Pocos accesorios: una sola fila centrada bajo las prendas, para que no quede un lado vacío.
            val contentBottom = if (hasOuter) 0.96f else 0.92f
            val h = 0.20f; val y = contentBottom + (1.25f - contentBottom - h) / 2f
            val weights = chosen.map { (_, c) -> if (c == Cell.BELT) 1.4f else 1f }
            val gap = 0.03f
            val unit = minOf(0.24f, (0.92f - gap * (chosen.size - 1)) / weights.sum().coerceAtLeast(1f))
            var x = (1f - (weights.sum() * unit + gap * (chosen.size - 1))) / 2f
            chosen.forEachIndexed { i, (p, c) ->
                val w = weights[i] * unit
                out += Placed(p, fs(x, y, w, h, z = 4, rotation = if (c == Cell.WATCH) -8f else 0f))
                x += w + gap
            }
        } else chosen.forEach { (p, c) -> out += Placed(p, free.getValue(c)) }
        return Plan(out.sortedBy { it.slot.z }, omitted)
    }
}
