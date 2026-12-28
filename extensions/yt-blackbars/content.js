(() => {
  'use strict';

  /*
   * YouTube Auto Zoom - Barras negras (integrante de SerchTube)
   *
   * Detecta las barras negras incrustadas en el vídeo y aplica Zoom, Estirar o
   * Ajustar. En SerchTube el reproductor vive en un iframe y la pantalla completa
   * la controla la página padre; por eso también se atiende el puente postMessage
   * que usa el botón Auto Zoom de SerchTube.
   */

  const DEFAULTS = Object.freeze({
    enabled: true,
    mode: 'zoom',
    strength: 100,
    threshold: 26,
    maxZoom: 2.5
  });
  const LABELS = { zoom: 'Zoom', stretch: 'Estirar', fit: 'Ajustar' };

  const SAMPLE_MS = 250;
  const HISTORY = 6;
  const STABLE_SPREAD = 0.01;
  const GIVE_UP = 40;
  const MAX_BAR = 0.46;
  const MIN_BAR = 0.012;
  const SAMPLE_W = 320;

  const BRIDGE_IN = 'serchtube-autozoom';
  const BRIDGE_OUT = 'serchtube-autozoom-status';
  const SOURCE_IN = 'serchtube';
  const SOURCE_OUT = 'yt-autozoom';

  let cfg = { ...DEFAULTS };
  let video = null;
  let signature = '';
  let history = [];
  let detected = null;
  let failed = false;
  let locked = false;
  let samples = 0;
  let observer = null;
  let forcedActive = false;
  const diag = { frames: 0, reason: 'esperando', raw: null };

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  function getPlayer() {
    return document.getElementById('movie_player') || document.querySelector('.html5-video-player');
  }

  /* ---------- Activación: pantalla completa real o puente de SerchTube ---------- */
  function isFullscreen() {
    if (forcedActive) return true;
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    return !!(fs && video && (fs === video || fs.contains(video)));
  }

  /* ---------- Selección del vídeo ---------- */
  function pickVideo() {
    const videos = [...document.querySelectorAll('video')].filter(
      candidate =>
        candidate.videoWidth > 0 &&
        candidate.offsetWidth > 0 &&
        candidate.offsetHeight > 0
    );
    if (!videos.length) return null;
    videos.sort((a, b) => {
      if (a.paused !== b.paused) return a.paused ? 1 : -1;
      return b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight;
    });
    return videos[0];
  }

  /* ---------- Análisis de barras negras en un fotograma ---------- */
  function analyze(v) {
    const W = SAMPLE_W;
    const H = Math.max(16, Math.round((W * v.videoHeight) / v.videoWidth));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    if (!ctx) {
      diag.reason = 'canvas no disponible';
      return null;
    }

    let data;
    try {
      ctx.drawImage(v, 0, 0, W, H);
      data = ctx.getImageData(0, 0, W, H).data;
    } catch (error) {
      diag.reason = 'bloqueado: ' + error.message;
      return 'blocked';
    }

    const threshold = cfg.threshold;
    const rowCount = new Uint16Array(H);
    const colCount = new Uint16Array(W);
    for (let y = 0, i = 0; y < H; y++) {
      for (let x = 0; x < W; x++, i += 4) {
        const luminance =
          0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        if (luminance > threshold) {
          rowCount[y]++;
          colCount[x]++;
        }
      }
    }

    const tolRow = Math.max(1, Math.floor(W * 0.02));
    const tolCol = Math.max(1, Math.floor(H * 0.02));
    const maxRows = Math.floor(H * MAX_BAR);
    const maxCols = Math.floor(W * MAX_BAR);

    let top = 0;
    let bottom = 0;
    let left = 0;
    let right = 0;
    while (top < maxRows && rowCount[top] <= tolRow) top++;
    while (bottom < maxRows && rowCount[H - 1 - bottom] <= tolRow) bottom++;
    while (left < maxCols && colCount[left] <= tolCol) left++;
    while (right < maxCols && colCount[W - 1 - right] <= tolCol) right++;

    if (top >= maxRows || bottom >= maxRows || left >= maxCols || right >= maxCols) {
      diag.reason = 'fotograma muy oscuro o ambiguo';
      return null;
    }

    let lit = 0;
    for (let y = top; y < H - bottom; y++) lit += rowCount[y];
    const area = (H - top - bottom) * (W - left - right);
    if (area < W * H * 0.1 || lit < area * 0.005) {
      diag.reason = 'contenido casi negro';
      return null;
    }

    // Un píxel de margen hacia dentro evita los bordes suavizados.
    const inside = n => (n > 0 ? n + 1 : 0);
    diag.reason = 'ok';
    return {
      t: inside(top) / H,
      b: inside(bottom) / H,
      l: inside(left) / W,
      r: inside(right) / W
    };
  }

  /* ---------- Estabilización: se fija una sola vez por vídeo ---------- */
  function resetDetection() {
    history = [];
    detected = null;
    locked = false;
    samples = 0;
    diag.reason = 'esperando';
  }

  function addSample(sample) {
    samples++;
    history.push(sample);
    if (history.length > HISTORY) history.shift();
    if (history.length < HISTORY) return;

    const minimum = {};
    let stable = true;
    for (const key of ['t', 'b', 'l', 'r']) {
      const values = history.map(item => item[key]);
      minimum[key] = Math.min(...values);
      if (Math.max(...values) - minimum[key] > STABLE_SPREAD) stable = false;
    }
    if (!stable && samples < GIVE_UP) return;

    // Si una barra desaparece en una muestra, se toma el mínimo conservador.
    for (const key of ['t', 'b', 'l', 'r']) {
      if (minimum[key] < MIN_BAR) minimum[key] = 0;
    }
    detected = minimum;
    locked = true;
    diag.reason = 'fijado';
    console.log('[YT AutoZoom] barras fijadas para este vídeo:', detected);
    render();
  }

  /* ---------- Aplicación de la transformación ---------- */
  function clearTransform() {
    if (!video) return;
    video.style.removeProperty('transform');
    video.style.removeProperty('transform-origin');
    video.style.removeProperty('transition');
  }

  // Posición y tamaño del vídeo dentro del reproductor, ignorando transform.
  function layout() {
    const player = video.closest('.html5-video-player') || video.offsetParent || video.parentElement;
    if (!player) return null;
    let x = 0;
    let y = 0;
    let element = video;
    while (element && element !== player) {
      x += element.offsetLeft;
      y += element.offsetTop;
      element = element.offsetParent;
    }
    if (element !== player) {
      x = video.offsetLeft;
      y = video.offsetTop;
    }
    return {
      Pw: player.clientWidth,
      Ph: player.clientHeight,
      vw: video.offsetWidth,
      vh: video.offsetHeight,
      x,
      y
    };
  }

  function render() {
    if (!video || !cfg.enabled || !isFullscreen() || !detected || failed) {
      clearTransform();
      return;
    }
    const box = layout();
    if (!box || !box.vw || !box.vh || !box.Pw || !box.Ph) return;

    const { Pw, Ph, vw, vh } = box;
    diag.player = { Pw, Ph, vw, vh };

    // Barras incrustadas en la imagen + barras del propio reproductor.
    const { t, b, l, r } = detected;
    const contentWidth = (1 - l - r) * vw;
    const contentHeight = (1 - t - b) * vh;
    const fx = Pw / contentWidth;
    const fy = Ph / contentHeight;
    const fit = Math.min(fx, fy);
    const strength = cfg.strength / 100;

    let scaleX;
    let scaleY;
    if (cfg.mode === 'stretch') {
      scaleX = fit + (fx - fit) * strength;
      scaleY = fit + (fy - fit) * strength;
    } else if (cfg.mode === 'fit') {
      scaleX = scaleY = fit;
    } else {
      // Zoom: mantiene la proporción y recorta lo que sobre.
      scaleX = scaleY = fit + (Math.max(fx, fy) - fit) * strength;
    }
    scaleX = Math.min(scaleX, cfg.maxZoom);
    scaleY = Math.min(scaleY, cfg.maxZoom);

    // Centrar el contenido real dentro del reproductor.
    const dx = ((l - r) / 2) * vw;
    const dy = ((t - b) / 2) * vh;
    const tx = Pw / 2 - (box.x + vw / 2) - scaleX * dx;
    const ty = Ph / 2 - (box.y + vh / 2) - scaleY * dy;

    if (
      Math.abs(scaleX - 1) < 0.003 &&
      Math.abs(scaleY - 1) < 0.003 &&
      Math.abs(tx) < 0.5 &&
      Math.abs(ty) < 0.5
    ) {
      clearTransform();
      return;
    }

    const style = video.style;
    style.setProperty('transform-origin', 'center center', 'important');
    style.setProperty('transition', 'transform .3s ease', 'important');
    style.setProperty(
      'transform',
      `translate(${tx}px, ${ty}px) scale(${scaleX}, ${scaleY})`,
      'important'
    );
  }

  /* ---------- Ciclo principal ---------- */
  function attach(nextVideo) {
    if (observer) observer.disconnect();
    clearTransform();
    video = nextVideo;
    resetDetection();
    failed = false;
    if (video) {
      observer = new ResizeObserver(render);
      observer.observe(video);
      const player = video.closest('.html5-video-player') || video.offsetParent;
      if (player) observer.observe(player);
    }
  }

  function tick() {
    setTimeout(tick, SAMPLE_MS);
    ensureButton();
    if (!cfg.enabled || document.hidden) return;

    const candidate = pickVideo();
    if (candidate !== video) attach(candidate);
    if (!video) return;

    const duration = isFinite(video.duration) ? Math.round(video.duration) : 'live';
    const ratio = (video.videoWidth / video.videoHeight).toFixed(2);
    const videoId = new URLSearchParams(location.search).get('v') || location.pathname;
    // La calidad adaptativa puede cambiar la resolución, pero no la proporción.
    const nextSignature = `${video.currentSrc}|${videoId}|${duration}|${ratio}`;
    if (nextSignature !== signature) {
      signature = nextSignature;
      attach(video);
    }
    if (!isFullscreen()) {
      clearTransform();
      return;
    }
    if (locked) {
      render();
      return;
    }
    if (failed || video.readyState < 2) return;

    const result = analyze(video);
    diag.frames++;
    if (result && result !== 'blocked') diag.raw = result;
    render(); // Reaplica por si YouTube reescribió el estilo del vídeo.
    if (result === 'blocked') {
      failed = true;
      clearTransform();
      return;
    }
    if (result) addSample(result);
  }

  /* ---------- Configuración y persistencia ---------- */
  function saveState(partial) {
    try { chrome.storage.local.set(partial); } catch (_) {}
    try { chrome.storage.sync.set(partial); } catch (_) {}
  }

  function normalizeState(sources) {
    const merged = { ...DEFAULTS };
    // De menor a mayor prioridad: primero sync, después local.
    for (const source of sources || []) {
      if (!source) continue;
      for (const key of Object.keys(DEFAULTS)) {
        if (key in source) merged[key] = source[key];
      }
    }
    return merged;
  }

  function loadState() {
    const finish = (local, sync) => {
      cfg = normalizeState([sync, local]);
      console.log('[YT AutoZoom] estado restaurado:', JSON.stringify(cfg));
      tick();
    };
    try {
      chrome.storage.local.get(null, local => {
        try {
          chrome.storage.sync.get(null, sync => finish(local, sync));
        } catch (_) {
          finish(local, null);
        }
      });
    } catch (_) {
      try {
        chrome.storage.sync.get(null, sync => finish(null, sync));
      } catch (_) {
        finish(null, null);
      }
    }
  }

  console.log('[YT AutoZoom] cargado en', location.href);
  loadState();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' && area !== 'sync') return;
    for (const key of Object.keys(changes)) {
      if (key in DEFAULTS) cfg[key] = changes[key].newValue;
    }
    updateButton();
    if (!cfg.enabled) {
      clearTransform();
      return;
    }
    if (changes.threshold) resetDetection();
    render();
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message && message.type === 'redetect') {
      resetDetection();
      clearTransform();
      sendResponse({ ok: true });
      return;
    }
    if (message && message.type === 'status') {
      sendResponse({
        locked,
        hasVideo: !!video,
        bars: detected,
        blocked: failed,
        fullscreen: isFullscreen(),
        diag,
        mode: cfg.mode
      });
    }
  });

  /* ---------- Indicador en pantalla y atajo Bloq Mayús ---------- */
  let osdElement = null;
  let osdTimer = null;

  function showOsd(text) {
    const host =
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      (video && video.closest('.html5-video-player')) ||
      document.body;
    if (!osdElement) {
      osdElement = document.createElement('div');
      osdElement.id = 'yt-autozoom-osd';
      Object.assign(osdElement.style, {
        position: 'absolute',
        top: '8%',
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '8px 18px',
        background: 'rgba(0,0,0,.75)',
        color: '#fff',
        font: '600 18px system-ui, sans-serif',
        borderRadius: '8px',
        zIndex: '2147483647',
        pointerEvents: 'none',
        transition: 'opacity .25s',
        opacity: '0'
      });
    }
    if (osdElement.parentElement !== host) host.appendChild(osdElement);
    osdElement.textContent = text;
    osdElement.style.opacity = '1';
    clearTimeout(osdTimer);
    osdTimer = setTimeout(() => { osdElement.style.opacity = '0'; }, 1200);
  }

  function cycleMode() {
    let { enabled, mode } = cfg;
    if (!enabled) {
      enabled = true;
      mode = 'zoom';
    } else if (mode === 'zoom') {
      mode = 'stretch';
    } else if (mode === 'stretch') {
      mode = 'fit';
    } else {
      enabled = false;
    }
    cfg.enabled = enabled;
    cfg.mode = mode;
    saveState({ enabled, mode });
    if (enabled) render();
    else clearTransform();
    updateButton();
    showOsd(enabled ? LABELS[mode] : 'Desactivado');
  }

  /* ---------- Botón en la barra de controles de YouTube ---------- */
  const ICONS = {
    zoom: '<path d="M9 14v-4h4M23 10h4v4M27 22v4h-4M13 26H9v-4"/><rect x="14.5" y="14.5" width="7" height="7" rx="1"/>',
    stretch: '<path d="M7 18h22M12 13l-5 5 5 5M24 13l5 5-5 5"/>',
    fit: '<rect x="7.5" y="10.5" width="21" height="15" rx="2"/><rect x="13" y="15" width="10" height="6" rx="1"/>',
    off: '<path d="M9 14v-4h4M23 10h4v4M27 22v4h-4M13 26H9v-4"/><path d="M8 8l20 20"/>'
  };
  let playerButton = null;

  function updateButton() {
    if (!playerButton) return;
    const key = cfg.enabled ? cfg.mode : 'off';
    playerButton.dataset.mode = key;
    playerButton.firstChild.innerHTML = ICONS[key] || ICONS.zoom;
    playerButton.style.opacity = cfg.enabled ? '1' : '.5';
    const name = cfg.enabled ? LABELS[cfg.mode] : 'Desactivado';
    const tooltip = `Auto Zoom: ${name} (clic o Bloq Mayús para cambiar)`;
    playerButton.title = tooltip;
    playerButton.setAttribute('aria-label', tooltip);
  }

  function ensureButton() {
    const controls = document.querySelector('.ytp-right-controls');
    if (!controls) return;
    if (playerButton && playerButton.isConnected) return;

    playerButton = document.createElement('button');
    playerButton.id = 'ytaz-btn';
    playerButton.className = 'ytp-button';
    playerButton.type = 'button';
    playerButton.style.cssText =
      'background:none;border:0;padding:0 2px;width:48px;height:100%;max-height:48px;' +
      'cursor:pointer;display:inline-flex;align-items:center;justify-content:center;vertical-align:top;';
    playerButton.innerHTML =
      '<svg viewBox="0 0 36 36" style="width:100%;height:100%;max-height:48px" fill="none" ' +
      'stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></svg>';
    const stop = event => event.stopPropagation();
    playerButton.addEventListener('mousedown', stop);
    playerButton.addEventListener('dblclick', stop);
    playerButton.addEventListener('click', event => {
      event.stopPropagation();
      event.preventDefault();
      cycleMode();
      playerButton.blur();
    });

    const holder = controls.querySelector('.ytp-right-controls-left') || controls;
    const reference = holder.querySelector('.ytp-settings-button');
    if (reference) reference.before(playerButton);
    else holder.prepend(playerButton);
    updateButton();
  }

  const isMac = /Mac/i.test(navigator.platform || navigator.userAgent);
  function onCapsLock(event) {
    if (event.code !== 'CapsLock' && event.key !== 'CapsLock') return;
    if (event.type === 'keydown' && event.repeat) return;
    if (event.type === 'keyup' && !isMac) return;
    if (!isFullscreen()) return;
    cycleMode();
  }
  window.addEventListener('keydown', onCapsLock, true);
  window.addEventListener('keyup', onCapsLock, true);
  window.addEventListener('resize', render);

  const onFullscreenChange = () => {
    if (!isFullscreen()) clearTransform();
    setTimeout(render, 150);
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  window.addEventListener('yt-navigate-finish', () => { signature = ''; });
  document.addEventListener('yt-navigate-finish', () => { signature = ''; });

  /* ---------- Puente bidireccional con SerchTube ---------- */
  function bridgeStatus() {
    let version = 'desconocida';
    try { version = chrome.runtime.getManifest().version; } catch (_) {}
    return {
      source: SOURCE_OUT,
      type: BRIDGE_OUT,
      installed: true,
      version,
      enabled: cfg.enabled,
      mode: cfg.mode,
      strength: cfg.strength,
      maxZoom: cfg.maxZoom,
      threshold: cfg.threshold,
      locked,
      hasVideo: !!video,
      fullscreen: isFullscreen(),
      blocked: failed,
      bars: detected,
      diag
    };
  }

  function bridgeReply(target) {
    const windowTarget = target && target !== window ? target : window.parent;
    try { windowTarget.postMessage(bridgeStatus(), '*'); } catch (_) {}
    updateButton();
  }

  /* ---------- Miniaturas y sugerencias para la cola de SerchTube ---------- */
  let lastReportedVideoId = '';
  let lastMoreVideosSignature = '';

  const DURATION_ONLY = /^\s*(?:(?:\d{1,2}:)?\d{1,2}:\d{2}|\d+:\d+)\s*$/;
  const PLACEHOLDER_TITLE =
    /^(?:canción|cancion|video|audio|youtube|artista|artist|música|musica|track|cancion de la lista|canción de la lista|cancion recomendada|canción recomendada|cancion sugerida|canción sugerida)$/i;

  function normalizeText(value) {
    return (value || '').replace(/\s+/g, ' ').trim();
  }

  function isDurationText(value) {
    return DURATION_ONLY.test(normalizeText(value));
  }

  function isPlaceholderTitle(value) {
    const plain = normalizeText(value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return !plain || PLACEHOLDER_TITLE.test(plain);
  }

  function extractDuration(element) {
    const selectors = [
      '.ytp-pause-overlay-duration',
      '.ytp-suggestion-duration',
      '.ytp-pause-overlay-thumbnail-duration',
      '[class*="duration"]'
    ];
    for (const selector of selectors) {
      const node = element.querySelector(selector);
      const text = normalizeText(node && node.textContent);
      if (isDurationText(text)) return text;
    }
    return '';
  }

  function extractTitle(element) {
    const selectors = [
      '.ytp-suggestion-title',
      '.ytp-pause-overlay-title',
      '#video-title',
      '.ytp-title-text',
      '[class*="suggestion-title"]',
      '[class*="video-title"]'
    ];
    for (const selector of selectors) {
      const node = element.querySelector(selector);
      const text = normalizeText(node && node.textContent);
      if (text && !isDurationText(text) && !isPlaceholderTitle(text)) return text;
    }

    const labels = [
      element.getAttribute('aria-label'),
      element.getAttribute('title'),
      element.querySelector('img')?.getAttribute('alt')
    ];
    for (const raw of labels) {
      let text = normalizeText(raw);
      if (!text) continue;
      text = text
        .replace(/\s*[-–—|·]\s*\d{1,2}:\d{2}(?:\s*(?:de|by)\s*.+)?$/i, '')
        .replace(/\s*[-–—|·]\s*(?:de|by)\s+.+$/i, '')
        .trim();
      if (text && !isDurationText(text) && !isPlaceholderTitle(text)) return text;
    }

    const nodes = element.querySelectorAll('span, div, h3, h4, p, yt-formatted-string');
    let best = '';
    for (const node of nodes) {
      if (node.children && node.children.length > 0) continue;
      const text = normalizeText(node.textContent);
      if (!text || isDurationText(text) || isPlaceholderTitle(text)) continue;
      if (/^(?:ver|watch|reproducir|play|ahora|now|de|by)$/i.test(text)) continue;
      if (text.length > best.length) best = text;
    }
    return best;
  }

  function extractArtist(element) {
    const selectors = [
      '.ytp-suggestion-author',
      '.ytp-pause-overlay-channel',
      '[class*="author"]',
      '[class*="channel"]',
      '[class*="byline"]'
    ];
    for (const selector of selectors) {
      const node = element.querySelector(selector);
      const text = normalizeText(node && node.textContent)
        .replace(/^(?:de|by)\s+/i, '')
        .trim();
      if (text && !isDurationText(text) && !/^(?:youtube|ver|watch|reproducir)$/i.test(text)) {
        return text;
      }
    }
    return '';
  }

  function extractMoreVideos() {
    try {
      const items = [];
      const seenIds = new Set();
      const moviePlayer = getPlayer();
      const currentVideoData =
        typeof moviePlayer?.getVideoData === 'function' ? moviePlayer.getVideoData() : null;
      const currentId = currentVideoData?.video_id || '';
      if (currentId) seenIds.add(currentId);

      const selectors = [
        '.ytp-pause-overlay a',
        '.ytp-suggestions a',
        'a.ytp-suggestion',
        'a.ytp-pause-overlay-link',
        '.ytp-expand-pause-overlay a',
        'a[href*="watch?v="]'
      ];
      const links = document.querySelectorAll(selectors.join(', '));
      links.forEach(element => {
        let id = element.getAttribute('data-vid') || '';
        const href = element.getAttribute('href') || '';
        if (!id && href) {
          const match = href.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
          if (match) id = match[1];
        }
        if (!id || seenIds.has(id)) return;

        const title = extractTitle(element);
        const artist = extractArtist(element);
        const image = element.querySelector('img');
        seenIds.add(id);
        items.push({
          id,
          // Si no hay un nombre real, se envía vacío para que SerchTube lo
          // resuelva por ID. Nunca se manda la duración como título.
          title: isDurationText(title) || isPlaceholderTitle(title) ? '' : title,
          artist,
          thumbnail: image?.src || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          duration: extractDuration(element)
        });
      });

      if (typeof moviePlayer?.getPlaylist === 'function') {
        const playlist = moviePlayer.getPlaylist();
        if (Array.isArray(playlist)) {
          for (const id of playlist) {
            if (!id || seenIds.has(id)) continue;
            seenIds.add(id);
            items.push({
              id,
              title: '',
              artist: '',
              thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
              duration: ''
            });
          }
        }
      }

      const nextSignature = items
        .map(item => `${item.id}:${item.title}:${item.duration}`)
        .join('|');
      if (items.length > 0 && nextSignature !== lastMoreVideosSignature) {
        lastMoreVideosSignature = nextSignature;
        try {
          window.parent.postMessage({
            source: SOURCE_OUT,
            type: 'serchtube-more-videos',
            videoId: currentId,
            items
          }, '*');
        } catch (_) {}
      }
      return items;
    } catch (_) {
      return [];
    }
  }

  // Vigilante periódico del vídeo activo y de las sugerencias de YouTube.
  setInterval(() => {
    try {
      const moviePlayer = getPlayer();
      if (typeof moviePlayer?.getVideoData === 'function') {
        const videoData = moviePlayer.getVideoData();
        const id = videoData?.video_id || '';
        if (id && id !== lastReportedVideoId) {
          lastReportedVideoId = id;
          window.parent.postMessage({
            source: SOURCE_OUT,
            type: 'serchtube-video-changed',
            videoId: id,
            title: videoData.title || '',
            artist: videoData.author || ''
          }, '*');
          lastMoreVideosSignature = '';
          setTimeout(extractMoreVideos, 1200);
        }
      }
      extractMoreVideos();
    } catch (_) {}
  }, 1800);

  window.addEventListener('message', event => {
    const message = event.data;
    if (
      !message ||
      typeof message !== 'object' ||
      message.source !== SOURCE_IN ||
      message.type !== BRIDGE_IN
    ) {
      return;
    }
    const reply = () => bridgeReply(event.source);
    const moviePlayer = getPlayer();

    switch (message.action) {
      case 'status':
        reply();
        extractMoreVideos();
        return;
      case 'get-more-videos':
        extractMoreVideos();
        return;
      case 'next-video':
        try {
          if (typeof moviePlayer?.nextVideo === 'function') moviePlayer.nextVideo();
          else document.querySelector('.ytp-next-button')?.click();
        } catch (_) {}
        return;
      case 'previous-video':
        try {
          if (typeof moviePlayer?.previousVideo === 'function') moviePlayer.previousVideo();
          else document.querySelector('.ytp-prev-button')?.click();
        } catch (_) {}
        return;
      case 'play-video-id':
        if (message.videoId && typeof moviePlayer?.loadVideoById === 'function') {
          try { moviePlayer.loadVideoById(message.videoId); } catch (_) {}
        }
        return;
      case 'set-active':
        forcedActive = message.active !== false;
        if (cfg.enabled) render();
        else clearTransform();
        reply();
        return;
      case 'set':
        forcedActive = message.active !== false;
        if (typeof message.enabled === 'boolean') cfg.enabled = message.enabled;
        if (message.mode && LABELS[message.mode]) cfg.mode = message.mode;
        if (typeof message.strength === 'number') cfg.strength = message.strength;
        if (typeof message.maxZoom === 'number') cfg.maxZoom = message.maxZoom;
        if (typeof message.threshold === 'number') cfg.threshold = message.threshold;
        saveState({
          enabled: cfg.enabled,
          mode: cfg.mode,
          strength: cfg.strength,
          maxZoom: cfg.maxZoom,
          threshold: cfg.threshold
        });
        resetDetection();
        if (cfg.enabled) render();
        else clearTransform();
        reply();
        return;
      case 'cycle':
        cycleMode();
        reply();
        return;
      case 'redetect':
        resetDetection();
        clearTransform();
        reply();
        return;
      default:
        return;
    }
  });

  // Aviso espontáneo para que SerchTube sepa que la extensión está viva.
  try {
    window.parent.postMessage(bridgeStatus(), '*');
    setTimeout(extractMoreVideos, 1500);
  } catch (_) {}
})();
