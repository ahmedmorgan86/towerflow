package com.ad.towerflow

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.Button
import android.widget.TextView
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.Player
import androidx.media3.common.PlaybackException
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.datasource.HttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.hls.HlsMediaSource
import androidx.media3.ui.PlayerView
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

@androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
class CameraPlayerActivity : Activity() {
    private var player: ExoPlayer? = null
    private val worker = Executors.newSingleThreadExecutor()
    private val stopped = AtomicBoolean(false)
    private var session = ""
    private lateinit var origin: String
    private lateinit var token: String
    private lateinit var camera: String
    private lateinit var org: String

    /** media3 has no blanket setAllowRedirects(false); reject redirected media requests. */
    private class NoRedirectDataSource(private val delegate: HttpDataSource) : HttpDataSource by delegate {
        override fun open(dataSpec: DataSpec): Long {
            val length = delegate.open(dataSpec)
            val resolved = delegate.uri
            if (resolved != null && resolved != dataSpec.uri) {
                delegate.close()
                throw IOException("Camera media redirects are not allowed")
            }
            return length
        }
    }

    /** The intent origin must match the server origin configured in MainActivity. */
    private fun originAllowed(raw: String): Boolean {
        val incoming = try { URI(raw) } catch (_: Exception) { return false }
        val configuredRaw = getSharedPreferences("MainActivity", MODE_PRIVATE)
            .getString("base", "https://towerflow.vercel.app") ?: "https://towerflow.vercel.app"
        val configured = try { URI(configuredRaw) } catch (_: Exception) { return false }
        if (incoming.scheme != configured.scheme || incoming.host.isNullOrEmpty()) return false
        if (!incoming.host.equals(configured.host, ignoreCase = true) || incoming.port != configured.port) return false
        if (incoming.userInfo != null || incoming.query != null || incoming.fragment != null) return false
        if (!incoming.path.isNullOrEmpty() && incoming.path != "/") return false
        return when (incoming.scheme) {
            "https" -> true
            // Cleartext is only permitted for the local development hosts.
            "http" -> incoming.host.lowercase() in listOf("localhost", "10.0.2.2")
            else -> false
        }
    }

    private fun request(action: String, data: JSONObject): JSONObject {
        val connection = URL("$origin/api/cameras/$camera/$action?org=$org").openConnection() as HttpURLConnection
        try {
            connection.instanceFollowRedirects = false
            connection.requestMethod = "POST"
            connection.connectTimeout = 10000
            connection.readTimeout = 25000
            connection.setRequestProperty("Authorization", "Bearer $token")
            connection.setRequestProperty("X-TowerFlow-Client", "android")
            connection.setRequestProperty("Content-Type", "application/json")
            connection.doOutput = true
            connection.outputStream.use { it.write(data.toString().toByteArray()) }
            if (connection.responseCode !in 200..299) throw IllegalStateException("Camera unavailable or viewing permission expired")
            return JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        } finally {
            connection.disconnect()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        // Read everything first: the intent itself is sanitized immediately afterwards.
        val incomingOrigin = intent.getStringExtra("origin").orEmpty()
        val incomingToken = intent.getStringExtra("token").orEmpty()
        camera = intent.getStringExtra("camera").orEmpty()
        org = intent.getStringExtra("org").orEmpty()
        val arabic = intent.getBooleanExtra("arabic", true)
        setIntent(Intent())
        if (!originAllowed(incomingOrigin)
            || !Regex("[a-f0-9-]{36}").matches(camera)
            || !Regex("[a-f0-9-]{36}").matches(org)
            || !Regex("[a-f0-9]{64}").matches(incomingToken)
        ) {
            finish()
            return
        }
        origin = incomingOrigin.trimEnd('/')
        token = incomingToken
        val status = TextView(this).apply {
            text = if (arabic) "جارٍ تجهيز البث الآمن…" else "Preparing secure stream…"
            textSize = 17f
            setPadding(20, 20, 20, 20)
        }
        val video = PlayerView(this).apply {
            contentDescription = if (arabic) "بث الكاميرا المباشر" else "Live camera stream"
        }
        val stop = Button(this).apply {
            text = if (arabic) "إيقاف المشاهدة والعودة" else "Stop viewing and return"
            setOnClickListener { finish() }
        }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutDirection = if (arabic) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
            addView(status)
            addView(video, LinearLayout.LayoutParams(-1, 0, 1f))
            addView(stop)
        }
        status.textAlignment = if (arabic) View.TEXT_ALIGNMENT_VIEW_END else View.TEXT_ALIGNMENT_VIEW_START
        stop.contentDescription = stop.text
        setContentView(layout)
        worker.execute {
            try {
                val response = request("live", JSONObject())
                session = response.getString("id")
                if (stopped.get()) {
                    request("close", JSONObject().put("session_id", session))
                    return@execute
                }
                val path = response.getString("url")
                require(path.startsWith("/api/cameras/$camera/media/") && !path.startsWith("//"))
                runOnUiThread {
                    if (!stopped.get()) {
                        val baseFactory = DefaultHttpDataSource.Factory()
                            .setDefaultRequestProperties(mapOf("Authorization" to "Bearer $token", "X-TowerFlow-Client" to "android"))
                            .setAllowCrossProtocolRedirects(false)
                        val factory = DataSource.Factory { NoRedirectDataSource(baseFactory.createDataSource()) }
                        val item = MediaItem.Builder().setUri(origin + path).setMimeType(MimeTypes.APPLICATION_M3U8).build()
                        player = ExoPlayer.Builder(this).build().also { p ->
                            video.player = p
                            p.addListener(object : Player.Listener {
                                override fun onPlayerError(error: PlaybackException) {
                                    status.text = if (arabic) "انقطع البث أو انتهت صلاحية المشاهدة. أعد فتح الكاميرا." else "Stream interrupted or access expired. Reopen the camera."
                                }
                            })
                            p.setMediaSource(HlsMediaSource.Factory(factory).createMediaSource(item))
                            p.prepare()
                            p.playWhenReady = true
                            status.text = if (arabic) "جلسة مشاهدة مؤقتة — خمس دقائق" else "Temporary viewing session — five minutes"
                        }
                    }
                }
            } catch (_: Exception) {
                runOnUiThread {
                    status.text = if (arabic) "تعذر تشغيل الكاميرا. تحقق من الاتصال والصلاحية والبوابة." else "Cannot start camera. Check connection, access and gateway."
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        stopped.set(false)
    }

    override fun onStop() {
        stopped.set(true)
        player?.release()
        player = null
        if (::origin.isInitialized && session.isNotEmpty()) {
            worker.execute { try { request("close", JSONObject().put("session_id", session)) } catch (_: Exception) {} }
        }
        super.onStop()
    }

    override fun onDestroy() {
        worker.shutdown()
        super.onDestroy()
    }
}
