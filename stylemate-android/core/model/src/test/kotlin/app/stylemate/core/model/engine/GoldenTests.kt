package app.stylemate.core.model.engine

import app.stylemate.core.model.Availability
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.Material
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Texture
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** Casos de referencia G-01…G-20 de Reglas de estilismo §14 (los que no dependen de red, base de datos ni IA). */
class GoldenTests {
    private val work22 = StyleRequest(Occasion.WORK, weather = Weather(feelsLikeC = 22.0))

    private fun minimalWardrobe() = listOf(
        top("camisa", "OXFORD_SHIRT", C.WHITE), bottom("pantalon", "DRESS_PANTS", C.NAVY), shoes("mocasin", "LOAFERS", C.BLACK),
    )

    @Test fun `G-01 armario minimo da una propuesta valida y avisa de poca variedad`() {
        val r = generate(minimalWardrobe(), work22)
        assertEquals(1, r.proposals.size)
        assertTrue(r.proposals[0].quality in setOf(Quality.GOOD, Quality.VERY_GOOD), "etiqueta ${r.proposals[0].quality} total ${r.proposals[0].total}")
        assertTrue(r.limitations.any { it.contains("variedad") })
    }

    @Test fun `G-02 sin calzado disponible no hay propuestas y se explica`() {
        val w = listOf(top("a", "OXFORD_SHIRT", C.WHITE), bottom("b", "DRESS_PANTS", C.NAVY),
            piece("s", GarmentCategory.FOOTWEAR, "LOAFERS", C.BLACK, availability = Availability.LAUNDRY))
        val r = generate(w, work22)
        assertTrue(r.proposals.isEmpty())
        assertTrue(r.exclusions.any { it.code == "C-01" })
        assertTrue(r.limitations.any { it.contains("calzado") })
    }

    @Test fun `G-03 una prenda en lavanderia nunca aparece`() {
        val w = minimalWardrobe() + piece("camisa2", GarmentCategory.TOP, "DRESS_SHIRT", C.WHITE, availability = Availability.LAUNDRY)
        val r = generate(w, work22)
        assertTrue(r.proposals.none { "camisa2" in it.pieceIds })
        assertTrue(r.exclusions.any { it.code == "AC-07" && it.pieceId == "camisa2" })
    }

    @Test fun `G-04 un color evitado nunca aparece`() {
        val red = NamedColors.all.first { it.name == "Rojo" }.rgb
        val w = minimalWardrobe() + top("roja", "DRESS_SHIRT", red)
        val r = generate(w, work22, StyleProfile(avoidedColors = setOf(red)))
        assertTrue(r.proposals.isNotEmpty())
        assertTrue(r.proposals.none { "roja" in it.pieceIds })
        assertTrue(r.exclusions.any { it.code == "C-06" })
    }

    @Test fun `G-05 boda con jeans playera y tenis no da propuestas`() {
        val w = listOf(top("t", "TSHIRT", C.WHITE), bottom("j", "JEANS", C.DENIM), shoes("s", "SNEAKERS_CASUAL", C.WHITE))
        val r = generate(w, StyleRequest(Occasion.WEDDING))
        assertTrue(r.proposals.isEmpty())
        assertTrue(r.exclusions.any { it.code == "OCC-FORMALITY" })
        assertTrue(r.limitations.any { it.contains("formalidad") })
    }

    @Test fun `G-06 con 33 grados no hay abrigo ni lana`() {
        val w = listOf(
            top("camisa", "LINEN_SHIRT", C.WHITE), top("suéter", "SWEATER_CREW", C.GRAY),
            bottom("chino", "LINEN_PANTS", C.BEIGE), shoes("mocasin", "LOAFERS", C.BROWN),
            outer("abrigo", "WOOL_COAT", C.NAVY), outer("blazer", "BLAZER", C.NAVY),
        )
        val r = generate(w, StyleRequest(Occasion.WORK, weather = Weather(feelsLikeC = 33.0)))
        assertTrue(r.proposals.isNotEmpty())
        r.proposals.forEach { p -> assertTrue(p.pieces.none { it.role == Role.OUTERWEAR || it.id == "suéter" }, "incluyó ${p.pieceIds}") }
    }

    @Test fun `G-07 con 5 grados todos llevan capa exterior y nunca shorts ni sandalias`() {
        val w = listOf(
            top("tee", "TSHIRT", C.WHITE), top("suéter", "SWEATER_CREW", C.NAVY),
            bottom("jeans", "JEANS", C.DENIM), bottom("shorts", "SHORTS", C.BEIGE),
            shoes("tenis", "SNEAKERS_CASUAL", C.WHITE), shoes("sandalias", "SANDALS_CASUAL", C.BROWN),
            outer("bomber", "BOMBER", C.BLACK), outer("parka", "PARKA", C.GREEN),
        )
        val r = generate(w, StyleRequest(Occasion.CASUAL_OUTING, weather = Weather(feelsLikeC = 5.0)))
        assertTrue(r.proposals.isNotEmpty())
        r.proposals.forEach { p ->
            assertTrue(p.pieces.any { it.role == Role.OUTERWEAR })
            assertTrue(p.pieces.none { it.has("shorts") || it.id == "sandalias" })
        }
    }

    @Test fun `G-08 con lluvia se excluye el ante y se avisa del paraguas`() {
        val w = listOf(
            top("camisa", "OXFORD_SHIRT", C.WHITE), bottom("chino", "CHINOS", C.NAVY),
            piece("ante", GarmentCategory.FOOTWEAR, "LOAFERS", C.BEIGE, texture = Texture.ROUGH),
            piece("cuero", GarmentCategory.FOOTWEAR, "DERBY", C.BLACK, material = Material.LEATHER),
        )
        val r = generate(w, StyleRequest(Occasion.WORK, weather = Weather(feelsLikeC = 20.0, rainProbability = 0.7)))
        assertTrue(r.proposals.isNotEmpty())
        assertTrue(r.proposals.none { "ante" in it.pieceIds })
        assertTrue(r.proposals.all { p -> p.warnings.any { it.contains("paraguas") } })
    }

    @Test fun `G-09 dos estampados iguales penalizan materiales y no son lo mejor`() {
        val stripedTop = piece("rayas1", GarmentCategory.TOP, "OXFORD_SHIRT", C.WHITE, pattern = Pattern.STRIPES)
        val stripedPants = piece("rayas2", GarmentCategory.BOTTOM, "CHINOS", C.NAVY, pattern = Pattern.STRIPES)
        val w = listOf(stripedTop, stripedPants, top("lisa", "OXFORD_SHIRT", C.WHITE), bottom("lisos", "CHINOS", C.NAVY), shoes("s", "LOAFERS", C.BLACK))
        val r = generate(w, work22)
        val both = r.proposals.firstOrNull { "rayas1" in it.pieceIds && "rayas2" in it.pieceIds }
        val materials = both?.breakdown?.first { it.criterion == Criterion.MATERIALS }?.score
        if (materials != null) assertTrue(materials <= 0.35 + 1e-9, "materiales $materials")
        assertFalse(r.proposals.first().pieceIds.containsAll(setOf("rayas1", "rayas2")))
    }

    @Test fun `G-10 traje con tenis deportivos no se propone`() {
        val w = listOf(piece("traje", GarmentCategory.FULL_BODY, "SUIT", C.NAVY), shoes("run", "SNEAKERS_SPORT", C.WHITE))
        val r = generate(w, StyleRequest(Occasion.WORK))
        assertTrue(r.proposals.isEmpty())
    }

    @Test fun `G-11 blazer jeans oscuro y tenis blancos minimalistas son smart casual`() {
        val w = listOf(
            top("tee", "TSHIRT", C.WHITE), bottom("jeans", "JEANS_DARK", C.NAVY),
            shoes("tenis", "SNEAKERS_MINIMAL", C.WHITE), outer("blazer", "BLAZER", C.NAVY),
        )
        val r = generate(w, StyleRequest(Occasion.DINNER), styles(app.stylemate.core.model.StyleCode.SMART_CASUAL))
        val p = r.proposals.firstOrNull { "blazer" in it.pieceIds }
        assertNotNull(p, "no se aceptó la excepción smart casual")
        assertTrue(p.breakdown.first { it.criterion == Criterion.STYLE }.notes.any { it.contains("smart casual") })
    }

    @Test fun `G-12 mismas entradas y semilla dan el mismo resultado`() {
        val w = bigWardrobe(40)
        val a = generate(w, work22.copy(seed = 7)).proposals.map { it.pieceIds.sorted() to it.total }
        val b = generate(w, work22.copy(seed = 7)).proposals.map { it.pieceIds.sorted() to it.total }
        assertEquals(a, b)
    }

    @Test fun `G-13 regenerar no repite lo ya mostrado`() {
        val w = bigWardrobe(40)
        val first = generate(w, work22.copy(seed = 1))
        val shown = first.proposals.map { it.pieceIds }
        val second = generate(w, work22.copy(seed = 2, alreadyShown = shown))
        assertTrue(second.proposals.isNotEmpty())
        assertTrue(second.proposals.none { it.pieceIds in shown })
    }

    @Test fun `G-14 la prenda ancla aparece en todas las propuestas`() {
        val red = top("roja", "OXFORD_SHIRT", C.RED)
        val w = bigWardrobe(20) + red
        val r = generate(w, work22.copy(anchorId = "roja"))
        assertTrue(r.proposals.isNotEmpty())
        assertTrue(r.proposals.all { "roja" in it.pieceIds })
    }

    @Test fun `G-14b si la ancla no se puede usar se informa`() {
        val w = minimalWardrobe() + piece("lav", GarmentCategory.TOP, "OXFORD_SHIRT", C.RED, availability = Availability.LAUNDRY)
        val r = generate(w, work22.copy(anchorId = "lav"))
        assertTrue(r.proposals.isEmpty())
        assertTrue(r.limitations.single().contains("prenda elegida"))
    }

    @Test fun `G-15 sin clima el criterio se omite y los pesos se redistribuyen`() {
        val r = generate(minimalWardrobe(), StyleRequest(Occasion.WORK))
        val p = r.proposals.first()
        val wx = p.breakdown.first { it.criterion == Criterion.WEATHER }
        assertNull(wx.score)
        assertEquals(1.0, p.breakdown.sumOf { it.effectiveWeight }, 1e-9)
        assertTrue(wx.notes.any { it.contains("clima") })
    }

    @Test fun `G-16 atrevido y conservador respetan filtros y difieren en esquemas atrevidos`() {
        val w = listOf(
            top("azul", "OXFORD_SHIRT", C.BLUE), top("blanca", "OXFORD_SHIRT", C.WHITE),
            bottom("naranja", "CHINOS", C.ORANGE), bottom("marino", "CHINOS", C.NAVY), shoes("s", "LOAFERS", C.BROWN),
        )
        val req = StyleRequest(Occasion.WORK)
        val bold = generate(w, req.copy(experimentation = Experimentation.BOLD))
        val safe = generate(w, req.copy(experimentation = Experimentation.CONSERVATIVE))
        // Mismo outfit complementario evaluado con ambos niveles: el atrevido lo favorece y el conservador lo penaliza (−0.30).
        val pieces = w.filter { it.id in setOf("azul", "naranja", "s") }
        val boldScore = Evaluator(StyleProfile(), req.copy(experimentation = Experimentation.BOLD)).evaluate(pieces, 0.0)
        val safeScore = Evaluator(StyleProfile(), req.copy(experimentation = Experimentation.CONSERVATIVE)).evaluate(pieces, 0.0)
        assertNotNull(boldScore); assertNotNull(safeScore)
        assertEquals(ColorScheme.COMPLEMENTARY, boldScore.scheme)
        assertTrue(boldScore.total > safeScore.total + 0.05, "atrevido ${boldScore.total} vs conservador ${safeScore.total}")
        assertTrue(bold.proposals.any { it.pieceIds.containsAll(setOf("azul", "naranja")) })
        listOf(bold, safe).forEach { r -> r.proposals.forEach { assertTrue(it.pieces.all { p -> p.available }) } }
    }

    @Test fun `G-20 armario de 500 prendas genera dentro de un presupuesto razonable`() {
        val w = bigWardrobe(500)
        val t0 = System.nanoTime()
        val r = generate(w, work22.copy(seed = 3))
        val ms = (System.nanoTime() - t0) / 1_000_000
        println("G-20: ${w.size} prendas → ${r.proposals.size} propuestas en $ms ms")
        assertTrue(r.proposals.size >= 3)
        assertTrue(ms < 10_000, "tardó $ms ms")
    }

    private fun bigWardrobe(n: Int): List<Piece> {
        val colors = listOf(C.WHITE, C.NAVY, C.BLACK, C.GRAY, C.BEIGE, C.BLUE, C.BROWN, C.GREEN)
        val tops = listOf("OXFORD_SHIRT", "DRESS_SHIRT", "BLOUSE", "SWEATER_THIN", "POLO")
        val bottoms = listOf("CHINOS", "DRESS_PANTS", "JEANS_DARK", "SKIRT_MIDI")
        val shoes = listOf("LOAFERS", "DERBY", "SNEAKERS_MINIMAL", "FLATS")
        val outers = listOf("BLAZER", "TRENCH", "LONG_CARDIGAN")
        return buildList {
            repeat(n) { i ->
                val c = colors[i % colors.size]
                when (i % 6) {
                    0, 1 -> add(top("t$i", tops[i % tops.size], c))
                    2, 3 -> add(bottom("b$i", bottoms[i % bottoms.size], c))
                    4 -> add(shoes("s$i", shoes[i % shoes.size], c))
                    else -> add(outer("o$i", outers[i % outers.size], c))
                }
            }
        }
    }
}
