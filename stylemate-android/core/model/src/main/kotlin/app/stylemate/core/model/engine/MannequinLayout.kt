package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Fit as GarmentFit

/** Dónde va una pieza sobre el maniquí. Coordenadas relativas a un lienzo de ancho 1.0 y alto [MannequinLayout.HEIGHT]. */
data class Slot(val x: Float, val y: Float, val w: Float, val h: Float, val z: Int, val alignTop: Boolean = true) {
    val right get() = x + w
    val bottom get() = y + h
}

/**
 * Maniquí 2D en capas: cada rol de pieza tiene una zona fija sobre una figura de ~7.5 cabezas de alto. Es un collage
 * ordenado con los recortes de la persona, no una simulación de tela: no deforma ni ajusta la prenda al cuerpo.
 * Orden de capas (de atrás hacia adelante): calzado, pantalón (su dobladillo cubre la caña del zapato), parte de arriba o vestido, capa exterior, accesorios.
 */
object MannequinLayout {
    const val HEIGHT = 2.2f

    private val top = Slot(0.20f, 0.46f, 0.60f, 0.66f, z = 3)
    private val bottom = Slot(0.29f, 1.02f, 0.42f, 0.98f, z = 1)
    private val fullBody = Slot(0.20f, 0.46f, 0.60f, 1.45f, z = 3)
    private val outer = Slot(0.15f, 0.44f, 0.70f, 0.88f, z = 4)
    private val footwear = Slot(0.18f, 1.91f, 0.64f, 0.22f, z = 0, alignTop = false)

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

    /** Dibujo ya colocado: [procedural] = se dibuja por código (cinturón, reloj, lentes, o accesorio sin recorte) en vez de usar su foto. */
    class Placed(val piece: Piece, val slot: Slot, val procedural: Boolean = false)

    class Plan(val placed: List<Placed>, val strip: List<Piece>)

    /** Cuánto se ensancha la prenda según su corte (ajuste): una oversize no ocupa lo mismo que una slim. */
    fun widthFactor(p: Piece): Float = when (p.role) {
        Role.TOP, Role.OUTERWEAR, Role.FULL_BODY -> when (p.fit) {
            GarmentFit.SLIM -> 0.94f; GarmentFit.RELAXED -> 1.06f; GarmentFit.OVERSIZE -> 1.18f; else -> 1f
        }
        Role.BOTTOM -> when (p.fit) {
            GarmentFit.SLIM -> 0.90f; GarmentFit.RELAXED -> 1.12f; GarmentFit.OVERSIZE -> 1.22f; else -> 1f
        }
        else -> 1f
    }

    /** Ensancha o angosta la zona alrededor del eje del cuerpo (x = 0.5), sin pasar de los bordes del lienzo. */
    fun widen(s: Slot, k: Float): Slot {
        if (k == 1f) return s
        val w = (s.w * k).coerceAtMost(0.96f)
        return s.copy(x = 0.5f - w / 2 + (s.x + s.w / 2 - 0.5f), w = w)
    }

    /** Dónde queda el borde (dobladillo) de cada tipo de prenda sobre el cuerpo; así un jean llega al tobillo y una bermuda a la rodilla. */
    private const val WAIST_Y = 0.94f
    private const val NECK_Y = 0.46f
    private const val ANKLE_Y = 2.04f

    private val tuckable = setOf(
        "DRESS_SHIRT", "OXFORD_SHIRT", "CASUAL_SHIRT", "LINEN_SHIRT", "DENIM_SHIRT", "POLO", "HENLEY", "TSHIRT", "GRAPHIC_TSHIRT",
        "SPORT_TSHIRT", "BLOUSE", "DRESSY_BLOUSE",
    )

    private fun topHem(sub: String?, tucked: Boolean): Float = when {
        tucked -> WAIST_Y + 0.02f
        sub == "TOP_CROP" -> 0.98f
        sub in setOf("DRESS_SHIRT", "OXFORD_SHIRT", "CASUAL_SHIRT", "LINEN_SHIRT", "DENIM_SHIRT", "BLOUSE", "DRESSY_BLOUSE", "BODYSUIT") -> 1.16f
        sub?.startsWith("SWEATER") == true || sub == "HOODIE" || sub == "SWEATSHIRT" || sub == "CARDIGAN" -> 1.14f
        else -> 1.10f
    }

    private fun bottomHem(p: Piece): Float = when {
        p.has("skirt") -> when (p.subcategory) { "SKIRT_MINI" -> 1.45f; "SKIRT_PENCIL" -> 1.68f; "SKIRT_LONG" -> 2.0f; else -> 1.82f }
        p.has("shorts") -> when (p.subcategory) { "BERMUDA" -> 1.68f; "SPORT_SHORTS" -> 1.42f; else -> 1.50f }
        else -> ANKLE_Y
    }

    private fun outerHem(sub: String?): Float = when (sub) {
        "WOOL_COAT", "TRENCH", "RAINCOAT", "PARKA", "LONG_CARDIGAN" -> 1.66f
        "LIGHT_KIMONO" -> 1.55f
        "PUFFER" -> 1.28f
        else -> 1.20f
    }

    private fun fullBodyHem(sub: String?): Float = when (sub) {
        "DRESS_COCKTAIL" -> 1.78f
        "DRESS_CASUAL", "DRESS_DAY", "DRESS_SHIRT_STYLE", "DRESS_SET" -> 1.84f
        else -> ANKLE_Y
    }

    /** Zona de una pieza concreta: el largo depende del tipo de prenda (jean, bermuda, falda, playera, abrigo…). */
    fun slotFor(p: Piece, tuckTop: Boolean = false): Slot? = when (p.role) {
        Role.TOP -> top.copy(h = topHem(p.subcategory, tuckTop && p.subcategory in tuckable) - NECK_Y, alignTop = true)
        Role.BOTTOM -> {
            val w = if (p.has("skirt")) (if (p.subcategory == "SKIRT_MINI") 0.46f else 0.52f) else 0.44f
            Slot(0.5f - w / 2, WAIST_Y, w, bottomHem(p) - WAIST_Y, z = 1)
        }
        Role.FULL_BODY -> fullBody.copy(h = fullBodyHem(p.subcategory) - NECK_Y)
        Role.OUTERWEAR -> outer.copy(h = outerHem(p.subcategory) - outer.y)
        else -> slot(p.role, p.accessory)
    }

    /** Tamaño y lugar donde se dibuja la imagen dentro de su zona: llena la zona estirando como máximo [maxStretch] (para que la prenda "quede" al cuerpo sin deformarse de más). */
    class Fit(val x: Float, val y: Float, val w: Float, val h: Float)

    fun fit(slot: Slot, aspect: Float, maxStretch: Float = 1.3f, maxStretchY: Float = maxStretch): Fit {
        val a = aspect.coerceIn(0.05f, 20f)
        var w: Float; var h: Float
        if (a >= slot.w / slot.h) { w = slot.w; h = w / a } else { h = slot.h; w = h * a }
        if (w < slot.w) w = minOf(slot.w, w * maxStretch) else if (h < slot.h) h = minOf(slot.h, h * maxStretchY)
        val x = slot.x + (slot.w - w) / 2
        val y = if (slot.alignTop) slot.y else slot.bottom - h
        return Fit(x, y, w, h)
    }

    private val bodyBound = setOf(Role.TOP, Role.BOTTOM, Role.OUTERWEAR, Role.FULL_BODY)
    private val alwaysDrawn = setOf(AccessoryCategory.BELT, AccessoryCategory.WATCH, AccessoryCategory.GLASSES)

    /**
     * Reparte las piezas: las que tienen recorte (o son accesorios, que se dibujan por código si no tienen foto) van sobre la
     * figura; las demás (y las que no tienen zona) van a la tira de abajo para que no se vean con su fondo encima del cuerpo.
     * Si hay vestido/enterizo, la parte de arriba y la de abajo no se dibujan. [showOuterwear] permite ver lo que hay debajo.
     * Con cinturón, la camisa/playera se ve fajada para que el cinturón se vea.
     */
    fun plan(pieces: List<Piece>, hasCutout: (Piece) -> Boolean, showOuterwear: Boolean = true, allowPhotos: Boolean = false, build: Float = 1f): Plan {
        val hasFull = pieces.any { it.role == Role.FULL_BODY }
        val hasBelt = pieces.any { it.role == Role.ACCESSORY && it.accessory == AccessoryCategory.BELT }
        val placed = mutableListOf<Placed>()
        val strip = mutableListOf<Piece>()
        val outerOn = showOuterwear && pieces.any { it.role == Role.OUTERWEAR }
        for (p in pieces) {
            // Con capa exterior, lo que va debajo se angosta y baja un poco para que sus hombros no asomen por encima de la chamarra.
            val s = slotFor(p, tuckTop = hasBelt)?.let { if (outerOn && p.role == Role.TOP) it.copy(x = 0.26f, w = 0.48f, y = it.y + 0.03f, h = it.h - 0.03f) else it }
                // Corte de la prenda y complexión de la figura: solo cambian el ancho de la zona, nunca la foto ni el color.
                ?.let { widen(it, widthFactor(p) * (if (p.role in bodyBound) build else 1f)) }
            val isAcc = p.role == Role.ACCESSORY
            val procedural = isAcc && s != null && (p.accessory in alwaysDrawn || !hasCutout(p))
            val drawable = s != null && (isAcc || hasCutout(p) || allowPhotos)
            when {
                p.role == Role.OUTERWEAR && !showOuterwear -> Unit
                hasFull && (p.role == Role.TOP || p.role == Role.BOTTOM) && drawable -> Unit
                drawable -> placed += Placed(p, s!!, procedural)
                else -> strip += p
            }
        }
        // Una sola pieza por zona: si hay dos del mismo rol (o dos relojes, etc.), la segunda va a la tira.
        val seen = mutableSetOf<Pair<Role, AccessoryCategory?>>()
        val unique = placed.filter { seen.add(it.piece.role to it.piece.accessory) || run { strip += it.piece; false } }
        return Plan(unique.sortedBy { it.slot.z }, strip)
    }
}
