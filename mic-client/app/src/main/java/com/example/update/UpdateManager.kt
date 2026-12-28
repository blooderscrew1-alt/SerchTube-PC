package com.example.update

import android.app.Activity
import android.content.ClipData
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.core.content.FileProvider
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale

data class UpdateInfo(
    val versionCode: Long,
    val versionName: String,
    val apkUrl: String,
    val sha256: String,
    val notes: String
)

sealed interface UpdateState {
    data object Idle : UpdateState
    data object Checking : UpdateState
    data class Available(val info: UpdateInfo) : UpdateState
    data object UpToDate : UpdateState
    data class Downloading(
        val info: UpdateInfo,
        val progress: Int,
        val downloadedBytes: Long,
        val totalBytes: Long
    ) : UpdateState
    data class ReadyToInstall(val info: UpdateInfo, val file: File) : UpdateState
    data class PermissionRequired(val info: UpdateInfo, val file: File) : UpdateState
    data class Error(
        val message: String,
        val update: UpdateInfo? = null,
        val retryCheck: Boolean = false
    ) : UpdateState
}

/**
 * Actualizador único del proceso para Serch Mic Client.
 *
 * La comprobación automática se lanza desde MainActivity una sola vez por
 * inicio real de la activity. No hay temporizadores, sondeos ni comprobaciones
 * en onResume: volver del instalador o de segundo plano no vuelve a consultar
 * GitHub. La opción "Buscar actualización" es la única que consulta a demanda.
 */
object UpdateManager {
    private const val VERSION_URL =
        "https://raw.githubusercontent.com/blooderscrew1-alt/SerchTube-PC/main/public/mic-client-version.json"
    private const val UPDATE_DIR = "updates"
    private const val APK_MIME = "application/vnd.android.package-archive"
    private const val MAX_METADATA_BYTES = 32 * 1024
    private const val MAX_APK_BYTES = 150L * 1024 * 1024

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val _state = MutableStateFlow<UpdateState>(UpdateState.Idle)
    val state: StateFlow<UpdateState> = _state.asStateFlow()

    private lateinit var appContext: Context
    private var pendingUpdate: UpdateInfo? = null
    private var operationJob: Job? = null

    /** Llamar solo al crear una activity nueva (savedInstanceState == null) o al recibir un nuevo lanzamiento. */
    fun onLaunch(context: Context) {
        init(context)
        checkForUpdates(manual = false)
    }

    fun checkManually(context: Context) {
        init(context)
        checkForUpdates(manual = true)
    }

    private fun init(context: Context) {
        appContext = context.applicationContext
    }

    fun dismiss() {
        when (_state.value) {
            is UpdateState.Checking, is UpdateState.Downloading -> Unit
            else -> _state.value = UpdateState.Idle
        }
    }

    /** Solo cambia el estado de permiso; no realiza ninguna consulta a GitHub. */
    fun onAppResumed(context: Context) {
        val current = _state.value
        if (current is UpdateState.PermissionRequired && canInstallPackages(context)) {
            _state.value = UpdateState.ReadyToInstall(current.info, current.file)
        }
    }

    private fun checkForUpdates(manual: Boolean) {
        if (_state.value is UpdateState.Checking || _state.value is UpdateState.Downloading) return
        pendingUpdate = null
        _state.value = if (manual) UpdateState.Checking else UpdateState.Idle
        operationJob?.cancel()
        operationJob = scope.launch {
            try {
                val found = withContext(Dispatchers.IO) { fetchLatestUpdate(appContext) }
                if (found != null) {
                    pendingUpdate = found
                    _state.value = UpdateState.Available(found)
                } else {
                    _state.value = if (manual) UpdateState.UpToDate else UpdateState.Idle
                }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                _state.value = if (manual) {
                    UpdateState.Error(
                        "No se pudo comprobar si hay una actualización. Revisa tu conexión e inténtalo de nuevo.",
                        retryCheck = true
                    )
                } else {
                    UpdateState.Idle
                }
            }
        }
    }

    fun downloadUpdate(context: Context) {
        init(context)
        if (_state.value is UpdateState.Downloading) return
        val info = pendingUpdate ?: (_state.value as? UpdateState.Available)?.info ?: return
        pendingUpdate = info
        _state.value = UpdateState.Downloading(info, 0, 0, 0)
        operationJob?.cancel()
        operationJob = scope.launch {
            try {
                val file = withContext(Dispatchers.IO) {
                    downloadApk(appContext, info) { downloaded, total ->
                        val percent = if (total > 0) {
                            ((downloaded * 100) / total).toInt().coerceIn(0, 100)
                        } else {
                            0
                        }
                        _state.value = UpdateState.Downloading(info, percent, downloaded, total)
                    }
                }
                _state.value = UpdateState.ReadyToInstall(info, file)
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (e: Exception) {
                _state.value = UpdateState.Error(
                    "No se pudo descargar la actualización. " +
                        (e.message ?: "Revisa tu conexión e inténtalo de nuevo."),
                    update = info
                )
            }
        }
    }

    fun installDownloaded(context: Context) {
        val ready = _state.value as? UpdateState.ReadyToInstall ?: return
        val activity = context.findActivity()
        if (activity == null) {
            _state.value = UpdateState.Error("No se pudo abrir el instalador de Android.", ready.info)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !activity.packageManager.canRequestPackageInstalls()
        ) {
            _state.value = UpdateState.PermissionRequired(ready.info, ready.file)
            openInstallPermissionSettings(activity)
            return
        }
        try {
            val uri = FileProvider.getUriForFile(
                activity,
                "${activity.packageName}.fileprovider",
                ready.file
            )
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, APK_MIME)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                clipData = ClipData.newRawUri("", uri)
            }
            activity.startActivity(intent)
        } catch (_: Exception) {
            _state.value = UpdateState.Error(
                "No se pudo abrir el instalador de Android. Inténtalo de nuevo.",
                ready.info
            )
        }
    }

    fun openInstallPermissionSettings(context: Context) {
        val current = _state.value as? UpdateState.PermissionRequired ?: return
        val activity = context.findActivity() ?: return
        try {
            activity.startActivity(
                Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:${activity.packageName}")
                )
            )
        } catch (_: Exception) {
            _state.value = UpdateState.Error(
                "No se pudo abrir el permiso de instalación. Actívalo en Ajustes de Android y vuelve a intentarlo.",
                current.info
            )
        }
    }

    private fun canInstallPackages(context: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
            context.packageManager.canRequestPackageInstalls()

    private fun Context.findActivity(): Activity? {
        var current: Context? = this
        while (current is ContextWrapper) {
            if (current is Activity) return current
            current = current.baseContext
        }
        return current as? Activity
    }

    private fun currentPackageInfo(context: Context): PackageInfo {
        @Suppress("DEPRECATION")
        return context.packageManager.getPackageInfo(context.packageName, 0)
    }

    private fun versionCode(info: PackageInfo): Long =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode else info.versionCode.toLong()

    /** Sigue redirecciones únicamente entre hosts HTTPS de GitHub. */
    private fun openGitHubConnection(rawUrl: String): HttpURLConnection {
        var current = rawUrl
        for (redirect in 0..5) {
            val url = URL(current)
            if (!url.protocol.equals("https", ignoreCase = true) || !UpdatePolicy.isAllowedGitHubHost(url.host)) {
                throw IOException("La dirección de descarga no pertenece a GitHub.")
            }
            val connection = url.openConnection() as HttpURLConnection
            connection.instanceFollowRedirects = false
            connection.connectTimeout = 10_000
            connection.readTimeout = 15_000
            connection.requestMethod = "GET"
            connection.setRequestProperty("User-Agent", "SerchMicClient-Android")
            val code = connection.responseCode
            if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                val location = connection.getHeaderField("Location")
                connection.disconnect()
                if (location.isNullOrBlank()) {
                    throw IOException("GitHub devolvió una redirección sin destino.")
                }
                current = URL(url, location).toString()
                continue
            }
            return connection
        }
        throw IOException("GitHub devolvió demasiadas redirecciones.")
    }

    /** Devuelve la versión publicada si es más nueva; null si ya estamos al día. */
    private fun fetchLatestUpdate(context: Context): UpdateInfo? {
        val connection = openGitHubConnection("$VERSION_URL?t=${System.currentTimeMillis()}")
        try {
            if (connection.responseCode != 200) throw IOException("GitHub no respondió correctamente.")
            val body = connection.inputStream.use { readUtf8Limited(it, MAX_METADATA_BYTES) }
            val json = JSONObject(body)
            val latestCode = json.optLong("versionCode", 0)
            if (!UpdatePolicy.isNewer(latestCode, versionCode(currentPackageInfo(context)))) return null

            var latestName = json.optString("versionName", "").trim()
            if (latestName.isEmpty()) latestName = latestCode.toString()
            val apkUrl = json.optString("apkUrl", "").trim()
            if (!UpdatePolicy.isAllowedApkUrl(apkUrl)) {
                throw IOException("La dirección del APK no es válida.")
            }
            val sha256 = json.optString("sha256", "").trim().lowercase(Locale.ROOT)
            if (!UpdatePolicy.isValidSha256(sha256)) {
                throw IOException("La actualización no incluye una huella SHA-256 válida.")
            }
            var notes = json.optString("notes", "").trim()
            if (notes.length > 500) notes = notes.take(500) + "…"
            return UpdateInfo(latestCode, latestName, apkUrl, sha256, notes)
        } finally {
            connection.disconnect()
        }
    }

    private fun readUtf8Limited(input: InputStream, limit: Int): String {
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(1024)
        while (true) {
            val read = input.read(buffer)
            if (read <= 0) break
            output.write(buffer, 0, read)
            if (output.size() > limit) throw IOException("Los datos de versión son demasiado grandes.")
        }
        return output.toString("UTF-8")
    }

    private fun downloadApk(
        context: Context,
        info: UpdateInfo,
        onProgress: (downloaded: Long, total: Long) -> Unit
    ): File {
        val dir = File(context.filesDir, UPDATE_DIR)
        if (!dir.exists() && !dir.mkdirs()) {
            throw IOException("No se pudo preparar la carpeta de actualizaciones.")
        }
        dir.listFiles()?.forEach { if (it.isFile) it.delete() }

        val safeName = info.versionName.replace(Regex("[^A-Za-z0-9._-]"), "_")
        val target = File(dir, "SerchMicClient-$safeName.apk")
        val part = File(dir, "descarga.apk.part")
        target.delete()
        part.delete()

        var success = false
        try {
            val connection = openGitHubConnection(info.apkUrl)
            try {
                if (connection.responseCode != 200) {
                    throw IOException("GitHub no permitió descargar la actualización.")
                }
                val total = connection.contentLengthLong
                if (total > MAX_APK_BYTES) throw IOException("El APK publicado es demasiado grande.")
                connection.inputStream.use { input ->
                    FileOutputStream(part).use { output ->
                        val buffer = ByteArray(16384)
                        var downloaded = 0L
                        var lastTick = 0L
                        while (true) {
                            val read = input.read(buffer)
                            if (read <= 0) break
                            downloaded += read
                            if (downloaded > MAX_APK_BYTES) throw IOException("El APK publicado es demasiado grande.")
                            output.write(buffer, 0, read)
                            val now = SystemClock.elapsedRealtime()
                            if (now - lastTick >= 150 || (total > 0 && downloaded >= total)) {
                                lastTick = now
                                onProgress(downloaded, total)
                            }
                        }
                    }
                }
            } finally {
                connection.disconnect()
            }

            if (!part.renameTo(target)) throw IOException("No se pudo guardar el APK descargado.")
            verifyDownloadedApk(context, target, info)
            success = true
            return target
        } finally {
            if (!success) {
                part.delete()
                target.delete()
            }
        }
    }

    private fun verifyDownloadedApk(context: Context, file: File, info: UpdateInfo) {
        if (!file.isFile || file.length() <= 0L) throw IOException("El APK descargado está vacío.")
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buffer = ByteArray(16384)
            while (true) {
                val read = input.read(buffer)
                if (read <= 0) break
                digest.update(buffer, 0, read)
            }
        }
        val actualHash = digest.digest().joinToString("") {
            (it.toInt() and 0xff).toString(16).padStart(2, '0')
        }
        if (!actualHash.equals(info.sha256, ignoreCase = true)) {
            throw IOException("El APK descargado no supera la verificación de integridad.")
        }

        val archive: PackageInfo? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.getPackageArchiveInfo(
                file.absolutePath,
                PackageManager.PackageInfoFlags.of(0)
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.getPackageArchiveInfo(file.absolutePath, 0)
        }
        if (archive == null || archive.packageName != context.packageName) {
            throw IOException("El archivo descargado no corresponde a Serch Mic Client.")
        }
        if (versionCode(archive) != info.versionCode) {
            throw IOException("La versión del APK descargado no coincide con la publicada.")
        }
    }
}
