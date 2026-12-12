package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.HairHabit
import app.stylemate.core.model.HairLength
import app.stylemate.core.model.HairTexture

/** Sugerencia de peinado: texto descriptivo, no una simulación (PRD §10.4). */
data class HairSuggestion(
    val name: String,
    val description: String,
    val reason: String,
    /** `false` = sugerencia general por falta de datos de cabello (`based_on_profile = 0`). */
    val basedOnProfile: Boolean,
)

data class HairInput(
    val length: HairLength? = null,
    val texture: HairTexture? = null,
    val habit: HairHabit? = null,
)

/**
 * Sugerencias de peinado por formalidad, clima y accesorios (Reglas §11.3). Solo propone lo viable por largo y
 * textura declarados; nunca asume rasgos no declarados ni mira fotografías.
 */
object HairAdvisor {
    private enum class Tone { POLISHED, NEAT, RELAXED }

    private data class Option(
        val name: String, val description: String, val tone: Tone,
        val lengths: Set<HairLength> = HairLength.entries.toSet(),
        val textures: Set<HairTexture> = HairTexture.entries.toSet(),
        val tied: Boolean = false,
        val hatFriendly: Boolean = true,
        val habit: HairHabit? = null,
    )

    private val longer = setOf(HairLength.MEDIUM, HairLength.LONG, HairLength.VERY_LONG)
    private val notShortest = HairLength.entries.toSet() - HairLength.VERY_SHORT
    private val smoothable = setOf(HairTexture.STRAIGHT, HairTexture.WAVY)

    private val options = listOf(
        Option("Recogido pulido", "Chongo o moño bajo, con el cabello bien peinado hacia atrás.", Tone.POLISHED, longer, tied = true, habit = HairHabit.TIED),
        Option("Liso hacia atrás", "Peinado hacia atrás con un poco de producto, limpio y definido.", Tone.POLISHED, notShortest, smoothable, habit = HairHabit.SLICKED),
        Option("Rizos definidos", "Rizos hidratados y definidos con gel o crema, sin esponjar.", Tone.POLISHED, notShortest, setOf(HairTexture.CURLY, HairTexture.COILY)),
        Option("Corte limpio y peinado", "Cabello ordenado con raya definida o peinado simple.", Tone.POLISHED, setOf(HairLength.VERY_SHORT, HairLength.SHORT)),
        Option("Media coleta", "Mitad recogido, mitad suelto; ordenado y cómodo.", Tone.NEAT, longer, tied = true, habit = HairHabit.TIED),
        Option("Trenza sencilla", "Una trenza lateral o de raíz, prolija.", Tone.NEAT, longer, setOf(HairTexture.STRAIGHT, HairTexture.WAVY, HairTexture.CURLY), tied = true, habit = HairHabit.BRAIDED),
        Option("Ondas suaves", "Ondas con textura moderada, sin exceso de producto.", Tone.NEAT, longer, setOf(HairTexture.STRAIGHT, HairTexture.WAVY), habit = HairHabit.LOOSE),
        Option("Peinado lateral ordenado", "Raya al lado y peinado simple con textura ligera.", Tone.NEAT, setOf(HairLength.VERY_SHORT, HairLength.SHORT, HairLength.MEDIUM), habit = HairHabit.SLICKED),
        Option("Natural con forma", "Tu textura natural, con un poco de crema para que se vea cuidada.", Tone.NEAT, notShortest, setOf(HairTexture.WAVY, HairTexture.CURLY, HairTexture.COILY), habit = HairHabit.TEXTURED),
        Option("Suelto natural", "Cabello suelto y natural.", Tone.RELAXED, longer, habit = HairHabit.LOOSE),
        Option("Texturizado", "Textura natural o despeinado ligero.", Tone.RELAXED, HairLength.entries.toSet() - HairLength.VERY_LONG, habit = HairHabit.TEXTURED),
        Option("Coleta o chongo casual", "Recogido sin apretar, cómodo para el día.", Tone.RELAXED, longer, tied = true, habit = HairHabit.TIED),
        Option("Trenzas o cola baja", "Opción práctica que se mantiene en su lugar.", Tone.RELAXED, longer, tied = true, habit = HairHabit.BRAIDED),
        Option("Corto práctico", "Cabello corto sin complicaciones, solo peinado con los dedos.", Tone.RELAXED, setOf(HairLength.VERY_SHORT, HairLength.SHORT), habit = HairHabit.TEXTURED),
    )

    fun suggest(
        hair: HairInput,
        effectiveFormality: Double,
        weather: Weather? = null,
        pieces: List<Piece> = emptyList(),
        max: Int = 3,
    ): List<HairSuggestion> {
        val tone = when { effectiveFormality >= 4.0 -> Tone.POLISHED; effectiveFormality >= 2.5 -> Tone.NEAT; else -> Tone.RELAXED }
        val hasHat = pieces.any { it.accessory == AccessoryCategory.HAT || it.accessory == AccessoryCategory.CAP }
        val wet = weather != null && (weather.rainProbability >= 0.5 || weather.windKmh >= 30.0)
        val hasData = hair.length != null || hair.texture != null

        val viable = options.filter {
            (hair.length == null || hair.length in it.lengths) && (hair.texture == null || hair.texture in it.textures)
        }
        // "Recogido" no se propone con cabello muy corto: ya lo excluye `lengths`; aquí se prioriza por contexto.
        val ranked = viable.sortedByDescending { o ->
            var s = 0.0
            s += when { o.tone == tone -> 3.0; adjacent(o.tone, tone) -> 1.0; else -> 0.0 }
            if (wet && o.tied) s += 2.0
            if (hasHat && o.hatFriendly) s += 0.5
            if (hair.habit != null && o.habit == hair.habit) s += 0.75
            s
        }.filter { it.tone == tone || adjacent(it.tone, tone) }

        val picks = ranked.take(max)
        val whyTone = when (tone) {
            Tone.POLISHED -> "Para un look formal conviene un peinado pulido."
            Tone.NEAT -> "Con este nivel de formalidad va bien algo ordenado, con algo de textura."
            Tone.RELAXED -> "Para un look casual funciona algo natural."
        }
        return picks.map { o ->
            val extras = buildList {
                if (wet) add(if (o.tied) "Recogido resiste mejor lluvia o viento." else "Con lluvia o viento puede desacomodarse.")
                if (hasHat) add("Es compatible con la gorra o sombrero del outfit.")
                if (hair.habit != null && o.habit == hair.habit) add("Se parece a tu peinado habitual.")
            }
            HairSuggestion(
                o.name, o.description, (listOf(whyTone) + extras).joinToString(" "),
                basedOnProfile = hasData,
            )
        }.let { list -> if (hasData) list else list.map { it.copy(reason = "Sugerencia general. " + it.reason) } }
    }

    private fun adjacent(a: Tone, b: Tone) = a != b && (a == Tone.NEAT || b == Tone.NEAT)
}
