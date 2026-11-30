package com.ad.towerflow

import android.content.Context
import android.os.Handler
import android.os.Looper
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.util.concurrent.Executors
import org.json.JSONObject

/**
 * Shared FCM device registration used both by MainActivity (after login/permission)
 * and by ResidentMessagingService.onNewToken (rotated tokens). Registration is only
 * attempted when an authenticated session exists in SecureStore.
 */
object PushRegistration {
    private const val DEVICE_PREFS = "push_device"
    private const val KEY_DEVICE_TOKEN = "token"
    private const val DEFAULT_BASE = "https://towerflow.vercel.app"
    private val worker = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())

    fun deviceToken(context: Context): String? =
        context.getSharedPreferences(DEVICE_PREFS, Context.MODE_PRIVATE).getString(KEY_DEVICE_TOKEN, null)

    fun saveDeviceToken(context: Context, token: String) {
        context.getSharedPreferences(DEVICE_PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DEVICE_TOKEN, token).apply()
    }

    /** Removes the cached FCM token so a rotated or revoked token is never reused. */
    fun clearDeviceToken(context: Context) {
        context.getSharedPreferences(DEVICE_PREFS, Context.MODE_PRIVATE).edit().remove(KEY_DEVICE_TOKEN).apply()
    }

    /** Never send the FCM token to a tampered or cleartext production origin. */
    private fun validatedOrigin(raw: String): String? {
        val uri = try { URI(raw) } catch (_: Exception) { return null }
        val host = uri.host.orEmpty().lowercase()
        val localDebug = host == "localhost" || host == "10.0.2.2"
        val clean = uri.rawPath.isNullOrEmpty() && uri.rawQuery.isNullOrEmpty() && uri.rawFragment.isNullOrEmpty() && uri.userInfo.isNullOrEmpty()
        if (!clean || host.isEmpty()) return null
        if (uri.scheme == "https") return uri.scheme + "://" + uri.authority
        if (localDebug && uri.scheme == "http") return uri.scheme + "://" + uri.authority
        return null
    }

    private fun baseUrl(context: Context): String =
        // MainActivity.getPreferences(0) stores the configured base under this file name.
        validatedOrigin(context.getSharedPreferences("MainActivity", Context.MODE_PRIVATE)
            .getString("base", DEFAULT_BASE) ?: DEFAULT_BASE) ?: DEFAULT_BASE

    /** Re-registers a rotated device token if the user is authenticated. */
    fun registerStored(context: Context, device: String) {
        val bearer = SecureStore.get(context.applicationContext, SecureStore.KEY_TOKEN)
        if (bearer.isEmpty()) return
        register(context, device, bearer)
    }

    fun register(context: Context, device: String, bearer: String, onResult: (Boolean) -> Unit = {}) {
        if (bearer.isEmpty() || device.isEmpty()) {
            main.post { onResult(false) }
            return
        }
        val url = baseUrl(context) + "/api/push/devices"
        worker.execute {
            var ok = false
            try {
                val connection = URL(url).openConnection() as HttpURLConnection
                try {
                    connection.requestMethod = "POST"
                    connection.connectTimeout = 15000
                    connection.readTimeout = 20000
                    connection.setRequestProperty("Content-Type", "application/json")
                    connection.setRequestProperty("X-TowerFlow-Client", "android")
                    connection.setRequestProperty("Authorization", "Bearer $bearer")
                    connection.doOutput = true
                    connection.outputStream.use {
                        it.write(JSONObject().put("token", device).toString().toByteArray(Charsets.UTF_8))
                    }
                    ok = connection.responseCode in 200..299
                } finally {
                    connection.disconnect()
                }
            } catch (_: Exception) {
                // Push registration is best-effort; never break the user's session.
            }
            main.post { onResult(ok) }
        }
    }
}
