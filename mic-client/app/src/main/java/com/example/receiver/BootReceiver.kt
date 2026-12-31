package com.example.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.os.SystemClock
import android.util.Log
import com.example.data.ClientSettings
import com.example.network.RemoteClientHolder
import com.example.voice.RemoteMicForegroundService

class BootReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "BootReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        Log.i(TAG, "BootReceiver received broadcast action: $action")

        val settings = ClientSettings(context)

        // Always ensure scheduled maintenance alarm is configured after device restart
        if (settings.dailyRebootEnabled) {
            ScheduledRebootManager.scheduleDailyReboot(context)
        }

        // USER_PRESENT también se emite en cada desbloqueo normal. Solo lo usamos como
        // respaldo durante los primeros minutos tras el arranque, no en cada desbloqueo.
        if (action == Intent.ACTION_USER_PRESENT && SystemClock.elapsedRealtime() > 5 * 60_000L) {
            Log.d(TAG, "USER_PRESENT outside boot window: ignoring for autostart.")
            return
        }

        // Check if automatic launch on boot is enabled
        if (settings.startOnBootEnabled) {
            Log.i(TAG, "Start on boot is enabled. Auto-launching MainActivity and Satellite services...")

            // 1. Acquire temporary WakeLock (10 seconds) so CPU remains awake while bootstrapping
            try {
                val powerManager = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
                val wakeLock = powerManager?.newWakeLock(
                    PowerManager.PARTIAL_WAKE_LOCK,
                    "serchmic:boot_receiver_wakelock"
                )
                wakeLock?.acquire(10_000L)
            } catch (e: Exception) {
                Log.w(TAG, "Could not acquire WakeLock on boot: ${e.message}")
            }

            // 2. Start Foreground Listening Service / WebSocket client immediately.
            // En Android 15+ iniciar un servicio de micrófono desde segundo plano puede
            // lanzar ForegroundServiceStartNotAllowedException; debe ir aislado para que
            // nunca impida abrir la interfaz (MainActivity lo arrancará en primer plano).
            try {
                if (settings.autoStartListeningOnLaunch || settings.continuousListening) {
                    RemoteMicForegroundService.start(context)
                } else if (settings.autoConnectOnLaunch && settings.hostIp.isNotBlank()) {
                    RemoteClientHolder.connect(context)
                }
            } catch (e: Exception) {
                Log.w(TAG, "Could not start service in background on boot (MainActivity will retry): ${e.message}")
            }

            // 3. Launch MainActivity once per boot (BOOT_COMPLETED + USER_PRESENT pueden llegar juntos)
            if (AutostartHelper.shouldAttemptBootLaunch(context)) {
                try {
                    AutostartHelper.launchMainActivityFromBoot(context)
                } catch (e: Exception) {
                    Log.e(TAG, "Error launching MainActivity on boot: ${e.message}", e)
                }
            }
        } else {
            Log.d(TAG, "Start on boot is disabled in settings.")
        }
    }
}
