package app.stylemate.core.model.photo

import kotlin.math.max
import kotlin.math.min

enum class QualityLevel(val labelEs: String) { ADEQUATE("Calidad adecuada"), ACCEPTABLE("Aceptable, con advertencia"), INSUFFICIENT("Calidad insuficiente") }

/** Los mensajes no usan términos técnicos (máscara, segmentación…): son para el usuario final. */
enum class QualityIssue(val message: String) {
    LOW_RESOLUTION("La fotografía tiene muy poca resolución. Prueba acercándote un poco o con la cámara principal."),
    BLURRY("La fotografía está un poco borrosa. Intenta tomarla nuevamente."),
    TOO_DARK("Hay poca luz. Prueba cerca de una ventana o con más iluminación."),
    TOO_BRIGHT("Hay demasiada luz y se pierden detalles. Prueba con una luz más suave."),
    SUBJECT_TOO_SMALL("La prenda se ve muy pequeña. Acércate para que ocupe más de la foto."),
    CUT_OFF("No alcanzamos a identificar toda la prenda. Intenta que quepa completa en la foto."),
    LOW_CONTRAST("La prenda se confunde con el fondo. Prueba con otra superficie."),
    MULTIPLE_ITEMS("Parece que hay varias prendas en la fotografía. Para mejores resultados, fotografía una por una."),
    COMPLEX_BACKGROUND("El fondo es complicado y puede quedar un recorte imperfecto. Revisa el resultado."),
    NO_SUBJECT("No logramos identificar la prenda. Prueba con otra superficie o con más luz."),
}

enum class Severity { WARNING, BLOCKING }

data class Finding(val issue: QualityIssue, val severity: Severity, val detail: String = "")

data class QualityReport(val level: QualityLevel, val findings: List<Finding>) {
    val messages: List<String> get() = findings.map { it.issue.message }
    companion object {
        fun of(findings: List<Finding>): QualityReport {
            val level = when {
                findings.any { it.severity == Severity.BLOCKING } -> QualityLevel.INSUFFICIENT
                findings.isNotEmpty() -> QualityLevel.ACCEPTABLE
                else -> QualityLevel.ADEQUATE
            }
            return QualityReport(level, findings.distinctBy { it.issue })
        }
    }
}

/**
 * Evaluación de calidad. Los umbrales son **iniciales** y se calibran con fotos reales de prendas (Módulo
 * fotográfico §15): por eso las constantes están juntas y con nombre.
 */
object PhotoQuality {
    const val MIN_SIDE_BLOCK = 400
    const val MIN_SIDE_WARN = 800
    const val FOCUS_BLOCK = 6.0
    const val FOCUS_WARN = 18.0
    const val LUMA_DARK_BLOCK = 25.0
    const val LUMA_DARK_WARN = 55.0
    const val LUMA_BRIGHT_WARN = 215.0
    const val SUBJECT_MIN_BLOCK = 0.04
    const val SUBJECT_MIN_WARN = 0.12
    const val EDGE_CUT_WARN = 0.06
    const val EDGE_CUT_BLOCK = 0.30
    const val MULTI_RATIO = 0.15
    const val CONTRAST_WARN = 14.0
    const val CONTRAST_BLOCK = 6.0

    /** Antes de segmentar: resolución original, enfoque e iluminación. `px` puede ser una copia reducida. */
    fun assessImage(px: Pixels, originalWidth: Int, originalHeight: Int): List<Finding> {
        val out = mutableListOf<Finding>()
        val side = min(originalWidth, originalHeight)
        if (side < MIN_SIDE_BLOCK) out += Finding(QualityIssue.LOW_RESOLUTION, Severity.BLOCKING, "lado menor $side px")
        else if (side < MIN_SIDE_WARN) out += Finding(QualityIssue.LOW_RESOLUTION, Severity.WARNING, "lado menor $side px")

        val gray = gray(px)
        val focus = focusMeasure(gray, px.width, px.height)
        if (focus < FOCUS_BLOCK) out += Finding(QualityIssue.BLURRY, Severity.BLOCKING, "enfoque %.1f".format(focus))
        else if (focus < FOCUS_WARN) out += Finding(QualityIssue.BLURRY, Severity.WARNING, "enfoque %.1f".format(focus))

        val mean = gray.average()
        if (mean < LUMA_DARK_BLOCK) out += Finding(QualityIssue.TOO_DARK, Severity.BLOCKING, "luma %.0f".format(mean))
        else if (mean < LUMA_DARK_WARN) out += Finding(QualityIssue.TOO_DARK, Severity.WARNING, "luma %.0f".format(mean))
        else if (mean > LUMA_BRIGHT_WARN) out += Finding(QualityIssue.TOO_BRIGHT, Severity.WARNING, "luma %.0f".format(mean))
        return out
    }

    /**
     * Enfoque: percentil 90 de la energía del Laplaciano por mosaicos de 16 px. Ignora zonas planas (una pared lisa
     * o una playera lisa no son "borrosas"), así que solo marca borroso si ni siquiera los bordes tienen nitidez.
     */
    fun focusMeasure(gray: DoubleArray, w: Int, h: Int): Double {
        if (w < 8 || h < 8) return 0.0
        val tile = 16
        val energies = ArrayList<Double>()
        var ty = 1
        while (ty + tile <= h - 1) {
            var tx = 1
            while (tx + tile <= w - 1) {
                var s = 0.0; var s2 = 0.0; var n = 0
                for (y in ty until ty + tile) for (x in tx until tx + tile) {
                    val i = y * w + x
                    val lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w]
                    s += lap; s2 += lap * lap; n++
                }
                energies += s2 / n - (s / n) * (s / n)
                tx += tile
            }
            ty += tile
        }
        if (energies.isEmpty()) return 0.0
        energies.sort()
        return energies[((energies.size - 1) * 0.9).toInt()]
    }

    /** Después de segmentar, con la máscara ya refinada (binaria). `backgroundConfidence` viene del proveedor, si lo da. */
    fun assessSubject(px: Pixels, subject: BooleanArray, backgroundConfidence: Double?): List<Finding> {
        val out = mutableListOf<Finding>()
        val w = px.width; val h = px.height
        val total = subject.count { it }
        val frac = total.toDouble() / (w * h)
        if (total == 0 || frac < 0.005) return listOf(Finding(QualityIssue.NO_SUBJECT, Severity.BLOCKING))
        if (frac < SUBJECT_MIN_BLOCK) out += Finding(QualityIssue.SUBJECT_TOO_SMALL, Severity.BLOCKING, "%.1f %% de la foto".format(frac * 100))
        else if (frac < SUBJECT_MIN_WARN) out += Finding(QualityIssue.SUBJECT_TOO_SMALL, Severity.WARNING, "%.1f %% de la foto".format(frac * 100))

        var onBorder = 0; var borderLen = 0
        fun check(x: Int, y: Int) { borderLen++; if (subject[y * w + x]) onBorder++ }
        for (x in 0 until w) { check(x, 0); check(x, h - 1) }
        for (y in 1 until h - 1) { check(0, y); check(w - 1, y) }
        val cut = onBorder.toDouble() / borderLen
        if (cut > EDGE_CUT_BLOCK) out += Finding(QualityIssue.CUT_OFF, Severity.BLOCKING, "%.0f %% del borde".format(cut * 100))
        else if (cut > EDGE_CUT_WARN) out += Finding(QualityIssue.CUT_OFF, Severity.WARNING, "%.0f %% del borde".format(cut * 100))

        val (_, comps) = MaskOps.components(subject, w, h)
        val big = comps.map { it.area }.sortedDescending()
        if (big.size >= 2 && big[1] >= big[0] * MULTI_RATIO) out += Finding(QualityIssue.MULTIPLE_ITEMS, Severity.WARNING, "${comps.count { it.area >= big[0] * MULTI_RATIO }} objetos")

        val contrast = subjectContrast(px, subject)
        if (contrast != null) {
            if (contrast < CONTRAST_BLOCK) out += Finding(QualityIssue.LOW_CONTRAST, Severity.BLOCKING, "contraste %.1f".format(contrast))
            else if (contrast < CONTRAST_WARN) out += Finding(QualityIssue.LOW_CONTRAST, Severity.WARNING, "contraste %.1f".format(contrast))
        }
        if (backgroundConfidence != null && backgroundConfidence < 0.5) out += Finding(QualityIssue.COMPLEX_BACKGROUND, Severity.WARNING, "confianza %.2f".format(backgroundConfidence))
        return out
    }

    /** Distancia media de color entre la prenda y una banda de fondo alrededor (aprox. en RGB ponderado, 0..~100). */
    fun subjectContrast(px: Pixels, subject: BooleanArray): Double? {
        val w = px.width; val h = px.height
        val near = MaskOps.dilate(subject, w, h, max(3, min(w, h) / 40))
        var sr = 0.0; var sg = 0.0; var sb = 0.0; var sn = 0
        var br = 0.0; var bg = 0.0; var bb = 0.0; var bn = 0
        val step = max(1, (w * h) / 60_000)
        var i = 0
        while (i < subject.size) {
            val c = px.argb[i]; val r = (c shr 16) and 255; val g = (c shr 8) and 255; val b = c and 255
            if (subject[i]) { sr += r; sg += g; sb += b; sn++ } else if (near[i]) { br += r; bg += g; bb += b; bn++ }
            i += step
        }
        if (sn == 0 || bn == 0) return null
        val dr = sr / sn - br / bn; val dg = sg / sn - bg / bn; val db = sb / sn - bb / bn
        // Ponderación perceptual simple (más peso al verde): 0..255 → aprox. 0..100.
        return kotlin.math.sqrt(0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) * 100.0 / 255.0 * 1.5
    }

    fun gray(px: Pixels): DoubleArray = DoubleArray(px.argb.size) {
        val c = px.argb[it]; 0.299 * ((c shr 16) and 255) + 0.587 * ((c shr 8) and 255) + 0.114 * (c and 255)
    }

    /** Cuando el resultado de la máscara no es confiable no se debe presentar como éxito (Módulo §2.12). */
    fun isUsable(report: QualityReport) = report.level != QualityLevel.INSUFFICIENT
}
