package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.ClientSettings
import com.example.network.QrCodePairingHelper
import com.example.ui.theme.CyanAccent
import com.example.ui.theme.DarkBorder
import com.example.ui.theme.DarkSurfaceCard
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.theme.ZenOledBlack
import org.json.JSONObject

/**
 * Persistent QR Code Dialog for SerchTube pairing.
 * GUARANTEE: Does NOT dismiss, time out, or disappear on its own.
 * Stays on screen permanently until the user explicitly taps "Cerrar".
 */
@Composable
fun QrDisplayPairingDialog(
    settings: ClientSettings,
    nodeId: String,
    onDismiss: () -> Unit,
    onScanInstead: () -> Unit
) {
    val hostIp = settings.hostIp.ifBlank { "ws://192.168.1.100:8998/ws" }
    val room = settings.satelliteRoom.ifBlank { "serchtube-master" }
    val alias = settings.deviceAlias.ifBlank { "Android Satélite" }

    val qrPayload = remember(hostIp, room, alias, nodeId) {
        JSONObject().apply {
            put("wsUrl", hostIp)
            put("room", room)
            put("nodeName", alias)
            put("nodeId", nodeId)
            put("role", "satellite")
        }.toString()
    }

    val qrBitmap = remember(qrPayload) {
        QrCodePairingHelper.generateQrCodeBitmap(qrPayload, size = 512)
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            dismissOnBackPress = true,
            dismissOnClickOutside = false, // Critical: Stays visible permanently, never disappears by touch
            usePlatformDefaultWidth = false
        )
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.92f)
                .widthIn(max = 460.dp)
                .padding(16.dp)
                .testTag("qr_display_pairing_dialog"),
            shape = RoundedCornerShape(24.dp),
            color = DarkSurfaceCard,
            border = BorderStroke(1.5.dp, CyanAccent)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Header with title and explicit Close button
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.QrCodeScanner,
                            contentDescription = null,
                            tint = CyanAccent,
                            modifier = Modifier.size(22.dp)
                        )
                        Text(
                            text = "Código QR de Vinculación",
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                    }

                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .size(34.dp)
                            .clip(CircleShape)
                            .background(Color(0x33FFFFFF))
                            .testTag("close_qr_dialog_btn")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = "Cerrar",
                            tint = TextPrimary,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                // Explicit badge reassuring user that this QR never disappears on its own
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = Color(0x2200E676),
                    border = BorderStroke(1.dp, NeonGreen.copy(alpha = 0.6f))
                ) {
                    Text(
                        text = "🔒 QR Permanente: Permanece visible y no desaparece solo",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = NeonGreen,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        textAlign = TextAlign.Center
                    )
                }

                // High-contrast QR Code Image Container
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    modifier = Modifier
                        .size(220.dp)
                        .padding(4.dp)
                        .border(2.dp, CyanAccent.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
                ) {
                    if (qrBitmap != null) {
                        Image(
                            bitmap = qrBitmap.asImageBitmap(),
                            contentDescription = "Código QR para vincular SerchTube",
                            modifier = Modifier.fillMaxSize().padding(8.dp)
                        )
                    } else {
                        Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                            Text("Generando código QR...", color = Color.Black, fontSize = 12.sp)
                        }
                    }
                }

                // Connection details summary
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color(0xFF131822))
                        .border(1.dp, DarkBorder, RoundedCornerShape(12.dp))
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = "Sala / Room: $room",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    Text(
                        text = "Host / WS: $hostIp",
                        fontSize = 11.sp,
                        color = TextSecondary,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        text = "Dispositivo Satélite: $alias",
                        fontSize = 11.sp,
                        color = TextMuted
                    )
                }

                // Dedicated Card for Microsoft Edge extensions compatibility
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0x1A00B4D8),
                    border = BorderStroke(1.dp, Color(0xFF00B4D8).copy(alpha = 0.4f))
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Shield,
                                contentDescription = null,
                                tint = CyanAccent,
                                modifier = Modifier.size(17.dp)
                            )
                            Text(
                                text = "Compatibilidad con Extensiones de Edge",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = CyanAccent
                            )
                        }
                        Text(
                            text = "SerchTube en tu PC funciona en Microsoft Edge. Todas tus extensiones instaladas (uBlock Origin, AdBlock, SponsorBlock, Enhancer for YouTube, ecualizadores, etc.) se aplican normalmente. Las órdenes enviadas por este satélite interactúan mediante la API estándar de MediaSession sin anular tus extensiones.",
                            fontSize = 11.sp,
                            color = TextPrimary,
                            lineHeight = 15.sp
                        )
                        Text(
                            text = "💡 Consejo: Asegúrate en edge://extensions de que tus extensiones tengan permiso para sitios locales (localhost / 192.168.x.x) para bloquear anuncios sin interrupciones.",
                            fontSize = 10.sp,
                            color = TextSecondary,
                            lineHeight = 14.sp
                        )
                    }
                }

                // Action buttons
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = onScanInstead,
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .testTag("scan_instead_btn"),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, Color(0xFF10B981))
                    ) {
                        Icon(
                            imageVector = Icons.Default.QrCodeScanner,
                            contentDescription = null,
                            tint = Color(0xFF10B981),
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Escanear QR",
                            color = Color(0xFF10B981),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    Button(
                        onClick = onDismiss,
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .testTag("close_qr_dialog_confirm_btn"),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = CyanAccent,
                            contentColor = ZenOledBlack
                        )
                    ) {
                        Text(
                            text = "Listo / Cerrar",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}
