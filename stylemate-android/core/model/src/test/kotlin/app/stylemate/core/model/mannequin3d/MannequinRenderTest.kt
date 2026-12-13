package app.stylemate.core.model.mannequin3d

import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import java.io.File
import javax.imageio.ImageIO
import kotlin.test.Test

/** Genera la evidencia visual (PNG) solo si existe la variable de entorno MANNEQUIN_RENDER_DIR. */
class MannequinRenderTest {
    private val dir = System.getenv("MANNEQUIN_RENDER_DIR")
    private fun save(name: String, im: java.awt.image.BufferedImage) { File(dir).mkdirs(); ImageIO.write(im, "png", File(dir, "$name.png")) }

    @Test fun `renders de evidencia`() {
        if (dir == null) return
        val builder = MannequinBuilder(MannequinAsset.loadFromResources())
        val m = builder.build(MannequinSpec.of(BodyShape.NEUTRAL, BodyBuild.REGULAR))
        val yaw34 = Math.toRadians(35.0).toFloat(); val side = Math.toRadians(90.0).toFloat()
        save("01_vistas", SoftRaster.sheet(listOf(SoftRaster.render(m, 0f), SoftRaster.render(m, yaw34), SoftRaster.render(m, side))))
        val b = m.bounds()
        fun close(name: String, cy: Float, half: Float, yaw: Float = 0f, cx: Float = 0f) = SoftRaster.render(m, yaw, 500, 500, cx = cx, cy = cy, half = half)
        save("02_cabeza", SoftRaster.sheet(listOf(close("f", 1.60f, 0.16f), close("t", 1.60f, 0.16f, yaw34), close("l", 1.60f, 0.16f, side))))
        save("03_hombros_axilas", SoftRaster.sheet(listOf(close("f", 1.35f, 0.30f), close("t", 1.35f, 0.30f, yaw34, 0.1f), close("l", 1.30f, 0.30f, side))))
        save("04_manos", SoftRaster.sheet(listOf(close("f", 0.80f, 0.22f, 0f, 0.25f), close("t", 0.80f, 0.22f, yaw34, 0.2f), close("l", 0.80f, 0.22f, side))))
        save("05_piernas_pies", SoftRaster.sheet(listOf(SoftRaster.render(m, 0f, 500, 500, cy = 0.45f, half = 0.55f), SoftRaster.render(m, yaw34, 500, 500, cy = 0.45f, half = 0.55f), SoftRaster.render(m, side, 500, 500, cy = 0.45f, half = 0.55f))))
        val shots = BodyBuild.entries.map { SoftRaster.render(builder.build(MannequinSpec.of(BodyShape.NEUTRAL, it)), 0f) }
        save("06_complexiones_neutra", SoftRaster.sheet(shots))
        for (shape in listOf(BodyShape.MASCULINE, BodyShape.FEMININE))
            save("07_complexiones_${shape.name.lowercase()}", SoftRaster.sheet(BodyBuild.entries.map { SoftRaster.render(builder.build(MannequinSpec.of(shape, it)), 0f) }))
        val mm = builder.build(MannequinSpec.of(BodyShape.MASCULINE, BodyBuild.REGULAR))
        save("08_cabeza_cuello_masculino", SoftRaster.sheet(listOf(0f, yaw34, side).map { SoftRaster.render(mm, it, 500, 500, cy = 1.55f, half = 0.22f) }))
        // P1 (cuerpo paramétrico por código) contra P2 (MakeHuman CC0 + morph targets + rig), misma cámara, luces y material
        val p1 = BodyMesh.build(BodyParams(BodyShape.NEUTRAL, BodyBuild.REGULAR))
        fun pair(mesh: Mesh) = listOf(SoftRaster.render(mesh, 0f), SoftRaster.render(mesh, yaw34), SoftRaster.render(mesh, side))
        save("09_comparativa_P1_vs_P2", SoftRaster.sheet(pair(p1) + pair(m), cols = 3))
        save("10_cuatro_complexiones_3_4", SoftRaster.sheet(BodyBuild.entries.map { SoftRaster.render(builder.build(MannequinSpec.of(BodyShape.NEUTRAL, it)), yaw34) }))
        save("11_boca_zoom", SoftRaster.sheet(listOf(0f, yaw34, side).map { SoftRaster.render(m, it, 500, 500, cy = 1.49f, half = 0.06f) }))
        save("12_cuello_zoom", SoftRaster.sheet(listOf(0f, yaw34, side, Math.PI.toFloat()).map { SoftRaster.render(m, it, 500, 500, cy = 1.40f, half = 0.10f) }))
        println("bounds " + b.toList())
    }
}
