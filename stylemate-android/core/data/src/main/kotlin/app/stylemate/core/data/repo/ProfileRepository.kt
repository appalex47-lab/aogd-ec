package app.stylemate.core.data.repo

import androidx.room.withTransaction
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.ProfileColorPrefEntity
import app.stylemate.core.data.db.ProfileStyleEntity
import app.stylemate.core.data.db.UserProfileEntity
import app.stylemate.core.model.ClothingProfile
import app.stylemate.core.model.HairHabit
import app.stylemate.core.model.HairLength
import app.stylemate.core.model.HairTexture
import app.stylemate.core.model.StyleCode
import app.stylemate.core.model.UserProfile
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class ProfileRepository(private val db: AppDatabase) {
    private val dao get() = db.profileDao()

    fun observeProfile(): Flow<UserProfile?> = dao.observeProfile().map { it?.let { e -> load(e) } }

    suspend fun getProfile(): UserProfile? = dao.profile()?.let { load(it) }

    suspend fun save(profile: UserProfile) {
        require(profile.isComplete) { "El perfil necesita al menos un estilo" }
        db.withTransaction {
            val existing = dao.profile()
            dao.upsert(
                UserProfileEntity(
                    id = profile.id,
                    displayName = profile.displayName?.trim()?.takeIf { it.isNotEmpty() },
                    ageRange = existing?.ageRange,
                    clothingProfile = profile.clothingProfile.name,
                    fitPreference = existing?.fitPreference,
                    comfortLevel = existing?.comfortLevel,
                    hairLength = profile.hairLength?.name,
                    hairTexture = profile.hairTexture?.name,
                    hairStyleHabitual = profile.hairHabit?.name,
                    useProportionRules = existing?.useProportionRules ?: true,
                    createdAt = profile.createdAt,
                    updatedAt = profile.updatedAt,
                )
            )
            dao.deleteStyles(profile.id)
            dao.insertStyles(profile.styles.map { ProfileStyleEntity(profile.id, it.name) })
            dao.deleteColorPrefs(profile.id)
            dao.insertColorPrefs(
                profile.favoriteColors.map { ProfileColorPrefEntity(profile.id, it, "FAVORITE") } +
                    profile.avoidedColors.map { ProfileColorPrefEntity(profile.id, it, "AVOID") }
            )
        }
    }

    private suspend fun load(e: UserProfileEntity): UserProfile {
        val prefs = dao.colorPrefs(e.id)
        return UserProfile(
            id = e.id,
            displayName = e.displayName,
            clothingProfile = e.clothingProfile.toEnumOrNull<ClothingProfile>() ?: ClothingProfile.PREFER_NOT_TO_SAY,
            styles = dao.styles(e.id).mapNotNull { it.styleCode.toEnumOrNull<StyleCode>() }.toSet(),
            favoriteColors = prefs.filter { it.kind == "FAVORITE" }.map { it.colorRgb }.toSet(),
            avoidedColors = prefs.filter { it.kind == "AVOID" }.map { it.colorRgb }.toSet(),
            hairLength = e.hairLength.toEnumOrNull<HairLength>(),
            hairTexture = e.hairTexture.toEnumOrNull<HairTexture>(),
            hairHabit = e.hairStyleHabitual.toEnumOrNull<HairHabit>(),
            createdAt = e.createdAt,
            updatedAt = e.updatedAt,
        )
    }
}
