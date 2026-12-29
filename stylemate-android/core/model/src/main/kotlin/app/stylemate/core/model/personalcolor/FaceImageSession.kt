package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.photo.Pixels

/**
 * Sesión de imagen del rostro (solo en memoria). **No es serializable**, no se guarda en estado persistente y su `toString` no revela datos.
 * `close()` (cancelación, fin, error o salida de pantalla) pone a cero el arreglo de píxeles y suelta la referencia.
 */
class FaceImageSession(pixels: Pixels, val originalWidth: Int, val originalHeight: Int) : AutoCloseable {
    private var px: Pixels? = pixels
    val isClosed: Boolean get() = px == null
    val width: Int get() = px?.width ?: 0
    val height: Int get() = px?.height ?: 0

    private fun open(): Pixels = px ?: throw IllegalStateException("La sesión de imagen ya está cerrada")

    /** Acceso de solo lectura a los píxeles para mostrarlos en pantalla (la interfaz crea su propia copia y la libera). Falla si la sesión está cerrada. */
    fun <R> withPixels(block: (Pixels) -> R): R = block(open())

    fun locate(locator: FaceLocator): FaceLocation? = locator.locate(open())

    /** Imagen → solo estadísticas y métricas (sin píxeles). Los datos declarados y las correcciones se conservan tal cual. */
    fun measure(loc: FaceLocation, declared: DeclaredTraits = DeclaredTraits(), corrections: UserCorrections = UserCorrections(), capturedAtMillis: Long? = null): PersonalColorInput {
        val p = open()
        return PersonalColorInput(FaceRegionExtractor.extract(p, loc), ImageQualityAssessor.assess(p, loc, originalWidth, originalHeight), declared, corrections, capturedAtMillis)
    }

    fun analyze(loc: FaceLocation, declared: DeclaredTraits = DeclaredTraits(), corrections: UserCorrections = UserCorrections()): PersonalColorResult =
        PersonalColorAnalyzer.analyze(measure(loc, declared, corrections))

    override fun close() { px?.argb?.fill(0); px = null }
    override fun toString(): String = "FaceImageSession(closed=$isClosed)"
}
