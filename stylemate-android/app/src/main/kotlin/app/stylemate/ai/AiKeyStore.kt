package app.stylemate.ai

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import dagger.hilt.android.qualifiers.ApplicationContext
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Guarda la clave de la IA cifrada con una llave del Android Keystore (AES-GCM) que no sale del teléfono.
 * La clave nunca va en el APK, ni en el respaldo de la app, ni en registros. Si la llave se pierde (p. ej. al restaurar
 * en otro teléfono), la clave guardada deja de leerse y simplemente hay que escribirla otra vez.
 */
@Singleton
class AiKeyStore @Inject constructor(@ApplicationContext context: Context) {
    private val prefs = context.getSharedPreferences("ai_secure", Context.MODE_PRIVATE)

    fun has(): Boolean = prefs.contains(PREF) && get() != null

    fun get(): String? = runCatching {
        val raw = Base64.decode(prefs.getString(PREF, null) ?: return null, Base64.NO_WRAP)
        val iv = raw.copyOfRange(0, 12)
        val c = Cipher.getInstance(TRANSFORM).apply { init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, iv)) }
        String(c.doFinal(raw, 12, raw.size - 12), Charsets.UTF_8)
    }.getOrNull()

    fun save(secret: String) {
        val c = Cipher.getInstance(TRANSFORM).apply { init(Cipher.ENCRYPT_MODE, key()) }
        val ct = c.doFinal(secret.trim().toByteArray(Charsets.UTF_8))
        prefs.edit().putString(PREF, Base64.encodeToString(c.iv + ct, Base64.NO_WRAP)).apply()
    }

    fun clear() {
        prefs.edit().remove(PREF).apply()
        runCatching { KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.deleteEntry(ALIAS) }
    }

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(
                KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256).build()
            )
        }.generateKey()
    }

    private companion object { const val ALIAS = "stylemate_ai_key"; const val PREF = "cohere_key"; const val TRANSFORM = "AES/GCM/NoPadding" }
}
