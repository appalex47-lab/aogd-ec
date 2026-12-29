package app.stylemate.core.model.engine

import kotlin.math.abs
import kotlin.math.sqrt

/** Etiquetas de problema que un revisor puede marcar en una propuesta. */
enum class ReviewIssue(val labelEs: String, val criterion: Criterion?) {
    COLOR("Color", Criterion.COLOR), OCCASION("Ocasión / formalidad", Criterion.OCCASION), STYLE("Estilo", Criterion.STYLE),
    MATERIALS("Materiales", Criterion.MATERIALS), PROPORTIONS("Proporciones", Criterion.PROPORTIONS),
    WEATHER("Clima", Criterion.WEATHER), PIECES("Combinación de piezas", null), OTHER("Otro", null)
}

/** Una revisión de un estilista sobre una propuesta generada. `criteria` guarda el puntaje del motor por criterio. */
data class ReviewRecord(
    val id: String,
    val reviewer: String,
    /** Calificación del revisor, 1 a 5. */
    val rating: Int,
    val engineTotal: Double,
    val quality: String,
    val occasion: String,
    val scheme: String,
    val pieces: String,
    val criteria: Map<Criterion, Double>,
    val issues: Set<ReviewIssue>,
    val comment: String,
    val rulesVersion: String,
    val createdAt: Long,
) {
    init { require(rating in 1..5) { "La calificación va de 1 a 5" } }

    /** Calificación del revisor llevada a la escala del motor [0, 1]. */
    val ratingScaled: Double get() = (rating - 1) / 4.0
}

data class Disagreement(val review: ReviewRecord, val gap: Double)

data class CalibrationReport(
    val count: Int,
    /** `null` si hay menos de 3 revisiones o no hay variación. */
    val pearson: Double?,
    val spearman: Double?,
    val meanAbsError: Double?,
    /** Revisiones con |motor − revisor| ≥ umbral, de mayor a menor diferencia. */
    val disagreements: List<Disagreement>,
    /** Correlación de cada criterio con la calificación del revisor (con ≥ 5 datos). */
    val byCriterion: Map<Criterion, Double>,
    /** Cuántas veces se marcó cada problema. */
    val issueCounts: Map<ReviewIssue, Int>,
    val reviewerCount: Int,
    /** Texto para el humano: qué mirar al ajustar pesos y umbrales (no se cambian solos). */
    val hints: List<String>,
)

/** Compara la puntuación del motor con las calificaciones de estilistas (Reglas §17, calibración inicial). */
object Calibration {
    const val DISAGREEMENT_GAP = 0.30
    const val MIN_FOR_CORRELATION = 3
    const val MIN_FOR_CRITERIA = 5

    fun analyze(reviews: List<ReviewRecord>): CalibrationReport {
        val n = reviews.size
        val engine = reviews.map { it.engineTotal }
        val human = reviews.map { it.ratingScaled }
        val pearson = if (n >= MIN_FOR_CORRELATION) pearson(engine, human) else null
        val spearman = if (n >= MIN_FOR_CORRELATION) pearson(ranks(engine), ranks(human)) else null
        val mae = if (n > 0) reviews.sumOf { abs(it.engineTotal - it.ratingScaled) } / n else null
        val dis = reviews.map { Disagreement(it, it.engineTotal - it.ratingScaled) }
            .filter { abs(it.gap) >= DISAGREEMENT_GAP }.sortedByDescending { abs(it.gap) }
        val byCrit = Criterion.entries.mapNotNull { c ->
            val rows = reviews.filter { it.criteria[c] != null }
            if (rows.size < MIN_FOR_CRITERIA) null else pearson(rows.map { it.criteria.getValue(c) }, rows.map { it.ratingScaled })?.let { c to it }
        }.toMap()
        val issues = ReviewIssue.entries.associateWith { i -> reviews.count { i in it.issues } }.filterValues { it > 0 }

        val hints = buildList {
            if (n < 20) add("Hay pocas revisiones ($n). Los números sirven de guía, no de conclusión; la meta inicial es cerca de 100.")
            if (pearson != null && pearson < 0.5) add("La correlación entre el motor y los estilistas es baja (${"%.2f".format(pearson)}): revisa los casos de desacuerdo antes de tocar pesos.")
            val over = dis.count { it.gap > 0 }; val under = dis.count { it.gap < 0 }
            if (over >= 3 && over > under * 2) add("El motor puntúa más alto que los estilistas en $over casos: considera subir los umbrales de calidad.")
            if (under >= 3 && under > over * 2) add("El motor puntúa más bajo que los estilistas en $under casos: considera bajar los umbrales de calidad.")
            byCrit.filterValues { it < 0.1 }.keys.forEach { add("El criterio «${it.labelEs}» casi no se relaciona con la opinión de los estilistas; podría pesar menos o necesitar reglas distintas.") }
            issues.entries.sortedByDescending { it.value }.take(2).forEach { (i, c) ->
                if (c >= 3) add("Problema más marcado: «${i.labelEs}» ($c veces).")
            }
        }
        return CalibrationReport(n, pearson, spearman, mae, dis, byCrit, issues, reviews.map { it.reviewer }.distinct().size, hints)
    }

    fun pearson(x: List<Double>, y: List<Double>): Double? {
        if (x.size != y.size || x.size < 2) return null
        val mx = x.average(); val my = y.average()
        var sxy = 0.0; var sxx = 0.0; var syy = 0.0
        for (i in x.indices) { val dx = x[i] - mx; val dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy }
        if (sxx == 0.0 || syy == 0.0) return null
        return sxy / sqrt(sxx * syy)
    }

    /** Rangos con promedio en empates. */
    fun ranks(v: List<Double>): List<Double> {
        val order = v.indices.sortedBy { v[it] }
        val r = DoubleArray(v.size)
        var i = 0
        while (i < order.size) {
            var j = i
            while (j + 1 < order.size && v[order[j + 1]] == v[order[i]]) j++
            val avg = (i + j) / 2.0 + 1
            for (k in i..j) r[order[k]] = avg
            i = j + 1
        }
        return r.toList()
    }

    // CSV con comillas dobles escapadas; abre en Excel/Sheets.
    fun toCsv(reviews: List<ReviewRecord>): String {
        fun q(s: String) = "\"" + s.replace("\"", "\"\"").replace("\n", " ") + "\""
        val crit = Criterion.entries
        val header = listOf("id", "revisor", "calificacion_1_5", "puntuacion_motor", "calidad", "ocasion", "esquema", "piezas", "problemas", "comentario", "version_reglas", "fecha") +
            crit.map { "criterio_" + it.name.lowercase() }
        val lines = reviews.map { r ->
            (listOf(q(r.id), q(r.reviewer), r.rating.toString(), "%.3f".format(java.util.Locale.US, r.engineTotal), q(r.quality), q(r.occasion), q(r.scheme), q(r.pieces),
                q(r.issues.joinToString("|") { it.name }), q(r.comment), q(r.rulesVersion), r.createdAt.toString()) +
                crit.map { c -> r.criteria[c]?.let { "%.3f".format(java.util.Locale.US, it) } ?: "" }).joinToString(",")
        }
        return (listOf(header.joinToString(",")) + lines).joinToString("\n")
    }

    /** Serializa los puntajes por criterio para guardarlos en una columna de texto. */
    fun encodeCriteria(m: Map<Criterion, Double>) = m.entries.joinToString(";") { "${it.key.name}:${"%.4f".format(java.util.Locale.US, it.value)}" }
    fun decodeCriteria(s: String): Map<Criterion, Double> = s.split(';').mapNotNull { part ->
        val (k, v) = part.split(':').takeIf { it.size == 2 } ?: return@mapNotNull null
        val c = Criterion.entries.firstOrNull { it.name == k } ?: return@mapNotNull null
        v.toDoubleOrNull()?.let { c to it }
    }.toMap()
}
