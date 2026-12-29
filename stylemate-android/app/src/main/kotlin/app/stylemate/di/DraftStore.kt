package app.stylemate.di

import android.content.Context
import android.net.Uri
import app.stylemate.core.model.Availability
import app.stylemate.core.model.Fit
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.GarmentForm
import app.stylemate.core.model.Material
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Season
import app.stylemate.core.model.Texture
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Borrador de la prenda en curso (UX/UI F-02): se guarda mientras el usuario llena el formulario y
 * sobrevive a que Android cierre la app. Un solo borrador a la vez; vive en almacenamiento privado.
 */
@Singleton
class DraftStore @Inject constructor(@dagger.hilt.android.qualifiers.ApplicationContext context: Context) {
    private val dir = File(context.filesDir, "drafts")
    private val json = File(dir, "draft.json")
    val photoFile = File(dir, "photo.jpg")

    val photoUri: Uri get() = Uri.fromFile(photoFile)

    fun exists(): Boolean = json.exists() && photoFile.exists()

    /** Copia la foto a la carpeta del borrador (la de caché la puede borrar el sistema). */
    fun adoptPhoto(source: File) {
        dir.mkdirs()
        if (source.canonicalPath != photoFile.canonicalPath) source.copyTo(photoFile, overwrite = true)
    }

    fun save(form: GarmentForm) {
        dir.mkdirs()
        val o = JSONObject()
            .put("category", form.category?.name).put("subcategory", form.subcategory)
            .put("primaryColor", form.primaryColor).put("pattern", form.pattern?.name)
            .put("material", form.material?.name).put("texture", form.texture?.name)
            .put("fit", form.fit?.name).put("formality", form.formality)
            .put("seasons", JSONArray(form.seasons.map { it.name }))
            .put("name", form.name).put("notes", form.notes)
            .put("availability", form.availability.name).put("isFavorite", form.isFavorite)
        val tmp = File(dir, "draft.json.part")
        tmp.writeText(o.toString())
        tmp.renameTo(json)
    }

    fun load(): GarmentForm? = runCatching {
        val o = JSONObject(json.readText())
        fun str(k: String) = if (o.isNull(k)) null else o.getString(k)
        fun <T : Enum<T>> enumOf(k: String, values: Array<T>) = str(k)?.let { n -> values.firstOrNull { it.name == n } }
        GarmentForm(
            category = enumOf("category", GarmentCategory.entries.toTypedArray()),
            subcategory = str("subcategory"),
            primaryColor = if (o.isNull("primaryColor")) null else o.getInt("primaryColor"),
            pattern = enumOf("pattern", Pattern.entries.toTypedArray()),
            material = enumOf("material", Material.entries.toTypedArray()),
            texture = enumOf("texture", Texture.entries.toTypedArray()),
            fit = enumOf("fit", Fit.entries.toTypedArray()),
            formality = if (o.isNull("formality")) null else o.getInt("formality"),
            seasons = o.optJSONArray("seasons")?.let { a -> (0 until a.length()).mapNotNull { i -> Season.entries.firstOrNull { it.name == a.getString(i) } }.toSet() }.orEmpty(),
            name = o.optString("name"), notes = o.optString("notes"),
            availability = enumOf("availability", Availability.entries.toTypedArray()) ?: Availability.AVAILABLE,
            isFavorite = o.optBoolean("isFavorite"),
        )
    }.getOrNull()

    fun clear() { dir.deleteRecursively() }
}
