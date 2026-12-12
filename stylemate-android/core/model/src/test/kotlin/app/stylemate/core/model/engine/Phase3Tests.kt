package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.HairHabit
import app.stylemate.core.model.HairLength
import app.stylemate.core.model.HairTexture
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class LearningTest {
    private val blueTop = top("t1", "t_shirt", C.BLUE)
    private val jeans = bottom("b1", "jeans", C.DENIM)
    private val sneakers = shoes("s1", "sneakers", C.WHITE)
    private val outfit = listOf(blueTop, jeans, sneakers)

    private fun entry(type: FeedbackType, days: Double = 0.0, reason: FeedbackReason? = null, pieces: List<Piece> = outfit) =
        FeedbackEntry(days, type, reason, pieces)

    @Test fun sinDatosLaSenalEsCero() {
        assertEquals(0.0, PreferenceSignals.EMPTY.forPieces(outfit))
        assertEquals(0.0, PreferenceSignals.build(emptyList()).forPieces(outfit))
    }

    @Test fun positivoSubeYNegativoBaja() {
        val up = PreferenceSignals.build(listOf(entry(FeedbackType.LOVE))).forPieces(outfit)
        val down = PreferenceSignals.build(listOf(entry(FeedbackType.DISLIKE))).forPieces(outfit)
        assertTrue(up > 0 && down < 0, "up=$up down=$down")
    }

    @Test fun pocaEvidenciaDaSenalPequena() {
        val one = PreferenceSignals.build(listOf(entry(FeedbackType.LOVE))).forPieces(outfit)
        val many = PreferenceSignals.build(List(10) { entry(FeedbackType.LOVE) }).forPieces(outfit)
        assertTrue(one < 0.5 && many > one, "one=$one many=$many")
    }

    @Test fun elDecaimientoReduceElEfecto() {
        val fresh = PreferenceSignals.build(listOf(entry(FeedbackType.LOVE, 0.0), entry(FeedbackType.LOVE, 0.0))).forPieces(outfit)
        val old = PreferenceSignals.build(listOf(entry(FeedbackType.LOVE, 180.0), entry(FeedbackType.LOVE, 180.0))).forPieces(outfit)
        assertTrue(old < fresh * 0.5, "fresh=$fresh old=$old")
    }

    @Test fun motivoColoresSoloCastigaColores() {
        val s = PreferenceSignals.build(listOf(entry(FeedbackType.DISLIKE, reason = FeedbackReason.COLORS)))
        assertTrue(s.forPieces(listOf(blueTop)) < 0)
        // Mismos zapatos con otro color: no hay señal de zapato porque el motivo era color.
        val otherShoes = shoes("s1", "sneakers", C.BLACK)
        assertEquals(0.0, s.forPieces(listOf(otherShoes)))
    }

    @Test fun motivoFormalidadNoAprendeGustos() {
        val s = PreferenceSignals.build(listOf(entry(FeedbackType.DISLIKE, reason = FeedbackReason.FORMALITY)))
        assertTrue(s.isEmpty)
    }

    @Test fun elAprendizajeNoExcluyeNiSuperaElLimite() {
        val wardrobe = listOf(blueTop, jeans, sneakers, top("t2", "t_shirt", C.WHITE), shoes("s2", "sneakers", C.BLACK))
        val hate = PreferenceSignals.build(List(30) { entry(FeedbackType.DISLIKE) })
        val req = StyleRequest(occasion = Occasion.EVERYDAY, weather = Weather(feelsLikeC = 20.0))
        val base = generate(wardrobe, req)
        val learned = generate(wardrobe, req.copy(signals = hate))
        // Nunca se vuelve regla: sigue habiendo propuestas aun detestando todo lo anterior.
        assertTrue(learned.proposals.isNotEmpty() && base.proposals.isNotEmpty())
        val totalBase = base.proposals.associate { it.pieceIds to it.total }
        learned.proposals.forEach { p -> totalBase[p.pieceIds]?.let { assertTrue(abs(p.total - it) <= 0.0175, "efecto ${p.total - it}") } }
    }
}

class HairAdvisorTest {
    @Test fun formalSugierePulido() {
        val s = HairAdvisor.suggest(HairInput(HairLength.LONG, HairTexture.STRAIGHT), 4.5)
        assertTrue(s.isNotEmpty() && s.first().basedOnProfile)
        assertTrue(s.any { it.name in setOf("Recogido pulido", "Liso hacia atrás") }, s.map { it.name }.toString())
    }

    @Test fun cabelloMuyCortoNuncaSugiereRecogido() {
        listOf(1.0, 3.0, 5.0).forEach { f ->
            val names = HairAdvisor.suggest(HairInput(HairLength.VERY_SHORT, HairTexture.CURLY), f, max = 10).map { it.name }
            assertTrue(names.none { "ecogido" in it || "oleta" in it || "renza" in it || "chongo" in it }, "f=$f $names")
        }
    }

    @Test fun lluviaPrefiereRecogido() {
        val dry = HairAdvisor.suggest(HairInput(HairLength.LONG, HairTexture.WAVY), 3.0, Weather(rainProbability = 0.0))
        val wet = HairAdvisor.suggest(HairInput(HairLength.LONG, HairTexture.WAVY), 3.0, Weather(rainProbability = 0.8))
        assertTrue(wet.first().reason.contains("lluvia") || wet.first().reason.contains("viento"))
        assertNotNull(dry.firstOrNull())
    }

    @Test fun sinDatosEsGenericoYLoDice() {
        val s = HairAdvisor.suggest(HairInput(), 2.0)
        assertTrue(s.isNotEmpty() && s.none { it.basedOnProfile } && s.all { it.reason.startsWith("Sugerencia general") })
    }

    @Test fun mencionaGorra() {
        val cap = Piece(id = "c", role = Role.ACCESSORY, accessory = AccessoryCategory.CAP, name = "Gorra")
        val s = HairAdvisor.suggest(HairInput(HairLength.MEDIUM, HairTexture.STRAIGHT, HairHabit.LOOSE), 1.5, pieces = listOf(cap))
        assertTrue(s.all { "gorra" in it.reason })
    }
}

class CalibrationTest {
    private fun rec(i: Int, rating: Int, total: Double, issues: Set<ReviewIssue> = emptySet()) = ReviewRecord(
        "r$i", "Ana", rating, total, "Buena", "WORK", "NEUTRALS", "a, b", mapOf(Criterion.COLOR to total, Criterion.OCCASION to 0.5),
        issues, "co,mentario \"x\"", "1.0.0", 1000L + i,
    )

    @Test fun correlacionAltaCuandoCoinciden() {
        val r = Calibration.analyze((1..10).map { rec(it, 1 + (it * 4) / 10, it / 10.0) })
        assertTrue((r.pearson ?: 0.0) > 0.9 && (r.spearman ?: 0.0) > 0.9)
        assertTrue(r.disagreements.isEmpty())
    }

    @Test fun detectaDesacuerdosOrdenados() {
        val r = Calibration.analyze(listOf(rec(1, 1, 0.9), rec(2, 5, 0.9), rec(3, 3, 0.5), rec(4, 2, 0.8)))
        assertEquals("r1", r.disagreements.first().review.id)
        assertTrue(r.disagreements.first().gap > 0.8)
    }

    @Test fun pocasRevisionesNoDanCorrelacion() {
        val r = Calibration.analyze(listOf(rec(1, 3, 0.5), rec(2, 4, 0.6)))
        assertNull(r.pearson)
        assertTrue(r.hints.any { "pocas revisiones" in it })
    }

    @Test fun csvEscapaYCodificaCriterios() {
        val csv = Calibration.toCsv(listOf(rec(1, 4, 0.7, setOf(ReviewIssue.COLOR))))
        assertTrue("\"co,mentario \"\"x\"\"\"" in csv)
        assertEquals(csv.lines().first().split(',').size, csv.lines()[1].let { l -> Regex(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)").split(l).size })
        val enc = Calibration.encodeCriteria(mapOf(Criterion.COLOR to 0.5, Criterion.WEATHER to 0.25))
        assertEquals(mapOf(Criterion.COLOR to 0.5, Criterion.WEATHER to 0.25), Calibration.decodeCriteria(enc))
    }

    @Test fun rangosConEmpates() = assertEquals(listOf(1.5, 1.5, 3.0), Calibration.ranks(listOf(1.0, 1.0, 2.0)))
}
