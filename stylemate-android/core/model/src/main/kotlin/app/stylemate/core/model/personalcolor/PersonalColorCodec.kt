package app.stylemate.core.model.personalcolor

/**
 * Codificación textual compacta de los valores derivados (solo enums y números; sin texto libre, sin imagen). Estricta: un texto que no
 * se puede leer devuelve `null` (el repositorio lo trata como «sin perfil», nunca falla ni inventa un valor).
 */
object PersonalColorCodec {
    private const val SEP = "|"

    fun <T : Enum<T>> encode(v: PersonalValue<T>): String =
        listOf(v.value?.name.orEmpty(), v.provenance.name, v.confidence.toString(), v.detectedValue?.name.orEmpty()).joinToString(SEP)

    fun <T : Enum<T>> decode(text: String, values: Array<T>): PersonalValue<T>? {
        val p = text.split(SEP)
        if (p.size != 4) return null
        val prov = Provenance.values().firstOrNull { it.name == p[1] } ?: return null
        val conf = p[2].toDoubleOrNull()?.takeIf { it.isFinite() && it in 0.0..1.0 } ?: return null
        fun pick(n: String): T? = if (n.isEmpty()) null else values.firstOrNull { it.name == n }
        val value = pick(p[0]); val det = pick(p[3])
        if (p[0].isNotEmpty() && value == null) return null
        if (p[3].isNotEmpty() && det == null) return null
        return PersonalValue(value, prov, conf, det)
    }

    fun encode(d: DeclaredTraits): String =
        listOf(d.eyeColor?.name, d.hairColor?.name, d.hairNature?.name, d.metalPreference?.name, d.subtone?.name).joinToString(SEP) { it.orEmpty() }

    fun decodeDeclared(text: String): DeclaredTraits? {
        val p = text.split(SEP)
        if (p.size != 5) return null
        fun <T : Enum<T>> pick(n: String, values: Array<T>): Result<T?> = if (n.isEmpty()) Result.success(null) else values.firstOrNull { it.name == n }?.let { Result.success(it) } ?: Result.failure(IllegalArgumentException())
        return runCatching {
            DeclaredTraits(
                pick(p[0], DeclaredEyeColor.values()).getOrThrow(), pick(p[1], DeclaredHairColor.values()).getOrThrow(), pick(p[2], HairNature.values()).getOrThrow(),
                pick(p[3], MetalPreference.values()).getOrThrow(), pick(p[4], Subtone.values()).getOrThrow(),
            )
        }.getOrNull()
    }
}
