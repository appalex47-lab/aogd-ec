package app.stylemate.core.model.engine

enum class BodyShape(val labelEs: String) { NEUTRAL("Neutra"), MASCULINE("Masculina"), FEMININE("Femenina") }
/** Complexión: ensancha o afina el cuerpo (y las prendas se acomodan a ese ancho); no cambia ningún dato de la prenda. */
enum class BodyBuild(val labelEs: String, val widthFactor: Float) { SLIM("Delgada", 0.92f), REGULAR("Media", 1.0f), ATHLETIC("Atlética", 1.04f), BROAD("Robusta", 1.10f) }
enum class HairStyle(val labelEs: String) { NONE("Sin cabello"), SHORT("Corto"), MEDIUM("Medio"), LONG("Largo") }

/** Tonos de piel (RGB) de claro a oscuro y colores de cabello. Son opciones ilustrativas, no una clasificación de la persona. */
object FigurePalette {
    val skin = listOf(0xF6DCC8, 0xEBC4A0, 0xD9A678, 0xB97F52, 0x8A5A38, 0x5E3B25)
    val skinNames = listOf("Muy claro", "Claro", "Medio claro", "Medio", "Oscuro", "Muy oscuro")
    val hair = listOf(0x1E1A18, 0x4A3222, 0x8B5A2B, 0xD8B56A, 0xA64B2A, 0x9A9A9A)
    val hairNames = listOf("Negro", "Castaño", "Café claro", "Rubio", "Pelirrojo", "Canoso")
}

/** Cómo se ve la figura. Todo es opcional y se guarda solo en el teléfono. */
data class FigureSpec(
    val body: BodyShape = BodyShape.NEUTRAL,
    val skin: Int = 2,
    val hairStyle: HairStyle = HairStyle.SHORT,
    val hairColor: Int = 1,
    val build: BodyBuild = BodyBuild.REGULAR,
) {
    val skinRgb: Int get() = FigurePalette.skin[skin.coerceIn(0, FigurePalette.skin.lastIndex)]
    val hairRgb: Int get() = FigurePalette.hair[hairColor.coerceIn(0, FigurePalette.hair.lastIndex)]
}

/**
 * Medidas del cuerpo, en unidades del lienzo del maniquí (ancho 1.0). Las zonas de las prendas ([MannequinLayout]) no
 * cambian con la silueta: solo cambia el cuerpo que queda debajo, y siempre cabe dentro de la zona de la parte de arriba.
 */
data class FigureGeometry(
    val shoulderHalf: Float, val waistHalf: Float, val hipHalf: Float, val neckHalf: Float,
    val upperArm: Float, val foreArm: Float, val thigh: Float, val calf: Float,
) {
    /** Ancho del cuerpo × [k]; el largo no cambia (la figura no se deforma hacia arriba o abajo). */
    fun scaled(k: Float) = if (k == 1f) this else copy(
        shoulderHalf = shoulderHalf * k, waistHalf = waistHalf * k, hipHalf = hipHalf * k, neckHalf = neckHalf,
        upperArm = upperArm * k, foreArm = foreArm * k, thigh = thigh * k, calf = calf * k,
    )

    companion object {
        fun of(body: BodyShape, build: BodyBuild) = of(body).scaled(build.widthFactor)
        fun of(body: BodyShape) = when (body) {
            BodyShape.MASCULINE -> FigureGeometry(0.235f, 0.155f, 0.160f, 0.045f, 0.085f, 0.068f, 0.100f, 0.062f)
            BodyShape.FEMININE -> FigureGeometry(0.190f, 0.130f, 0.185f, 0.036f, 0.066f, 0.054f, 0.098f, 0.056f)
            BodyShape.NEUTRAL -> FigureGeometry(0.210f, 0.145f, 0.168f, 0.040f, 0.074f, 0.060f, 0.098f, 0.058f)
        }
    }
}

/** Guarda y lee la figura como texto simple ("NEUTRAL|2|SHORT|1"); ante cualquier dato raro, usa la figura por defecto. */
object FigureCodec {
    fun encode(s: FigureSpec) = "${s.body.name}|${s.skin}|${s.hairStyle.name}|${s.hairColor}|${s.build.name}"
    fun decode(text: String?): FigureSpec {
        val p = text?.split("|") ?: return FigureSpec()
        if (p.size != 4 && p.size != 5) return FigureSpec()
        return runCatching {
            FigureSpec(
                BodyShape.valueOf(p[0]), p[1].toInt().coerceIn(0, FigurePalette.skin.lastIndex),
                HairStyle.valueOf(p[2]), p[3].toInt().coerceIn(0, FigurePalette.hair.lastIndex),
                if (p.size == 5) BodyBuild.valueOf(p[4]) else BodyBuild.REGULAR,
            )
        }.getOrDefault(FigureSpec())
    }
}
