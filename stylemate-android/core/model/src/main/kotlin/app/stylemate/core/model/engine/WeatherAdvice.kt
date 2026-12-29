package app.stylemate.core.model.engine


/** Recomendaciones de vestir según el clima del día. Reglas simples y explicables; no sustituyen al motor de outfits. */
object WeatherAdvice {
    class Summary(val headline: String, val tips: List<String>)

    fun label(band: WeatherBand) = when (band) {
        WeatherBand.VERY_HOT -> "mucho calor"; WeatherBand.HOT -> "calor"; WeatherBand.MILD -> "templado"
        WeatherBand.COOL -> "fresco"; WeatherBand.COLD -> "frío"; WeatherBand.VERY_COLD -> "mucho frío"
    }

    fun summarize(w: Weather, maxTips: Int = 4): Summary? {
        val ref = w.referenceC ?: return null
        val band = WeatherBand.of(ref)
        val tips = mutableListOf<String>()
        tips += when (band) {
            WeatherBand.VERY_HOT -> "Telas ligeras y frescas (lino, algodón) y colores claros. Evita las capas."
            WeatherBand.HOT -> "Prendas ligeras; manga corta o sin mangas."
            WeatherBand.MILD -> "Una capa ligera por si refresca más tarde."
            WeatherBand.COOL -> "Suéter, saco o chamarra ligera."
            WeatherBand.COLD -> "Abrigo y capas; cubre cuello y manos."
            WeatherBand.VERY_COLD -> "Abrigo grueso, capa térmica debajo, bufanda y guantes."
        }
        when {
            w.rainProbability >= 0.5 -> tips += "Va a llover: lleva paraguas o impermeable y evita gamuza y telas delicadas."
            w.rainProbability >= 0.3 -> tips += "Posible lluvia: ten un paraguas a la mano."
        }
        if (w.windKmh >= 30) tips += "Viento fuerte: una capa cortavientos ayuda; evita prendas muy sueltas."
        val min = w.minC; val max = w.maxC
        if (min != null && max != null && max - min >= 10) tips += "Hoy varía de ${kotlin.math.round(min).toInt()} a ${kotlin.math.round(max).toInt()} °C: viste por capas que puedas quitar."
        return Summary("${kotlin.math.round(ref).toInt()} °C, ${label(band)}", tips.take(maxTips))
    }
}
