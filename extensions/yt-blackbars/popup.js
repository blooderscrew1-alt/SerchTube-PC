const DEFAULTS = { enabled: true, mode: 'zoom', strength: 100, threshold: 26, maxZoom: 2.5 };
const $ = id => document.getElementById(id);

// Misma persistencia que content.js: local (por perfil) y sync (entre equipos).
function save(data) {
  try { chrome.storage.local.set(data); } catch (_) {}
  try { chrome.storage.sync.set(data); } catch (_) {}
}

function load(callback) {
  const normalize = sources => {
    const merged = { ...DEFAULTS };
    for (const source of sources) {
      if (!source) continue;
      for (const key of Object.keys(DEFAULTS)) {
        if (key in source) merged[key] = source[key];
      }
    }
    return merged;
  };
  try {
    chrome.storage.local.get(null, local => {
      try {
        chrome.storage.sync.get(null, sync => callback(normalize([sync, local])));
      } catch (_) {
        callback(normalize([local]));
      }
    });
  } catch (_) {
    try {
      chrome.storage.sync.get(null, sync => callback(normalize([sync])));
    } catch (_) {
      callback(normalize([]));
    }
  }
}

load(cfg => {
  $('enabled').checked = cfg.enabled;
  const radio = document.querySelector(`input[name=mode][value=${cfg.mode}]`);
  if (radio) radio.checked = true;
  $('strength').value = cfg.strength;
  $('sv').textContent = cfg.strength + '%';
  $('maxZoom').value = cfg.maxZoom;
  $('mv').textContent = cfg.maxZoom + 'x';
  $('threshold').value = cfg.threshold;
  $('tv').textContent = cfg.threshold;
});

$('enabled').onchange = event => save({ enabled: event.target.checked });
document.querySelectorAll('input[name=mode]').forEach(radio => {
  radio.onchange = () => save({ mode: radio.value, enabled: true });
});
$('strength').oninput = event => {
  $('sv').textContent = event.target.value + '%';
  save({ strength: Number(event.target.value) });
};
$('maxZoom').oninput = event => {
  $('mv').textContent = event.target.value + 'x';
  save({ maxZoom: Number(event.target.value) });
};
$('threshold').oninput = event => {
  $('tv').textContent = event.target.value;
  save({ threshold: Number(event.target.value) });
};

$('redo').onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, { type: 'redetect' }, { frameId: 0 });
  } catch (_) {}
};

async function refreshStatus() {
  const element = $('status');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const result = await chrome.tabs.sendMessage(tab.id, { type: 'status' }, { frameId: 0 });
    if (!result || !result.hasVideo) {
      element.textContent = 'No hay vídeo activo.';
    } else if (!result.fullscreen) {
      element.textContent = 'Entra en pantalla completa para activarlo.';
    } else if (result.blocked) {
      element.textContent = 'Vídeo protegido: no se puede analizar.';
    } else {
      const percent = value => Math.round(value * 100);
      const bars = result.bars;
      const player = result.diag.player;
      const embedded = bars
        ? `${result.locked ? '🔒 ' : ''}incrustadas: ↑${percent(bars.t)}% ↓${percent(bars.b)}% ←${percent(bars.l)}% →${percent(bars.r)}%`
        : `incrustadas: analizando… (${result.diag.reason})`;
      const playerText = player
        ? `reproductor: laterales ${percent(1 - player.vw / player.Pw)}%, arriba/abajo ${percent(1 - player.vh / player.Ph)}%`
        : '';
      element.textContent = `Barras ${embedded} · ${playerText}`;
    }
  } catch (_) {
    element.textContent = 'Recarga la pestaña de YouTube (F5) y abre un vídeo.';
  }
}

refreshStatus();
setInterval(refreshStatus, 800);
