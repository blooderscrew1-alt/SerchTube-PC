package com.example.voice

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.example.network.RemoteClientHolder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.sqrt

/**
 * Modo "Micrófono directo".
 *
 * Al detectar la palabra clave en el teléfono, captura audio PCM 16 kHz mono
 * (16-bit little-endian) y lo envía por WebSocket al PC. El PC lo reproduce en
 * un cable virtual (VB-Cable "CABLE Input"), de modo que Windows lo expone como
 * un micrófono más ("CABLE Output") para cualquier aplicación.
 *
 * No se transcribe ni se interpreta nada en el teléfono: solo viaja el audio.
 * La transmisión termina tras un silencio prolongado, al alcanzar el máximo o
 * si se pierde la conexión con el PC.
 */
object DirectMicStreamer {
    private const val TAG = "DirectMicStreamer"
    const val SAMPLE_RATE = 16000
    private const val FRAME_SAMPLES = 320            // 20 ms a 16 kHz
    private const val MAX_STREAM_MS = 20000L         // tope duro de una transmisión
    private const val MIN_STREAM_MS = 500L
    private const val END_SILENCE_MS = 1500L         // silencio tras hablar → fin
    private const val NO_VOICE_TIMEOUT_MS = 5500L    // nadie habló tras la palabra clave
    private const val VOICE_RMS_THRESHOLD = 650.0    // sobre int16 (≈ -34 dBFS)

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val mainHandler = Handler(Looper.getMainLooper())
    private var job: Job? = null

    @Volatile
    var isStreaming: Boolean = false
        private set

    /**
     * Inicia la transmisión. Devuelve false si ya hay una activa o si el PC no
     * está conectado. [onFinished] se invoca en el hilo principal al terminar.
     */
    fun start(context: Context, onFinished: (String) -> Unit): Boolean {
        if (isStreaming) return false
        val appContext = context.applicationContext
        val client = RemoteClientHolder.getClient(appContext)
        if (!client.isConnected.value) {
            ClientStateHolder.addLog("Micrófono directo: sin conexión con el PC", isError = true)
            return false
        }
        if (!client.sendDirectMicStart()) {
            ClientStateHolder.addLog("Micrófono directo: no se pudo iniciar el envío", isError = true)
            return false
        }

        isStreaming = true
        job?.cancel()
        job = scope.launch {
            var reason = "finalizado"
            var recorder: AudioRecord? = null
            try {
                recorder = createRecorder() ?: run {
                    reason = "sin_acceso_microfono"
                    return@launch
                }
                recorder.startRecording()
                client.sendMicEvent(true)
                ClientStateHolder.updateState {
                    it.copy(
                        micState = ClientMicState.TRANSMITTING,
                        statusMessage = "🎙️ Micrófono directo: transmitiendo al PC..."
                    )
                }
                ClientStateHolder.addLog("🎙️ Micrófono directo activo: enviando audio al PC")

                val buffer = ShortArray(FRAME_SAMPLES)
                val startedAt = System.currentTimeMillis()
                var lastVoiceAt = 0L
                var anyVoice = false

                while (isActive && isStreaming) {
                    val read = recorder.read(buffer, 0, buffer.size)
                    if (read <= 0) {
                        if (read == AudioRecord.ERROR_INVALID_OPERATION || read == AudioRecord.ERROR_DEAD_OBJECT) {
                            reason = "error_captura"
                            break
                        }
                        continue
                    }
                    val now = System.currentTimeMillis()
                    val elapsed = now - startedAt

                    var sumSquares = 0.0
                    for (i in 0 until read) {
                        val s = buffer[i].toDouble()
                        sumSquares += s * s
                    }
                    val rms = sqrt(sumSquares / read)
                    ClientStateHolder.setRms((rms / 32768.0 * 10.0).toFloat())
                    if (rms > VOICE_RMS_THRESHOLD) {
                        lastVoiceAt = now
                        anyVoice = true
                    }

                    // El servidor pudo rechazar la transmisión (p. ej. falta VB-Cable en el PC).
                    val serverError = client.lastDirectMicError
                    if (serverError.isNotBlank() || client.directMicPreempted) {
                        reason = serverError.ifBlank { "REPLACED" }
                        break
                    }

                    if (!client.sendDirectMicAudio(buffer, read)) {
                        reason = "desconectado"
                        break
                    }

                    if (elapsed >= MAX_STREAM_MS) {
                        reason = "tiempo_maximo"
                        break
                    }
                    if (anyVoice && elapsed >= MIN_STREAM_MS && now - lastVoiceAt >= END_SILENCE_MS) {
                        reason = "silencio"
                        break
                    }
                    if (!anyVoice && elapsed >= NO_VOICE_TIMEOUT_MS) {
                        reason = "sin_voz"
                        break
                    }
                }
            } catch (e: Exception) {
                Log.w(TAG, "Transmisión de micrófono directo interrumpida: ${e.message}")
                reason = "error"
            } finally {
                try { recorder?.stop() } catch (_: Exception) {}
                try { recorder?.release() } catch (_: Exception) {}
                try { client.sendMicEvent(false) } catch (_: Exception) {}
                try { client.sendDirectMicStop() } catch (_: Exception) {}
                isStreaming = false
                val endMessage = when (reason) {
                    "silencio", "tiempo_maximo", "sin_voz" -> "🎙️ Micrófono directo finalizado"
                    "VB_CABLE_NOT_FOUND" -> "⚠️ El PC necesita VB-Cable instalado para usarse como micrófono"
                    "PC_MIC_PRIORITY" -> "🔇 El micrófono del PC tiene prioridad en este momento"
                    "SATELLITE_BLOCKED" -> "🔇 El PC está configurado para usar solo micrófonos satélite"
                    "REPLACED" -> "🔁 Otro satélite tomó el micrófono directo"
                    "desconectado" -> "⚠️ Micrófono directo: conexión con el PC perdida"
                    "sin_acceso_microfono" -> "⚠️ Micrófono directo: no se pudo abrir el micrófono"
                    else -> "🎙️ Micrófono directo finalizado"
                }
                ClientStateHolder.updateState {
                    it.copy(
                        directMicActive = false,
                        micState = ClientMicState.LISTENING_STANDBY,
                        statusMessage = endMessage
                    )
                }
                ClientStateHolder.addLog(endMessage, isError = reason == "VB_CABLE_NOT_FOUND" || reason == "desconectado" || reason == "sin_acceso_microfono")
                mainHandler.post { onFinished(reason) }
            }
        }
        return true
    }

    /** Corta la transmisión en curso (si la hay). */
    fun stop() {
        if (!isStreaming) return
        isStreaming = false
        job?.cancel()
        job = null
    }

    @SuppressLint("MissingPermission")
    private fun createRecorder(): AudioRecord? {
        val minBuf = AudioRecord.getMinBufferSize(
            SAMPLE_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        )
        if (minBuf <= 0) return null
        val bufferSize = maxOf(minBuf * 2, FRAME_SAMPLES * 2 * 8)

        val sources = intArrayOf(
            MediaRecorder.AudioSource.VOICE_RECOGNITION,
            MediaRecorder.AudioSource.MIC
        )
        for (source in sources) {
            try {
                val rec = AudioRecord(
                    source,
                    SAMPLE_RATE,
                    AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                    bufferSize
                )
                if (rec.state == AudioRecord.STATE_INITIALIZED) return rec
                rec.release()
            } catch (e: Exception) {
                Log.w(TAG, "No se pudo crear AudioRecord con source=$source: ${e.message}")
            }
        }
        return null
    }
}
