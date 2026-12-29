package com.example.voice

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import androidx.core.app.NotificationCompat
import com.example.MainActivity
import com.example.ai.TtsSpeaker
import com.example.data.ClientSettings
import com.example.network.MeshNodeCoordinator
import com.example.network.RemoteClientHolder
import kotlin.math.roundToInt
import kotlin.math.sqrt
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class RemoteMicForegroundService : Service() {

    private val TAG = "RemoteMicService"
    private val NOTIFICATION_ID = 5050
    private val CHANNEL_ID = "serch_mic_client_channel"

    private val serviceJob = SupervisorJob()
    private val serviceScope = CoroutineScope(Dispatchers.Main + serviceJob)

    private lateinit var audioManager: AudioManager
    private lateinit var settings: ClientSettings

    private var speechRecognizer: SpeechRecognizer? = null
    private val mainHandler = Handler(Looper.getMainLooper())

    private var isListeningLoopActive = false
    private var isCurrentlyRecognizing = false
    private var isManualPushToTalk = false
    private var isPhysicalPttHolding = false
    private var accumulatedPttText = ""
    private var wasContinuousActiveBeforeManual = false
    private var isProcessingCommand = false
    private var pttFallbackRunnable: Runnable? = null

    @Volatile
    private var isCaptureCancelledByMesh = false
    @Volatile
    private var meshWinnerNodeName = ""
    @Volatile
    private var lastObservedRms = 0f

    // ─────────────────────────────────────────────────────────────────────────
    // DIAGNÓSTICO Y AUTORREPARACIÓN DEL MOTOR DE VOZ DEL SISTEMA
    // Muchos fabricantes (MIUI/HyperOS, EMUI, ColorOS...) traen por defecto un
    // servicio de reconocimiento propio que no devuelve texto con los extras
    // que usamos, mientras que la onda del micrófono SÍ se mueve (onRmsChanged).
    // Estas variables permiten detectar ese escenario, reportarlo en el registro
    // en pantalla y degradar el intento automáticamente.
    // ─────────────────────────────────────────────────────────────────────────
    /** Componente del motor de reconocimiento elegido (null = predeterminado del sistema). */
    private var recognizerComponent: ComponentName? = null

    /** Etiqueta legible del motor en uso para los registros. */
    private var recognizerEngineLabel: String = "predeterminado del sistema"

    /** 0 = intento completo, 1 = intento mínimo, 2 = intento mínimo + preferir offline. */
    private var recognizerProfile = 0

    /** Fallos consecutivos reales del motor (no cuentan los cierres por silencio). */
    private var recognizerFailureStreak = 0

    /** Total de fallos reales del motor desde el arranque de la escucha. */
    private var recognizerEngineFailures = 0

    /** Total de sesiones cerradas por silencio/ruido (funcionamiento normal). */
    private var recognizerSilentSessions = 0

    /** Nº de errores onError recibidos (para el registro). */
    private var recognizerErrorCount = 0

    /** Nº de eventos con texto devueltos por el motor. */
    private var recognizerTextEventCount = 0

    /** Marca de tiempo del último texto devuelto por el motor. */
    @Volatile
    private var lastRecognizerTextAt = 0L

    /** Marca de tiempo del último sonido relevante visto por el medidor del reconocedor. */
    @Volatile
    private var lastSpeechEnergyAt = 0L

    /** Momento en el que se pidió escucha al motor actual. */
    private var recognizerListeningSince = 0L

    /** Evita repetir el aviso de "motor sin respuesta" en bucle. */
    private var engineUnresponsiveWarned = false

    /** Indica si el chequeo periódico de salud del motor está programado. */
    private var engineHealthScheduled = false

    /** Si es true, se intenta primero el motor de Google (el más fiable en MIUI/HyperOS). */
    private var preferPreferredRecognizer = true

    private val preferredRecognizerPackages = listOf(
        "com.google.android.googlequicksearchbox",
        "com.google.android.tts",
        "com.google.android.apps.googleassistant"
    )

    private val engineHealthRunnable = object : Runnable {
        override fun run() {
            if (isListeningLoopActive && !isManualPushToTalk) {
                val now = System.currentTimeMillis()
                val reference = maxOf(lastRecognizerTextAt, recognizerListeningSince)
                val noTextForMs = if (reference > 0L) now - reference else 0L
                val hasRecentVoice = now - lastSpeechEnergyAt < 6000L

                if (!engineUnresponsiveWarned && hasRecentVoice && noTextForMs > 20000L) {
                    engineUnresponsiveWarned = true
                    val seconds = noTextForMs / 1000L
                    val diagnosis =
                        "⚠️ DIAGNÓSTICO DE VOZ: el micrófono capta sonido (la onda se mueve) pero el motor de voz " +
                        "'$recognizerEngineLabel' lleva ${seconds}s sin devolver texto (fallos=$recognizerEngineFailures, " +
                        "errores=$recognizerErrorCount, silencios=$recognizerSilentSessions, Android ${Build.VERSION.RELEASE}). " +
                        "En MIUI/HyperOS revisa: 1) Ajustes → Aplicaciones → Administrar aplicaciones → ⋮ → Aplicaciones predeterminadas " +
                        "→ Asistencia y entrada de voz → Entrada de voz = Google; 2) que 'Speech Services by Google' y la app 'Google' " +
                        "estén habilitadas y actualizadas, con el paquete de idioma español descargado; " +
                        "3) Ahorro de batería SIN restricciones + inicio automático + datos en segundo plano permitidos " +
                        "para esta app y para Google."
                    Log.w(TAG, diagnosis)
                    ClientStateHolder.addLog(diagnosis, isError = true)
                    ClientStateHolder.setMicState(
                        ClientMicState.LISTENING_STANDBY,
                        "⚠️ El motor de voz no responde en este teléfono (ver registro)"
                    )
                }
                mainHandler.postDelayed(this, 5000L)
            } else {
                mainHandler.postDelayed(this, 5000L)
            }
        }
    }

    private fun cancelActiveCaptureForMesh(winnerName: String, reason: String) {
        serviceScope.launch(Dispatchers.Main) {
            Log.i(TAG, "cancelActiveCaptureForMesh: Yielding capture to '$winnerName' ($reason)")
            isCaptureCancelledByMesh = true
            meshWinnerNodeName = winnerName
            isProcessingCommand = false

            try {
                speechRecognizer?.cancel()
            } catch (_: Exception) {}

            // Si este nodo ya estaba enviando audio al PC, corta la transmisión:
            // el ganador de la malla es el único que debe hablar con el Host.
            if (DirectMicStreamer.isStreaming) {
                DirectMicStreamer.stop()
                ClientStateHolder.addLog("[Sintonía Mesh] Transmisión de micrófono directo detenida (cedida a $winnerName)")
            }

            cancelWakeWordWindow(revertToStandby = true)
            ClientStateHolder.setPartialText("")
            ClientStateHolder.setRms(0f)
            ClientStateHolder.hideWakeWordPopup()
            ClientStateHolder.setMicState(
                ClientMicState.LISTENING_STANDBY,
                "🛰️ Sintonía Mesh: Cediendo a $winnerName"
            )
            ClientStateHolder.addLog("[Sintonía Mesh] Captura cancelada en este nodo (atendiendo '$winnerName')")
            scheduleNextRecognition(400L)
        }
    }

    // Wake word active window (configurable seconds to receive command after wake word)
    private var isWakeWordActiveWindow = false
    private var wakeWordWindowExpiryTime = 0L

    private val wakeWindowTickerRunnable: Runnable = object : Runnable {
        override fun run() {
            if (isWakeWordActiveWindow && isListeningLoopActive) {
                val now = System.currentTimeMillis()
                if (now < wakeWordWindowExpiryTime) {
                    val remainingSecs = (((wakeWordWindowExpiryTime - now) + 999L) / 1000L).toInt().coerceAtLeast(1)
                    ClientStateHolder.setWakeWindowState(true, remainingSecs)
                    ClientStateHolder.setMicState(
                        ClientMicState.RECORDING_SPEECH,
                        "✨ Te escucho... Di tu orden (ej: 'Pon Queen', 'Pausa') [${remainingSecs}s]"
                    )
                    mainHandler.postDelayed(this, 1000L)
                } else {
                    cancelWakeWordWindow(revertToStandby = true)
                }
            }
        }
    }

    private val wakeWindowTimeoutRunnable = Runnable {
        if (isWakeWordActiveWindow) {
            cancelWakeWordWindow(revertToStandby = true)
        }
    }

    private fun cancelWakeWordWindow(revertToStandby: Boolean = true) {
        isWakeWordActiveWindow = false
        wakeWordWindowExpiryTime = 0L
        mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
        mainHandler.removeCallbacks(wakeWindowTickerRunnable)
        abandonTransientAudioFocus()
        ClientStateHolder.setWakeWindowState(false, 0)
        if (ClientStateHolder.state.value.wakeWordPopupPhase != WakeWordPopupPhase.SUCCESS) {
            ClientStateHolder.hideWakeWordPopup()
        }
        notifySignalState(false)
        ClientStateHolder.setRms(0f)
        ClientStateHolder.setPartialText("")

        if (revertToStandby && isListeningLoopActive && !isManualPushToTalk) {
            val defaultMsg = if (settings.directCommandsEnabled) {
                "🎤 Escuchando... ('${settings.wakeWord}' o comandos directos)"
            } else {
                "🎤 Escuchando: '${settings.wakeWord}'"
            }
            ClientStateHolder.setMicState(
                ClientMicState.LISTENING_STANDBY,
                defaultMsg
            )
        }
    }

    // Safety Watchdog to prevent SpeechRecognizer from hanging indefinitely
    private val WATCHDOG_TIMEOUT_MS = 10000L
    private val watchdogRunnable = Runnable {
        if (isListeningLoopActive && !isManualPushToTalk && !isWakeWordActiveWindow) {
            Log.w(TAG, "Watchdog triggered: restarting stalled SpeechRecognizer session")
            try {
                speechRecognizer?.cancel()
            } catch (_: Exception) {}
            isCurrentlyRecognizing = false
            isReadyForSpeechReceived = false
            startSpeechRecognitionSafely()
        }
    }

    // Startup / Readiness Watchdog to ensure SpeechRecognizer enters onReadyForSpeech immediately without stalls
    @Volatile
    private var isReadyForSpeechReceived = false
    @Volatile
    private var isStartingRecognition = false
    private var pendingStartRunnable: Runnable? = null

    private val READINESS_TIMEOUT_MS = 6500L
    private val readinessWatchdogRunnable = Runnable {
        if (isListeningLoopActive && !isManualPushToTalk && !isWakeWordActiveWindow && !isReadyForSpeechReceived) {
            Log.w(TAG, "Readiness watchdog: onReadyForSpeech was not received within 6.5s. Automatically recovering session...")
            ClientStateHolder.addLog("🔄 Sincronizando motor de voz en arranque...")
            try {
                speechRecognizer?.cancel()
                speechRecognizer?.destroy()
            } catch (_: Exception) {}
            speechRecognizer = null
            isCurrentlyRecognizing = false
            isStartingRecognition = false
            isReadyForSpeechReceived = false
            mainHandler.postDelayed({
                if (isListeningLoopActive && !isManualPushToTalk) {
                    initSpeechRecognizer()
                    startSpeechRecognitionSafely()
                }
            }, 200L)
        }
    }

    private fun scheduleReadinessWatchdog() {
        mainHandler.removeCallbacks(readinessWatchdogRunnable)
        mainHandler.postDelayed(readinessWatchdogRunnable, READINESS_TIMEOUT_MS)
    }

    private fun cancelReadinessWatchdog() {
        mainHandler.removeCallbacks(readinessWatchdogRunnable)
    }

    // Periodic Auto-Refresh / Keep-Alive cycle to prevent memory leaks and speech recognition lags over hours of use
    private val autoRefreshRunnable = object : Runnable {
        override fun run() {
            if (isListeningLoopActive && !isManualPushToTalk && !isWakeWordActiveWindow) {
                performEngineAutoRefresh("Auto-refresco programado (${settings.autoRefreshMinutes}m)", isAuto = true)
            }
            scheduleNextAutoRefresh()
        }
    }

    private fun scheduleNextAutoRefresh() {
        mainHandler.removeCallbacks(autoRefreshRunnable)
        if (settings.autoRefreshEnabled && settings.autoRefreshMinutes > 0 && isListeningLoopActive) {
            val intervalMs = settings.autoRefreshMinutes * 60 * 1000L
            Log.d(TAG, "Scheduling next engine auto-refresh in ${settings.autoRefreshMinutes} minutes ($intervalMs ms)")
            mainHandler.postDelayed(autoRefreshRunnable, intervalMs)
        }
    }

    private fun performEngineAutoRefresh(reason: String, isAuto: Boolean = false) {
        Log.i(TAG, "Performing speech engine and RAM refresh: $reason")
        try {
            speechRecognizer?.cancel()
            speechRecognizer?.destroy()
        } catch (_: Exception) {}
        speechRecognizer = null

        // Execute deep RAM and process optimization
        ClientStateHolder.performRamAndProcessOptimization(this, isAuto = isAuto)

        if (isListeningLoopActive && !isManualPushToTalk) {
            initSpeechRecognizer()
            scheduleNextRecognition(250L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "RemoteMicForegroundService onCreate")
        audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        settings = ClientSettings(this)

        configureAudioRouting()
        applyBeepSuppression(true)
        createNotificationChannel()
        TtsSpeaker.init(this)

        // Auto connect network client if enabled
        if (settings.autoConnectOnLaunch && settings.hostIp.isNotBlank()) {
            RemoteClientHolder.connect(this)
        }

        MeshNodeCoordinator.start(this)
        MeshNodeCoordinator.registerYieldListener { winnerName, reason ->
            cancelActiveCaptureForMesh(winnerName, reason)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action
        Log.d(TAG, "onStartCommand action=$action")

        when (action) {
            ACTION_STOP_SERVICE -> {
                stopListeningService()
                return START_NOT_STICKY
            }
            ACTION_START_MANUAL_PTT -> {
                startForegroundWithMicrophoneType()
                handleStartManualPtt()
                return START_STICKY
            }
            ACTION_STOP_MANUAL_PTT -> {
                handleStopManualPtt()
                return START_STICKY
            }
            ACTION_CANCEL_MANUAL_PTT -> {
                handleCancelManualPtt()
                return START_STICKY
            }
            ACTION_FORCE_REFRESH_ENGINE -> {
                performEngineAutoRefresh("Refresco manual de optimización")
                return START_STICKY
            }
            ACTION_ENSURE_LISTENING -> {
                startForegroundWithMicrophoneType()
                isListeningLoopActive = true
                isManualPushToTalk = false
                applyBeepSuppression(true)
                if (speechRecognizer == null || (!isCurrentlyRecognizing && !isStartingRecognition)) {
                    Log.i(TAG, "ACTION_ENSURE_LISTENING: Starting speech recognition session")
                    mainHandler.post {
                        if (speechRecognizer == null) {
                            initSpeechRecognizer()
                        }
                        startSpeechRecognitionSafely()
                    }
                }
                return START_STICKY
            }
        }

        startForegroundWithMicrophoneType()
        isListeningLoopActive = true
        isManualPushToTalk = false
        isWakeWordActiveWindow = false
        isProcessingCommand = false
        applyBeepSuppression(true)

        val standbyMsg = if (settings.directCommandsEnabled) {
            "🎤 Escuchando... ('${settings.wakeWord}' o comandos directos)"
        } else {
            "🎤 Escuchando: '${settings.wakeWord}'"
        }

        ClientStateHolder.updateState {
            it.copy(
                isServiceRunning = true,
                isPushToTalk = false,
                micState = ClientMicState.LISTENING_STANDBY,
                statusMessage = standbyMsg,
                wakeWord = settings.wakeWord,
                hostIp = settings.hostIp,
                hostPort = settings.hostPort,
                deviceAlias = settings.deviceAlias
            )
        }

        scheduleNextAutoRefresh()

        // If recognizer is already healthy and listening, avoid disrupting the session
        if (speechRecognizer != null && isCurrentlyRecognizing) {
            Log.i(TAG, "SpeechRecognizer is already active and recognizing, preserving session")
            return START_STICKY
        }

        resetRecognizerDiagnostics()

        pendingStartRunnable?.let { mainHandler.removeCallbacks(it) }
        val startRunnable = Runnable {
            if (isListeningLoopActive && !isManualPushToTalk) {
                if (speechRecognizer == null) {
                    initSpeechRecognizer()
                }
                startSpeechRecognitionSafely()
            }
        }
        pendingStartRunnable = startRunnable
        mainHandler.postDelayed(startRunnable, 200L)

        return START_STICKY
    }

    private fun handleStartManualPtt() {
        if (!isManualPushToTalk) {
            wasContinuousActiveBeforeManual = isListeningLoopActive
        }
        isManualPushToTalk = true
        isPhysicalPttHolding = true
        accumulatedPttText = ""
        isWakeWordActiveWindow = false
        mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
        mainHandler.removeCallbacks(wakeWindowTickerRunnable)
        resetWatchdog()
        requestTransientAudioFocus()

        ClientStateHolder.updateState {
            it.copy(
                isPushToTalk = true,
                micState = ClientMicState.RECORDING_SPEECH,
                statusMessage = "🎙️ Mantén pulsado y habla...",
                partialText = "",
                wakeWord = settings.wakeWord
            )
        }

        notifySignalState(true, "Entrada manual PTT")

        // Micrófono directo: mantener pulsado habla directamente por el micrófono del PC.
        val decision = MeshNodeCoordinator.claimWakeWord(lastObservedRms.coerceAtLeast(1.0f), "")
        if (decision is MeshNodeCoordinator.ArbitrationDecision.Yield) {
            Log.i(TAG, "MESH_SYNC: PTT cede a ${decision.winnerName} (${decision.reason})")
            isManualPushToTalk = false
            isPhysicalPttHolding = false
            ClientStateHolder.updateState {
                it.copy(
                    isPushToTalk = false,
                    micState = ClientMicState.LISTENING_STANDBY,
                    statusMessage = "Sintonía Mesh: cediendo a ${decision.winnerName}"
                )
            }
            ClientStateHolder.addLog("[Sintonía Mesh] PTT cancelado: cediendo a '${decision.winnerName}'.")
            return
        }
        if (!startDirectMicTransmission("ptt")) {
            finishManualPttNoMatch()
            ClientStateHolder.addLog("Micrófono directo no disponible (sin conexión con el PC)", isError = true)
        }
    }

    private fun handleStopManualPtt() {
        isPhysicalPttHolding = false

        // Micrófono directo: al soltar el botón se corta la transmisión hacia el PC.
        if (DirectMicStreamer.isStreaming) {
            ClientStateHolder.updateState { it.copy(statusMessage = "Deteniendo micrófono directo...") }
            DirectMicStreamer.stop()
            return
        }

        ClientStateHolder.updateState {
            it.copy(
                statusMessage = "⚡ Procesando orden de voz..."
            )
        }

        // Give Android SpeechRecognizer up to 650ms to complete acoustic decoding and emit onResults
        pttFallbackRunnable?.let { mainHandler.removeCallbacks(it) }
        val fallback = Runnable {
            if (isManualPushToTalk && !isPhysicalPttHolding && !isProcessingCommand) {
                if (accumulatedPttText.isNotBlank()) {
                    Log.d(TAG, "Processing accumulated PTT text upon release fallback: '$accumulatedPttText'")
                    handleRecognizedMatches(listOf(accumulatedPttText))
                } else {
                    finishManualPttNoMatch()
                }
            }
        }
        pttFallbackRunnable = fallback
        mainHandler.postDelayed(fallback, 650L)

        try {
            speechRecognizer?.stopListening()
        } catch (e: Exception) {
            Log.w(TAG, "Error stopping manual PTT: ${e.message}")
            if (accumulatedPttText.isNotBlank() && !isProcessingCommand) {
                handleRecognizedMatches(listOf(accumulatedPttText))
            } else if (!isProcessingCommand) {
                finishManualPttNoMatch()
            }
        }
    }

    private fun finishManualPttNoMatch() {
        pttFallbackRunnable?.let { mainHandler.removeCallbacks(it) }
        isManualPushToTalk = false
        isPhysicalPttHolding = false
        accumulatedPttText = ""
        notifySignalState(false)
        ClientStateHolder.updateState {
            it.copy(
                isPushToTalk = false,
                rmsLevel = 0f,
                partialText = "",
                statusMessage = "Sin voz detectada"
            )
        }

        if (wasContinuousActiveBeforeManual) {
            isListeningLoopActive = true
            val defMsg = if (settings.directCommandsEnabled) {
                "🎤 Escuchando... ('${settings.wakeWord}' o comandos directos)"
            } else {
                "🎤 Escuchando: '${settings.wakeWord}'"
            }
            ClientStateHolder.setMicState(
                ClientMicState.LISTENING_STANDBY,
                defMsg
            )
            scheduleNextRecognition(250L)
        } else {
            ClientStateHolder.setMicState(ClientMicState.IDLE_DISCONNECTED, "⏸️ Escucha en pausa")
        }
    }

    private fun handleCancelManualPtt() {
        pttFallbackRunnable?.let { mainHandler.removeCallbacks(it) }
        isManualPushToTalk = false
        isPhysicalPttHolding = false
        accumulatedPttText = ""
        isProcessingCommand = false
        resetWatchdog()
        notifySignalState(false)
        try {
            speechRecognizer?.cancel()
        } catch (_: Exception) {}
        if (DirectMicStreamer.isStreaming) {
            DirectMicStreamer.stop()
        }

        ClientStateHolder.updateState {
            it.copy(
                isPushToTalk = false,
                rmsLevel = 0f,
                partialText = ""
            )
        }

        if (wasContinuousActiveBeforeManual) {
            isListeningLoopActive = true
            ClientStateHolder.setMicState(
                ClientMicState.LISTENING_STANDBY,
                "Escuchando: '${settings.wakeWord}'"
            )
            scheduleNextRecognition(150L)
        } else {
            ClientStateHolder.setMicState(ClientMicState.IDLE_DISCONNECTED, "Entrada cancelada")
        }
    }

    private fun configureAudioRouting() {
        try {
            audioManager.mode = AudioManager.MODE_NORMAL
            audioManager.isSpeakerphoneOn = false
            if (audioManager.isBluetoothScoOn) {
                audioManager.isBluetoothScoOn = false
                audioManager.stopBluetoothSco()
            }
        } catch (e: Exception) {
            Log.w(TAG, "Audio routing config error: ${e.message}")
        }
    }

    private fun applyBeepSuppression(mute: Boolean) {
        if (!settings.muteRecognizerBeeps) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val mode = if (mute) AudioManager.ADJUST_MUTE else AudioManager.ADJUST_UNMUTE
                audioManager.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, mode, 0)
                audioManager.adjustStreamVolume(AudioManager.STREAM_SYSTEM, mode, 0)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Beep suppression error: ${e.message}")
        }
    }

    private fun startForegroundWithMicrophoneType() {
        val notification = buildForegroundNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            try {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                )
            } catch (e: Exception) {
                startForeground(NOTIFICATION_ID, notification)
            }
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun buildForegroundNotification(): Notification {
        val openAppIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingOpenApp = PendingIntent.getActivity(
            this,
            100,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, RemoteMicForegroundService::class.java).apply {
            action = ACTION_STOP_SERVICE
        }
        val pendingStop = PendingIntent.getService(
            this,
            101,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val wakeWord = settings.wakeWord
        val hostInfo = if (settings.hostIp.isNotBlank()) "Host: ${settings.hostIp}" else "Host no configurado"

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("serch mic client activo")
            .setContentText("Palabra: '$wakeWord' • $hostInfo")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setContentIntent(pendingOpenApp)
            .addAction(android.R.drawable.ic_media_pause, "Detener", pendingStop)
            .build()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Micrófono Remoto Cliente",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Mantiene la captura de micrófono en segundo plano"
                setShowBadge(false)
                setSound(null, null)
                enableVibration(false)
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    /**
     * Enumera los servicios de reconocimiento de voz visibles para la app.
     * El manifiesto ya declara <queries> para "android.speech.RecognitionService",
     * por lo que en Android 11+ estos paquetes son visibles.
     */
    private fun listRecognitionServices(): List<ComponentName> {
        return try {
            val pm = packageManager
            val intent = Intent("android.speech.RecognitionService")
            val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentServices(
                    intent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                pm.queryIntentServices(intent, PackageManager.MATCH_ALL)
            }
            resolved.mapNotNull { info ->
                val si = info.serviceInfo ?: return@mapNotNull null
                ComponentName(si.packageName, si.name)
            }
        } catch (e: Exception) {
            Log.w(TAG, "No se pudieron enumerar los servicios de reconocimiento: ${e.message}")
            emptyList()
        }
    }

    private fun pickPreferredRecognizerComponent(services: List<ComponentName>): ComponentName? {
        for (pkg in preferredRecognizerPackages) {
            services.firstOrNull { it.packageName == pkg }?.let { return it }
        }
        return null
    }

    private fun recognizerProfileName(profile: Int): String = when (profile) {
        0 -> "completo (idioma principal + idiomas adicionales)"
        1 -> "mínimo (solo idioma principal)"
        else -> "mínimo + preferir reconocimiento offline"
    }

    private fun recognizerErrorName(code: Int): String = when (code) {
        1 -> "ERROR_NETWORK_TIMEOUT"
        2 -> "ERROR_NETWORK (el motor no tiene red)"
        3 -> "ERROR_AUDIO (fallo de captura del reconocedor)"
        4 -> "ERROR_SERVER (el servicio de voz rechazó la petición)"
        5 -> "ERROR_CLIENT (sesión inválida o permiso)"
        6 -> "ERROR_SPEECH_TIMEOUT (fin por silencio)"
        7 -> "ERROR_NO_MATCH (fin por silencio/ruido)"
        8 -> "ERROR_RECOGNIZER_BUSY"
        9 -> "ERROR_INSUFFICIENT_PERMISSIONS"
        12 -> "ERROR_LANGUAGE_NOT_SUPPORTED"
        13 -> "ERROR_LANGUAGE_UNAVAILABLE"
        else -> "ERROR_CODE_$code"
    }

    /**
     * Construye la intención de reconocimiento según el perfil adaptativo actual.
     */
    private fun buildRecognizerIntent(): Intent {
        // El reconocedor solo se usa para detectar la palabra clave; el audio se
        // envía directo al PC, así que el idioma es siempre el del sistema.
        val primaryLanguage = "es-ES"

        return Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, packageName)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, primaryLanguage)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, primaryLanguage)
        }
    }

    /**
     * Si el motor acumula fallos seguidos, se simplifica el intento y, como último
     * recurso, se vuelve al motor predeterminado del sistema.
     */
    private fun escalateRecognizerProfile(reason: String) {
        if (recognizerProfile < 2) {
            recognizerProfile++
            recognizerFailureStreak = 0
            val message = "🔧 Motor de voz: reintentando en modo '${recognizerProfileName(recognizerProfile)}' por $reason"
            Log.w(TAG, message)
            ClientStateHolder.addLog(message)
            return
        }

        if (recognizerComponent != null) {
            recognizerComponent = null
            recognizerProfile = 0
            recognizerFailureStreak = 0
            preferPreferredRecognizer = false
            val message = "🔧 Motor de voz: volviendo al motor predeterminado del sistema por $reason"
            Log.w(TAG, message)
            ClientStateHolder.addLog(message)
            initSpeechRecognizer()
        }
    }

    /**
     * Registra que el motor SÍ está devolviendo texto (funciona) y lo refleja en el log en pantalla.
     */
    private fun registerRecognizerText(text: String, kind: String) {
        lastRecognizerTextAt = System.currentTimeMillis()
        recognizerTextEventCount++
        engineUnresponsiveWarned = false
        if (recognizerTextEventCount <= 5 || recognizerTextEventCount % 50 == 0) {
            ClientStateHolder.addLog("🗣️ Texto del motor ($kind): \"$text\"")
        }
    }

    private fun resetRecognizerDiagnostics() {
        recognizerFailureStreak = 0
        recognizerEngineFailures = 0
        recognizerSilentSessions = 0
        recognizerErrorCount = 0
        recognizerTextEventCount = 0
        lastRecognizerTextAt = 0L
        engineUnresponsiveWarned = false
        preferPreferredRecognizer = true
    }

    private fun scheduleEngineHealthCheck() {
        if (engineHealthScheduled) return
        engineHealthScheduled = true
        mainHandler.postDelayed(engineHealthRunnable, 5000L)
    }

    private fun initSpeechRecognizer() {
        try {
            if (speechRecognizer != null) {
                try {
                    speechRecognizer?.setRecognitionListener(null)
                    speechRecognizer?.cancel()
                    speechRecognizer?.destroy()
                } catch (_: Exception) {}
                speechRecognizer = null
            }

            if (!SpeechRecognizer.isRecognitionAvailable(this)) {
                ClientStateHolder.setMicState(
                    ClientMicState.COMMAND_ERROR,
                    "Reconocedor de voz no disponible en el sistema"
                )
                val missingMsg =
                    "❌ Este dispositivo no expone ningún servicio de reconocimiento de voz " +
                    "(Android ${Build.VERSION.RELEASE}, ${Build.MANUFACTURER} ${Build.MODEL}). " +
                    "Instala o habilita 'Speech Services by Google' y selecciónalo en " +
                    "Ajustes → Sistema → Idiomas e introducción → Entrada de voz."
                Log.e(TAG, missingMsg)
                ClientStateHolder.addLog(missingMsg, isError = true)
                return
            }

            var created: SpeechRecognizer? = null
            // Prioritize system default SpeechRecognizer (official and reliable on all OEMs)
            try {
                created = SpeechRecognizer.createSpeechRecognizer(this)
                recognizerComponent = null
                recognizerEngineLabel = "predeterminado del sistema"
            } catch (e: Exception) {
                Log.w(TAG, "Default SpeechRecognizer failed: ${e.message}")
            }

            // Fallback to explicit services only if system default fails
            if (created == null) {
                val services = listRecognitionServices()
                val chosen = services.firstOrNull { it.packageName == "com.google.android.googlequicksearchbox" }
                    ?: services.firstOrNull()
                if (chosen != null) {
                    try {
                        created = SpeechRecognizer.createSpeechRecognizer(this, chosen)
                        recognizerComponent = chosen
                        recognizerEngineLabel = chosen.packageName
                    } catch (e: Exception) {
                        Log.e(TAG, "Explicit SpeechRecognizer failed: ${e.message}", e)
                    }
                }
            }

            if (created != null) {
                speechRecognizer = created.apply { setRecognitionListener(createRecognitionListener()) }
                scheduleEngineHealthCheck()
                val engineMsg = "🎙️ Motor de voz en uso: $recognizerEngineLabel"
                Log.i(TAG, engineMsg)
                ClientStateHolder.addLog(engineMsg)
            } else {
                Log.e(TAG, "Could not create SpeechRecognizer instance")
                ClientStateHolder.addLog("⚠️ No se pudo inicializar el reconocedor de voz", isError = true)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to create SpeechRecognizer", e)
        }
    }

    private fun requestTransientAudioFocus() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val focusRequest = android.media.AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(
                        android.media.AudioAttributes.Builder()
                            .setUsage(android.media.AudioAttributes.USAGE_ASSISTANT)
                            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build()
                    )
                    .setAcceptsDelayedFocusGain(false)
                    .setOnAudioFocusChangeListener { focusChange ->
                        Log.d(TAG, "Audio focus change: $focusChange")
                    }
                    .build()
                audioManager.requestAudioFocus(focusRequest)
            } else {
                @Suppress("DEPRECATION")
                audioManager.requestAudioFocus(
                    null,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
                )
            }
            Log.d(TAG, "Requested Transient Audio Focus (Media Ducking Active)")
        } catch (e: Exception) {
            Log.w(TAG, "Error requesting audio focus: ${e.message}")
        }
    }

    private fun abandonTransientAudioFocus() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val focusRequest = android.media.AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).build()
                audioManager.abandonAudioFocusRequest(focusRequest)
            } else {
                @Suppress("DEPRECATION")
                audioManager.abandonAudioFocus(null)
            }
            Log.d(TAG, "Abandoned Audio Focus (Media Volume Restored)")
        } catch (e: Exception) {
            Log.w(TAG, "Error abandoning audio focus: ${e.message}")
        }
    }

    private fun startSpeechRecognitionSafely() {
        if (!isListeningLoopActive && !isManualPushToTalk) return
        if (DirectMicStreamer.isStreaming) {
            Log.d(TAG, "DirectMicStreamer activo; reconocimiento en pausa")
            return
        }
        if (isStartingRecognition) {
            Log.d(TAG, "startSpeechRecognitionSafely already in progress, skipping duplicate call")
            return
        }
        isStartingRecognition = true

        Log.i(TAG, "VOICE_STATE: WAKE_LISTENING")
        Log.i(TAG, "MIC_OWNER: SpeechRecognizer")

        try {
            if (speechRecognizer == null) {
                initSpeechRecognizer()
            }
            if (speechRecognizer == null) {
                Log.w(TAG, "SpeechRecognizer is null after init, aborting startSpeechRecognitionSafely")
                isStartingRecognition = false
                isCurrentlyRecognizing = false
                cancelReadinessWatchdog()
                return
            }

            // Only cancel if there was an active ongoing recognition
            if (isCurrentlyRecognizing) {
                try {
                    speechRecognizer?.cancel()
                } catch (_: Exception) {}
                isCurrentlyRecognizing = false
            }

            val intent = buildRecognizerIntent()
            recognizerListeningSince = System.currentTimeMillis()

            resetWatchdog()
            isReadyForSpeechReceived = false
            scheduleReadinessWatchdog()

            mainHandler.postDelayed({
                isStartingRecognition = false
                if (!isListeningLoopActive && !isManualPushToTalk) {
                    isCurrentlyRecognizing = false
                    cancelReadinessWatchdog()
                    return@postDelayed
                }
                try {
                    isCurrentlyRecognizing = true
                    speechRecognizer?.startListening(intent)
                } catch (e: Exception) {
                    Log.e(TAG, "Error starting speech recognition (delayed)", e)
                    isCurrentlyRecognizing = false
                    cancelReadinessWatchdog()
                    scheduleNextRecognition(350L)
                }
            }, 80L)
        } catch (e: Exception) {
            isStartingRecognition = false
            Log.e(TAG, "Error starting speech recognition", e)
            isCurrentlyRecognizing = false
            cancelReadinessWatchdog()
            scheduleNextRecognition(350L)
        }
    }

    private fun resetWatchdog() {
        mainHandler.removeCallbacks(watchdogRunnable)
        if (isListeningLoopActive && !isManualPushToTalk) {
            mainHandler.postDelayed(watchdogRunnable, WATCHDOG_TIMEOUT_MS)
        }
    }

    private fun scheduleNextRecognition(delayMillis: Long = 100L) {
        if (!isListeningLoopActive || isManualPushToTalk) return
        mainHandler.removeCallbacks(watchdogRunnable)
        mainHandler.postDelayed({
            if (isListeningLoopActive && !isManualPushToTalk) {
                startSpeechRecognitionSafely()
            }
        }, delayMillis)
    }

    private fun notifySignalState(isReceiving: Boolean, details: String = "") {
        val client = RemoteClientHolder.getClient(this)
        client.sendSignalState(
            isReceiving = isReceiving,
            details = details,
            hostIp = settings.hostIp,
            port = settings.hostPort
        )
    }

    private fun createRecognitionListener(): RecognitionListener {
        return object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) {
                isCurrentlyRecognizing = true
                isStartingRecognition = false
                isReadyForSpeechReceived = true
                cancelReadinessWatchdog()
                resetWatchdog()

                if (isWakeWordActiveWindow && System.currentTimeMillis() < wakeWordWindowExpiryTime) {
                    val remaining = (((wakeWordWindowExpiryTime - System.currentTimeMillis()) + 999L) / 1000L).toInt().coerceAtLeast(1)
                    ClientStateHolder.setWakeWindowState(true, remaining)
                    ClientStateHolder.setMicState(
                        ClientMicState.RECORDING_SPEECH,
                        "✨ Te escucho... Di tu orden (ej: 'Pon Queen', 'Pausa') [${remaining}s]"
                    )
                    return
                }

                val stateMessage = when {
                    isManualPushToTalk -> "🎤 Habla ahora..."
                    settings.directMicMode -> "🎙️ Escuchando '${settings.wakeWord}' → Micrófono directo al PC"
                    settings.directCommandsEnabled -> "🎤 Escuchando... ('${settings.wakeWord}' o comandos directos)"
                    else -> "🎤 Escuchando: '${settings.wakeWord}'"
                }

                ClientStateHolder.setMicState(
                    if (isManualPushToTalk) ClientMicState.RECORDING_SPEECH else ClientMicState.LISTENING_STANDBY,
                    stateMessage
                )
            }

            override fun onBeginningOfSpeech() {
                isReadyForSpeechReceived = true
                cancelReadinessWatchdog()
                resetWatchdog()
                if (isWakeWordActiveWindow) {
                    val extensionMs = maxOf(settings.wakeWindowSeconds * 1000L, 6000L)
                    wakeWordWindowExpiryTime = maxOf(wakeWordWindowExpiryTime, System.currentTimeMillis() + extensionMs)
                    mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
                    mainHandler.postDelayed(wakeWindowTimeoutRunnable, wakeWordWindowExpiryTime - System.currentTimeMillis())
                }
                if (isManualPushToTalk || isWakeWordActiveWindow) {
                    notifySignalState(true, if (isManualPushToTalk) "Entrada manual" else "Escuchando orden")
                    ClientStateHolder.setMicState(
                        ClientMicState.RECORDING_SPEECH,
                        "Capturando voz..."
                    )
                }
            }

            override fun onRmsChanged(rmsdB: Float) {
                if (rmsdB > 0.5f) {
                    isReadyForSpeechReceived = true
                    cancelReadinessWatchdog()
                    resetWatchdog()
                }
                // Señal de que el micrófono está captando sonido de verdad (la onda se mueve)
                if (rmsdB > 1.0f) {
                    lastSpeechEnergyAt = System.currentTimeMillis()
                }
                val normalized = ((rmsdB + 2f) / 1.2f).coerceIn(0f, 10f)
                lastObservedRms = normalized
                ClientStateHolder.setRms(normalized)
            }

            override fun onBufferReceived(buffer: ByteArray?) {
                isReadyForSpeechReceived = true
                cancelReadinessWatchdog()
            }

            override fun onEndOfSpeech() {
                if (isManualPushToTalk || isWakeWordActiveWindow) {
                    ClientStateHolder.setMicState(ClientMicState.RECORDING_SPEECH, "Procesando...")
                }
            }

            override fun onError(error: Int) {
                isCurrentlyRecognizing = false
                isStartingRecognition = false
                isReadyForSpeechReceived = false
                cancelReadinessWatchdog()
                resetWatchdog()

                // If user is STILL holding the manual PTT button, DO NOT ABORT! Seamlessly restart recognition so user's speech isn't cut off
                if (isManualPushToTalk && isPhysicalPttHolding) {
                    Log.d(TAG, "PTT recognizer pause/error ($error) while holding: seamlessly resuming recognition")
                    mainHandler.postDelayed({
                        if (isManualPushToTalk && isPhysicalPttHolding) {
                            startSpeechRecognitionSafely()
                        }
                    }, 150L)
                    return
                }

                // If user released the manual PTT button and recognizer finished with error:
                if (isManualPushToTalk && !isPhysicalPttHolding) {
                    if (accumulatedPttText.isNotBlank()) {
                        handleRecognizedMatches(listOf(accumulatedPttText))
                    } else {
                        finishManualPttNoMatch()
                    }
                    return
                }

                // If in active wake word window and time remains, restart seamlessly so user is not cut off and mic stays OPEN
                if (isWakeWordActiveWindow && System.currentTimeMillis() < wakeWordWindowExpiryTime) {
                    ClientStateHolder.updateState {
                        it.copy(rmsLevel = 0f, partialText = "")
                    }
                    if (isListeningLoopActive) {
                        scheduleNextRecognition(40L)
                    }
                    return
                }

                if (!isWakeWordActiveWindow && !isManualPushToTalk) {
                    notifySignalState(false)
                }

                ClientStateHolder.updateState {
                    it.copy(
                        rmsLevel = 0f,
                        partialText = ""
                    )
                }

                // ── Diagnóstico del motor de voz ───────────────────────────────
                // Los cierres por silencio (NO_MATCH / SPEECH_TIMEOUT) son normales
                // en escucha continua; solo los errores reales de motor indican
                // que el reconocedor del dispositivo no está funcionando.
                val isSilenceEnd = error == SpeechRecognizer.ERROR_NO_MATCH ||
                        error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                recognizerErrorCount++

                if (isSilenceEnd) {
                    recognizerSilentSessions++
                    if (recognizerSilentSessions <= 3) {
                        ClientStateHolder.addLog(
                            "🔇 Sesión cerrada por silencio (${recognizerErrorName(error)}) — el motor responde con normalidad."
                        )
                    }
                } else {
                    recognizerEngineFailures++
                    recognizerFailureStreak++
                    if (recognizerEngineFailures <= 10 || recognizerEngineFailures % 50 == 0) {
                        ClientStateHolder.addLog(
                            "⚠️ Fallo del motor de voz: ${recognizerErrorName(error)} " +
                            "(motor=$recognizerEngineLabel, modo=${recognizerProfileName(recognizerProfile)}, " +
                            "fallos seguidos=$recognizerFailureStreak)"
                        )
                    }
                    if (recognizerFailureStreak >= 5) {
                        val reason = recognizerErrorName(error)
                        recognizerFailureStreak = 0
                        escalateRecognizerProfile(reason)
                    }
                }

                if (isListeningLoopActive) {
                    if (isSilenceEnd) {
                        scheduleNextRecognition(100L)
                    } else if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                        try {
                            speechRecognizer?.cancel()
                            speechRecognizer?.destroy()
                        } catch (_: Exception) {}
                        speechRecognizer = null
                        isCurrentlyRecognizing = false
                        isStartingRecognition = false
                        initSpeechRecognizer()
                        scheduleNextRecognition(350L)
                    } else if (error == SpeechRecognizer.ERROR_CLIENT) {
                        recognizerFailureStreak++
                        if (recognizerFailureStreak >= 2) {
                            recognizerFailureStreak = 0
                            Log.w(TAG, "Persistent ERROR_CLIENT detected. Re-creating SpeechRecognizer instance...")
                            try {
                                speechRecognizer?.cancel()
                                speechRecognizer?.destroy()
                            } catch (_: Exception) {}
                            speechRecognizer = null
                            isCurrentlyRecognizing = false
                            isStartingRecognition = false
                            initSpeechRecognizer()
                            scheduleNextRecognition(500L)
                        } else {
                            scheduleNextRecognition(250L)
                        }
                    } else {
                        recognizerFailureStreak++
                        if (recognizerFailureStreak >= 3) {
                            recognizerFailureStreak = 0
                            try {
                                speechRecognizer?.cancel()
                                speechRecognizer?.destroy()
                            } catch (_: Exception) {}
                            speechRecognizer = null
                            isCurrentlyRecognizing = false
                            isStartingRecognition = false
                            initSpeechRecognizer()
                        }
                        val retryDelay = (200L * recognizerFailureStreak.coerceAtLeast(1)).coerceAtMost(2000L)
                        scheduleNextRecognition(retryDelay)
                    }
                }
            }

            override fun onResults(results: Bundle?) {
                isCurrentlyRecognizing = false
                isStartingRecognition = false
                isReadyForSpeechReceived = false
                cancelReadinessWatchdog()
                resetWatchdog()
                pttFallbackRunnable?.let { mainHandler.removeCallbacks(it) }

                val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) ?: arrayListOf()
                val text = matches.firstOrNull()?.trim() ?: ""
                if (text.isNotBlank()) {
                    registerRecognizerText(text, "final")
                    accumulatedPttText = text
                }

                if (isManualPushToTalk) {
                    if (isPhysicalPttHolding) {
                        // User is still holding the button: keep recognition active to let them complete speech
                        mainHandler.postDelayed({
                            if (isManualPushToTalk && isPhysicalPttHolding) {
                                startSpeechRecognitionSafely()
                            }
                        }, 150L)
                        return
                    } else {
                        // User has released the button: process results now
                        val candidateList = if (matches.isNotEmpty()) matches else if (accumulatedPttText.isNotBlank()) listOf(accumulatedPttText) else emptyList()
                        handleRecognizedMatches(candidateList)
                        return
                    }
                }

                handleRecognizedMatches(matches)
            }

            override fun onPartialResults(partialResults: Bundle?) {
                resetWatchdog()
                val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                val text = matches?.firstOrNull()?.trim() ?: ""
                if (text.isNotBlank()) {
                    registerRecognizerText(text, "parcial")
                    if (isManualPushToTalk) {
                        accumulatedPttText = text
                    }

                    val isWakeDetected = VoiceCommandEngine.isWakeWordDetected(text, settings.wakeWord)

                    // MODO INSTANTÁNEO DE ACTIVACIÓN DE MICRÓFONO DEL HOST:
                    // Si la opción está habilitada, al detectar la palabra clave enviamos de inmediato "activa tu micrófono"
                    // al Host sin grabar, transcribir ni procesar peticiones locales.
                    if (settings.directMicMode && !isManualPushToTalk) {
                        if (isWakeDetected) {
                            triggerInstantHostMicOnWakeWord(settings.wakeWord, text)
                        }
                        return
                    }

                    // 1. WAKE-WORD WINDOW TRIGGER:
                    // If wake word is heard in partial speech, duck/mute multimedia audio, open listening popup and keep window open
                    if (isWakeDetected && !isWakeWordActiveWindow) {
                        ClientStateHolder.addLog(
                            "✅ Palabra clave '${settings.wakeWord}' detectada en: \"$text\"",
                            isIncoming = true
                        )
                        isWakeWordActiveWindow = true
                        requestTransientAudioFocus()
                        val windowMs = settings.wakeWindowSeconds * 1000L
                        wakeWordWindowExpiryTime = System.currentTimeMillis() + windowMs
                        mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
                        mainHandler.removeCallbacks(wakeWindowTickerRunnable)
                        mainHandler.postDelayed(wakeWindowTimeoutRunnable, windowMs)
                        mainHandler.post(wakeWindowTickerRunnable)

                        ClientStateHolder.setWakeWindowState(true, settings.wakeWindowSeconds)
                        ClientStateHolder.showWakeWordPopup(isListening = true)
                        notifySignalState(true, "Palabra '${settings.wakeWord}' detectada")

                    }

                    if (isWakeWordActiveWindow) {
                        val extensionMs = maxOf(settings.wakeWindowSeconds * 1000L, 6000L)
                        wakeWordWindowExpiryTime = maxOf(wakeWordWindowExpiryTime, System.currentTimeMillis() + extensionMs)
                        mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
                        mainHandler.postDelayed(wakeWindowTimeoutRunnable, wakeWordWindowExpiryTime - System.currentTimeMillis())
                    }

                    // 2. ONLY UPDATE UI AND TEXT PREVIEW - DO NOT EXECUTE COMMANDS FROM PARTIAL SPEECH!
                    val isDirectMediaPartial = settings.directCommandsEnabled && VoiceCommandEngine.matchMediaCommand(text) != null
                    if (isManualPushToTalk || isWakeWordActiveWindow || isWakeDetected || isDirectMediaPartial) {
                        if (isManualPushToTalk && !ClientStateHolder.state.value.showWakeWordPopup) {
                            ClientStateHolder.showWakeWordPopup(isListening = true)
                        }
                        ClientStateHolder.setPartialText(text)
                        notifySignalState(true, text)
                        ClientStateHolder.setMicState(
                            ClientMicState.RECORDING_SPEECH,
                            if (isManualPushToTalk) "🎙️ \"$text\"" else "Capturando: \"$text\"..."
                        )
                    }
                }
            }

            override fun onEvent(eventType: Int, params: Bundle?) {}
        }
    }

    private var lastInstantHostMicTriggerTime = 0L

    /**
     * Inicia la transmisión de audio directo hacia el PC.
     *
     * Es imprescindible liberar el reclamo de la Sintonía Mesh tanto al terminar la
     * transmisión (éxito o error) como al fallar el arranque: si no, los demás
     * satélites quedarían suprimidos indefinidamente.
     */
    private fun startDirectMicTransmission(source: String): Boolean {
        val started = DirectMicStreamer.start(this) { finishReason ->
            Log.i(TAG, "DIRECT_MIC_FINISHED: $finishReason (origen=$source)")
            // LIBERA EL RECLAMO DE LA MALLA: el resto de satélites vuelve a poder usarlo.
            MeshNodeCoordinator.onCommandDispatched("DIRECT_MIC", finishReason)
            if (isListeningLoopActive) {
                scheduleNextRecognition(250L)
            }
        }
        if (!started) {
            // No se pudo empezar a transmitir: cancelar el reclamo para no bloquear la malla.
            MeshNodeCoordinator.onCaptureCancelled()
        }
        return started
    }

    /**
     * Dispara al instante y sin retardos el comando "activa tu micrófono" hacia el Host
     * en cuanto se detecta la palabra clave, omitiendo cualquier grabación, transcripción o petición posterior.
     */
    private fun triggerInstantHostMicOnWakeWord(spokenWakeWord: String, rawText: String) {
        val now = System.currentTimeMillis()
        // 🛡️ Anti-falso-positivo 1: letras de canciones / frases largas que INICIAN con la
        // palabra clave no son comandos ("musica es mi companion de viaje..."). Los comandos
        // reales tras la palabra clave son cortos (<= 8 palabras).
        val wordCount = rawText.trim().split(Regex("\\s+")).size
        if (wordCount > 8) {
            Log.i(TAG, "ANTI_FP: Texto de ${wordCount} palabras tras la palabra clave: probable letra/frase, ignorado.")
            return
        }

        // 🛡️ Anti-falso-positivo 2: palabras fonéticamente similares pero ajenas (museo, mucho, mujer, etc.)
        val norm = VoiceCommandEngine.normalize(rawText)
        if (norm.split(" ").any { VoiceCommandEngine.isPhoneticallyDeceptiveWord(it) }) {
            Log.i(TAG, "ANTI_FP: Palabra excluida detectada en texto instantáneo, ignorado.")
            return
        }

        // 🛡️ Anti-falso-positivo 3: periodo refractario de 8s (antes 1.8s) para que la
        // propia musica con la palabra en la letra no reactive el micro del host en bucle.
        if (now - lastInstantHostMicTriggerTime < 8000L) {
            return
        }
        lastInstantHostMicTriggerTime = now

        val audioEnergy = lastObservedRms.coerceAtLeast(1.0f)
        val decision = MeshNodeCoordinator.claimWakeWord(audioEnergy, rawText)
        if (decision is MeshNodeCoordinator.ArbitrationDecision.Yield) {
            Log.i(TAG, "MESH_SYNC: Yielding instant host mic wake to ${decision.winnerName} (${decision.reason})")
            ClientStateHolder.addLog("[Sintonía Mesh] Palabra detectada pero cediendo a '${decision.winnerName}'.")
            return
        }

        // Micrófono directo: el teléfono captura PCM 16 kHz y lo envía al PC,
        // que lo publica como un micrófono más (VB-Cable). Sin transcribir ni interpretar.
        val directStarted = startDirectMicTransmission("wake_word")
        if (!directStarted) {
            ClientStateHolder.addLog(
                "Micrófono directo no disponible (sin conexión con el PC o prioridad del micrófono del PC)",
                isError = true
            )
        }

        // Despertador remoto: además del audio directo, avisar al Host de que
        // abra su escucha de comandos. Así la palabra clave detectada por el
        // teléfono sigue activando a la PC aunque la prioridad sea "PC primero"
        // y el stream directo sea rechazado por esa prioridad.
        // Si el stream directo quedó activo, la malla se libera al terminar ese
        // stream (no aquí), para no permitir que otro satélite lo reemplace.
        RemoteClientHolder.getClient(this).sendInstantHostMicActivation(
            hostIp = settings.hostIp,
            port = settings.hostPort,
            wakeWord = spokenWakeWord,
            releaseMeshClaim = !directStarted
        )

        // 2. Pitido corto de confirmación en hilo secundario sin bloquear
        serviceScope.launch(Dispatchers.Default) {
            playWakeConfirmationTone()
        }

        // 3. Actualizar interfaz inmediatamente sin abrir ventana de grabación ni transcribir
        isWakeWordActiveWindow = false
        wakeWordWindowExpiryTime = 0L
        mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
        mainHandler.removeCallbacks(wakeWindowTickerRunnable)
        ClientStateHolder.setPartialText("")
        ClientStateHolder.setWakeWindowState(false, 0)
        ClientStateHolder.notifyCommandSuccess("🎙️ Micrófono directo activado")
        ClientStateHolder.updateState {
            it.copy(
                lastRecognizedText = spokenWakeWord,
                micState = ClientMicState.COMMAND_SUCCESS,
                statusMessage = "🎙️ Micrófono directo: enviando audio al PC"
            )
        }

        // 4. Cancelar sesión actual del reconocedor y volver a escucha de palabra clave
        // para que el teléfono no procese ni transcriba lo que el usuario le diga al micrófono del Host
        try {
            speechRecognizer?.cancel()
        } catch (_: Exception) {}
        isCurrentlyRecognizing = false
        // DirectMicStreamer toma el micrófono; su callback onFinished reanuda la escucha.
    }

    private fun handleRecognizedMatches(matches: List<String>) {
        if (isProcessingCommand) {
            Log.d(TAG, "Command already processing, ignoring duplicate match event")
            return
        }

        if (matches.isEmpty()) {
            if (isWakeWordActiveWindow && System.currentTimeMillis() < wakeWordWindowExpiryTime) {
                // Keep listening in wake window
                scheduleNextRecognition(40L)
                return
            }
            scheduleNextRecognition(60L)
            return
        }

        val wakeWord = settings.wakeWord

        // Si el ajuste opcional de activar micrófono del Host al instante está activo:
        // No procesamos, no transcribimos ni enviamos peticiones de búsqueda; solo enviamos "activa tu micrófono" al detectar la palabra clave.
        if (settings.directMicMode && !isManualPushToTalk) {
            val primaryRaw = matches.firstOrNull()?.trim() ?: ""
            val isPrimaryDeceptive = VoiceCommandEngine.normalize(primaryRaw)
                .split(" ").any { VoiceCommandEngine.isPhoneticallyDeceptiveWord(it) }

            if (isPrimaryDeceptive) {
                ClientStateHolder.setPartialText("")
                scheduleNextRecognition(60L)
                return
            }

            val wakeDetected = VoiceCommandEngine.isWakeWordDetected(primaryRaw, wakeWord) ||
                (matches.size > 1 && matches.take(2).any { VoiceCommandEngine.isWakeWordDetected(it, wakeWord) })
            if (wakeDetected) {
                triggerInstantHostMicOnWakeWord(wakeWord, primaryRaw)
            } else {
                ClientStateHolder.setPartialText("")
                scheduleNextRecognition(60L)
            }
            return
        }
        val (pickedOriginal, pickedCorrected) = BilingualSpeechCorrector.pickBestMatch(matches)

        val primaryCandidate = if (pickedCorrected.isNotBlank()) pickedCorrected else matches.first()
        val isPrimaryDeceptive = VoiceCommandEngine.normalize(primaryCandidate)
            .split(" ").any { VoiceCommandEngine.isPhoneticallyDeceptiveWord(it) }

        // 1. Precise candidate evaluation with bilingual phonetic fallback
        val finalResult: ParseResult
        val bestRawText: String
        if (isManualPushToTalk || isWakeWordActiveWindow) {
            var foundResult: ParseResult? = null
            var matchedCandidate = primaryCandidate

            // Check scored primary first, then all matches and their phonetic corrections
            val candidatesToTry = listOf(primaryCandidate, pickedOriginal).plus(matches).distinct()
            for (candidate in candidatesToTry) {
                val res = VoiceCommandEngine.parseDirect(candidate)
                if (res.command !is VoiceCommand.None) {
                    foundResult = res
                    matchedCandidate = candidate
                    break
                }
            }
            finalResult = foundResult ?: VoiceCommandEngine.parseDirect(primaryCandidate)
            bestRawText = matchedCandidate
        } else {
            // Standby: Evaluate primary candidate, fallback to bilingually corrected candidates if wake word is spoken
            var res = VoiceCommandEngine.parse(primaryCandidate, wakeWord, settings.directCommandsEnabled)
            var chosenText = primaryCandidate
            if (!isPrimaryDeceptive && res.command is VoiceCommand.None && matches.size > 1) {
                for (candidate in matches.drop(1)) {
                    val candidateRes = VoiceCommandEngine.parse(candidate, wakeWord, settings.directCommandsEnabled)
                    if (candidateRes.command !is VoiceCommand.None) {
                        res = candidateRes
                        chosenText = candidate
                        break
                    }
                }
            }
            finalResult = res
            bestRawText = chosenText
        }

        val command = finalResult.command

        // 🛡️ PROTECCIÓN CONTRA REPRODUCCIÓN ACCIDENTAL DE CHARLAS:
        // Si captó preguntas cotidianas ("¿qué hora es?", "¿dónde estás?", "¿cómo estás?")
        // o conversación ambiental ("vamos a comer", "gracias"), respondemos de forma conversacional
        // amigable y NUNCA arrancamos reproducciones aleatorias en YouTube.
        if (command is VoiceCommand.ConversationalReply) {
            cancelWakeWordWindow(revertToStandby = true)
            ClientStateHolder.setPartialText("")
            ClientStateHolder.setAssistantFeedback("💬 ${command.spokenResponse}")
            ClientStateHolder.notifyCommandSuccess("💬 ${command.spokenResponse}")
            ClientStateHolder.addLog("[Asistente] ${command.spokenResponse}")
            ClientStateHolder.updateState {
                it.copy(
                    lastRecognizedText = bestRawText,
                    micState = ClientMicState.LISTENING_STANDBY,
                    statusMessage = command.spokenResponse
                )
            }
            TtsSpeaker.speak(command.spokenResponse)
            scheduleNextRecognition(350L)
            return
        }

        // Wake Word Only (e.g. user said "Música") -> Transition to AudioRecord & Whisper with full pre-roll & post-roll
        if (command is VoiceCommand.WakeWordOnly || (finalResult.matchedMasterWord && (command is VoiceCommand.None || command is VoiceCommand.WakeWordOnly))) {
            val audioEnergy = lastObservedRms.coerceAtLeast(1.0f)
            val decision = MeshNodeCoordinator.claimWakeWord(audioEnergy, bestRawText)
            if (decision is MeshNodeCoordinator.ArbitrationDecision.Yield) {
                Log.i(TAG, "MESH_SYNC: Yielding wake word to ${decision.winnerName} (${decision.reason})")
                ClientStateHolder.addLog("[Sintonía Mesh] Palabra detectada pero cediendo a '${decision.winnerName}'. Captura cancelada en este nodo.")
                ClientStateHolder.setMicState(ClientMicState.LISTENING_STANDBY, "🛰️ Sintonía Mesh: Cediendo a ${decision.winnerName}")
                cancelWakeWordWindow(revertToStandby = true)
                scheduleNextRecognition(350L)
                return
            }
            transitionToCommandCaptureAndWhisper(settings.wakeWord, bestRawText)
            return
        }

        val isAuthorized = isManualPushToTalk || isWakeWordActiveWindow || settings.directCommandsEnabled || finalResult.matchedMasterWord

        if (finalResult.matchedMasterWord && !isManualPushToTalk) {
            val audioEnergy = lastObservedRms.coerceAtLeast(1.0f)
            val decision = MeshNodeCoordinator.claimWakeWord(audioEnergy, bestRawText)
            if (decision is MeshNodeCoordinator.ArbitrationDecision.Yield) {
                Log.i(TAG, "MESH_SYNC: Yielding direct command to ${decision.winnerName} (${decision.reason})")
                ClientStateHolder.addLog("[Sintonía Mesh] Comando detectado pero cediendo a '${decision.winnerName}'. Cancelando envío.")
                ClientStateHolder.setMicState(ClientMicState.LISTENING_STANDBY, "🛰️ Sintonía Mesh: Cediendo a ${decision.winnerName}")
                cancelWakeWordWindow(revertToStandby = true)
                scheduleNextRecognition(350L)
                return
            }
        }

        // If no command recognized
        if (command is VoiceCommand.None) {
            // IF STILL IN WAKE WINDOW: KEEP OPEN! DO NOT TOGGLE OR ABORT!
            if (isWakeWordActiveWindow && System.currentTimeMillis() < wakeWordWindowExpiryTime) {
                ClientStateHolder.setPartialText("")
                scheduleNextRecognition(40L)
                return
            }

            if (isManualPushToTalk) {
                isManualPushToTalk = false
                isPhysicalPttHolding = false
                accumulatedPttText = ""
                ClientStateHolder.updateState { it.copy(isPushToTalk = false, partialText = "") }
                cancelWakeWordWindow(revertToStandby = true)
                if (wasContinuousActiveBeforeManual) {
                    isListeningLoopActive = true
                    scheduleNextRecognition(150L)
                } else {
                    isListeningLoopActive = false
                }
                return
            }

            // Normal standby listening: casual speech/noise without wake word is safely discarded
            ClientStateHolder.setPartialText("")
            notifySignalState(false)
            cancelWakeWordWindow(revertToStandby = true)
            scheduleNextRecognition(60L)
            return
        }

        // Direct local command recognized (e.g. Pause, Volume, Next Track)! Close wake window and send to host
        isProcessingCommand = true
        cancelWakeWordWindow(revertToStandby = false)

        val isFromManualPtt = isManualPushToTalk
        if (isManualPushToTalk) {
            isManualPushToTalk = false
            isPhysicalPttHolding = false
            accumulatedPttText = ""
            ClientStateHolder.updateState { it.copy(isPushToTalk = false) }
        }

        ClientStateHolder.setPartialText("")
        ClientStateHolder.updateState {
            it.copy(
                lastRecognizedText = bestRawText,
                micState = ClientMicState.TRANSMITTING,
                statusMessage = "Enviando: ${command.toDisplayAction()}"
            )
        }

        serviceScope.launch {
            dispatchCommandToHost(command, bestRawText, isFromManualPtt)
        }
    }

    private suspend fun dispatchCommandToHost(command: VoiceCommand, rawText: String, isFromManualPtt: Boolean = false) {
        if (command is VoiceCommand.ConversationalReply) {
            TtsSpeaker.speak(command.spokenResponse)
            ClientStateHolder.setAssistantFeedback("💬 ${command.spokenResponse}")
            ClientStateHolder.notifyCommandSuccess("💬 ${command.spokenResponse}")
            ClientStateHolder.addLog("[Asistente] ${command.spokenResponse}")
            ClientStateHolder.updateState {
                it.copy(
                    lastRecognizedText = rawText,
                    micState = ClientMicState.LISTENING_STANDBY,
                    statusMessage = command.spokenResponse
                )
            }
            return
        }

        try {
            val songQuery = when (command) {
                is VoiceCommand.SearchAndPlay -> command.songQuery
                else -> ""
            }
            val cmdType = when (command) {
                is VoiceCommand.SearchAndPlay -> "SEARCH_PLAY"
                is VoiceCommand.Resume -> "PLAY"
                is VoiceCommand.Pause -> "PAUSE"
                is VoiceCommand.Stop -> "STOP"
                is VoiceCommand.NextTrack -> "NEXT"
                is VoiceCommand.PreviousTrack -> "PREVIOUS"
                is VoiceCommand.SetVolume -> if (command.level > 15) "VOLUME_SET_PCT_${command.level}" else "VOLUME_SET_LEVEL_${command.level}"
                is VoiceCommand.VolumeUp -> "VOLUME_UP"
                is VoiceCommand.VolumeDown -> "VOLUME_DOWN"
                is VoiceCommand.VolumeMedium -> "VOLUME_MEDIUM"
                is VoiceCommand.VolumeLow -> "VOLUME_LOW"
                is VoiceCommand.VolumeHigh -> "VOLUME_HIGH"
                is VoiceCommand.VolumeMax -> "VOLUME_MAX"
                is VoiceCommand.Mute -> "MUTE"
                is VoiceCommand.RepeatTrack -> "REPEAT"
                else -> "SEARCH_PLAY"
            }

            when (command) {
                is VoiceCommand.SetVolume -> {
                    val level = if (command.level > 15) ((command.level / 100.0) * 15.0).roundToInt().coerceIn(1, 15) else command.level.coerceIn(1, 15)
                    ClientStateHolder.setHostVolume(level, showHud = true)
                }
                is VoiceCommand.VolumeUp -> ClientStateHolder.adjustHostVolume(1, showHud = true)
                is VoiceCommand.VolumeDown -> ClientStateHolder.adjustHostVolume(-1, showHud = true)
                is VoiceCommand.VolumeMax -> ClientStateHolder.setHostVolume(15, showHud = true)
                is VoiceCommand.VolumeMedium -> ClientStateHolder.setHostVolume(8, showHud = true)
                is VoiceCommand.VolumeLow -> ClientStateHolder.setHostVolume(3, showHud = true)
                is VoiceCommand.VolumeHigh -> ClientStateHolder.setHostVolume(12, showHud = true)
                is VoiceCommand.Mute -> ClientStateHolder.setHostMuted(!ClientStateHolder.state.value.isHostMuted, showHud = true)
                else -> {}
            }

            val summaryAction = command.toDisplayAction().ifBlank { rawText }
            ClientStateHolder.notifyCommandSending(summaryAction)

            val client = RemoteClientHolder.getClient(this)
            val success = client.sendVoiceCommand(
                commandType = cmdType,
                songQuery = songQuery,
                rawSpokenText = rawText,
                hostIp = settings.hostIp,
                port = settings.hostPort
            )

            val msg = client.lastAck.value ?: if (success) "Orden confirmada por Host" else "Fallo al enviar a ${settings.hostIp}"
            if (success) {
                ClientStateHolder.notifyCommandSuccess(summaryAction)
            } else {
                ClientStateHolder.setMicState(ClientMicState.COMMAND_ERROR, msg)
            }
        } finally {
            isProcessingCommand = false
        }

        if (isFromManualPtt && !wasContinuousActiveBeforeManual) {
            isListeningLoopActive = false
        } else if (isListeningLoopActive || wasContinuousActiveBeforeManual) {
            isListeningLoopActive = true
            scheduleNextRecognition(350L)
        }
    }

    private var toneGenerator: ToneGenerator? = null

    private fun playWakeConfirmationTone() {
        try {
            if (toneGenerator == null) {
                toneGenerator = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 90)
            }
            toneGenerator?.startTone(ToneGenerator.TONE_PROP_BEEP, 120)
        } catch (e: Exception) {
            Log.w(TAG, "Error playing tone: ${e.message}")
        }
    }

    private fun activateSpeechRecognizerWakeWindow() {
        isWakeWordActiveWindow = true
        val windowMs = settings.wakeWindowSeconds * 1000L
        wakeWordWindowExpiryTime = System.currentTimeMillis() + windowMs

        mainHandler.removeCallbacks(wakeWindowTimeoutRunnable)
        mainHandler.removeCallbacks(wakeWindowTickerRunnable)
        mainHandler.postDelayed(wakeWindowTimeoutRunnable, windowMs)
        mainHandler.post(wakeWindowTickerRunnable)

        playWakeConfirmationTone()
        requestTransientAudioFocus()


        notifySignalState(true, "Palabra '${settings.wakeWord}' detectada")
        ClientStateHolder.setPartialText("")
        ClientStateHolder.setWakeWindowState(true, settings.wakeWindowSeconds)
        ClientStateHolder.showWakeWordPopup(isListening = true)
        ClientStateHolder.setMicState(
            ClientMicState.RECORDING_SPEECH,
            "✨ Te escucho... Di tu orden (ej: 'Pon Queen', 'Pausa') [${settings.wakeWindowSeconds}s]"
        )

        scheduleNextRecognition(40L)
    }

    private fun transitionToCommandCaptureAndWhisper(spokenWakeWord: String, initialText: String = "") {
        if (isProcessingCommand) return
        isProcessingCommand = true
        isCaptureCancelledByMesh = false
        meshWinnerNodeName = ""

        val wakeWordDetectedTs = System.currentTimeMillis()
        Log.i(TAG, "WAKE_WORD_DETECTED at $wakeWordDetectedTs: $spokenWakeWord")
        Log.i(TAG, "SPEECH_RECOGNIZER_RELEASE_STARTED at ${System.currentTimeMillis()}")

        // 1. Release SpeechRecognizer completely
        try {
            speechRecognizer?.cancel()
            speechRecognizer?.destroy()
        } catch (_: Exception) {}
        speechRecognizer = null
        isCurrentlyRecognizing = false
        val speechRecognizerReleasedTs = System.currentTimeMillis()
        Log.i(TAG, "SPEECH_RECOGNIZER_RELEASED at $speechRecognizerReleasedTs")
        Log.i(TAG, "MIC_OWNER: AudioRecord")

        // Auditory beep feedback & UI popup update (non-blocking tone to keep handoff instant)
        serviceScope.launch(Dispatchers.Default) {
            playWakeConfirmationTone()
        }
        requestTransientAudioFocus()
        ClientStateHolder.showWakeWordPopup(isListening = true)
        ClientStateHolder.setWakeWindowState(true, settings.wakeWindowSeconds)
        ClientStateHolder.setMicState(
            ClientMicState.RECORDING_SPEECH,
            "✨ Te escucho... Di tu orden (ej: 'Pon Queen', 'Pausa')"
        )


        serviceScope.launch {
            try {
                val pcmAudioData: ShortArray? = withContext(Dispatchers.IO) {
                    recordCommandAudioWithAudioRecord(speechRecognizerReleasedTs)
                }

                if (isCaptureCancelledByMesh) {
                    Log.i(TAG, "MESH_SYNC: Capture cancelled for winner '$meshWinnerNodeName'. Skipping Whisper & dispatch.")
                    isProcessingCommand = false
                    MeshNodeCoordinator.onCaptureCancelled()
                    return@launch
                }

                if (pcmAudioData == null || pcmAudioData.isEmpty()) {
                    Log.i(TAG, "COMMAND_AUDIO_NULL: No speech captured. Reverting to standby.")
                    isProcessingCommand = false
                    MeshNodeCoordinator.onCaptureCancelled()
                    cancelWakeWordWindow(revertToStandby = true)
                    scheduleNextRecognition(200L)
                    return@launch
                }

                Log.i(TAG, "VOICE_STATE: WHISPER_TRANSCRIPTION")
                Log.i(TAG, "WHISPER_TRANSCRIPTION_STARTED")
                Log.i(TAG, "WHISPER_STARTED")

                val rawTranscription: String = withContext(Dispatchers.IO) {
                    WhisperNativeBridge.autoLoadModelIfAvailable(this@RemoteMicForegroundService)
                    if (pcmAudioData != null && pcmAudioData.isNotEmpty() && WhisperNativeBridge.isReady()) {
                        val floatSamples = FloatArray(pcmAudioData.size) { i -> pcmAudioData[i] / 32768.0f }
                        val decoded = WhisperNativeBridge.decode(
                            samples = floatSamples,
                            numThreads = 2,
                            language = "es",
                            translateToEnglish = false
                        )
                        decoded
                    } else {
                        if (!WhisperNativeBridge.isReady()) {
                            Log.w(TAG, "WHISPER_MODEL_ERROR: Whisper model or native runtime not loaded. Using speech recognizer fallback.")
                        }
                        initialText.replace(Regex("(?i)^.*?" + Regex.escape(spokenWakeWord)), "").trim()
                    }
                }

                // 1. RAW_TRANSCRIPTION -> STRIPPED & NORMALIZED_TEXT
                val strippedTranscription = MusicCommandParser.stripWakeWord(rawTranscription)
                val effectiveRaw = if (strippedTranscription.isNotBlank()) strippedTranscription else initialText
                val normalizedText = BilingualSpeechCorrector.normalize(effectiveRaw)

                // 2. NORMALIZED_TEXT -> CORRECTED_TEXT
                val correctionResult = BilingualSpeechCorrector.correctWithConfidence(effectiveRaw)
                val correctedText = correctionResult.correctedText

                // 3. CORRECTED_TEXT -> PARSED_INTENT (local parser first)
                val parsed = VoiceCommandEngine.parseDirect(correctedText)
                val musicParsed = MusicCommandParser.parse(correctedText)
                val parsedIntent = parsed.intent
                val parsedArtist = parsed.artist ?: musicParsed.artist
                val parsedTrack = parsed.track ?: musicParsed.track

                // 4. Resolución 100% local (parser local + guardia conversacional + búsqueda)
                val cleanQueryText = VoiceCommandEngine.cleanQuery(correctedText, settings.wakeWord)
                val convMatch = ConversationalSpeechGuard.check(cleanQueryText)
                    ?: ConversationalSpeechGuard.check(correctedText)
                val finalCommand: VoiceCommand = if (convMatch != null) {
                    VoiceCommand.ConversationalReply(convMatch.responseMessage, convMatch.category)
                } else if (parsed.command !is VoiceCommand.None) {
                    parsed.command
                } else {
                    val isValidQuery = cleanQueryText.isNotBlank() && cleanQueryText.length >= 2 && !VoiceCommandEngine.isIncompleteOrNoise(cleanQueryText)
                    if (isValidQuery) VoiceCommand.SearchAndPlay(cleanQueryText) else VoiceCommand.None
                }

                // 5. Diagnostic Logging for all stages
                Log.i(TAG, "RAW_WHISPER_TEXT: '$rawTranscription'")
                Log.i(TAG, "NORMALIZED_TEXT: '$normalizedText'")
                Log.i(TAG, "CORRECTED_TEXT: '$correctedText'")
                Log.i(TAG, "CORRECTION_APPLIED: ${correctionResult.applied}")
                Log.i(TAG, "CORRECTION_REASON: '${correctionResult.reason}'")
                Log.i(TAG, "CORRECTION_CONFIDENCE: ${correctionResult.confidence}")
                Log.i(TAG, "PARSED_INTENT: '$parsedIntent'")
                Log.i(TAG, "PARSED_ARTIST: '${parsedArtist ?: "none"}'")
                Log.i(TAG, "PARSED_TRACK: '${parsedTrack ?: "none"}'")
                Log.i(TAG, "FINAL_COMMAND: ${finalCommand.toDisplayAction()}")

                // 6. Dispatch command to host or provide conversational speech response
                if (finalCommand is VoiceCommand.ConversationalReply) {
                    TtsSpeaker.speak(finalCommand.spokenResponse)
                    ClientStateHolder.setAssistantFeedback("💬 ${finalCommand.spokenResponse}")
                    ClientStateHolder.notifyCommandSuccess("💬 ${finalCommand.spokenResponse}")
                    ClientStateHolder.addLog("[Asistente] ${finalCommand.spokenResponse}")
                    ClientStateHolder.updateState {
                        it.copy(
                            lastRecognizedText = correctedText,
                            micState = ClientMicState.LISTENING_STANDBY,
                            statusMessage = finalCommand.spokenResponse
                        )
                    }
                } else if (finalCommand !is VoiceCommand.None) {
                    dispatchCommandToHost(finalCommand, correctedText)
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error in transitionToCommandCaptureAndWhisper: ${e.message}", e)
            } finally {
                // Return to ESTADO 1
                Log.i(TAG, "VOICE_STATE: RETURNING_TO_WAKE")
                isProcessingCommand = false
                cancelWakeWordWindow(revertToStandby = true)

                if (isListeningLoopActive) {
                    initSpeechRecognizer()
                    startSpeechRecognitionSafely()
                }
            }
        }
    }

    private fun recordCommandAudioWithAudioRecord(speechRecognizerReleasedTs: Long): ShortArray? {
        Log.i(TAG, "AUDIORECORD_START_REQUEST at ${System.currentTimeMillis()}")
        val sampleRate = 16000
        val minBufSize = AudioRecord.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        )
        val bufferSize = (minBufSize * 2).coerceAtLeast(4096)

        var recorder: AudioRecord? = null
        var totalCapturedSamples = 0
        try {
            android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO)
            recorder = AudioRecord(
                MediaRecorder.AudioSource.VOICE_RECOGNITION,
                sampleRate,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT,
                bufferSize
            )
            if (recorder.state != AudioRecord.STATE_INITIALIZED) {
                recorder.release()
                recorder = AudioRecord(
                    MediaRecorder.AudioSource.MIC,
                    sampleRate,
                    AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                    bufferSize
                )
            }

            if (recorder.state != AudioRecord.STATE_INITIALIZED) {
                Log.e(TAG, "Failed to initialize AudioRecord for command capture")
                return null
            }

            recorder.startRecording()
            val audioRecordStartedTs = System.currentTimeMillis()
            Log.i(TAG, "AUDIORECORD_STARTED_TIMESTAMP: $audioRecordStartedTs")
            val micHandoffGapMs = (audioRecordStartedTs - speechRecognizerReleasedTs).coerceAtLeast(0L)
            Log.i(TAG, "MIC_HANDOFF_GAP_MS: $micHandoffGapMs ms")

            // 1. PRE-ROLL Circular Buffer: 650 ms at 16kHz mono = 10,400 samples
            val preRollCapacity = ((sampleRate * PRE_ROLL_MS) / 1000L).toInt()
            val preRollBuffer = CircularAudioBuffer(preRollCapacity)

            val commandAudioList = ArrayList<Short>(sampleRate * 6)
            val frameBuffer = ShortArray(320) // 20ms frames at 16kHz

            var isVoiceStarted = false
            var voiceStartTime = 0L
            var lastVoiceTime = 0L
            var consecutiveVoiceFrames = 0
            var noiseFloor = 70.0
            val startWaitTime = System.currentTimeMillis()

            Log.i(TAG, "COMMAND_WAITING_FOR_SPEECH (waiting up to ${WAIT_FOR_COMMAND_START_MS}ms)")

            while (true) {
                if (isCaptureCancelledByMesh) {
                    Log.i(TAG, "AUDIORECORD_ABORTED: Mesh node '$meshWinnerNodeName' claimed activation")
                    break
                }
                val readCount = recorder.read(frameBuffer, 0, frameBuffer.size)
                if (readCount <= 0) continue

                var sumSquares = 0.0
                for (i in 0 until readCount) {
                    val s = frameBuffer[i].toDouble()
                    sumSquares += s * s
                }
                val rms = sqrt(sumSquares / readCount)
                ClientStateHolder.setRms(rms.toFloat())

                if (!isVoiceStarted) {
                    // Accumulate samples into circular PRE-ROLL buffer
                    preRollBuffer.write(frameBuffer, readCount)

                    // Track ambient noise floor dynamically during silence
                    noiseFloor = (0.95 * noiseFloor + 0.05 * rms).coerceIn(40.0, 450.0)

                    // VAD with Hysteresis: START_THRESHOLD > CONTINUE_THRESHOLD
                    val startThreshold = (noiseFloor + 120.0).coerceIn(160.0, 550.0)

                    if (rms >= startThreshold) {
                        consecutiveVoiceFrames++
                        // Require 3 consecutive frames (~60ms) of confident voice energy
                        if (consecutiveVoiceFrames >= 3) {
                            val now = System.currentTimeMillis()
                            isVoiceStarted = true
                            voiceStartTime = now
                            lastVoiceTime = now
                            Log.i(TAG, "VOICE_START_DETECTED at $now (rms=$rms, startThreshold=$startThreshold, noiseFloor=$noiseFloor)")

                            // Dump all PRE-ROLL samples into commandAudioList to preserve initial syllables
                            val preRollSamples = preRollBuffer.readAll()
                            for (s in preRollSamples) {
                                commandAudioList.add(s)
                            }
                            val preRollMs = (preRollSamples.size * 1000L) / sampleRate
                            Log.i(TAG, "PRE_ROLL_INCLUDED_MS=$preRollMs")

                            // Also append the triggering frame
                            for (i in 0 until readCount) {
                                commandAudioList.add(frameBuffer[i])
                            }
                            Log.i(TAG, "VOICE_STATE: CAPTURING_COMMAND")
                        }
                    } else {
                        consecutiveVoiceFrames = 0
                    }

                    // Timeout waiting for command start
                    if (!isVoiceStarted && (System.currentTimeMillis() - startWaitTime >= WAIT_FOR_COMMAND_START_MS)) {
                        Log.i(TAG, "WAIT_FOR_COMMAND_START timeout after ${WAIT_FOR_COMMAND_START_MS}ms without speech")
                        break
                    }
                } else {
                    // In CAPTURING_COMMAND state: collect all audio
                    for (i in 0 until readCount) {
                        commandAudioList.add(frameBuffer[i])
                    }

                    // Hysteresis continue threshold (lower and more permissive than start threshold)
                    val continueThreshold = (noiseFloor + 40.0).coerceIn(90.0, 350.0)
                    if (rms >= continueThreshold) {
                        lastVoiceTime = System.currentTimeMillis()
                        Log.d(TAG, "LAST_VOICE_DETECTED (rms=$rms >= continueThreshold=$continueThreshold)")
                    }

                    val voiceDurationMs = System.currentTimeMillis() - voiceStartTime
                    val silenceDurationMs = System.currentTimeMillis() - lastVoiceTime

                    // Silence Hangover check: do not terminate on short pauses; require 1000ms continuous silence
                    if (voiceDurationMs >= MIN_COMMAND_MS && silenceDurationMs >= END_SILENCE_MS) {
                        Log.i(TAG, "END_SILENCE_MS=$silenceDurationMs (voiceDuration=${voiceDurationMs}ms)")
                        break
                    }

                    // Maximum command duration safeguard (12s)
                    if (voiceDurationMs >= MAX_COMMAND_MS) {
                        Log.i(TAG, "MAX_COMMAND_DURATION_REACHED (${voiceDurationMs}ms)")
                        break
                    }
                }
            }

            // POST-ROLL: Ensure at least POST_ROLL_MS (850ms) of audio after the last detected voice frame
            if (isVoiceStarted) {
                Log.i(TAG, "POST_ROLL_STARTED")
                val elapsedSinceLastVoice = System.currentTimeMillis() - lastVoiceTime
                val remainingPostRollMs = (POST_ROLL_MS - elapsedSinceLastVoice).coerceAtLeast(0L)
                if (remainingPostRollMs > 0L) {
                    val postRollStart = System.currentTimeMillis()
                    while (System.currentTimeMillis() - postRollStart < remainingPostRollMs) {
                        val count = recorder.read(frameBuffer, 0, frameBuffer.size)
                        if (count > 0) {
                            for (i in 0 until count) {
                                commandAudioList.add(frameBuffer[i])
                            }
                        }
                    }
                }
                Log.i(TAG, "POST_ROLL_FINISHED")
            }

            totalCapturedSamples = commandAudioList.size
            return if (!isCaptureCancelledByMesh && isVoiceStarted && commandAudioList.isNotEmpty()) {
                commandAudioList.toShortArray()
            } else {
                null
            }

        } catch (e: Exception) {
            Log.e(TAG, "Error recording command audio with AudioRecord: ${e.message}", e)
            return null
        } finally {
            try {
                recorder?.stop()
                recorder?.release()
            } catch (_: Exception) {}
            Log.i(TAG, "MIC_OWNER: none")
            Log.i(TAG, "COMMAND_CAPTURE_FINISHED")
            val totalDurationMs = (totalCapturedSamples * 1000L) / sampleRate
            Log.i(TAG, "COMMAND_AUDIO_DURATION_MS=$totalDurationMs")
            Log.d(TAG, "AudioRecord stopped and released completely")
        }
    }

    private fun stopListeningService() {
        Log.i(TAG, "Stopping RemoteMicForegroundService...")
        isListeningLoopActive = false
        isManualPushToTalk = false
        isCurrentlyRecognizing = false
        isStartingRecognition = false
        isWakeWordActiveWindow = false
        isProcessingCommand = false
        isReadyForSpeechReceived = false
        pendingStartRunnable = null
        cancelReadinessWatchdog()
        mainHandler.removeCallbacksAndMessages(null)
        engineHealthScheduled = false

        try {
            speechRecognizer?.cancel()
            speechRecognizer?.destroy()
        } catch (_: Exception) {}
        speechRecognizer = null

        DirectMicStreamer.stop()
        applyBeepSuppression(false)

        ClientStateHolder.updateState {
            it.copy(
                isServiceRunning = false,
                isPushToTalk = false,
                rmsLevel = 0f,
                partialText = "",
                micState = ClientMicState.IDLE_DISCONNECTED,
                statusMessage = "⏸️ Escucha en pausa (Toca el micrófono para activar)"
            )
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    override fun onDestroy() {
        super.onDestroy()
        MeshNodeCoordinator.unregisterYieldListener()
        cancelReadinessWatchdog()
        mainHandler.removeCallbacksAndMessages(null)
        try {
            speechRecognizer?.setRecognitionListener(null)
            speechRecognizer?.cancel()
            speechRecognizer?.destroy()
        } catch (_: Exception) {}
        speechRecognizer = null
        applyBeepSuppression(false)
        TtsSpeaker.shutdown()
        serviceScope.cancel()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        // Tolerant Voice Capture Parameters
        const val PRE_ROLL_MS = 650L
        const val WAIT_FOR_COMMAND_START_MS = 5000L
        const val MIN_COMMAND_MS = 400L
        const val END_SILENCE_MS = 1000L
        const val POST_ROLL_MS = 850L
        const val MAX_COMMAND_MS = 12000L

        const val ACTION_STOP_SERVICE = "com.example.voice.STOP_SERVICE"
        const val ACTION_START_MANUAL_PTT = "com.example.voice.START_MANUAL_PTT"
        const val ACTION_STOP_MANUAL_PTT = "com.example.voice.STOP_MANUAL_PTT"
        const val ACTION_CANCEL_MANUAL_PTT = "com.example.voice.CANCEL_MANUAL_PTT"
        const val ACTION_FORCE_REFRESH_ENGINE = "com.example.voice.FORCE_REFRESH_ENGINE"
        const val ACTION_ENSURE_LISTENING = "com.example.voice.ENSURE_LISTENING"

        fun start(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun ensureListening(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java).apply {
                action = ACTION_ENSURE_LISTENING
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java).apply {
                action = ACTION_STOP_SERVICE
            }
            context.startService(intent)
        }

        fun forceRefresh(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java).apply {
                action = ACTION_FORCE_REFRESH_ENGINE
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun startManualPushToTalk(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java).apply {
                action = ACTION_START_MANUAL_PTT
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stopManualPushToTalk(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java).apply {
                action = ACTION_STOP_MANUAL_PTT
            }
            context.startService(intent)
        }

        fun cancelManualPushToTalk(context: Context) {
            val intent = Intent(context, RemoteMicForegroundService::class.java).apply {
                action = ACTION_CANCEL_MANUAL_PTT
            }
            context.startService(intent)
        }
    }
}
