package app.stylemate.core.model.engine

import app.stylemate.core.model.*
import java.time.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class TrendCatalogTest {
    private val trends = TrendCatalog.fromResources()

    @Test fun `todos los nombres de atributos existen en los enums y el catalogo`() {
        val subs = catalog.items.map { it.code }.toSet()
        trends.items.forEach { t ->
            t.patterns.forEach { Pattern.valueOf(it) }
            t.materials.forEach { Material.valueOf(it) }
            t.textures.forEach { Texture.valueOf(it) }
            t.fits.forEach { Fit.valueOf(it) }
            t.styles.forEach { StyleCode.valueOf(it) }
            t.subcategories.forEach { assertTrue(it in subs, "${t.id}: subcategoría desconocida $it") }
            assertTrue(t.kind == "SEASONAL" || t.kind == "EVERGREEN", t.id)
            assertTrue(t.colors.isNotEmpty() || t.patterns.isNotEmpty() || t.materials.isNotEmpty() || t.textures.isNotEmpty() ||
                t.fits.isNotEmpty() || t.subcategories.isNotEmpty(), "${t.id} no define nada")
        }
    }

    @Test fun `las de temporada traen fuente y vigencia, ninguna se marca revisada sin estilista`() {
        trends.items.filter { !it.isEvergreen }.forEach {
            assertTrue(it.sources.isNotEmpty() && it.sources.all { s -> s.url.startsWith("https://") }, it.id)
            assertTrue(it.validFrom != null && it.validTo != null, it.id)
        }
        assertTrue(trends.items.none { it.isReviewed })
    }

    @Test fun `vigencia por fecha`() {
        val dec = trends.active(LocalDate.parse("2026-12-12")).map { it.id }
        assertTrue("fw26-morados" in dec && "ev-minimalista" in dec && "ss27-sandalias" !in dec)
        val jun = trends.active(LocalDate.parse("2027-06-01")).map { it.id }
        assertTrue("ss27-sandalias" in jun && "fw26-morados" !in jun)
    }
}

class TrendMatcherTest {
    private val trends = TrendCatalog.fromResources()

    @Test fun `color cercano puntua alto y lejano cero`() {
        val t = trends["ss27-cobalto-acuatico"]!!
        assertEquals(1.0, TrendMatcher.pieceScore(top("a", "TSHIRT", 0x0047AB), t))
        assertEquals(0.0, TrendMatcher.pieceScore(top("b", "TSHIRT", 0xC62828), t))
    }

    @Test fun `subcategoria y estampado`() {
        assertEquals(1.0, TrendMatcher.pieceScore(piece("s", GarmentCategory.FOOTWEAR, "SANDALS_CASUAL", null), trends["ss27-sandalias"]!!))
        assertEquals(0.0, TrendMatcher.pieceScore(shoes("s2", "RUNNING", null), trends["ss27-sandalias"]!!))
        assertEquals(1.0, TrendMatcher.pieceScore(piece("c", GarmentCategory.TOP, "CASUAL_SHIRT", null, pattern = Pattern.CHECK), trends["fw26-cuadros"]!!))
    }

    @Test fun `sin datos que comparar no puntua`() {
        assertEquals(0.0, TrendMatcher.pieceScore(top("x", "TSHIRT", null), trends["ss27-cobalto-acuatico"]!!))
    }

    @Test fun `sin tendencias elegidas no hay efecto y con ellas sube el outfit que encaja`() {
        val wardrobe = listOf(
            top("cobalt", "TSHIRT", 0x0047AB), top("gray", "TSHIRT", 0x8A8A8A),
            bottom("jeans", "JEANS", C.DENIM), shoes("sn", "SNEAKERS_CASUAL", C.WHITE),
        )
        val req = StyleRequest(occasion = Occasion.EVERYDAY, weather = Weather(feelsLikeC = 22.0))
        val base = generate(wardrobe, req)
        assertEquals(base.proposals.map { it.total }, generate(wardrobe, req.copy(trends = emptyList())).proposals.map { it.total })
        val withTrend = generate(wardrobe, req.copy(trends = listOf(trends["ss27-cobalto-acuatico"]!!)))
        fun total(r: GenerationResult, id: String) = r.proposals.first { id in it.pieceIds }.total
        assertTrue(total(withTrend, "cobalt") > total(base, "cobalt"))
        val diff = total(withTrend, "cobalt") - total(base, "cobalt")
        assertTrue(diff <= 0.0151, "efecto acotado: $diff")
    }
}

class RemoteTrendCatalogTest {
    private val bundled = java.io.File("src/main/resources/catalogs/tendencias.json").readText()

    @Test fun `el catalogo incluido pasa la validacion estricta`() {
        TrendCatalog.parseRemote(bundled)
    }

    private fun rejects(text: String) = try { TrendCatalog.parseRemote(text); false } catch (e: TrendCatalog.Companion.Invalid) { true }

    @Test fun `rechaza enlaces no https, enums falsos, ids raros, texto roto y archivos enormes`() {
        assertTrue(rejects(bundled.replaceFirst("https://www.pantone.com", "http://www.pantone.com")))
        assertTrue(rejects(bundled.replaceFirst("\"CHECK\"", "\"INVENTADO\"")))
        assertTrue(rejects(bundled.replaceFirst("\"fw26-morados\"", "\"../x\"")))
        assertTrue(rejects("{ no es json"))
        assertTrue(rejects(bundled.replaceFirst("\"rgb\": \"5B2A57\"", "\"rgb\": \"ZZZ\"")))
        assertTrue(rejects(bundled.replaceFirst("\"catalog_version\": \"0.1.0\"", "\"catalog_version\": \"abc\"")))
        assertTrue(rejects(bundled + " ".repeat(TrendCatalog.MAX_REMOTE_BYTES)))
    }

    @Test fun `comparacion de versiones`() {
        assertTrue(TrendCatalog.compareVersions("0.2.0", "0.1.9") > 0)
        assertTrue(TrendCatalog.compareVersions("1.0", "1.0.0") == 0)
        assertTrue(TrendCatalog.compareVersions("0.1.0", "0.1.1") < 0)
    }
}

class PublishedCatalogTest {
    @Test fun `el catalogo del Worker pasa la validacion y es mas nuevo que el incluido`() {
        val published = TrendCatalog.parseRemote(java.io.File("../../server/trends-worker/tendencias.json").readText())
        assertTrue(TrendCatalog.compareVersions(published.version, TrendCatalog.fromResources().version) >= 0)
    }
}

class AiTextTest {
    @Test fun `el texto para la IA solo lleva descripciones genericas`() {
        val shirt = piece("id-secreto-1", GarmentCategory.TOP, "OXFORD_SHIRT", 0x1F2A44, pattern = Pattern.STRIPES, material = Material.COTTON)
        val jeans = bottom("id-secreto-2", "JEANS", C.DENIM)
        val text = AiPrompt.outfit(listOf(shirt, jeans), catalog, "Oficina", "22 °C, sin lluvia")
        assertTrue("azul marino" in text && "rayas" in text && "algodón" in text && "Oficina" in text)
        assertTrue("id-secreto" !in text)
    }

    @Test fun `solicitud valida para Cohere v2`() {
        val j = kotlinx.serialization.json.Json.parseToJsonElement(CohereProtocol.request("m", "hola")).let { it as kotlinx.serialization.json.JsonObject }
        assertEquals("\"m\"", j["model"].toString()); assertTrue(j["messages"].toString().contains("\"role\":\"user\""))
    }

    @Test fun `respuestas y errores`() {
        val ok = """{"id":"x","finish_reason":"COMPLETE","message":{"role":"assistant","content":[{"type":"text","text":"Se ve bien."}]}}"""
        assertEquals(CohereProtocol.Reply.Text("Se ve bien."), CohereProtocol.parse(200, ok))
        assertTrue(CohereProtocol.parse(401, "{}") is CohereProtocol.Reply.Error)
        assertTrue((CohereProtocol.parse(429, "{}") as CohereProtocol.Reply.Error).userMessage.contains("límite"))
        assertTrue(CohereProtocol.parse(200, "no json") is CohereProtocol.Reply.Error)
        assertTrue(CohereProtocol.parse(500, """{"message":"fallo"}""") is CohereProtocol.Reply.Error)
        assertTrue(CohereProtocol.parse(200, """{"message":{"content":[]}}""") is CohereProtocol.Reply.Error)
    }
}

class AiProxyTest {
    @Test fun `respuestas del Worker`() {
        assertEquals(CohereProtocol.Reply.Text("Hola"), CohereProtocol.parseProxy(200, """{"text":"Hola"}"""))
        assertEquals(CohereProtocol.Reply.Error("Fallo"), CohereProtocol.parseProxy(503, """{"error":"Fallo"}"""))
        assertTrue(CohereProtocol.parseProxy(429, "x") is CohereProtocol.Reply.Error)
    }
    @Test fun `el JSON de entrada lleva solo ocasion, clima y descripciones`() {
        val i = AiOutfitInput("Oficina", "22 °C", listOf("Camisa Oxford, color azul claro"))
        assertEquals("""{"occasion":"Oficina","weather":"22 °C","pieces":["Camisa Oxford, color azul claro"]}""", i.toJson())
    }
}

class AiVisionTest {
    private val allowed = listOf("OXFORD_SHIRT", "POLO", "TSHIRT")

    @Test fun `solo acepta valores permitidos`() {
        val ok = AiVision.parse(200, """{"subcategory":"OXFORD_SHIRT","material":"COTTON","fit":"REGULAR","confidence":0.8}""", allowed)
        val r = (ok as AiVision.Reply.Result).value
        assertEquals("OXFORD_SHIRT", r.subcategory); assertEquals(Material.COTTON, r.material); assertEquals(Fit.REGULAR, r.fit)
        // Una subcategoría fuera de la lista, un material inventado o "OTHER" se descartan.
        val r2 = (AiVision.parse(200, """{"subcategory":"TUXEDO","material":"CASHMERE","fit":"OVERSIZE","confidence":7}""", allowed) as AiVision.Reply.Result).value
        assertEquals(null, r2.subcategory); assertEquals(null, r2.material); assertEquals(Fit.OVERSIZE, r2.fit); assertEquals(1f, r2.confidence)
    }

    @Test fun `sin nada util o con errores devuelve mensaje`() {
        assertTrue(AiVision.parse(200, """{"subcategory":null,"material":null,"fit":null,"confidence":0.2}""", allowed) is AiVision.Reply.Error)
        assertTrue(AiVision.parse(200, "no json", allowed) is AiVision.Reply.Error)
        assertTrue(AiVision.parse(429, "", allowed) is AiVision.Reply.Error)
        assertEquals(AiVision.Reply.Error("Fallo"), AiVision.parse(502, """{"error":"Fallo"}""", allowed))
    }

    @Test fun `la solicitud lleva imagen, categoria y opciones y nada mas`() {
        val j = kotlinx.serialization.json.Json.parseToJsonElement(AiVision.request("QUJD", "TOP", allowed)) as kotlinx.serialization.json.JsonObject
        assertEquals(setOf("image", "category", "subcategories"), j.keys)
    }
}

class MannequinLayoutTest {
    private val roles = Role.entries.filter { it != Role.ACCESSORY }

    @Test fun `todas las zonas caben en el lienzo y las capas van en orden`() {
        val slots = roles.map { MannequinLayout.slot(it)!! } +
            AccessoryCategory.entries.mapNotNull { MannequinLayout.slot(Role.ACCESSORY, it) }
        slots.forEach {
            assertTrue(it.x >= 0f && it.right <= 1f && it.y >= 0f && it.bottom <= MannequinLayout.HEIGHT, "fuera del lienzo: $it")
        }
        val z = { r: Role -> MannequinLayout.slot(r)!!.z }
        assertTrue(z(Role.BOTTOM) < z(Role.TOP) && z(Role.TOP) < z(Role.OUTERWEAR))
        assertEquals(null, MannequinLayout.slot(Role.ACCESSORY, AccessoryCategory.JEWELRY))
    }

    private fun accessory(id: String, c: AccessoryCategory) = PieceFactory.fromAccessory(
        app.stylemate.core.model.Accessory(id = id, category = c, createdAt = 0, updatedAt = 0)
    )

    @Test fun `solo se dibujan prendas con recorte, los accesorios se dibujan por codigo y el resto va a la tira`() {
        val shirt = top("t", "TSHIRT", C.BLUE); val jeans = bottom("b", "JEANS", C.DENIM); val shoe = shoes("s", "SNEAKERS_CASUAL", C.WHITE)
        val watch = accessory("w", AccessoryCategory.WATCH)
        val plan = MannequinLayout.plan(listOf(shirt, jeans, shoe, watch), hasCutout = { it.id != "s" && it.id != "w" })
        assertEquals(listOf("b", "t", "w"), plan.placed.map { it.piece.id })
        assertTrue(plan.placed.single { it.piece.id == "w" }.procedural)
        assertEquals(listOf("s"), plan.strip.map { it.id })
    }

    @Test fun `un jean llega al tobillo y una bermuda a la rodilla, sin importar la foto`() {
        val jeans = MannequinLayout.slotFor(bottom("j", "JEANS", C.DENIM))!!
        val bermuda = MannequinLayout.slotFor(bottom("b", "BERMUDA", C.DENIM))!!
        val shorts = MannequinLayout.slotFor(bottom("s", "SHORTS", C.DENIM))!!
        val mini = MannequinLayout.slotFor(bottom("m", "SKIRT_MINI", C.DENIM))!!
        assertTrue(jeans.bottom > 1.95f && bermuda.bottom in 1.5f..1.8f && shorts.bottom < bermuda.bottom && mini.bottom < shorts.bottom)
        // Un jean fotografiado más ancho que la zona se estira hasta casi llegar al tobillo (no queda corto).
        val f = MannequinLayout.fit(jeans, aspect = 0.55f)
        assertTrue(f.y + f.h > 1.85f && f.w <= jeans.w + 1e-4f)
    }

    @Test fun `con cinturon la playera se faja y el cinturon se ve`() {
        val tee = top("t", "TSHIRT", C.BLUE); val belt = accessory("be", AccessoryCategory.BELT); val jeans = bottom("b", "JEANS", C.DENIM)
        val withBelt = MannequinLayout.plan(listOf(tee, jeans, belt), { true })
        val without = MannequinLayout.plan(listOf(tee, jeans), { true })
        assertTrue(withBelt.placed.single { it.piece.id == "t" }.slot.bottom < without.placed.single { it.piece.id == "t" }.slot.bottom)
        assertTrue(withBelt.placed.any { it.piece.id == "be" && it.procedural })
    }

    @Test fun `la imagen llena su zona sin estirarse mas de lo permitido`() {
        val slot = Slot(0.2f, 0.5f, 0.6f, 0.6f, z = 1)
        val wide = MannequinLayout.fit(slot, 3f)
        assertTrue(wide.w <= slot.w + 1e-4f && wide.h <= slot.h * 1.0f)
        val tall = MannequinLayout.fit(slot, 0.2f, maxStretch = 1.3f)
        assertEquals(slot.h, tall.h, 1e-4f); assertTrue(tall.w <= 0.12f * 1.3f + 1e-4f)
    }

    @Test fun `vestido reemplaza arriba y abajo, y la capa exterior se puede quitar`() {
        val dress = piece("d", GarmentCategory.FULL_BODY, "DRESS_DAY", C.RED)
        val shirt = top("t", "TSHIRT", C.BLUE); val coat = outer("o", "TRENCH", C.BEIGE)
        val all = listOf(dress, shirt, coat)
        assertEquals(listOf("d", "o"), MannequinLayout.plan(all, { true }).placed.map { it.piece.id })
        assertEquals(listOf("d"), MannequinLayout.plan(all, { true }, showOuterwear = false).placed.map { it.piece.id })
    }

    @Test fun `dos piezas del mismo rol no se encimas`() {
        val a = top("a", "TSHIRT", C.BLUE); val b = top("b", "POLO", C.RED)
        val plan = MannequinLayout.plan(listOf(a, b), { true })
        assertEquals(1, plan.placed.size); assertEquals(listOf("b"), plan.strip.map { it.id })
    }
}

class FigureTest {
    @Test fun `el cuerpo de cada silueta cabe dentro de la zona de la parte de arriba`() {
        val topSlot = MannequinLayout.slot(Role.TOP)!!
        BodyShape.entries.forEach { b ->
            val g = FigureGeometry.of(b)
            assertTrue(0.5f - g.shoulderHalf >= topSlot.x && 0.5f + g.shoulderHalf <= topSlot.right, "$b: hombros fuera de la zona")
            assertTrue(g.waistHalf < g.shoulderHalf && g.neckHalf < g.waistHalf, "$b: proporciones")
        }
        // Femenina: cadera mayor que cintura y que hombros relativos; masculina: hombros mayores que cadera.
        val f = FigureGeometry.of(BodyShape.FEMININE); val m = FigureGeometry.of(BodyShape.MASCULINE)
        assertTrue(f.hipHalf > f.waistHalf && m.shoulderHalf > m.hipHalf)
    }

    @Test fun `la figura se guarda y se lee, y los datos raros dan la figura por defecto`() {
        val s = FigureSpec(BodyShape.FEMININE, 4, HairStyle.LONG, 3)
        assertEquals(s, FigureCodec.decode(FigureCodec.encode(s)))
        assertEquals(FigureSpec(), FigureCodec.decode(null)); assertEquals(FigureSpec(), FigureCodec.decode("xx|9"))
        assertEquals(FigureSpec(skin = 5), FigureCodec.decode("NEUTRAL|99|SHORT|1").copy(skin = 5).let { it })
        assertEquals(FigurePalette.skin.lastIndex, FigureCodec.decode("NEUTRAL|99|SHORT|1").skin)
    }
}

class MannequinUnderOuterTest {
    @Test fun `con chamarra la parte de arriba se angosta para que sus hombros no asomen`() {
        val shirt = top("t", "DRESS_SHIRT", C.WHITE); val jacket = outer("o", "BOMBER", C.BLUE)
        val with = MannequinLayout.plan(listOf(shirt, jacket), { true }).placed.single { it.piece.id == "t" }.slot
        val without = MannequinLayout.plan(listOf(shirt), { true }).placed.single { it.piece.id == "t" }.slot
        val hidden = MannequinLayout.plan(listOf(shirt, jacket), { true }, showOuterwear = false).placed.single { it.piece.id == "t" }.slot
        assertTrue(with.w < without.w && with.y > without.y)
        assertEquals(without.w, hidden.w, 1e-4f)   // sin la chamarra visible, la camisa se ve completa
    }
}
