

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Instalar en otra PC (una sola vez)

Todo el proyecto es **agnóstico del equipo**: no hay rutas, usuarios ni dispositivos
fijos, y los scripts de arranque/actualización hablan solo con GitHub (no con la PC
donde se desarrolló).

Requisitos de esa PC: **Node.js** (obligatorio) e **Internet**. Git es **opcional**
(sin Git, el actualizador descarga el ZIP de la rama; con Git la actualización es más
rápida y en un solo paso).

1. Trae el proyecto una vez:
   - con Git: `git clone https://github.com/blooderscrew1-alt/SerchTube-PC.git serchtube`
   - o descarga el ZIP de la rama y descomprímelo.
2. (Opcional) copia tu `.env` si quieres las mismas claves; si no, la app restaura las
   claves guardadas en el navegador de ese equipo.
3. Doble clic en **`Instalar en esta PC.bat`** (`scripts/install-serchtube.ps1`):
   comprueba Node.js/npm, crea el `.env` si falta, instala dependencias, registra el
   arranque automático y abre SerchTube. No necesita Git.

Después, en esa PC, para actualizar: **`Actualizar SerchTube.bat`**.
Si falta Node.js, el script lo avisa; instalalo desde https://nodejs.org.

Lo que **no** viaja entre PCs (es lo esperable): `node_modules/`, tus claves
(`.env`), los registros (`logs/`) y el perfil del navegador (extensiones, ajustes y
claves guardadas en `localStorage` son de cada equipo).

## Limpieza automática antes de apagar (cualquier PC)

Cuando el **Auto-Apagado** de SerchTube va a apagar la PC, antes limpia archivos
regenerables que se acumulan con los días. Así el siguiente encendido es más rápido y
la app no arrastra basura de sesiones anteriores.

Qué borra (solo si no se tocaron en los últimos **7 días**):

- Temporales del sistema (`%TEMP%` en Windows, `os.tmpdir()` en Linux/Mac).
- Restos propios de SerchTube en la carpeta temporal (actualizaciones, capturas,
  perfiles temporales, etc.).
- Caché de los perfiles dedicados `SerchTubeEdge*` (no toca cookies ni contraseñas).
- Logs de SerchTube con más de 30 días.

Lo que **nunca** toca: documentos, descargas, cookies, historial, contraseñas ni el
perfil personal del navegador. Si un archivo está en uso, lo salta. Si la limpieza
tarda demasiado, se detiene sola para no retrasar el apagado.

Se puede activar/desactivar en **Auto-Apagado → Limpiar Temporales Antes de Apagar**
(activado por defecto). También se puede ejecutar a mano:

- Doble clic en **`Limpiar temporales de SerchTube.bat`**
- o `npm run limpiar`
- simulación sin borrar: `npm run limpiar -- --dry-run`

Variables opcionales (en `.env` o en el entorno):

```ini
SERCHTUBE_LIMPIAR_AL_APAGAR=1     # 0 para desactivar la limpieza automática
SERCHTUBE_LIMPIAR_DIAS=7          # antigüedad mínima de los archivos
SERCHTUBE_LIMPIAR_MAX_SEGUNDOS=120 # presupuesto máximo antes de apagar
```

Además, el actualizador ahora **recompila `dist/`** cuando cambia el código, para que
SerchTube arranque siempre en modo producción (rápido) y no caiga en `npm run dev`.

## PC host sin GitHub: un solo ejecutable (.exe)

Para una PC que **no tiene Git, ni npm, ni cuentas** hay un ejecutable único que hace
todo. Los ejecutables se publican en **GitHub Releases** (no dentro del repositorio,
para que este no crezca con binarios). Hay **dos variantes**:

| Variante | Tamaño | Necesita en la host |
|---|---|---|
| `SerchTube.exe` | **1,5 MB** | Windows + **Node.js** en el PATH |
| `SerchTube-con-Node.exe` | **34 MB** | solo **Windows** (Node va adentro) |

**Descarga directa** (el repositorio es público: no hace falta cuenta ni Git), con el
navegador de la PC host:

    https://github.com/blooderscrew1-alt/SerchTube-PC/releases/latest/download/SerchTube.exe
    https://github.com/blooderscrew1-alt/SerchTube-PC/releases/latest/download/SerchTube-con-Node.exe

Esas URLs son **fijas**: siempre apuntan a la última Release publicada.

Qué hace al ejecutarlo:

- **Primera vez en esa PC**: instala en `%LOCALAPPDATA%\SerchTube`, crea el acceso
  directo *SerchTube Music* en el Escritorio, registra el arranque automático y abre
  la app.
- **Las siguientes veces**: doble clic en el nuevo `.exe` → **actualiza** la
  instalación conservando tus claves (`.env`) y tus registros (`logs/`).
- **No necesita internet ni `node_modules`**: el servidor va empaquetado con todas
  sus dependencias dentro (un único `server.cjs` de ~3 MB) y el frontend ya compilado.
- Es **un solo archivo**: no hay que copiar carpetas ni ejecutar comandos.
- La variante con Node usa **su propio `node.exe`**: sirve incluso en PCs donde Node
  no está instalado (el lanzador lo detecta y lo usa automáticamente).

Generarlos y publicarlos (en la PC de desarrollo, después de cada cambio):

- doble clic en `Publicar ejecutables.bat` → compila los dos `.exe` y los sube a una
  Release nueva (etiqueta `portable-<commit>`). Ese es el camino normal.
- Solo generar, sin publicar:
  - `Generar ejecutable portable.bat` → el chico
  - `Generar ejecutable portable.bat -ConNode` → el que incluye Node (la primera vez
    descarga Node LTS ~30 MB y lo deja cacheado en `build\cache\`)
  - o `npm run portable` (con `-- -ConNode` para la variante grande)

Mantenimiento de las Releases (cada una pesa ~36 MB entre los dos `.exe`):

- `scripts\limpiar-releases.ps1` conserva las N más recientes y borra las anteriores
  (con sus etiquetas). Sin `-Confirmar` solo muestra lo que haría:
  - `... -Conservar 5` → simulación
  - `... -Conservar 5 -Confirmar` → borra de verdad
- La URL fija `releases/latest/download/...` siempre apunta a la Release más nueva, así
  que limpiar las viejas no rompe ninguna descarga.

## Micrófono directo desde el móvil (satélite Android)

La app Android **Serch Mic Client** (código en `mic-client/`, APK listo en
`public/SerchMicClient-1.6.apk`) convierte el teléfono en un
**micrófono inalámbrico más para la PC**.

1. En el PC instala **VB-Cable** (gratuito, requiere administrador): https://vb-audio.com/Cable
   Windows mostrará el micrófono virtual **"CABLE Output"**.
2. Instala el APK en el teléfono y conéctalo al PC (Wi-Fi o QR de emparejamiento).
   También puedes abrir en SerchTube **Ajustes → “App Android: Micrófono Satélite (APK por QR)”**
   y escanear el QR con la cámara del teléfono: descarga el APK directamente desde GitHub
   (esa sección también muestra el enlace de VB-Cable y los pasos de instalación).
3. La app ya es **solo micrófono directo**: no tiene ajustes de idioma ni de reconocimiento
   de voz, porque el teléfono no interpreta nada.
4. Cuando el teléfono oiga la palabra clave (por defecto *"Música"*), enviará el audio PCM
   (16 kHz mono) por el WebSocket al PC; el servidor lo reproduce en **"CABLE Input"** y
   Windows lo expone como **"CABLE Output"**.
5. En SerchTube (o en cualquier otra app: Discord, juegos, navegador) elige **"CABLE Output"**
   como micrófono de entrada.

Detalles:

- No se transcribe ni se interpreta nada en el teléfono: solo viaja el audio.
- La transmisión se corta sola tras ~1,5 s de silencio, a los 20 s como máximo o si se pierde
  la conexión; luego el teléfono vuelve a escuchar la palabra clave.
- **Sintonía Mesh** entre satélites (UDP 8999): si varios teléfonos escuchan la palabra clave
  a la vez, solo el de mejor señal envía audio y el resto cede la captura; al terminar se
  libera el turno para que los demás puedan usarlo.
- **Jerarquía de micrófonos**: en SerchTube → Ajustes → *"Solo Micrófonos Satélite"* puedes
  elegir **"PC primero"** (predeterminado: el servidor rechaza el micrófono directo de los
  satélites mientras el micrófono de la PC está en uso, con el error `PC_MIC_PRIORITY`) o
  **"Satélites primero"** (la PC detiene su micrófono local mientras un satélite transmite).
  La preferencia se guarda en `.serchtube-runtime/mic-priority.json` y se consulta en
  `GET /api/mic-priority` / `POST /api/mic-priority`.
- El puente de audio es `scripts/virtual-mic-bridge.ps1` (se lanza solo desde el servidor,
  `virtualMic.ts`). Estado: `GET /api/virtual-mic/status`. Si falta VB-Cable el servidor
  responde con `VB_CABLE_NOT_FOUND` y la app del móvil lo avisa.
- El APK incluido está firmado con clave de depuración local: si tenías instalada la
  versión anterior de AI Studio, desinstálala antes de instalar esta.
- **Actualizaciones Android**: Serch Mic Client (1.6) y SerchTube Remote (1.8) consultan
  GitHub una sola vez al iniciar la app; no hay temporizadores ni nuevas consultas al volver
  de segundo plano. Si hay una versión nueva, la descargan dentro de la app, verifican su
  SHA-256 y abren el instalador de Android. La primera vez hay que permitir instalar apps
  desconocidas para esa app. También se puede consultar a demanda desde **Ajustes →
  Actualizaciones** (Mic Client) o desde el menú **Buscar actualización** (Remote).
- Al publicar una versión nueva hay que actualizar `public/mic-client-version.json` o
  `public/android-version.json`: `versionCode`, `versionName`, `apkUrl`, `notes` y el
  `sha256` del APK. El `sha256` es obligatorio para que el actualizador acepte el archivo.

### Compilar la app Android (opcional)

```powershell
cd mic-client
# Requiere JDK 21, Android SDK (platform 36) y Gradle 9.x
gradle :app:assembleRelease
# APK en mic-client/app/build/outputs/apk/release/app-release.apk
Copy-Item app\build\outputs\apk\release\app-release.apk ..\public\SerchMicClient-1.6.apk -Force
```

Sin keystore propio (`KEYSTORE_PATH` / `STORE_PASSWORD` / `KEY_PASSWORD` / `KEY_ALIAS`) la
build de release firma con `debug.keystore` local (ignorado por Git).

## Búsqueda musical por voz (recuperación escalonada)

Antes de resolver el vídeo, la búsqueda de voz consulta el **corrector de Google**
(sugerencias Web y YouTube). Si Google propone una corrección cercana y segura
(por ejemplo `neberita → neverita` o `bad boni neverita → bad bunny neverita`),
se busca primero esa frase en **Google.com → Videos**; la transcripción original
queda como respaldo y como variante en el motor inteligente de YouTube. El mismo
camino se usa en las órdenes de voz enviadas por mandos satélite.

El motor `voiceQueryEngine.ts` interpreta lo que se dice por voz antes de buscar:

1. **Analiza la intención**: canción concreta (*«pon X de Y»*), música de un artista,
   éxitos, género, playlist, mezcla o **fragmento de letra** (*«la que dice…»*), y la
   variante pedida (remix, en vivo, instrumental, acústica, cover).
2. **Genera variantes limitadas** (máximo 4-5, sin repetir): petición limpia → variante
   pedida → recombinación título/artista → intención → corrección de Google → fonética.
3. **Compara fonéticamente español ↔ inglés** (clave de sonido + esqueleto de
   consonantes): *jalo ≈ hello*, *kuin ≈ queen*, *mai guerl ≈ my girl*.
4. **Puntúa cada candidato** con las señales del motor existente **más** las de la
   petición (título, artista, fonética, género, variante) y elige el mejor candidato que
   **cumpla lo esencial**, no el que más palabras coincida.
5. **No reproduce nada al azar**: si no hay coincidencia suficiente, avisa
   (*«No encontré "X" con suficiente confianza»*) en vez de poner otra canción.
6. **Corta antes** cuando encuentra una coincidencia de alta confianza y coherente, y
   reutiliza el resultado si la misma frase se repite en menos de 2,5 s (anti-duplicados).

Diagnóstico: el servidor registra con la etiqueta `[BusquedaVoz]` la transcripción, las
variantes generadas, los candidatos con su puntuación y el motivo de la elección.

Pruebas de regresión (59 casos, sin red):

```
npm run prueba-voz
```

Cubren título+artista correctos, errores fonéticos, artistas extranjeros pronunciados en
español, títulos parecidos, música de un artista, remix/en vivo, fragmentos de letra,
reconocimiento incompleto y comandos que no deben buscarse.

Detalles útiles:

- Al ser un `.exe` sin firma digital, Windows puede mostrar *"Windows protegió tu
  PC"*: hay que pulsar **Más información → Ejecutar de todas formas**.- Si algo falla en la host, el instalador deja la traza en
  `%TEMP%\serchtube-install.log`.
- En la host **no** hace falta Python ni Git.
- La publicación usa la credencial que Git ya tiene guardada para github.com; si no
  existe, se puede pasar un token con `-Token ghp_xxx` (permiso `repo`).

## Actualizar a la última versión (un clic)

No hace falta volver a descargar el proyecto ni reinstalar nada: esta carpeta ya
es un clon de git, y las actualizaciones se aplican encima.

- Doble clic en `Actualizar SerchTube.bat`, o
- `npm run actualizar`, o
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\update-serchtube.ps1`

Qué hace ([scripts/update-serchtube.ps1](scripts/update-serchtube.ps1)):

1. Trae **solo lo que cambió** (`git fetch` + `git pull`): no vuelve a bajar todo.
2. Ejecuta `npm install` **únicamente** si cambió `package.json` /
   `package-lock.json` / `bun.lock` o si falta `node_modules`. Si no, no pierde tiempo.
3. **Reinicia el servidor** (detecta el que escucha en el puerto) para que tome el
   código nuevo; si estaba apagado, lo arranca.
4. **Cierra la ventana vieja de SerchTube y abre una nueva** con el código
   actualizado. Antes solo se recargaba el servidor, pero la ventana abierta podía
   seguir ejecutando el JavaScript viejo y parecía que la actualización no se aplicó.
5. Muestra un resumen: versión anterior → nueva, dependencias y estado del servidor.

No toca tus claves (`.env`), tus registros (`logs/`) ni `node_modules/`.

Opciones: `-SinReiniciar`, `-Reiniciar` (forzar reinicio aunque no haya cambios),
`-Forzar` (descarta cambios locales), `-SinDependencias`, `-Rama <rama>`.

- Si tienes cambios locales sin guardar, los guarda en `git stash` y te indica cómo
  recuperarlos (`git stash pop`).
- Si la carpeta **no** es un repositorio git (la bajaste como ZIP), **no hace falta
  Git**: el script descarga el ZIP de la rama y copia encima conservando
  `node_modules`, `.env` y `logs`. Para pasar al modo git (más rápido y permite
  `-Forzar`), clona una vez y copia tu `.env`:
  `git clone https://github.com/blooderscrew1-alt/Serchtube-PC.git serchtube`

## Arranque en una sola ventana (Windows)

Al encender la PC, el navegador puede restaurar las pestañas de la sesión anterior
y terminar abriendo SerchTube varias veces. Para que eso no pase, arranca siempre
desde el lanzador:

- Doble clic en `Iniciar SerchTube.bat`, o
- `npm run iniciar`, o
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\start-serchtube.ps1`

El lanzador ([scripts/start-serchtube.ps1](scripts/start-serchtube.ps1)):

1. Si el servidor ya responde en `http://localhost:3000/api/health`, no arranca
   otro (evita duplicar procesos y el error de puerto ocupado). Si no responde,
   lo inicia oculto y registra todo en `logs/servidor.log`.
2. Abre el navegador en **modo app con TU PERFIL DE SIEMPRE** (por defecto):
   una sola ventana, sin barra de pestañas, y con **tus extensiones, tus ajustes y
   tus claves guardadas** tal como los tenías.
3. El **micrófono usa el permiso que tu perfil ya tiene guardado**. Si todavía no lo
   tiene, el navegador pregunta **una sola vez** y lo recuerda para siempre.
   No se usan *flags* de Chromium: `--use-fake-ui-for-media-stream` está en la lista
   de flags peligrosos y hacía que el navegador mostrara el aviso *"estás usando una
   línea de comandos no compatible"*. En modo `-Perfil dedicado` el permiso se deja
   escrito en ese perfil, así no pregunta nunca (sin flags).
4. Si la ventana de la app ya está abierta, la trae al frente y **no abre otra**,
   así que puedes ejecutarlo cuantas veces quieras (arranque de Windows, doble
   clic, script propio).
   La extensión propia **YouTube Auto Zoom - Barras negras** (incluida en
   `extensions/yt-blackbars/`) se carga por defecto si el navegador no tiene ya
   una copia válida; en versiones modernas de Edge/Chrome/Brave el lanzador añade
   el modificador necesario para que la carga local siga funcionando. Si el
   navegador solo estaba en segundo plano, reinicia esos procesos para aplicarla;
   si tiene ventanas visibles, avisa para que lo cierres y vuelvas a iniciar.
5. En el **arranque automático de Windows** cierra todas las ventanas del
   navegador elegido (Edge por defecto), aunque hayan quedado restauradas de la
   sesión anterior, y abre **una sola ventana de SerchTube**. Esto evita que dos
   ventanas abran `SpeechRecognition` a la vez y una cancele a la otra (`aborted`).
   En un arranque manual solo se cierran las ventanas cuyo título contiene
   "SerchTube"; para forzar el modo estricto a mano: `-SoloUnaVentanaEdge`.
6. Registra SerchTube en el **autoinicio de Windows** la primera vez que lo
   ejecutas (una sola vez; después no toca nada más).

## Arranque automático al encender la PC

Con la primera ejecución manual del `.bat` ya queda todo listo: el lanzador crea
un acceso directo en la carpeta **Inicio** del usuario
(`shell:startup\SerchTube Music.lnk`) que apunta a
[scripts/start-serchtube-silencioso.vbs](scripts/start-serchtube-silencioso.vbs).
Ese guion lanza el `.ps1` **sin ninguna ventana de consola**, espera 15 segundos
a que Windows termine de iniciar sesión, arranca el servidor si hace falta y abre
la única ventana del navegador. Ya no hay que abrir nada a mano ni apuntar accesos
directos propios.

- Desactivarlo: doble clic en `Quitar autoinicio de SerchTube.bat`
  (o `-QuitarAutoInicio`). Se puede volver a activar volviendo a ejecutar el
  `.bat` de arranque.
- No registrarlo nunca: `-SinAutoInicio`.
- Cambiar la espera del arranque: `-RetardoSegundos 25`.
- Traza de cada arranque: `logs/lanzador.log` (y `logs/servidor.log`).
- La entrada aparece en **Administrador de tareas → Aplicaciones de inicio** como
  `SerchTube Music`, y se puede desactivar también desde ahí.

Opciones:

- `-Modo pestana` → una pestaña normal en lugar de la ventana en modo app.
- `-Navegador edge|chrome|brave|predeterminado` → fuerza el navegador (por defecto
  usa el que exista: Edge, Chrome o Brave).
- `-SinPermisoMicro` → no escribir el permiso del micrófono en el perfil dedicado
  (en ese caso el navegador preguntará una vez).
- `-Perfil dedicado` → perfil aparte, aislado, sin extensiones ni datos previos
  (modo kiosco). Con `-RepararPerfil` (o `Reparar perfil de Edge.bat`) se aparta el
  perfil dedicado y se crea uno limpio.
- `-SinNavegador` → solo comprueba/arranca el servidor, sin abrir el navegador.
- `-SinExtensionPropia` → no cargar Auto Zoom; solo hace falta si prefieres
  instalar tus extensiones a mano.
- `-SinAutoInicio` / `-QuitarAutoInicio` → no registrar / quitar del autoinicio.
- `-Puerto 3000`, `-PerfilEdge <ruta>`, `-EsperaServidor <segundos>`,
  `-RetardoSegundos <segundos>`.

### Una sola ventana, sin errores de "directorio de datos"

El lanzador evita el mensaje *"no puede leer ni escribir en el directorio de datos"*,
que aparece cuando **dos** procesos abren el mismo perfil a la vez (típico al
encender la PC: el autoinicio + Windows relanzando lo que estaba abierto). Para eso:

- **Candado** (`Mutex`): si ya hay un arranque en curso, el segundo no hace nada.
- La ventana de la app se busca **por título exacto** entre las ventanas del
  navegador (un mismo proceso puede tener varias: la app, otras pestañas, avisos).
- En modo `-Perfil dedicado`: detecta procesos con ese perfil **aunque todavía no
  tengan ventana**, comprueba que el directorio se pueda escribir antes de abrir y,
  si la ventana no aparece en 25 s, aparta el perfil y reintenta con uno limpio.

## Monitor Bluetooth y prioridad de salida de audio (Windows)

En **Ajustes → Monitor Bluetooth y Prioridad de Audio** aparecen las salidas de
audio Bluetooth conectadas en ese momento. Pulsa **Agregar** para incorporarlas a
la jerarquia; el numero **1** es el favorito y los botones de flecha cambian el
orden. La lista se guarda en `serchtube-bluetooth.json` (ignorado por Git) y se
mantiene por PC.

- Con **Conexion y cambio automatico** activo, cuando un dispositivo de la lista
se conecta (o cambia la conexion) SerchTube transfiere la salida al primero
disponible. Si el favorito en uso se apaga, pasa automaticamente al siguiente
conectado. Una eleccion manual hecha desde **Usar** se respeta hasta que vuelva a
cambiar la conexion.
- SerchTube **no intenta encender ni conectar** dispositivos Bluetooth apagados o
desconectados, y no reintenta cambios de salida que Windows rechace. Antes lo
hacia cada pocos segundos (activando/desactivando servicios A2DP), lo que hacia
cortar y reanudar el audio en bucle. Ahora se hace como maximo un cambio
automatico por cada cambio real de conexion, para no interrumpir la musica.
- Solo se consideran salidas de audio Bluetooth; los altavoces USB/HDMI no se
mezclan con la prioridad. El monitor no cambia el volumen.
- Las rutas `/api/bluetooth/*` solo aceptan conexiones locales de la PC. El
ayudante de PowerShell se inicia de forma perezosa y espera por evento a la
proxima orden o sondeo (cada 2.5 s; la lista de emparejados se actualiza cada
15 s), para reducir el trabajo en segundo plano.
- Pruebas: `npm run prueba-bluetooth` (logica, persistencia y jerarquia simulada)
  y `npm run prueba-bluetooth -- --real` (ayudante real de Windows; comprueba la
  salida activa sin cambiar el audio del equipo).
