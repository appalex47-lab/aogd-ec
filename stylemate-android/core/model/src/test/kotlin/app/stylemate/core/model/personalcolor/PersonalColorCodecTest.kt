package app.stylemate.core.model.personalcolor

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** C3.3 — la codificación del perfil derivado es exacta, estricta y solo contiene enums y números. */
class PersonalColorCodecTest {
    @Test fun vueltaCompletaDeTodosLosValoresYProcedencias() {
        for (p in Provenance.values()) for (c in listOf(0.0, 0.123456789012345, 0.75, 1.0)) {
            for (s in Subtone.values()) { val v = PersonalValue(s, p, c, Subtone.COOL); assertEquals(v, PersonalColorCodec.decode(PersonalColorCodec.encode(v), Subtone.values())) }
            for (s in SubSeason.values()) { val v = PersonalValue(s, p, c, null); assertEquals(v, PersonalColorCodec.decode(PersonalColorCodec.encode(v), SubSeason.values())) }
        }
        val none = PersonalValue<Season>(null, Provenance.UNAVAILABLE, 0.3)
        assertEquals(none, PersonalColorCodec.decode(PersonalColorCodec.encode(none), Season.values()))
    }
    @Test fun elTextoDeUnValorSoloTieneNombresDeEnumYNumeros() {
        val t = PersonalColorCodec.encode(PersonalValue(DepthLevel.DEEP, Provenance.CORRECTED, 1.0, DepthLevel.LIGHT))
        assertEquals("DEEP|CORRECTED|1.0|LIGHT", t)
    }
    @Test fun textosIlegiblesDevuelvenNullSinFallar() {
        listOf("", "x", "A|B|C", "WARM|DETECTED|0.5", "WARM|NOPE|0.5|", "WARM|DETECTED|abc|", "WARM|DETECTED|1.5|", "WARM|DETECTED|NaN|", "WARM|DETECTED|-0.1|", "ZZZ|DETECTED|0.5|", "WARM|DETECTED|0.5|ZZZ", "WARM|DETECTED|0.5||extra")
            .forEach { assertNull(PersonalColorCodec.decode(it, Subtone.values()), it) }
    }
    @Test fun rasgosDeclarados() {
        val d = DeclaredTraits(DeclaredEyeColor.HAZEL, DeclaredHairColor.RED, HairNature.PARTIALLY_DYED, MetalPreference.BOTH, Subtone.NEUTRAL_COOL)
        assertEquals(d, PersonalColorCodec.decodeDeclared(PersonalColorCodec.encode(d)))
        assertEquals(DeclaredTraits(), PersonalColorCodec.decodeDeclared(PersonalColorCodec.encode(DeclaredTraits())))
        assertNull(PersonalColorCodec.decodeDeclared("a|b")); assertNull(PersonalColorCodec.decodeDeclared("NOPE||||")); assertNull(PersonalColorCodec.decodeDeclared("||||INDETERMINATE"))
    }
    @Test fun elResultadoExponeLosValoresEfectivosParaRegenerarLaPaleta() {
        val x = PersonalColorAnalyzer.analyze(Syn.input(Syn.springLike()))
        assertNotNull(x.paletteInput); assertEquals(x.palette, PaletteBuilder.build(x.paletteInput!!))
        assertEquals(PaletteScope.FULL, x.paletteInput!!.scope)
        assertNull(PersonalColorAnalyzer.analyze(Syn.input(emptyList())).paletteInput)
        val p = x.toProfile(5); assertEquals(x.paletteInput, p.paletteInput); assertTrue(p.provisional)
    }
}
