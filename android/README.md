# SerchTube Remote — APK Android

Contenedor nativo mínimo para el mando de SerchTube.

## Qué hace

- Al abrir por primera vez prueba el último host guardado.
- Si no responde, busca hosts de SerchTube en la red Wi‑Fi (puerto 3000) y conecta al primero disponible.
- El menú de tres puntos permite:
  - Escanear el QR que muestra la pantalla del host.
  - Buscar otro host y elegir de una lista (sin conectar automáticamente).
  - Ingresar la IP manualmente.
- Comprueba GitHub **una sola vez al iniciar** la app; si hay una versión nueva ofrece
  actualizar. No vuelve a consultar al reanudar ni con temporizadores.
- El menú de tres puntos del mando (y la pantalla inicial sin host) incluye
  **Buscar actualización** para consultar a demanda.
- Al aceptar, descarga el APK dentro de la app desde GitHub, comprueba su SHA-256, el
  paquete y la versión, y abre el instalador de Android. La primera vez hay que permitir
  instalar apps desconocidas para SerchTube Remote.
- Conserva el host guardado al cerrar la app o perder la conexión.
- Si el host no responde, muestra “Reconectando…” y reintenta solo cada pocos segundos; no vuelve a pedir escanear el QR.
- Guarda la IP para abrir directo las próximas veces.
- No requiere HTTPS ni instalar la PWA.

El escaneo de QR usa la cámara del sistema y la librería ZXing Core 3.5.3
(Apache License 2.0), incluida en `android/libs`.

## Compilar

Requiere JDK y Android SDK (build-tools 36.0.0, platform android-36):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File android\build-apk.ps1
```

El APK firmado se genera en:

```text
public/SerchTubeRemote.apk
```

## Instalar

El botón de instalar del mando, en Android, descarga ese APK desde GitHub. Las
actualizaciones internas se descargan en la carpeta privada de la app y se comparten con
el instalador mediante `UpdateFileProvider` (nunca con rutas `file://`).

Para publicar una versión nueva hay que subir el APK a `public/`, actualizar
`versionCode`/`versionName` en `android/AndroidManifest.xml` y completar `sha256` en
`public/android-version.json`. El `sha256` es obligatorio para que el actualizador acepte
el archivo.

La keystore de firma está en `android/keystore/serchtube.keystore` para que las
actualizaciones futuras puedan instalarse encima sin desinstalar.
