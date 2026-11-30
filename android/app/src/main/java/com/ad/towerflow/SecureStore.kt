package com.ad.towerflow

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/**
 * Keystore-backed storage for the bearer token and the OAuth PKCE verifier.
 * If encrypted storage cannot be created, secrets are never persisted: legacy
 * plaintext values are cleared and the user simply signs in again.
 */
object SecureStore {
    const val KEY_TOKEN = "session_token"
    const val KEY_VERIFIER = "oauth_verifier"
    private const val FILE = "towerflow_secure"

    private fun encrypted(context: Context): SharedPreferences? = try {
        val masterKey = MasterKey.Builder(context.applicationContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            context.applicationContext,
            FILE,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    } catch (_: Exception) {
        null
    }

    private fun legacy(context: Context): SharedPreferences =
        // Activity.getPreferences(0) stores data in a file named after the activity.
        context.getSharedPreferences("MainActivity", Context.MODE_PRIVATE)

    fun get(context: Context, key: String): String = encrypted(context)?.getString(key, "").orEmpty()

    fun put(context: Context, key: String, value: String) {
        encrypted(context)?.edit()?.putString(key, value)?.apply()
        // Ensure a plaintext copy can never survive alongside the encrypted one.
        legacy(context).edit().remove(key).apply()
    }

    fun remove(context: Context, key: String) {
        encrypted(context)?.edit()?.remove(key)?.apply()
        legacy(context).edit().remove(key).apply()
    }

    /** Moves existing plaintext secrets into encrypted storage, then deletes the originals. */
    fun migrateLegacy(context: Context, legacyPrefs: SharedPreferences) {
        val oldToken = legacyPrefs.getString(KEY_TOKEN, null)
        val oldVerifier = legacyPrefs.getString(KEY_VERIFIER, null)
        if (oldToken == null && oldVerifier == null) return
        val editor = encrypted(context)?.edit()
        if (editor != null) {
            if (oldToken != null) editor.putString(KEY_TOKEN, oldToken)
            if (oldVerifier != null) editor.putString(KEY_VERIFIER, oldVerifier)
            editor.apply()
        }
        // If encrypted storage is unavailable, this clears the plaintext secrets,
        // forcing a fresh sign-in rather than leaving them exposed.
        legacyPrefs.edit().remove(KEY_TOKEN).remove(KEY_VERIFIER).apply()
    }
}
