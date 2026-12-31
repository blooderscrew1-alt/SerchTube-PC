/**
 * TTS Neuronal — voces ultra-realistas para el asistente de voz.
 *
 * Motor: endpoint propio `/api/tts` del servidor (server.ts), que sintetiza con
 * Gemini TTS (voces IA hiperrealistas; requiere GEMINI_API_KEY, que AI Studio
 * inyecta automáticamente al desplegar) y, si no hay key, responde con
 * Google Translate TTS (gratis, sin configuración).
 *
 * Si el endpoint no está disponible (app abierta sin servidor), SpeechService
 * cae automáticamente a las voces locales del navegador (speechSynthesis).
 */

import { VoicePersonality } from '../types';
import { PERSONALITY_VOICE_PROFILES } from '../utils/voicePersonalities';

export interface NeuralVoiceInfo {
  /** Identificador de la voz (voiceName de Gemini TTS), ej: 'Puck' */
  id: string;
  /** Nombre para mostrar, ej: 'Puck' */
  name: string;
  /** Descripción del carácter de la voz */
  description: string;
  gender: 'H' | 'M';
}

/**
 * Catálogo curado de voces neuronales de Gemini TTS (todas multilingües:
 * leen español de forma nativa y natural).
 */
export const NEURAL_VOICES: NeuralVoiceInfo[] = [
  { id: 'Puck', name: 'Puck', description: 'Alegre y animada', gender: 'H' },
  { id: 'Charon', name: 'Charon', description: 'Informativa, estilo noticiero', gender: 'H' },
  { id: 'Fenrir', name: 'Fenrir', description: 'Enérgica y viva', gender: 'H' },
  { id: 'Iapetus', name: 'Iapetus', description: 'Clara y nítida', gender: 'H' },
  { id: 'Sadachbia', name: 'Sadachbia', description: 'Vibrante y dinámica', gender: 'H' },
  { id: 'Zubenelgenubi', name: 'Zubé', description: 'Casual y relajada', gender: 'H' },
  { id: 'Achird', name: 'Achird', description: 'Amistosa y cercana', gender: 'H' },
  { id: 'Zephyr', name: 'Zephyr', description: 'Brillante y luminosa', gender: 'M' },
  { id: 'Kore', name: 'Kore', description: 'Firme y segura', gender: 'M' },
  { id: 'Leda', name: 'Leda', description: 'Joven y fresca', gender: 'M' },
  { id: 'Aoede', name: 'Aoede', description: 'Suave y agradable', gender: 'M' },
  { id: 'Autonoe', name: 'Autonoe', description: 'Optimista y brillante', gender: 'M' },
  { id: 'Sulafat', name: 'Sulafat', description: 'Cálida y acogedora', gender: 'M' },
  { id: 'Gacrux', name: 'Gacrux', description: 'Madura y serena', gender: 'M' }
];

export const DEFAULT_NEURAL_VOICE = 'Puck';

/** Agrupación por género para el selector de Ajustes */
export const NEURAL_VOICE_GROUPS: Array<{ label: string; voices: NeuralVoiceInfo[] }> = [
  { label: '♀ Voces femeninas', voices: NEURAL_VOICES.filter(v => v.gender === 'M') },
  { label: '♂ Voces masculinas', voices: NEURAL_VOICES.filter(v => v.gender === 'H') }
];

/**
 * Directiva de estilo (en español) que se envía al servidor para modular la
 * actitud de la voz neuronal según la personalidad del asistente.
 */
export const PERSONALITY_TTS_STYLES: Record<VoicePersonality, string> = Object.fromEntries(
  (Object.keys(PERSONALITY_VOICE_PROFILES) as VoicePersonality[]).map(
    (id) => [id, PERSONALITY_VOICE_PROFILES[id].style]
  )
) as Record<VoicePersonality, string>;

/** Devuelve true si el entorno actual puede consultar el endpoint neuronal */
export function isNeuralTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof fetch === 'function' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  );
}

/**
 * Proveedor que respondió la última síntesis: 'gemini' (voces reales variadas)
 * o 'google-translate' (modo básico sin clave: voz única, sin tono/velocidad).
 */
let lastProvider: 'gemini' | 'google-translate' | 'desconocido' = 'desconocido';
const providerListeners: Array<(p: string) => void> = [];

export function getNeuralProvider(): string {
  return lastProvider;
}

export function subscribeNeuralProvider(cb: (p: string) => void): () => void {
  providerListeners.push(cb);
  return () => {
    const i = providerListeners.indexOf(cb);
    if (i >= 0) providerListeners.splice(i, 1);
  };
}

function setProvider(p: string) {
  const normalized = p === 'gemini' ? 'gemini' : p === 'google-translate' ? 'google-translate' : 'desconocido';
  if (normalized === lastProvider) return;
  lastProvider = normalized;
  for (const cb of providerListeners) {
    try { cb(normalized); } catch (_) {}
  }
}

// ---------------------------------------------------------------------------
// Caché de audio (respuestas repetidas suenan al instante)
// ---------------------------------------------------------------------------

const MAX_CACHE_ENTRIES = 80;
const audioCache = new Map<string, Blob>();
/** Peticiones idénticas en curso comparten el mismo fetch (evita duplicar espera). */
const inFlight = new Map<string, Promise<Blob>>();
const PERSISTENT_CACHE_NAME = 'serchtube-tts-v1';
const PERSISTENT_CACHE_PREFIX = '/__serchtube_tts_cache__/';

function persistentCacheAvailable(): boolean {
  return typeof caches !== 'undefined' && typeof window !== 'undefined';
}

async function persistentCacheGet(key: string): Promise<Blob | null> {
  if (!persistentCacheAvailable()) return null;
  try {
    const cache = await caches.open(PERSISTENT_CACHE_NAME);
    const req = new Request(`${window.location.origin}${PERSISTENT_CACHE_PREFIX}${encodeURIComponent(key)}`);
    const res = await cache.match(req);
    if (!res) return null;
    const blob = await res.blob();
    return blob.size >= 100 ? blob : null;
  } catch (_) {
    return null;
  }
}

async function persistentCachePut(key: string, blob: Blob) {
  if (!persistentCacheAvailable()) return;
  try {
    const cache = await caches.open(PERSISTENT_CACHE_NAME);
    const req = new Request(`${window.location.origin}${PERSISTENT_CACHE_PREFIX}${encodeURIComponent(key)}`);
    await cache.put(req, new Response(blob, {
      headers: {
        'Content-Type': blob.type || 'audio/wav',
        'Cache-Control': 'public, max-age=604800'
      }
    }));
  } catch (_) {}
}

function cacheKey(
  engine: string,
  voice: string,
  elvoice: string,
  style: string,
  expr: string,
  speed: string,
  text: string
): string {
  // Todas las opciones que cambian el audio deben formar parte de la clave.
  // Si se omite la velocidad, la expresión o el motor, una frase ya escuchada
  // puede reproducirse con el audio antiguo aunque se elija otra configuración.
  return `${engine}|${voice}|${elvoice}|${style}|${expr}|${speed}|${text}`;
}

function cachePut(key: string, blob: Blob) {
  if (audioCache.has(key)) audioCache.delete(key);
  if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) audioCache.delete(oldest);
  }
  audioCache.set(key, blob);
}

/**
 * Parte un texto largo en tramos cortos (<= maxLen) por frases o comas.
 * Gemini TTS no transmite audio mientras genera: el tiempo de espera crece con
 * el largo del texto. Sintetizar solo la primera frase permite empezar a oír la
 * voz en 1-2 s mientras el resto se genera en paralelo/en segundo plano.
 * Los textos cortos (la mayoría de respuestas) quedan en un único tramo.
 */
export function splitTextForNeuralTts(text: string, maxLen = 140): string[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const units: string[] = [];
  const sentences = clean.match(/[^.!?…;:\n]+[.!?…;:]*\s*/g) || [clean];
  for (const raw of sentences) {
    let s = raw.trim();
    while (s.length > maxLen) {
      let cut = -1;
      for (const sep of [', ', '; ', ': ', ' - ', ' ']) {
        const idx = s.lastIndexOf(sep, maxLen);
        if (idx > cut) cut = idx + (sep === ' ' ? 1 : sep.trim().length);
      }
      if (cut <= 0) cut = maxLen;
      const piece = s.slice(0, cut).trim();
      if (piece) units.push(piece);
      s = s.slice(cut).trim();
    }
    if (s) units.push(s);
  }

  const parts: string[] = [];
  let current = '';
  for (const unit of units) {
    const candidate = current ? `${current} ${unit}` : unit;
    if (candidate.length <= maxLen) {
      current = candidate;
    } else {
      if (current) parts.push(current);
      current = unit;
    }
  }
  if (current) parts.push(current);
  return parts.length > 0 ? parts : [clean];
}

// ---------------------------------------------------------------------------
// Síntesis
// ---------------------------------------------------------------------------

export interface NeuralSynthesisOptions {
  /** Motor neuronal: 'elevenlabs', 'gemini' o 'edge' (voces en línea de Microsoft, gratis) */
  engine?: 'elevenlabs' | 'gemini' | 'edge';
  /** Voz neuronal, ej: 'Puck' (Gemini) */
  voice?: string;
  /** Voz de ElevenLabs (voice_id) */
  elvoice?: string;
  /** Directiva de estilo (ver PERSONALITY_TTS_STYLES) */
  style?: string;
  /**
   * Actitud general para el motor de Edge ('excited', 'calm', 'soft'…), derivada de
   * la personalidad del asistente. Se aplica a los tramos sin etiqueta propia.
   */
  expr?: string;
  /** Multiplicador de velocidad (ElevenLabs; 1.0 = normal) */
  speed?: number;
  /** Permite abortar una síntesis en curso (p.ej. llegó una orden más nueva) */
  shouldAbort?: () => boolean;
  /** Milisegundos máximos de espera (por defecto 15000) */
  timeoutMs?: number;
}

/**
 * Sintetiza `text` con el motor neuronal del servidor y devuelve el audio
 * (WAV de Gemini o MP3 de Google Translate). Lanza error si el servidor no
 * responde; el llamador debe estar preparado para hacer fallback a
 * speechSynthesis del navegador.
 */
export async function synthesizeNeuralSpeech(text: string, options: NeuralSynthesisOptions = {}): Promise<Blob> {
  const cleanText = (text || '').trim();
  if (!cleanText) throw new Error('Texto vacío');

  if (!isNeuralTtsSupported()) {
    throw new Error('TTS neuronal no disponible en este contexto (se requiere servidor http/https)');
  }

  const voice = options.voice || DEFAULT_NEURAL_VOICE;
  const style = options.style || '';
  const engine = options.engine || 'gemini';
  const elvoice = options.elvoice || '';

  const expr = options.expr || '';
  const speedKey = String(options.speed ?? 1);
  const key = cacheKey(engine, voice, elvoice, style, expr, speedKey, cleanText);
  const cached = audioCache.get(key);
  if (cached) return cached;

  // Si otra locución está pidiendo exactamente el mismo audio, esperar esa
  // misma petición en vez de lanzar otra síntesis.
  const existing = inFlight.get(key);
  if (existing) return existing;

  const run = (async (): Promise<Blob> => {
    // Caché persistente del navegador (Cache Storage): sobrevive recargas y
    // reinicios, así que una frase ya escuchada suena al instante.
    const persisted = await persistentCacheGet(key);
    if (persisted) {
      cachePut(key, persisted);
      console.log(`[TTS] ${engine} servido desde caché persistente (${persisted.size} bytes)`);
      return persisted;
    }

    const controller = new AbortController();
    const t0 = Date.now();
    // El servidor tiene su propio presupuesto (Gemini 9.5 s máx. con hedging y
    // luego respaldo): el cliente espera 12 s y, si no llega nada, pasa a la
    // siguiente voz de la cadena en vez de quedarse colgado.
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? (engine === 'gemini' ? 12000 : 15000));
    // Cancelación cooperativa: si llega una orden más nueva, aborta el fetch
    const abortPoll = options.shouldAbort
      ? setInterval(() => { if (options.shouldAbort!()) controller.abort(); }, 150)
      : null;

    try {
      const params = new URLSearchParams({ text: cleanText, voice, engine });
      if (style) params.set('style', style);
      if (expr) params.set('expr', expr);
      if (elvoice) params.set('elvoice', elvoice);
      if (options.speed && options.speed !== 1) params.set('speed', String(options.speed));

      const res = await fetch(`/api/tts?${params.toString()}`, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Servidor TTS respondió HTTP ${res.status}`);
      }
      const proveedor = res.headers.get('X-TTS-Provider') || 'desconocido';
      setProvider(proveedor);
      const blob = await res.blob();
      if (blob.size < 100) {
        throw new Error('Respuesta TTS vacía o inválida');
      }
      const msServidor = res.headers.get('X-TTS-Ms');
      const cacheHit = res.headers.get('X-TTS-Cache');
      console.log(`[TTS] ${engine} listo en ${Date.now() - t0} ms (proveedor: ${proveedor}${msServidor ? `, servidor: ${msServidor} ms` : ''}${cacheHit ? `, caché: ${cacheHit}` : ''})`);
      cachePut(key, blob);
      // Guardar en segundo plano para no retrasar el inicio de la reproducción.
      void persistentCachePut(key, blob);
      return blob;
    } finally {
      clearTimeout(timeout);
      if (abortPoll) clearInterval(abortPoll);
    }
  })();

  inFlight.set(key, run);
  const cleanup = () => { if (inFlight.get(key) === run) inFlight.delete(key); };
  run.then(cleanup, cleanup);
  return run;
}
