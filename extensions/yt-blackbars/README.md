# YouTube Auto Zoom - Barras negras

Extensión de navegador incluida en SerchTube. Detecta las barras negras
incrustadas en el vídeo de YouTube y las elimina en tres modos:

- **Zoom**: rellena la pantalla sin deformar y recorta lo que sobra.
- **Estirar**: rellena la pantalla estirando la imagen.
- **Ajustar**: recorta únicamente las barras negras.

Está activa por defecto en modo **Zoom** y recuerda el último modo elegido.

## Integración con SerchTube

El lanzador `Iniciar SerchTube.bat` carga esta carpeta automáticamente cuando el
navegador no tiene ya una copia descomprimida válida. En Edge, Chrome y Brave
modernos añade también `--disable-features=DisableLoadExtensionCommandLineSwitch`,
necesario desde Chromium 137 para que `--load-extension` siga funcionando con una
extensión local. No hay que instalar nada desde la tienda.

La extensión atiende el puente `postMessage` de SerchTube:

- `serchtube-autozoom` con `action`: `set`, `set-active`, `status`, `cycle`,
  `redetect`, `get-more-videos`, `next-video`, `previous-video` o
  `play-video-id`.
- Responde con `serchtube-autozoom-status`.
- También notifica `serchtube-video-changed` y `serchtube-more-videos` para la
  cola de reproducción.

El botón **Auto Zoom** de la barra inferior de SerchTube usa este puente:
clic izquierdo alterna `Zoom → Estirar → Ajustar → Desactivado`; clic derecho
vuelve a detectar las barras del vídeo actual.

## Instalación manual (opcional)

1. Abre `edge://extensions` (o `chrome://extensions`).
2. Activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige esta carpeta.

Para que SerchTube la use por defecto no hace falta hacer esto: el lanzador se
encarga. Si una copia antigua quedó registrada en el navegador, ciérralo por
completo y vuelve a abrir SerchTube con su lanzador.
