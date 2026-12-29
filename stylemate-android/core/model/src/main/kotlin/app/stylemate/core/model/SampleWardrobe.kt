package app.stylemate.core.model

/**
 * Armario de ejemplo para probar la app sin fotos reales. Los identificadores empiezan con [PREFIX] para poder
 * quitarlos de una vez sin tocar lo que el usuario haya registrado. Cubre las variables que usa el motor:
 * categorías, formalidad 1–5, estampados, temporadas, materiales, ajustes y casos con datos faltantes.
 */
object SampleWardrobe {
    const val PREFIX = "demo-"

    fun isSample(id: String) = id.startsWith(PREFIX)

    private fun rgb(hex: Int) = hex and 0xFFFFFF

    private class G(
        val n: Int, val cat: GarmentCategory, val sub: String?, val name: String, val color: Int?,
        val pattern: Pattern? = Pattern.SOLID, val second: List<Int> = emptyList(), val material: Material? = null,
        val fit: Fit? = Fit.REGULAR, val formality: Int? = null, val seasons: Set<Season>? = null,
        val fav: Boolean = false, val availability: Availability = Availability.AVAILABLE, val worn: Int = 0,
        val colorFromAi: Boolean = false, val noSeasonKnown: Boolean = false, val note: String? = null,
    )

    private val W = Season.WARM; private val M = Season.MILD; private val C = Season.COLD
    private val ALL: Set<Season> = emptySet()

    private val garmentSpecs = listOf(
        // Superiores
        G(1, GarmentCategory.TOP, "TSHIRT", "Playera blanca", 0xFFFFFF, material = Material.COTTON, formality = 2, seasons = setOf(W, M), worn = 6),
        G(2, GarmentCategory.TOP, "TSHIRT", "Playera negra", 0x111111, material = Material.COTTON, formality = 2, seasons = setOf(W, M), worn = 4),
        G(3, GarmentCategory.TOP, "OXFORD_SHIRT", "Camisa Oxford azul cielo", 0x9CC3E6, material = Material.COTTON, formality = 3, seasons = setOf(W, M), fav = true, worn = 3),
        G(4, GarmentCategory.TOP, "DRESS_SHIRT", "Camisa de vestir blanca", 0xFFFFFF, material = Material.COTTON, fit = Fit.SLIM, formality = 4, seasons = ALL),
        G(5, GarmentCategory.TOP, "POLO", "Polo azul marino", 0x1F2D4D, material = Material.COTTON, formality = 2, seasons = setOf(W, M), worn = 5),
        G(6, GarmentCategory.TOP, "CASUAL_SHIRT", "Camisa de rayas azules", 0x4A6FA5, pattern = Pattern.STRIPES, second = listOf(0xFFFFFF), material = Material.COTTON, formality = 2, seasons = setOf(W, M)),
        G(7, GarmentCategory.TOP, "SWEATER_CREW", "Suéter vino", 0x6D1F2C, material = Material.WOOL, formality = 3, seasons = setOf(C)),
        G(8, GarmentCategory.TOP, "CARDIGAN", "Cárdigan beige", 0xD2B48C, material = Material.KNIT, fit = Fit.RELAXED, formality = 3, seasons = setOf(M, C)),
        G(9, GarmentCategory.TOP, "HOODIE", "Sudadera gris", 0x8C8C8C, material = Material.COTTON, fit = Fit.OVERSIZE, formality = 1, seasons = setOf(M, C), worn = 8),
        G(10, GarmentCategory.TOP, "BLOUSE", "Blusa floral rosa", 0xE8A0B4, pattern = Pattern.FLORAL, second = listOf(0xFFFFFF), material = Material.VISCOSE, formality = 3, seasons = setOf(W)),
        G(11, GarmentCategory.TOP, "GRAPHIC_TSHIRT", "Playera gráfica negra", 0x1C1C1C, pattern = Pattern.GRAPHIC, material = Material.COTTON, formality = 1, seasons = setOf(W, M)),
        G(12, GarmentCategory.TOP, "LINEN_SHIRT", "Camisa de lino arena", 0xE6D8B8, material = Material.LINEN, fit = Fit.RELAXED, formality = 3, seasons = setOf(W)),
        // Inferiores
        G(13, GarmentCategory.BOTTOM, "JEANS_DARK", "Jeans índigo", 0x24304F, material = Material.DENIM, fit = Fit.SLIM, formality = 3, seasons = ALL, worn = 7),
        G(14, GarmentCategory.BOTTOM, "JEANS", "Jeans azul medio", 0x4F6D99, material = Material.DENIM, formality = 2, seasons = ALL, worn = 5),
        G(15, GarmentCategory.BOTTOM, "DRESS_PANTS", "Pantalón de vestir gris", 0x3A3A40, material = Material.WOOL, fit = Fit.SLIM, formality = 4, seasons = setOf(M, C)),
        G(16, GarmentCategory.BOTTOM, "CHINOS", "Chinos caqui", 0xC2B280, material = Material.COTTON, formality = 3, seasons = setOf(W, M), worn = 2),
        G(17, GarmentCategory.BOTTOM, "SHORTS", "Shorts arena", 0xB5A27A, material = Material.COTTON, formality = 1, seasons = setOf(W)),
        G(18, GarmentCategory.BOTTOM, "SKIRT_MIDI", "Falda midi verde", 0x2E7D5B, material = Material.VISCOSE, fit = Fit.RELAXED, formality = 3, seasons = setOf(W, M)),
        G(19, GarmentCategory.BOTTOM, "JOGGER", "Jogger negro", 0x222222, material = Material.COTTON, fit = Fit.RELAXED, formality = 1, seasons = setOf(M, C)),
        // Completas
        G(20, GarmentCategory.FULL_BODY, "DRESS_DAY", "Vestido de lunares azul", 0x2B3A67, pattern = Pattern.DOTS, second = listOf(0xFFFFFF), material = Material.VISCOSE, formality = 3, seasons = setOf(W, M)),
        G(21, GarmentCategory.FULL_BODY, "DRESS_COCKTAIL", "Vestido de coctel negro", 0x141414, material = Material.POLYESTER, fit = Fit.SLIM, formality = 4, seasons = ALL),
        G(22, GarmentCategory.FULL_BODY, "SUIT", "Traje gris carbón", 0x3B3B42, material = Material.WOOL, fit = Fit.SLIM, formality = 4, seasons = setOf(M, C)),
        // Capas exteriores
        G(23, GarmentCategory.OUTERWEAR, "BLAZER", "Blazer azul marino", 0x1B2A49, material = Material.WOOL, fit = Fit.SLIM, formality = 4, seasons = setOf(M, C), fav = true),
        G(24, GarmentCategory.OUTERWEAR, "DENIM_JACKET", "Chamarra de mezclilla", 0x5B7DB1, material = Material.DENIM, formality = 2, seasons = setOf(M)),
        G(25, GarmentCategory.OUTERWEAR, "TRENCH", "Gabardina beige", 0xC8B08A, material = Material.COTTON, formality = 4, seasons = setOf(M)),
        G(26, GarmentCategory.OUTERWEAR, "PUFFER", "Plumífero negro", 0x1A1A1A, material = Material.NYLON, fit = Fit.OVERSIZE, formality = 2, seasons = setOf(C)),
        G(27, GarmentCategory.OUTERWEAR, "LEATHER_JACKET", "Chamarra de cuero negra", 0x161616, material = Material.LEATHER, formality = 3, seasons = setOf(M, C)),
        // Calzado
        G(28, GarmentCategory.FOOTWEAR, "SNEAKERS_MINIMAL", "Tenis blancos minimalistas", 0xF2F2F2, material = Material.LEATHER, formality = 3, seasons = ALL, worn = 9),
        G(29, GarmentCategory.FOOTWEAR, "SNEAKERS_SPORT", "Tenis deportivos grises", 0x7A7F87, material = Material.SYNTHETIC_LEATHER, formality = 1, seasons = ALL),
        G(30, GarmentCategory.FOOTWEAR, "OXFORD", "Zapatos Oxford café", 0x5A3A22, material = Material.LEATHER, formality = 5, seasons = ALL),
        G(31, GarmentCategory.FOOTWEAR, "LOAFERS", "Mocasines camel", 0xB07D4B, material = Material.LEATHER, formality = 3, seasons = setOf(W, M)),
        G(32, GarmentCategory.FOOTWEAR, "ANKLE_BOOTS", "Botines negros", 0x151515, material = Material.LEATHER, formality = 3, seasons = setOf(M, C)),
        G(33, GarmentCategory.FOOTWEAR, "SANDALS_CASUAL", "Sandalias color miel", 0xC49A5A, material = Material.LEATHER, formality = 1, seasons = setOf(W)),
        // Casos de borde para ver cómo reacciona la app
        G(34, GarmentCategory.TOP, "TSHIRT", "Playera en lavandería", 0x3D7EA6, material = Material.COTTON, formality = 2, seasons = setOf(W, M), availability = Availability.LAUNDRY, note = "Ejemplo: no disponible por estar en lavandería."),
        G(35, GarmentCategory.TOP, null, "Prenda sin datos", null, pattern = null, fit = null, formality = null, seasons = null, note = "Ejemplo: solo tiene categoría; muestra la insignia de datos incompletos."),
        G(36, GarmentCategory.BOTTOM, "CASUAL_PANTS", "Pantalón con color sugerido", 0x6B7B5E, material = Material.COTTON, formality = 2, seasons = setOf(M), colorFromAi = true, note = "Ejemplo: el color es una sugerencia sin confirmar."),
    )

    private class A(val n: Int, val cat: AccessoryCategory, val name: String, val color: Int?, val formality: Int?, val fav: Boolean = false)

    private val accessorySpecs = listOf(
        A(1, AccessoryCategory.WATCH, "Reloj clásico plateado", 0xC0C0C0, 4),
        A(2, AccessoryCategory.WATCH, "Reloj deportivo negro", 0x1A1A1A, 1),
        A(3, AccessoryCategory.BELT, "Cinturón café de vestir", 0x5A3A22, 4),
        A(4, AccessoryCategory.BELT, "Cinturón negro casual", 0x151515, 2),
        A(5, AccessoryCategory.BAG, "Tote camel", 0xB07D4B, 2, fav = true),
        A(6, AccessoryCategory.BAG, "Bolsa negra de mano", 0x161616, 3),
        A(7, AccessoryCategory.BACKPACK, "Mochila urbana gris", 0x6E737B, 2),
        A(8, AccessoryCategory.GLASSES, "Lentes de sol negros", 0x111111, 2),
        A(9, AccessoryCategory.SCARF, "Bufanda de lana roja", 0xA12B2B, 3),
        A(10, AccessoryCategory.CAP, "Gorra azul marino", 0x1F2D4D, 1),
        A(11, AccessoryCategory.JEWELRY, "Collar dorado", 0xD4AF37, 3),
        A(12, AccessoryCategory.HAT, "Sombrero de paja", 0xD9C08A, 2),
        // Más variedad para probar el flat lay (hasta 6 accesorios por outfit)
        A(13, AccessoryCategory.WATCH, "Reloj dorado de vestir", 0xC9A646, 5),
        A(14, AccessoryCategory.GLASSES, "Lentes aviador dorados", 0xB8923A, 2),
        A(15, AccessoryCategory.GLASSES, "Lentes de armazón café", 0x5A3A22, 3),
        A(16, AccessoryCategory.BELT, "Cinturón trenzado beige", 0xC8B28A, 2),
        A(17, AccessoryCategory.BAG, "Bolsa cruzada azul marino", 0x1F2D4D, 2),
        A(18, AccessoryCategory.CAP, "Gorra negra", 0x151515, 1),
        A(19, AccessoryCategory.CAP, "Gorra beige", 0xCDBA94, 1),
        A(20, AccessoryCategory.HAT, "Sombrero fedora gris", 0x6E6E6E, 3),
        A(21, AccessoryCategory.SCARF, "Bufanda gris a cuadros", 0x8A8F96, 3),
        A(22, AccessoryCategory.SCARF, "Pañuelo azul", 0x2E5AA8, 3),
        A(23, AccessoryCategory.JEWELRY, "Pulsera de cuero café", 0x7A4E2D, 2),
        A(24, AccessoryCategory.JEWELRY, "Anillo plateado", 0xC0C0C0, 3),
        A(25, AccessoryCategory.JEWELRY, "Aretes dorados", 0xD4AF37, 4),
        A(26, AccessoryCategory.JEWELRY, "Collar plateado", 0xC0C0C0, 3),
    )

    fun garments(now: Long): List<Garment> = garmentSpecs.map { g ->
        Garment(
            id = PREFIX + "g%02d".format(g.n),
            name = g.name, category = g.cat,
            subcategory = g.sub?.let { Attr.user(it, now) } ?: Attr.unknown(),
            primaryColor = when {
                g.color == null -> Attr.unknown()
                g.colorFromAi -> Attr.ai(rgb(g.color), 0.7f)
                else -> Attr.user(rgb(g.color), now)
            },
            secondaryColors = g.second.map(::rgb),
            pattern = g.pattern?.let { Attr.user(it, now) } ?: Attr.unknown(),
            material = g.material?.let { Attr.user(it, now) } ?: Attr.unknown(),
            fit = g.fit?.let { Attr.user(it, now) } ?: Attr.unknown(),
            formality = g.formality?.let { Attr.user(it, now) } ?: Attr.unknown(),
            seasons = g.seasons?.let { Attr.user(it, now) } ?: Attr.unknown(),
            availability = g.availability, isFavorite = g.fav, notes = g.note ?: "Prenda de ejemplo",
            timesWorn = g.worn, createdAt = now - g.n * 1000L, updatedAt = now,
        )
    }

    fun accessories(now: Long): List<Accessory> = accessorySpecs.map { a ->
        Accessory(
            id = PREFIX + "a%02d".format(a.n), category = a.cat, name = a.name, primaryColor = a.color?.let(::rgb),
            formality = a.formality, isFavorite = a.fav, notes = "Accesorio de ejemplo", createdAt = now - a.n * 1000L, updatedAt = now,
        )
    }
}
