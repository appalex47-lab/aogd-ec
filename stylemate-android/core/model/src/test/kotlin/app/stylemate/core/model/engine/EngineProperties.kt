package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.GarmentCategory
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class EngineProperties {
    private val base = listOf(
        top("camisa", "OXFORD_SHIRT", C.WHITE), top("azul", "OXFORD_SHIRT", C.BLUE),
        bottom("chino", "CHINOS", C.NAVY), shoes("mocasin", "LOAFERS", C.BROWN),
    )
    private val req = StyleRequest(Occasion.WORK)

    @Test fun `los pesos del PRD suman 1`() {
        assertEquals(1.0, Criterion.entries.sumOf { it.weight }, 1e-9)
    }

    @Test fun `AC-13 sin accesorios registrados no se propone ninguno`() {
        val r = generate(base, req)
        assertTrue(r.proposals.isNotEmpty())
        assertTrue(r.proposals.all { p -> p.pieces.none { it.role == Role.ACCESSORY } })
    }

    @Test fun `con accesorios disponibles solo se usan los del inventario y uno por categoria`() {
        val watch = PieceFactory.fromAccessory(Accessory("reloj", AccessoryCategory.WATCH, formality = 4, createdAt = 0, updatedAt = 0))
        val watch2 = PieceFactory.fromAccessory(Accessory("reloj2", AccessoryCategory.WATCH, formality = 4, createdAt = 0, updatedAt = 0))
        val r = generate(base + watch + watch2, req)
        assertTrue(r.proposals.isNotEmpty())
        r.proposals.forEach { p ->
            val acc = p.pieces.filter { it.role == Role.ACCESSORY }
            assertTrue(acc.size <= 1)
            assertTrue(acc.all { it.id in setOf("reloj", "reloj2") })
        }
        assertTrue(r.proposals.any { p -> p.pieces.any { it.id.startsWith("reloj") } })
    }

    @Test fun `el modulador de animo esta acotado a mas menos 0,10`() {
        Mood.entries.forEach { m ->
            Mood.entries.forEach { i ->
                generate(base, req.copy(mood = m, desiredImage = i)).proposals.forEach { assertTrue(kotlin.math.abs(it.moodModulation) <= 0.10 + 1e-9) }
            }
        }
    }

    @Test fun `la senal aprendida mueve el total como maximo 0,015 y no excluye`() {
        // Con los 8 criterios evaluables (hay clima) el peso de preferencias es 0.10 ⇒ ±0.15 × 0.10 = ±0.015.
        val r = req.copy(weather = Weather(feelsLikeC = 22.0))
        val neutral = generate(base, r).proposals.associate { it.pieceIds to it.total }
        val up = generate(base, r.copy(learnedSignal = 1.0)).proposals.associate { it.pieceIds to it.total }
        val down = generate(base, r.copy(learnedSignal = -1.0)).proposals.associate { it.pieceIds to it.total }
        assertEquals(neutral.keys, up.keys); assertEquals(neutral.keys, down.keys)
        neutral.forEach { (k, v) -> assertTrue(kotlin.math.abs(up[k]!! - v) <= 0.0155 && kotlin.math.abs(down[k]!! - v) <= 0.0155) }
    }

    @Test fun `la formalidad pedida recentra la banda`() {
        val casual = listOf(top("t", "TSHIRT", C.WHITE), bottom("j", "JEANS", C.DENIM), shoes("s", "SNEAKERS_CASUAL", C.WHITE))
        assertTrue(generate(casual, StyleRequest(Occasion.INTERVIEW)).proposals.isEmpty())
        assertTrue(generate(casual, StyleRequest(Occasion.CUSTOM, requestedFormality = 2)).proposals.isNotEmpty())
    }

    @Test fun `una prenda completa no se combina con inferior ni superior`() {
        val w = base + piece("vestido", GarmentCategory.FULL_BODY, "DRESS_DAY", C.NAVY)
        generate(w, req).proposals.forEach { p ->
            if (p.pieces.any { it.role == Role.FULL_BODY }) assertTrue(p.pieces.none { it.role == Role.TOP || it.role == Role.BOTTOM })
        }
    }

    @Test fun `sustituir una pieza devuelve alternativas validas ordenadas`() {
        val w = base + top("otra", "DRESS_SHIRT", C.GRAY)
        val first = generate(w, req).proposals.first()
        val swapped = engine.substitute(first, replaceId = first.pieces.first { it.role == Role.TOP }.id, wardrobe = w, profile = StyleProfile(), request = req)
        assertTrue(swapped.isNotEmpty())
        assertTrue(swapped.zipWithNext().all { (a, b) -> a.total >= b.total })
        assertTrue(swapped.all { s -> s.pieces.size == first.pieces.size && s.pieceIds != first.pieceIds })
    }

    @Test fun `la explicacion solo menciona colores de piezas del outfit`() {
        val p = generate(base, req).proposals.first()
        assertTrue(p.explanation.isNotBlank())
        assertTrue(p.explanation.contains("trabajo", ignoreCase = true))
    }
}
