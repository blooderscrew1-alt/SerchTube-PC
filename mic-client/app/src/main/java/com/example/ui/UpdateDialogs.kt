package com.example.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.BuildConfig
import com.example.ui.theme.CyanAccent
import com.example.ui.theme.DarkBorder
import com.example.ui.theme.DarkSurfaceCard
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.theme.ZenOledBlack
import com.example.update.UpdateManager
import com.example.update.UpdateState
import java.util.Locale

@Composable
fun UpdateDialogHost(state: UpdateState) {
    val context = LocalContext.current
    when (state) {
        UpdateState.Idle -> Unit

        UpdateState.Checking -> UpdateDialogCard(
            title = "Buscando actualizaciones",
            dismissible = false,
            onDismiss = {},
            content = {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(22.dp),
                        color = CyanAccent,
                        strokeWidth = 2.dp
                    )
                    Text("Consultando GitHub…", color = TextSecondary, fontSize = 14.sp)
                }
            }
        )

        UpdateState.UpToDate -> UpdateDialogCard(
            title = "Serch Mic Client está al día",
            onDismiss = { UpdateManager.dismiss() },
            content = {
                Text(
                    "Ya tienes la última versión disponible (${BuildConfig.VERSION_NAME}).",
                    color = TextSecondary,
                    fontSize = 14.sp
                )
            },
            confirmButton = {
                TextButton(onClick = { UpdateManager.dismiss() }) {
                    Text("Cerrar", color = CyanAccent)
                }
            }
        )

        is UpdateState.Available -> UpdateDialogCard(
            title = "Actualización disponible",
            onDismiss = { UpdateManager.dismiss() },
            content = {
                Text(
                    "Hay una nueva versión de Serch Mic Client (${state.info.versionName}).",
                    color = TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold
                )
                if (state.info.notes.isNotBlank()) {
                    Text(state.info.notes, color = TextSecondary, fontSize = 13.sp)
                }
                Text(
                    "Se descargará directamente desde GitHub y se abrirá el instalador de Android. Tus datos y ajustes se conservan.",
                    color = TextMuted,
                    fontSize = 12.sp
                )
            },
            confirmButton = {
                Button(
                    onClick = { UpdateManager.downloadUpdate(context) },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = CyanAccent,
                        contentColor = ZenOledBlack
                    )
                ) {
                    Text("Actualizar", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { UpdateManager.dismiss() }) {
                    Text("Más tarde", color = TextSecondary)
                }
            }
        )

        is UpdateState.Downloading -> {
            val fraction = if (state.totalBytes > 0) {
                (state.downloadedBytes.toFloat() / state.totalBytes.toFloat()).coerceIn(0f, 1f)
            } else {
                null
            }
            UpdateDialogCard(
                title = "Descargando actualización",
                dismissible = false,
                onDismiss = {},
                content = {
                    Text(
                        "Serch Mic Client ${state.info.versionName} desde GitHub…",
                        color = TextSecondary,
                        fontSize = 13.sp
                    )
                    if (fraction != null) {
                        LinearProgressIndicator(
                            progress = { fraction },
                            modifier = Modifier.fillMaxWidth(),
                            color = CyanAccent,
                            trackColor = DarkBorder
                        )
                    } else {
                        LinearProgressIndicator(
                            modifier = Modifier.fillMaxWidth(),
                            color = CyanAccent,
                            trackColor = DarkBorder
                        )
                    }
                    val detail = if (state.totalBytes > 0) {
                        "${state.progress}% · ${formatMegabytes(state.downloadedBytes)} de ${formatMegabytes(state.totalBytes)}"
                    } else {
                        formatMegabytes(state.downloadedBytes)
                    }
                    Text(detail, color = TextSecondary, fontSize = 12.sp)
                    Text(
                        "No cierres la app mientras se descarga.",
                        color = TextMuted,
                        fontSize = 11.sp
                    )
                }
            )
        }

        is UpdateState.ReadyToInstall -> UpdateDialogCard(
            title = "Actualización descargada",
            onDismiss = { UpdateManager.dismiss() },
            content = {
                Text(
                    "Serch Mic Client ${state.info.versionName} está listo.",
                    color = TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    "Pulsa Instalar y confirma en el instalador de Android. Tus datos y ajustes se conservan.",
                    color = TextSecondary,
                    fontSize = 13.sp
                )
            },
            confirmButton = {
                Button(
                    onClick = { UpdateManager.installDownloaded(context) },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = CyanAccent,
                        contentColor = ZenOledBlack
                    )
                ) {
                    Text("Instalar", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { UpdateManager.dismiss() }) {
                    Text("Más tarde", color = TextSecondary)
                }
            }
        )

        is UpdateState.PermissionRequired -> UpdateDialogCard(
            title = "Permiso de instalación",
            onDismiss = { UpdateManager.dismiss() },
            content = {
                Text(
                    "Android necesita tu permiso para instalar esta actualización desde Serch Mic Client.",
                    color = TextPrimary,
                    fontSize = 14.sp
                )
                Text(
                    "Activa «Permitir apps desconocidas» y vuelve a la app. Después podrás pulsar Instalar.",
                    color = TextSecondary,
                    fontSize = 13.sp
                )
            },
            confirmButton = {
                Button(
                    onClick = { UpdateManager.openInstallPermissionSettings(context) },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = CyanAccent,
                        contentColor = ZenOledBlack
                    )
                ) {
                    Text("Abrir ajustes", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { UpdateManager.dismiss() }) {
                    Text("Cerrar", color = TextSecondary)
                }
            }
        )

        is UpdateState.Error -> {
            val canRetry = state.retryCheck || state.update != null
            UpdateDialogCard(
                title = "No se pudo actualizar",
                onDismiss = { UpdateManager.dismiss() },
                content = {
                    Text(state.message, color = TextSecondary, fontSize = 14.sp)
                },
                confirmButton = {
                    if (canRetry) {
                        Button(
                            onClick = {
                                if (state.retryCheck) {
                                    UpdateManager.checkManually(context)
                                } else {
                                    UpdateManager.downloadUpdate(context)
                                }
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = CyanAccent,
                                contentColor = ZenOledBlack
                            )
                        ) {
                            Text("Reintentar", fontWeight = FontWeight.Bold)
                        }
                    } else {
                        TextButton(onClick = { UpdateManager.dismiss() }) {
                            Text("Cerrar", color = CyanAccent)
                        }
                    }
                },
                dismissButton = if (canRetry) {
                    {
                        TextButton(onClick = { UpdateManager.dismiss() }) {
                            Text("Cerrar", color = TextSecondary)
                        }
                    }
                } else {
                    null
                }
            )
        }
    }
}

@Composable
private fun UpdateDialogCard(
    title: String,
    dismissible: Boolean = true,
    onDismiss: () -> Unit,
    content: @Composable () -> Unit,
    confirmButton: (@Composable () -> Unit)? = null,
    dismissButton: (@Composable () -> Unit)? = null
) {
    AlertDialog(
        onDismissRequest = { if (dismissible) onDismiss() },
        containerColor = DarkSurfaceCard,
        title = {
            Text(
                title,
                color = TextPrimary,
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold
            )
        },
        text = {
            Column(
                modifier = Modifier.fillMaxWidth().padding(top = 2.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                content()
            }
        },
        confirmButton = { confirmButton?.invoke() },
        dismissButton = if (dismissButton != null) {
            { dismissButton() }
        } else {
            null
        }
    )
}

private fun formatMegabytes(bytes: Long): String =
    String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0))
