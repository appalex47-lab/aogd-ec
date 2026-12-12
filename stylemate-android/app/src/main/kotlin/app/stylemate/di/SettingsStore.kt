package app.stylemate.di

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

/** Preferencias de aplicación (Modelo de datos §10). Las de IA llegan con la Fase 4. El único envío externo es el clima automático, con consentimiento. */
@Singleton
class SettingsStore @Inject constructor(@ApplicationContext private val context: Context) {
    private val onboardingKey = booleanPreferencesKey("onboarding_completed")

    private val weatherConsentKey = booleanPreferencesKey("weather_consent")
    private val reviewerKey = androidx.datastore.preferences.core.stringPreferencesKey("reviewer_name")

    /** Consentimiento para el clima automático (envía ubicación aproximada a Open-Meteo). Apagado por defecto. */
    val weatherConsent: Flow<Boolean> = context.dataStore.data.map { it[weatherConsentKey] ?: false }
    suspend fun setWeatherConsent(value: Boolean) { context.dataStore.edit { it[weatherConsentKey] = value } }

    val reviewerName: Flow<String> = context.dataStore.data.map { it[reviewerKey].orEmpty() }
    suspend fun setReviewerName(value: String) { context.dataStore.edit { it[reviewerKey] = value } }

    private val photoGuideKey = booleanPreferencesKey("photo_guide_seen")
    val photoGuideSeen: Flow<Boolean> = context.dataStore.data.map { it[photoGuideKey] ?: false }
    suspend fun setPhotoGuideSeen() { context.dataStore.edit { it[photoGuideKey] = true } }

    private val trendsKey = androidx.datastore.preferences.core.stringSetPreferencesKey("selected_trends")
    /** Ids de tendencias que la persona eligió seguir. Vacío = ninguna influye. */
    val selectedTrends: Flow<Set<String>> = context.dataStore.data.map { it[trendsKey].orEmpty() }
    suspend fun toggleTrend(id: String) { context.dataStore.edit { val cur = it[trendsKey].orEmpty(); it[trendsKey] = if (id in cur) cur - id else cur + id } }

    private val trendsUrlKey = androidx.datastore.preferences.core.stringPreferencesKey("trends_update_url")
    /** Dirección (https) de un catálogo de tendencias actualizado. Vacía = solo el que viene en la app. */
    val trendsUrl: Flow<String> = context.dataStore.data.map { it[trendsUrlKey].orEmpty() }
    suspend fun setTrendsUrl(value: String) { context.dataStore.edit { it[trendsUrlKey] = value.trim() } }

    val onboardingCompleted: Flow<Boolean> = context.dataStore.data.map { it[onboardingKey] ?: false }

    suspend fun setOnboardingCompleted(value: Boolean) {
        context.dataStore.edit { it[onboardingKey] = value }
    }
}
