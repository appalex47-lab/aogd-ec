package app.stylemate.core.data.repo

import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.PersonalColorProfileEntity
import app.stylemate.core.model.personalcolor.ContrastLevel
import app.stylemate.core.model.personalcolor.DepthLevel
import app.stylemate.core.model.personalcolor.IntensityLevel
import app.stylemate.core.model.personalcolor.PaletteBuilder
import app.stylemate.core.model.personalcolor.PaletteInput
import app.stylemate.core.model.personalcolor.PaletteScope
import app.stylemate.core.model.personalcolor.PersonalColorCodec
import app.stylemate.core.model.personalcolor.PersonalColorProfile
import app.stylemate.core.model.personalcolor.PersonalValue
import app.stylemate.core.model.personalcolor.Provenance
import app.stylemate.core.model.personalcolor.Season
import app.stylemate.core.model.personalcolor.SubSeason
import app.stylemate.core.model.personalcolor.Subtone
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext

/** Una corrección confirmada por la persona habría sido sobrescrita por un perfil nuevo: se rechaza en vez de perderla. */
class CorrectionOverwriteException(val fields: List<String>) : IllegalStateException("El análisis nuevo no conserva correcciones confirmadas: ${fields.joinToString()}")

/**
 * C3.3 — Persistencia local del perfil cromático personal **derivado**. Nunca recibe ni guarda imagen, miniatura ni píxeles (el modelo
 * `PersonalColorProfile` no los contiene). Una sola fila; las correcciones confirmadas por la persona no se sobrescriben; `deleteProfile()`
 * borra todo lo derivado y lo purga físicamente del archivo de la base (VACUUM + checkpoint del WAL).
 */
class PersonalColorRepository(private val db: AppDatabase) {
    private val dao get() = db.personalColorDao()

    suspend fun load(): PersonalColorProfile? = dao.get(ID)?.toProfile()
    fun observe(): Flow<PersonalColorProfile?> = dao.observe(ID).map { it?.toProfile() }

    /** Correcciones confirmadas vigentes: pásalas a cada nuevo análisis para que siempre prevalezcan. */
    suspend fun corrections() = load()?.corrections() ?: app.stylemate.core.model.personalcolor.UserCorrections()

    /**
     * Guarda el perfil. Si el guardado actual tiene un campo CORRECTED y el nuevo no lo conserva (mismo valor, también CORRECTED),
     * lanza [CorrectionOverwriteException] sin escribir nada: el camino correcto es analizar con `corrections()`.
     * [clearingCorrections] = `true` solo cuando la persona pidió **explícitamente** quitar sus correcciones.
     */
    suspend fun save(profile: PersonalColorProfile, clearingCorrections: Boolean = false) = withContext(Dispatchers.IO) {
        val prev = dao.get(ID)?.toProfile()
        if (prev != null && !clearingCorrections) {
            val lost = buildList {
                fun <T : Any> check(name: String, old: PersonalValue<T>, new: PersonalValue<T>) {
                    if (old.provenance == Provenance.CORRECTED && new.provenance != Provenance.CORRECTED) add(name)
                }
                check("subtone", prev.subtone, profile.subtone); check("depth", prev.depth, profile.depth); check("intensity", prev.intensity, profile.intensity)
                check("contrast", prev.contrast, profile.contrast); check("season", prev.season, profile.season); check("subSeason", prev.subSeason, profile.subSeason)
            }
            if (lost.isNotEmpty()) throw CorrectionOverwriteException(lost)
        }
        dao.upsert(profile.toEntity())
    }

    /** Borra todo el perfil derivado (y sus correcciones) y purga los datos del archivo: no quedan restos en páginas libres ni en el WAL. */
    suspend fun deleteProfile() = withContext(Dispatchers.IO) {
        dao.deleteAll()
        val sdb = db.openHelper.writableDatabase
        sdb.query("PRAGMA wal_checkpoint(TRUNCATE)").use { it.moveToFirst() }
        sdb.execSQL("VACUUM")
        sdb.query("PRAGMA wal_checkpoint(TRUNCATE)").use { it.moveToFirst() }
    }

    suspend fun hasProfile(): Boolean = dao.count() > 0

    // ------------------------------------------------------------------------------------------------ mapeo
    private fun PersonalColorProfile.toEntity(): PersonalColorProfileEntity {
        val pi = paletteInput
        return PersonalColorProfileEntity(
            id = ID,
            subtone = PersonalColorCodec.encode(subtone), depth = PersonalColorCodec.encode(depth), intensity = PersonalColorCodec.encode(intensity),
            contrast = PersonalColorCodec.encode(contrast), season = PersonalColorCodec.encode(season), subSeason = PersonalColorCodec.encode(subSeason),
            declared = PersonalColorCodec.encode(declared), confidence = confidence, algorithmVersion = algorithmVersion, provisional = provisional,
            analyzedAt = analyzedAtMillis, paletteScope = pi?.scope?.name,
            effWarmth = pi?.warmth, effWarmthConf = pi?.warmthConf ?: 0.0, effDepth = pi?.depth, effDepthConf = pi?.depthConf ?: 0.0,
            effIntensity = pi?.intensity, effIntensityConf = pi?.intensityConf ?: 0.0, effContrast = pi?.contrast, effContrastConf = pi?.contrastConf ?: 0.0,
        )
    }

    /** `null` si la fila no se puede leer (corrupta o de un formato desconocido): se trata como «sin perfil», nunca se inventa un valor. */
    private fun PersonalColorProfileEntity.toProfile(): PersonalColorProfile? {
        val st = PersonalColorCodec.decode(subtone, Subtone.values()) ?: return null
        val dp = PersonalColorCodec.decode(depth, DepthLevel.values()) ?: return null
        val it = PersonalColorCodec.decode(intensity, IntensityLevel.values()) ?: return null
        val ct = PersonalColorCodec.decode(contrast, ContrastLevel.values()) ?: return null
        val se = PersonalColorCodec.decode(season, Season.values()) ?: return null
        val ss = PersonalColorCodec.decode(subSeason, SubSeason.values()) ?: return null
        val decl = PersonalColorCodec.decodeDeclared(declared) ?: return null
        val scope = paletteScope?.let { s -> PaletteScope.values().firstOrNull { it.name == s } ?: return null }
        val pi = scope?.let {
            PaletteInput(effWarmth, effWarmthConf, effDepth, effDepthConf, effIntensity, effIntensityConf, effContrast, effContrastConf, se.value, ss.value, it, decl.metalPreference)
        }
        return PersonalColorProfile(st, dp, it, ct, se, ss, pi?.let(PaletteBuilder::build), confidence, decl, analyzedAt, algorithmVersion, provisional, pi)
    }

    companion object { const val ID = "self" }
}
