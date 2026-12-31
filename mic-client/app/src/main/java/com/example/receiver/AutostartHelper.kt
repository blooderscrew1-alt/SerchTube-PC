package com.example.receiver

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.PixelFormat
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import com.example.MainActivity

object AutostartHelper {
    private const val TAG = "AutostartHelper"
    const val BOOT_LAUNCH_CHANNEL_ID = "serch_boot_autostart_channel"
    private const val NOTIF_BOOT_LAUNCH_ID = 7070
    private const val AUTOSTART_PREFS = "serch_autostart_state"
    private const val KEY_LAST_BOOT_LAUNCH_ATTEMPT = "last_boot_launch_attempt"
    private const val BOOT_LAUNCH_DEBOUNCE_MS = 15_000L

    /**
     * Evita lanzamientos duplicados cuando Android envía BOOT_COMPLETED y USER_PRESENT
     * casi seguidos al desbloquear el teléfono tras el arranque.
     */
    fun shouldAttemptBootLaunch(context: Context): Boolean {
        val prefs = context.applicationContext.getSharedPreferences(AUTOSTART_PREFS, Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        val last = prefs.getLong(KEY_LAST_BOOT_LAUNCH_ATTEMPT, 0L)
        if (last > 0L && now >= last && now - last < BOOT_LAUNCH_DEBOUNCE_MS) {
            Log.d(TAG, "Boot launch skipped (already attempted ${now - last} ms ago)")
            return false
        }
        prefs.edit().putLong(KEY_LAST_BOOT_LAUNCH_ATTEMPT, now).apply()
        return true
    }

    /**
     * Lanza MainActivity desde segundo plano (arranque, actualización o mantenimiento).
     *
     * Android 10+ bloquea startActivity desde segundo plano salvo exenciones. La forma
     * fiable sin ser app de alarma es tener el permiso "Mostrar sobre otras apps" y una
     * ventana overlay visible (Android 15+ lo exige explícitamente). Por eso:
     * 1. Si hay permiso de overlay, se crea un overlay transparente de 1px, se lanza la
     *    activity y se retira el overlay al cabo de unos segundos.
     * 2. Si no se puede usar el overlay, se intenta el startActivity directo y se publica
     *    una notificación con FullScreenIntent como respaldo.
     */
    fun launchMainActivityFromBoot(context: Context) {
        val appContext = context.applicationContext
        Log.i(TAG, "Executing launchMainActivityFromBoot...")

        val launchIntent = buildLaunchIntent(appContext)

        // 1. Ruta fiable: overlay visible mientras se inicia la activity.
        val overlayLaunched = tryLaunchWithOverlay(appContext, launchIntent)
        if (overlayLaunched) {
            Log.i(TAG, "Overlay-assisted boot launch scheduled.")
            return
        }

        // 2. Sin permiso de overlay: intento directo (funciona en versiones antiguas/pocas OEM).
        try {
            appContext.startActivity(launchIntent)
            Log.i(TAG, "Direct startActivity invoked.")
        } catch (e: Exception) {
            Log.w(TAG, "Direct startActivity had exception (restricted by Android 10+ BAL): ${e.message}")
        }

        // 3. Respaldo oficial: notificación con FullScreenIntent.
        postBootFullScreenNotification(appContext, launchIntent)
    }

    private fun buildLaunchIntent(context: Context): Intent =
        Intent(context, MainActivity::class.java).apply {
            action = Intent.ACTION_MAIN
            addCategory(Intent.CATEGORY_LAUNCHER)
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            )
        }

    private fun tryLaunchWithOverlay(context: Context, launchIntent: Intent): Boolean {
        if (!hasOverlayPermission(context)) {
            Log.i(TAG, "No overlay permission: skip overlay-assisted launch.")
            return false
        }

        val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as? WindowManager ?: return false
        val overlayView = View(context)
        val windowType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }
        val params = WindowManager.LayoutParams(
            1,
            1,
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 0
            y = 0
            alpha = 0.01f
        }

        try {
            windowManager.addView(overlayView, params)
            Log.i(TAG, "Temporary overlay added for background activity launch.")
        } catch (e: Exception) {
            Log.w(TAG, "Could not add temporary overlay: ${e.message}")
            return false
        }

        val handler = Handler(Looper.getMainLooper())
        val removeOverlay = Runnable {
            try {
                windowManager.removeViewImmediate(overlayView)
                Log.d(TAG, "Temporary overlay removed.")
            } catch (e: Exception) {
                Log.w(TAG, "Error removing temporary overlay: ${e.message}")
            }
        }
        // Dar tiempo a que WindowManager registre el overlay como ventana visible.
        handler.postDelayed({
            try {
                context.startActivity(launchIntent)
                Log.i(TAG, "Overlay-assisted startActivity invoked successfully.")
                handler.postDelayed(removeOverlay, 2_500L)
            } catch (e: Exception) {
                Log.w(TAG, "Overlay-assisted startActivity failed: ${e.message}")
                removeOverlay.run()
                postBootFullScreenNotification(context, launchIntent)
            }
        }, 250L)
        return true
    }

    private fun postBootFullScreenNotification(context: Context, launchIntent: Intent) {
        try {
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            if (notificationManager != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    val channel = NotificationChannel(
                        BOOT_LAUNCH_CHANNEL_ID,
                        "Auto-inicio del Sistema",
                        NotificationManager.IMPORTANCE_HIGH
                    ).apply {
                        description = "Permite a Serch Mic Client abrirse automáticamente al encender el teléfono"
                        setSound(null, null)
                        enableVibration(false)
                        setShowBadge(false)
                        lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
                    }
                    notificationManager.createNotificationChannel(channel)
                }

                val fullScreenPendingIntent = PendingIntent.getActivity(
                    context,
                    9911,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
                )

                val notif = NotificationCompat.Builder(context, BOOT_LAUNCH_CHANNEL_ID)
                    .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                    .setContentTitle("Serch Mic Client")
                    .setContentText("Iniciando micrófono satélite y enlace...")
                    .setPriority(NotificationCompat.PRIORITY_MAX)
                    .setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setFullScreenIntent(fullScreenPendingIntent, true)
                    .setContentIntent(fullScreenPendingIntent)
                    .setAutoCancel(true)
                    .setTimeoutAfter(8000L) // auto-dismiss after 8 seconds
                    .build()

                notificationManager.notify(NOTIF_BOOT_LAUNCH_ID, notif)
                Log.i(TAG, "FullScreenIntent notification dispatched for boot launch.")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error posting FullScreenIntent notification: ${e.message}")
        }
    }

    /**
     * Android 14+ exige permiso especial para que FullScreenIntent pueda abrir la UI.
     * En versiones anteriores está concedido por defecto al declarar el permiso.
     */
    fun canUseFullScreenIntent(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            notificationManager?.canUseFullScreenIntent() ?: false
        } else {
            true
        }
    }

    fun openFullScreenIntentSettings(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            try {
                val intent = Intent(
                    Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                    Uri.parse("package:${context.packageName}")
                ).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                return
            } catch (e: Exception) {
                Log.w(TAG, "Failed to open full-screen intent settings: ${e.message}")
            }
        }
        openAppDetailsSettings(context)
    }

    /**
     * Checks if the app has permission to draw over other apps (Overlay permission).
     * This permission allows launching activities from background seamlessly on Android 10+.
     */
    fun hasOverlayPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Settings.canDrawOverlays(context)
        } else {
            true
        }
    }

    /**
     * Opens system overlay permission settings for this app.
     */
    fun openOverlaySettings(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:${context.packageName}")
                ).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            } catch (e: Exception) {
                Log.w(TAG, "Failed to open overlay settings: ${e.message}")
                openAppDetailsSettings(context)
            }
        }
    }

    /**
     * Checks if battery optimization is disabled for this app.
     */
    fun isIgnoringBatteryOptimizations(context: Context): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val powerManager = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
            return powerManager?.isIgnoringBatteryOptimizations(context.packageName) ?: false
        }
        return true
    }

    /**
     * Requests disabling battery optimization so background services and boot receivers are never killed.
     */
    fun requestIgnoreBatteryOptimizations(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                    data = Uri.parse("package:${context.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            } catch (e: Exception) {
                try {
                    val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(intent)
                } catch (ex: Exception) {
                    Log.w(TAG, "Failed to open battery optimization settings: ${ex.message}")
                    openAppDetailsSettings(context)
                }
            }
        }
    }

    /**
     * Attempts to open manufacturer-specific Auto-start / Autolaunch settings (Xiaomi MIUI/HyperOS, Samsung, Huawei, Oppo, Vivo, OnePlus, Realme).
     */
    fun openOemAutostartSettings(context: Context): Boolean {
        val oemIntents = listOf(
            // Xiaomi MIUI / HyperOS
            Intent().setComponent(ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")),
            Intent().setComponent(ComponentName("com.miui.securitycenter", "com.miui.powercenter.PowerSettings")),
            // Huawei / Honor
            Intent().setComponent(ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity")),
            Intent().setComponent(ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity")),
            Intent().setComponent(ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity")),
            // Samsung
            Intent().setComponent(ComponentName("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity")),
            Intent().setComponent(ComponentName("com.samsung.android.sm", "com.samsung.android.sm.ui.battery.BatteryActivity")),
            Intent().setComponent(ComponentName("com.samsung.android.sm_cn", "com.samsung.android.sm.ui.battery.BatteryActivity")),
            // Oppo / Realme / ColorOS
            Intent().setComponent(ComponentName("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity")),
            Intent().setComponent(ComponentName("com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity")),
            Intent().setComponent(ComponentName("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity")),
            // Vivo / FuntouchOS / OriginOS
            Intent().setComponent(ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity")),
            Intent().setComponent(ComponentName("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager")),
            // OnePlus
            Intent().setComponent(ComponentName("com.oneplus.security", "com.oneplus.security.chainlaunch.view.ChainLaunchAppListAct")),
            // Asus
            Intent().setComponent(ComponentName("com.asus.mobilemanager", "com.asus.mobilemanager.autostart.AutoStartActivity")),
            // Transsion (Infinix / Tecno / Itel)
            Intent().setComponent(ComponentName("com.transsion.phonemanager", "com.transsion.phonemanager.view.AutoRunActivity"))
        )

        val packageManager = context.packageManager
        for (intent in oemIntents) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (packageManager.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY).isNotEmpty()) {
                try {
                    context.startActivity(intent)
                    Log.i(TAG, "Successfully opened OEM autostart settings with intent: $intent")
                    return true
                } catch (e: Exception) {
                    Log.w(TAG, "Error opening OEM autostart intent: ${e.message}")
                }
            }
        }

        // Fallback to app details
        openAppDetailsSettings(context)
        return false
    }

    /**
     * Opens Application Details Settings screen.
     */
    fun openAppDetailsSettings(context: Context) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${context.packageName}")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to open application details settings: ${e.message}")
        }
    }
}
