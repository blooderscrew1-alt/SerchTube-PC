package com.example

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.example.data.ClientSettings
import com.example.network.RemoteClientHolder
import com.example.receiver.ScheduledRebootManager
import com.example.ui.SearchMicClientApp
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.theme.ZenOledBlack
import com.example.update.UpdateManager
import com.example.voice.ClientMicState
import com.example.voice.ClientStateHolder
import com.example.voice.RemoteMicForegroundService

class MainActivity : ComponentActivity() {
    private var pendingAutoStartRunnable: Runnable? = null
    private var hasTriggeredLaunchStart = false

    private fun triggerAutoStartIfConfigured() {
        val settings = ClientSettings(this)
        if (!settings.autoStartListeningOnLaunch || ClientStateHolder.userExplicitlyPaused) return
        val hasAudio = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        if (!hasAudio) return

        // If the listening service is already running, avoid restarting or interrupting it
        if (ClientStateHolder.state.value.isServiceRunning) {
            return
        }

        // Cancel previous pending launch runnable to prevent duplicate starts
        pendingAutoStartRunnable?.let { window.decorView.removeCallbacks(it) }

        val runnable = Runnable {
            if (!isFinishing && !isDestroyed && !ClientStateHolder.userExplicitlyPaused) {
                if (!ClientStateHolder.state.value.isServiceRunning) {
                    hasTriggeredLaunchStart = true
                    RemoteMicForegroundService.start(this)
                }
            }
        }
        pendingAutoStartRunnable = runnable
        window.decorView.postDelayed(runnable, 400L)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        // Reset manual pause on fresh app launch
        ClientStateHolder.userExplicitlyPaused = false
        hasTriggeredLaunchStart = false

        // Configure immersive full-screen edge-to-edge
        WindowCompat.setDecorFitsSystemWindows(window, false)
        hideSystemBars()

        // Configure lockscreen display and screen wake upon startup/boot
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            )
        }

        val settings = ClientSettings(this)
        if (settings.keepScreenOn) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }

        // Auto-connect if configured
        if (settings.autoConnectOnLaunch && settings.hostIp.isNotBlank()) {
            RemoteClientHolder.connect(this)
        }

        // Synchronize daily reboot maintenance schedule
        ScheduledRebootManager.scheduleDailyReboot(this)

        // Una sola consulta automática por inicio real (no en recreaciones ni onResume).
        if (savedInstanceState == null) {
            UpdateManager.onLaunch(applicationContext)
        }

        setContent {
            MyApplicationTheme {
                val permissionLauncher = rememberLauncherForActivityResult(
                    contract = ActivityResultContracts.RequestMultiplePermissions()
                ) { grants ->
                    val hasAudio = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.RECORD_AUDIO
                    ) == PackageManager.PERMISSION_GRANTED
                    val audioGranted = (grants[Manifest.permission.RECORD_AUDIO] == true) || hasAudio
                    if (audioGranted) {
                        triggerAutoStartIfConfigured()
                    }
                }

                LaunchedEffect(Unit) {
                    val permissionsToRequest = mutableListOf<String>()
                    val hasAudio = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                    if (!hasAudio) {
                        permissionsToRequest.add(Manifest.permission.RECORD_AUDIO)
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                            permissionsToRequest.add(Manifest.permission.POST_NOTIFICATIONS)
                        }
                    }
                    if (permissionsToRequest.isNotEmpty()) {
                        permissionLauncher.launch(permissionsToRequest.toTypedArray())
                    } else {
                        triggerAutoStartIfConfigured()
                    }
                }

                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = ZenOledBlack
                ) {
                    SearchMicClientApp(
                        onStartService = {
                            ClientStateHolder.userExplicitlyPaused = false
                            ClientStateHolder.updateState {
                                it.copy(
                                    isServiceRunning = true,
                                    micState = ClientMicState.LISTENING_STANDBY,
                                    statusMessage = "🎤 Iniciando escucha..."
                                )
                            }
                            RemoteMicForegroundService.start(this@MainActivity)
                        },
                        onStopService = {
                            ClientStateHolder.userExplicitlyPaused = true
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
                            RemoteMicForegroundService.stop(this@MainActivity)
                        }
                    )
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        UpdateManager.onAppResumed(this)
        hideSystemBars()
        triggerAutoStartIfConfigured()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        // Volver a pulsar el icono de la app con la tarea ya abierta es un nuevo inicio.
        UpdateManager.onLaunch(applicationContext)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            hideSystemBars()
        }
    }

    private fun hideSystemBars() {
        val windowInsetsController = WindowCompat.getInsetsController(window, window.decorView)
        windowInsetsController.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        windowInsetsController.hide(WindowInsetsCompat.Type.systemBars())
    }

    override fun onDestroy() {
        super.onDestroy()
    }
}
