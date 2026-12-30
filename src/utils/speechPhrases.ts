import type { VoicePersonality } from '../types';
import { isVoicePersonality } from './voicePersonalities';
import { BASE_PHRASE_BANK, type PhraseBank } from './phraseBankBase';
import { EXTRA_PHRASE_BANK } from './phraseBankExtra';

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// 🔕 SALUDOS HABLADOS DESACTIVADOS A PETICIÓN DEL USUARIO:
// Al detectar la palabra clave ya NO se dice ninguna frase por TTS.
// En su lugar se reproduce un sonido corto estilo notificación
// (AudioEngine.playWakeSound -> /wake-sub-bass.mp3 y /wake-notification.mp3,
// situados en la carpeta main/public del proyecto).
// Se mantiene el mapa vacío por compatibilidad con importaciones existentes.
export const WAKE_GREETINGS: Partial<Record<VoicePersonality, string[]>> = {};

/** Acciones que el servidor u otros módulos llaman con nombres alternativos. */
const ACTION_ALIASES: Record<string, string> = {
  volume: 'volume_set',
  screensaver: 'screensaver_start',
  pause_music: 'pause',
  play_music: 'play',
  next_track: 'next',
  previous_track: 'previous',
  prev: 'previous',
  unmuted: 'unmute'
};

function mergeBanks(...banks: PhraseBank[]): PhraseBank {
  const merged: PhraseBank = {};
  for (const bank of banks) {
    for (const [action, byPersonality] of Object.entries(bank)) {
      const target = merged[action] || (merged[action] = {});
      for (const [personality, phrases] of Object.entries(byPersonality)) {
        if (!phrases || phrases.length === 0) continue;
        const key = personality as VoicePersonality;
        target[key] = [...(target[key] || []), ...phrases];
      }
    }
  }
  return merged;
}

const PHRASE_BANK: PhraseBank = mergeBanks(BASE_PHRASE_BANK, EXTRA_PHRASE_BANK);

export type PersonalityChoice = VoicePersonality | VoicePersonality[] | string | string[] | null | undefined;

/**
 * Normaliza la selección de personalidades:
 * - acepta una personalidad, una lista o valores externos (p. ej. del servidor)
 * - descarta ids desconocidos y duplicados
 * - si no queda ninguna válida, usa 'animada'
 */
export function resolvePersonalities(choice?: PersonalityChoice): VoicePersonality[] {
  const raw = Array.isArray(choice) ? choice : [choice];
  const result: VoicePersonality[] = [];
  for (const item of raw) {
    if (isVoicePersonality(item) && !result.includes(item)) {
      result.push(item);
    }
  }
  return result.length > 0 ? result : ['animada'];
}

/**
 * Devuelve una frase de confirmación para la acción indicada.
 *
 * @param personality Una personalidad o una lista (Modo Mezcla). Cuando es una
 *   lista, en cada llamada se elige al azar una de las personalidades indicadas
 *   y de ella se toma una frase, de modo que las respuestas mezclan estilos.
 */
export function getEnthusiasticFeedback(
  action: string,
  target: string = '',
  personality: PersonalityChoice = 'animada',
  extra?: { volume?: number; preset?: string }
): string {
  // 🛡️ Filtro estricto: Eliminar cualquier palabra clave como "música" del target
  // para que los altavoces de la PC nunca la digan y el micrófono no se vuelva a abrir.
  const sanitizedTarget = (target || '')
    .replace(/\b(?:la\s+)?m[uú]sica\s+de\b/gi, 'canciones de ')
    .replace(/\bla\s+m[uú]sica\b/gi, 'las canciones')
    .replace(/\b(?:m[uú]sica[s]?|m[uú]siquita|m[uú]sic[oó]n|music)\b/gi, 'canción')
    .trim();

  const cleanTarget = sanitizedTarget || 'tu selección';
  const vol = extra?.volume ?? 70;
  const preset = extra?.preset || 'Hi-Fi';

  const normalizedAction = ACTION_ALIASES[action] || action;
  const actionGroup = PHRASE_BANK[normalizedAction] || PHRASE_BANK.play;

  // Personalidades activas (una sola o varias en Modo Mezcla).
  const selected = resolvePersonalities(personality);

  // Solo participan las personalidades seleccionadas que tengan frases para
  // esta acción; así nunca se cuela un estilo que el usuario no eligió.
  const eligible = selected.filter(p => (actionGroup[p]?.length ?? 0) > 0);

  let pool: string[] | undefined;
  if (eligible.length > 0) {
    const chosen = eligible[Math.floor(Math.random() * eligible.length)];
    pool = actionGroup[chosen];
  }
  // Red de seguridad (no debería usarse: el banco cubre todas las acciones).
  if (!pool || pool.length === 0) {
    pool = actionGroup.animada || actionGroup.directa || Object.values(actionGroup).find(list => list && list.length > 0);
  }
  if (!pool || pool.length === 0) {
    return `Listo: ${cleanTarget}.`;
  }

  const phrase = pickRandom(pool);
  return phrase
    .replace(/\$\{target\}/g, cleanTarget)
    .replace(/\$\{vol\}/g, String(vol))
    .replace(/\$\{preset\}/g, preset);
}

/** Acciones disponibles en el banco (útil para pruebas y depuración). */
export function getAvailablePhraseActions(): string[] {
  return Object.keys(PHRASE_BANK);
}

/** Personalidades con frases para una acción concreta (útil para pruebas). */
export function getPersonalitiesForAction(action: string): VoicePersonality[] {
  const normalizedAction = ACTION_ALIASES[action] || action;
  const group = PHRASE_BANK[normalizedAction];
  if (!group) return [];
  return (Object.keys(group) as VoicePersonality[]).filter(p => (group[p]?.length ?? 0) > 0);
}
