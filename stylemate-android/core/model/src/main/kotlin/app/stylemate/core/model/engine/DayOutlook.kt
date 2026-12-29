package app.stylemate.core.model.engine

import kotlin.math.round

/**
 * Lectura del resto del día en lenguaje llano, con horas: "hasta las 6 p. m. sin cambios; desde las 6 p. m. 70 % de lluvia".
 * Mira solo las horas que faltan (de la actual a las 22:00). Reglas simples y explicables.
 */
object DayOutlook {
    class Result(val story: String, val bring: List<String>, val strip: List<HourPoint>)

    const val RAIN = 0.5; const val MAYBE_RAIN = 0.3; const val WIND = 30.0
    private const val LAST_HOUR = 22

    fun hourLabel(h: Int): String = when (h) { 0 -> "12 a. m."; 12 -> "12 p. m."; in 1..11 -> "$h a. m."; else -> "${h - 12} p. m." }

    private class Event(val start: Int, val text: String)

    /** Tramos consecutivos de horas que cumplen [cond]: pares (inicio, fin) inclusive. */
    private fun runs(hours: List<HourPoint>, cond: (HourPoint) -> Boolean): List<Pair<Int, Int>> {
        val out = mutableListOf<Pair<Int, Int>>(); var start = -1; var prev = -1
        for (p in hours) {
            if (cond(p)) { if (start < 0) start = p.hour; prev = p.hour }
            else if (start >= 0) { out += start to prev; start = -1 }
        }
        if (start >= 0) out += start to prev
        return out
    }

    fun of(w: Weather, nowHour: Int): Result? {
        val rest = w.hourly.filter { it.hour in nowHour..LAST_HOUR }.sortedBy { it.hour }
        if (rest.size < 2) return null
        val events = mutableListOf<Event>()

        runs(rest) { it.rain >= RAIN }.firstOrNull()?.let { (a, b) ->
            val p = rest.filter { it.hour in a..b }.maxOf { it.rain }
            events += Event(a, if (a <= nowHour) "Hay ${pct(p)} % de lluvia${until(b, rest)}." else "Desde las ${hourLabel(a)} hay ${pct(p)} % de lluvia${until(b, rest)}.")
        } ?: runs(rest) { it.rain >= MAYBE_RAIN }.firstOrNull()?.let { (a, b) ->
            events += Event(a, "Desde las ${hourLabel(a)} podría llover${until(b, rest)}.")
        }
        runs(rest) { it.windKmh >= WIND }.firstOrNull()?.let { (a, b) ->
            val v = rest.filter { it.hour in a..b }.maxOf { it.windKmh }
            events += Event(a, if (a <= nowHour) "Hay viento fuerte (${round(v).toInt()} km/h)${until(b, rest)}." else "Desde las ${hourLabel(a)} habrá viento fuerte (${round(v).toInt()} km/h)${until(b, rest)}.")
        }
        val ref = rest.first().feelsC
        rest.firstOrNull { it.hour > nowHour && it.feelsC <= ref - 5 }?.let { p ->
            events += Event(p.hour, "A partir de las ${hourLabel(p.hour)} baja a ${round(p.feelsC).toInt()} °C.")
        }
        rest.maxByOrNull { it.feelsC }?.takeIf { it.feelsC >= 30 }?.let { p ->
            val (a, b) = runs(rest) { it.feelsC >= 30 }.first { p.hour in it.first..it.second }
            events += Event(a, "Entre las ${hourLabel(a)} y las ${hourLabel(b)} hace mucho calor (${round(p.feelsC).toInt()} °C).")
        }

        val sorted = events.sortedBy { it.start }.take(3)
        val story = buildString {
            val first = sorted.firstOrNull()
            if (first == null) append("Lo que resta del día se mantiene estable: sin lluvia ni viento fuerte.")
            else {
                if (first.start - nowHour >= 2) append("Hasta las ${hourLabel(first.start)} sin cambios. ")
                append(sorted.joinToString(" ") { it.text })
            }
        }

        val bring = mutableListOf<String>()
        val minFeels = rest.minOf { it.feelsC }
        when {
            minFeels < 3 -> bring += "Abrigo grueso, bufanda y guantes"
            minFeels < 10 -> bring += "Abrigo"
            minFeels < 17 && rest.first().feelsC - minFeels >= 3 || minFeels < 17 -> bring += "Chamarra o suéter"
        }
        val maxRain = rest.maxOf { it.rain }
        if (maxRain >= RAIN) bring += "Paraguas o impermeable" else if (maxRain >= MAYBE_RAIN) bring += "Paraguas por si acaso"
        if (rest.any { it.windKmh >= WIND }) bring += "Cortavientos"
        if (rest.maxOf { it.feelsC } >= 30) bring += "Agua y ropa ligera"

        val strip = listOf(nowHour, nowHour + 3, nowHour + 6, nowHour + 9).mapNotNull { h -> rest.firstOrNull { it.hour == h } }
        return Result(story, bring, strip)
    }

    private fun pct(p: Double) = round(p * 100).toInt()
    private fun until(end: Int, rest: List<HourPoint>): String =
        if (end >= (rest.lastOrNull()?.hour ?: end)) "" else " hasta las ${hourLabel(end + 1)}"
}
