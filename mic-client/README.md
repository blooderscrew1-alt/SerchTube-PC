# Serch Mic Client (satélite Android de SerchTube)

Cliente Android que complementa a **SerchTube Music PC**. Se conecta al PC por WebSocket
(`ws://IP:PUERTO/ws`) y ofrece:

- **Comandos de voz** para controlar la música (pausa, siguiente, volumen, buscar y poner…).
- **Micrófono directo**: al detectar la palabra clave, el teléfono envía su audio PCM
  (16 kHz mono, 16 bits) al PC. El servidor lo publica en un cable virtual (VB-Cable) para
  que Windows y cualquier app lo vean como un micrófono más (`CABLE Output`).
  Se activa en Ajustes → **"Micrófono directo del teléfono"**.
- **Llamada de voz del PC** / comandos remotos, estado de la cola, ping y diagnóstico.

El optimizador de voz Gemini AI fue retirado de la app: la resolución de comandos es 100 %
local (parser local + guardia conversacional + motor de búsqueda del PC).

## Requisitos en el PC

- SerchTube Music PC actualizado (incluye `virtualMic.ts` y `scripts/virtual-mic-bridge.ps1`).
- **VB-Cable** instalado en el PC (https://vb-audio.com/Cable, requiere administrador).
- Elegir **"CABLE Output"** como micrófono en SerchTube u otra aplicación.

## Compilar

Requisitos: JDK 21, Android SDK (platform 36, build-tools 36) y Gradle 9.x.

```powershell
gradle :app:assembleRelease
```

- APK resultante: `app/build/outputs/apk/release/app-release.apk`.
- Firma: si existen `KEYSTORE_PATH` / `STORE_PASSWORD` / `KEY_PASSWORD` / `KEY_ALIAS` se usa
  ese keystore; si no, se firma con `debug.keystore` local (no se sube a Git).
- El APK publicado está en `../public/SerchMicClient-1.6.apk`.
- **Despertador remoto del PC**: al detectar la palabra clave, además de iniciar el
  micrófono directo, el teléfono envía `ACTIVATE_MIC` al PC para que abra su escucha de
  comandos. Funciona aunque el PC no haya oído la palabra clave y aunque la prioridad sea
  «PC primero»; en ese caso el stream directo puede esperar, pero la PC empieza a escuchar.
- **Controles táctiles**: volumen, silencio, play/pausa, siguiente, anterior y acciones de
  la cola viajan marcados como `directControl`; el servidor no los bloquea por el
  arbitraje de turnos de voz ni por la deduplicación entre teléfonos.
- **Actualizaciones**: la app consulta `public/mic-client-version.json` en GitHub una sola
  vez al iniciar (no en `onResume` ni con temporizadores). En **Ajustes → Actualizaciones**
  hay un botón manual **Buscar actualización**. Al aceptar, descarga el APK dentro de la
  app a su carpeta privada, verifica el SHA-256 y el paquete/versión, y abre el instalador
  mediante `FileProvider`. La primera vez Android pide permitir apps desconocidas.
- Para publicar una versión hay que subir el APK a `../public/`, actualizar
  `versionCode`/`versionName` en `app/build.gradle.kts` y completar `sha256` en el JSON.

## Estructura

- `voice/RemoteMicForegroundService.kt`: servicio de escucha (SpeechRecognizer) y flujo de voz.
- `voice/DirectMicStreamer.kt`: captura AudioRecord y envío de PCM por WebSocket.
- `voice/LocalWhisperAsrEngine.kt`: motor local de palabra clave / Whisper.
- `network/RemoteNodeClient.kt`: WebSocket (JSON + tramas binarias PCM).
- `network/Protocol.kt`, `data/ClientSettings.kt`, `voice/ClientStateHolder.kt`: protocolo, ajustes y estado.
- `ui/SearchMicClientApp.kt`: interfaz Compose.
- `update/UpdateManager.kt` y `ui/UpdateDialogs.kt`: comprobación, descarga, verificación e instalación.
