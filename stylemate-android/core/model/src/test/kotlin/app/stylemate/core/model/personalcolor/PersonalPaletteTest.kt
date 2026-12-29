package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.personalcolor.Syn.eyes
import app.stylemate.core.model.personalcolor.Syn.hair
import app.stylemate.core.model.personalcolor.Syn.skin
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** C3.1 — la paleta se genera a partir de las dimensiones (rangos de luminosidad, croma y matiz coherentes), no de una tabla fija. */
class PersonalPaletteTest {
    private fun pal(w: Double?, d: Double?, i: Double?, k: Double?, scope: PaletteScope = PaletteScope.FULL, season: Season? = null, sub: SubSeason? = null, metal: MetalPreference? = null, conf: Double = 0.9) =
        PaletteBuilder.build(PaletteInput(w, conf, d, conf, i, conf, k, conf, season, sub, scope, metal))

    private fun hueDist(a: Double, b: Double) = abs(app.stylemate.core.model.personalcolor.angleDiff(a, b))

    @Test fun paletaCalidaUsaMaticesCalidosYFriaFrios() {
        val warm = pal(0.9, 0.5, 0.5, 0.5)!!; val cool = pal(-0.9, 0.5, 0.5, 0.5)!!
        warm.principals.forEach { assertTrue(it.hue in 25.0..150.0, "cálido ${it.hue}") }
        cool.principals.forEach { assertTrue(it.hue >= 230.0 || it.hue <= 10.0 || it.hue in 235.0..360.0, "frío ${it.hue}") }
        assertTrue(warm.neutrals[1].hue in 50.0..100.0); assertTrue(cool.neutrals[1].hue in 230.0..300.0)
        assertEquals(MetalPreference.GOLD, warm.metal); assertEquals(MetalPreference.SILVER, cool.metal)
    }
    @Test fun luminosidadDelPerfilMueveLaLuminosidadDeLaPaleta() {
        fun meanL(p: PersonalPalette) = p.principals.map { it.lightness }.average()
        assertTrue(meanL(pal(0.8, 0.1, 0.5, 0.5)!!) > meanL(pal(0.8, 0.5, 0.5, 0.5)!!) + 5)
        assertTrue(meanL(pal(0.8, 0.5, 0.5, 0.5)!!) > meanL(pal(0.8, 0.9, 0.5, 0.5)!!) + 5)
        val light = pal(0.8, 0.1, 0.5, 0.5)!!.neutrals; val deep = pal(0.8, 0.9, 0.5, 0.5)!!.neutrals
        assertTrue(light.indices.all { light[it].lightness > deep[it].lightness })
    }
    @Test fun saturacionDelPerfilMueveElCroma() {
        fun meanC(p: PersonalPalette) = (p.principals + p.secondaries).map { it.chroma }.average()
        assertTrue(meanC(pal(0.8, 0.5, 0.9, 0.5)!!) > meanC(pal(0.8, 0.5, 0.1, 0.5)!!) + 10)
    }
    @Test fun contrasteDelPerfilAmpliaLaSeparacionDeLuminosidad() {
        fun spread(p: PersonalPalette) = (p.principals + p.secondaries + p.accents).let { c -> c.maxOf { it.lightness } - c.minOf { it.lightness } }
        assertTrue(spread(pal(0.8, 0.5, 0.5, 0.95)!!) > spread(pal(0.8, 0.5, 0.5, 0.05)!!) + 5)
    }
    @Test fun neutrosDeBajoCroma() {
        listOf(0.9, -0.9).forEach { w -> pal(w, 0.5, 0.5, 0.5)!!.neutrals.forEach { assertTrue(it.chroma <= 16.0, "croma ${it.chroma}") } }
    }
    @Test fun colorYHexSonCoherentesYEnGamut() {
        val all = listOf(pal(0.9, 0.1, 0.9, 0.9)!!, pal(-0.9, 0.9, 0.1, 0.1)!!, pal(0.5, 0.5, 0.5, 0.5)!!).flatMap { it.all }
        assertTrue(all.isNotEmpty())
        all.forEach { c ->
            assertEquals("#%06X".format(c.rgb), c.hex); assertTrue(Regex("#[0-9A-F]{6}").matches(c.hex))
            assertEquals(c.lab, ColorLab.rgbToLab(c.rgb)); assertTrue(c.name.isNotBlank()); assertTrue(c.reason.isNotBlank()); assertTrue(c.confidence in 0.0..1.0)
        }
    }
    @Test fun elMatizSeConservaAlReducirElCromaPorGamut() {
        for (h in listOf(25.0, 80.0, 125.0, 255.0, 300.0, 340.0)) {
            val rgb = PaletteBuilder.lchToRgb(60.0, 40.0, h); val lab = ColorLab.rgbToLab(rgb)
            assertTrue(hueDist(lab.hue, h) < 6.0, "h=$h → ${lab.hue}"); assertEquals(60.0, lab.l, 1.5)
        }
        val extreme = ColorLab.rgbToLab(PaletteBuilder.lchToRgb(90.0, 80.0, 255.0)); assertTrue(extreme.chroma < 80.0)
    }
    @Test fun lasPrecaucionesNoSonProhibiciones() {
        val p = pal(0.8, 0.2, 0.3, 0.5)!!
        assertTrue(p.caution.isNotEmpty()); assertTrue(p.caution.all { it.category == PaletteCategory.CAUTION && it.usages.isEmpty() })
        assertTrue(p.caution.all { it.reason.contains("no una prohibición") })
        assertFalse(PaletteCategory.values().any { it.labelEs.contains("prohib", ignoreCase = true) || it.labelEs.contains("evitar", ignoreCase = true) })
        // la precaución es lo opuesto al perfil: perfil claro y suave → oscuro y saturado
        assertTrue(p.caution.all { it.lightness < 40 && it.chroma > 20 }) // el azul oscuro está limitado por el gamut sRGB (~25)
        val q = pal(0.8, 0.9, 0.9, 0.5)!!; assertTrue(q.caution.all { it.lightness > 75 && it.chroma < 25 })
    }
    @Test fun paletaReducidaSoloConNeutrosYPrincipales() {
        val p = pal(0.8, 0.5, 0.5, 0.5, scope = PaletteScope.REDUCED)!!
        assertEquals(PaletteScope.REDUCED, p.scope); assertTrue(p.secondaries.isEmpty() && p.accents.isEmpty() && p.caution.isEmpty())
        assertEquals(2, p.principals.size); assertTrue(p.notes.any { it.contains("reducida") }); assertTrue(p.combinations.isNotEmpty())
    }
    @Test fun sinSubtonoSoloNeutrosAcromaticos() {
        val p = pal(0.05, 0.5, 0.5, 0.5)!!
        assertEquals(PaletteScope.REDUCED, p.scope); assertTrue(p.principals.isEmpty()); assertTrue(p.neutrals.all { it.chroma <= 6.0 }); assertNull(p.metal)
        assertTrue(p.notes.any { it.contains("sin subtono fiable") })
        assertNull(pal(null, null, null, null))
    }
    @Test fun elMetalDeclaradoPrevaleceSobreLaSugerencia() {
        val p = pal(0.9, 0.5, 0.5, 0.5, metal = MetalPreference.SILVER)!!
        assertEquals(MetalPreference.SILVER, p.metal); assertTrue(p.notes.any { it.contains("prevalece") })
        assertEquals(MetalPreference.BOTH, pal(0.25, 0.5, 0.5, 0.5)!!.metal)
        assertEquals(MetalPreference.GOLD, pal(0.9, 0.5, 0.5, 0.5, metal = MetalPreference.NONE)!!.metal)
    }
    @Test fun laSubestacionInclinaSinCambiarLaFamilia() {
        val base = pal(0.8, 0.5, 0.5, 0.5, season = Season.SPRING)!!.principals.map { it.lightness }.average()
        val light = pal(0.8, 0.5, 0.5, 0.5, season = Season.SPRING, sub = SubSeason.LIGHT_SPRING)!!.principals.map { it.lightness }.average()
        assertTrue(light > base); assertTrue(pal(0.8, 0.5, 0.5, 0.5, season = Season.SPRING, sub = SubSeason.LIGHT_SPRING)!!.principals.all { it.hue in 25.0..150.0 })
    }
    @Test fun combinacionesUsanColoresDeLaPropiaPaleta() {
        val p = pal(-0.8, 0.4, 0.6, 0.6)!!; val all = p.all.toSet()
        assertTrue(p.combinations.isNotEmpty())
        p.combinations.forEach { c -> assertTrue(c.top in all && c.bottom in all && (c.accessory == null || c.accessory in all)); assertTrue(c.reason.isNotBlank()) }
    }
    @Test fun deterministaYNoEsUnaTablaFijaPorEstacion() {
        assertEquals(pal(0.8, 0.3, 0.6, 0.5), pal(0.8, 0.3, 0.6, 0.5))
        // dos perfiles de la MISMA estación con distintas dimensiones producen paletas distintas
        assertTrue(pal(0.9, 0.1, 0.9, 0.5, season = Season.SPRING)!!.principals.map { it.rgb } != pal(0.5, 0.35, 0.55, 0.5, season = Season.SPRING)!!.principals.map { it.rgb })
    }

    // ----------------------------------------------------------------------------------------- integrado con el analizador
    @Test fun paletaCompletaSoloConConfianzaAltaYEstacionFiable() {
        val x = PersonalColorAnalyzer.analyze(Syn.input(Syn.springLike()))
        assertEquals(ConfidenceTier.FULL, ConfidenceTier.of(x.confidence)); assertEquals(PaletteScope.FULL, x.palette!!.scope)
        assertTrue(x.palette!!.principals.all { it.relatedDimensions.isNotEmpty() })
    }
    @Test fun existeUnTramoProvisionalConPaletaReducida() {
        val scopes = (30..90 step 5).map { f ->
            val q = Syn.goodQuality.copy(focus = f / 100.0, clippedHighFraction = 0.04, shortSidePx = 500, lateralShadow = 7.0)
            PersonalColorAnalyzer.analyze(Syn.input(skin(70.0, 24.0, 66.0) + hair(40.0, 18.0, 66.0), q))
        }
        val provisional = scopes.filter { ConfidenceTier.of(it.confidence) == ConfidenceTier.PROVISIONAL }
        assertTrue(provisional.isNotEmpty(), "confianzas ${scopes.map { "%.2f".format(it.confidence) }}")
        provisional.forEach { assertEquals(PaletteScope.REDUCED, it.palette!!.scope) }
        scopes.filter { ConfidenceTier.of(it.confidence) == ConfidenceTier.INDETERMINATE }.forEach { assertNull(it.palette) }
    }
}
