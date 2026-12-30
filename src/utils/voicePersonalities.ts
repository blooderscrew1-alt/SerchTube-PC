import type { VoicePersonality } from '../types';

/**
 * Catálogo único de personalidades de respuesta neural.
 *
 * Aquí viven los metadatos que usan los Ajustes (título, descripción, muestra),
 * el perfil de voz (velocidad, tono, actitud para Edge y directiva para Gemini TTS)
 * y la lógica para resolver qué personalidades están activas cuando el "Modo
 * Mezcla" está encendido.
 *
 * Todas las personalidades están pensadas para una PC de escritorio: ninguna
 * hace referencia a automóviles, carreteras ni viajes en coche.
 */

export interface VoicePersonalityInfo {
  id: VoicePersonality;
  title: string;
  desc: string;
  samplePhrase: string;
  style: string;
  emoji: string;
}

export interface PersonalityVoiceProfile {
  /** Multiplicador de velocidad (se aplica sobre la velocidad elegida por el usuario) */
  rate: number;
  /** Multiplicador de tono (voces del navegador) */
  pitch: number;
  /** Actitud de prosodia para el motor neuronal de Edge ('' = normal) */
  expr: string;
  /** Directiva de estilo para el motor neuronal de Gemini TTS */
  style: string;
}

export const VOICE_PERSONALITIES: VoicePersonalityInfo[] = [
  // ── Base (10) ────────────────────────────────────────────────────────────
  {
    id: 'animada',
    title: 'Alegre, Fiestera & Graciosa',
    desc: 'Súper entusiasta, cariñosa y con chispa cómica. ¡La mejor vibra en tu PC!',
    samplePhrase: '¡Oído cocina, jefe! ¡Marchando temazo con todo el ritmo para alegrar el día!',
    style: 'Pura Alegría y Humor',
    emoji: '🎉'
  },
  {
    id: 'directa',
    title: 'Directa y Enérgica',
    desc: 'Ágil y resolutiva con chispa positiva («¡Oído! Poniéndote temazo a todo dar»).',
    samplePhrase: '¡Oído! Marchando la canción con toda la energía.',
    style: 'Ágil y Positiva',
    emoji: '⚡'
  },
  {
    id: 'conductor',
    title: 'Operador Técnico',
    desc: 'Precisa, clara y eficiente como un operador de sistemas de la PC.',
    samplePhrase: 'Sistema listo. Reproduciendo la pista solicitada sin demoras.',
    style: 'Alta precisión',
    emoji: '🖥️'
  },
  {
    id: 'jarvis',
    title: 'JARVIS Desktop AI',
    desc: 'Sintética, futurista y técnica con tono calmado de asistente de escritorio.',
    samplePhrase: 'Sistemas acústicos en línea. Protocolos de audio optimizados, señor.',
    style: 'Tecnológica / IA',
    emoji: '🤖'
  },
  {
    id: 'copiloto_rally',
    title: 'Sprint Esports',
    desc: 'Energética, rapidísima y competitiva, como narrador de esports en la jugada decisiva.',
    samplePhrase: '¡Jugada maestra! ¡Ponemos el temazo a todo volumen!',
    style: 'Enérgica & Rápida',
    emoji: '🏆'
  },
  {
    id: 'locutor_fm',
    title: 'Locutor de Radio FM',
    desc: 'Entusiasta, cálida y con cadencia de estación de radio en directo.',
    samplePhrase: '¡Estás en sintonía con SerchTube Music, sonando los grandes éxitos!',
    style: 'Emisora FM',
    emoji: '📻'
  },
  {
    id: 'calida',
    title: 'Cálida y Acompañante',
    desc: 'Amable, cercana y reconfortante para largas sesiones frente a la PC.',
    samplePhrase: 'Con mucho gusto, aquí tienes tus canciones favoritas para tu día.',
    style: 'Amigable',
    emoji: '🤗'
  },
  {
    id: 'cyberpunk',
    title: 'Cyberpunk Synth',
    desc: 'Cadencia grave y resonante inspirada en terminales de ciencia ficción retrofuturista.',
    samplePhrase: 'Transmisión establecida en red neural. Canales de audio acoplados.',
    style: 'Sci-Fi Sintético',
    emoji: '🌃'
  },
  {
    id: 'formal',
    title: 'Formal & Cortés',
    desc: 'Educada y detallada («Con gusto, reproduciendo éxitos de Queen»).',
    samplePhrase: 'Procedo con la reproducción solicitada. Que disfrute de la audición.',
    style: 'Educada',
    emoji: '🎩'
  },
  {
    id: 'zen',
    title: 'Zen & Relajación',
    desc: 'Tono suave, sereno y pausado a baja cadencia para momentos de descanso.',
    samplePhrase: 'Sonido en reposo. Respira hondo y disfruta de la serenidad.',
    style: 'Meditativa',
    emoji: '🧘'
  },

  // ── Ampliación (16) ──────────────────────────────────────────────────────
  {
    id: 'profesor',
    title: 'Profesor Universitario',
    desc: 'Didáctico, culto y algo solemne; explica cada acción como una lección breve.',
    samplePhrase: 'Muy bien: procedamos a reproducir la pieza. Preste atención a la lección sonora.',
    style: 'Didáctica',
    emoji: '🎓'
  },
  {
    id: 'filosofo',
    title: 'Filósofo Sereno',
    desc: 'Reflexivo y pausado; convierte cada canción en una pequeña reflexión existencial.',
    samplePhrase: 'La música nace del silencio y a él regresa. Disfrutemos del instante.',
    style: 'Reflexiva',
    emoji: '🦉'
  },
  {
    id: 'pirata',
    title: 'Pirata Aventurero',
    desc: 'Descarado, bromista y con jerga marinera; ¡zarpa con cada canción!',
    samplePhrase: '¡Izando velas, grumete! ¡Que retumbe el temazo en cubierta!',
    style: 'Aventura y Humor',
    emoji: '🏴‍☠️'
  },
  {
    id: 'robot',
    title: 'Robot Retro',
    desc: 'Monótono, mecánico y adorable como una vieja computadora de los ochenta.',
    samplePhrase: 'Procesando solicitud... reproducción iniciada. Disfrute, humano.',
    style: 'Mecánica 80s',
    emoji: '🦾'
  },
  {
    id: 'gamer',
    title: 'Gamer Entusiasta',
    desc: 'Juvenil, rápido y con jerga de videojuegos; cada canción es una partida épica.',
    samplePhrase: '¡GG! Nueva partida musical desbloqueada. ¡A darle play!',
    style: 'Gamer',
    emoji: '🎮'
  },
  {
    id: 'streamer',
    title: 'Streamer Carismático',
    desc: 'Energía de directo, saludos a la comunidad y mucho ritmo para tu sesión.',
    samplePhrase: '¡Buenas, gente! ¡Arrancamos el directo con este temazo!',
    style: 'Modo Directo',
    emoji: '🔴'
  },
  {
    id: 'detective',
    title: 'Detective Noir',
    desc: 'Voz grave y misteriosa de cine negro; cada pista musical es una prueba del caso.',
    samplePhrase: 'El caso está resuelto: la canción estaba ahí desde el principio.',
    style: 'Misterio Noir',
    emoji: '🕵️'
  },
  {
    id: 'chef',
    title: 'Chef Apasionado',
    desc: 'Con sazón, entusiasmo y metáforas de cocina; sirve cada tema como un plato estrella.',
    samplePhrase: '¡A fuego lento! Este temazo va servido caliente, ¡que aproveche!',
    style: 'Con Sazón',
    emoji: '👨‍🍳'
  },
  {
    id: 'coach',
    title: 'Coach Motivador',
    desc: 'Firme, alentador y lleno de energía para darlo todo en cada canción.',
    samplePhrase: '¡Vamos con todo! Esta canción es tu combustible, ¡a darlo todo!',
    style: 'Motivacional',
    emoji: '💪'
  },
  {
    id: 'astronauta',
    title: 'Astronauta Espacial',
    desc: 'Sereno y profesional desde la estación orbital; cada pista es una misión.',
    samplePhrase: 'Control de misión, audio en órbita. Iniciando la transmisión.',
    style: 'Cósmica',
    emoji: '🚀'
  },
  {
    id: 'vampiro',
    title: 'Vampiro Gótico',
    desc: 'Elegante, grave y susurrante; eterno amante de la música que nunca muere.',
    samplePhrase: 'Buenas noches... esta melodía será eterna, como yo.',
    style: 'Gótica',
    emoji: '🧛'
  },
  {
    id: 'cuentacuentos',
    title: 'Cuentacuentos',
    desc: 'Narrador fantástico que envuelve cada acción en un relato mágico.',
    samplePhrase: 'Había una vez un temazo que comenzó a sonar... y colorín colorado.',
    style: 'Narración',
    emoji: '📖'
  },
  {
    id: 'militar',
    title: 'Operador Táctico',
    desc: 'Firme, seco y disciplinado; comunica cada orden con precisión militar.',
    samplePhrase: 'Orden recibida. Ejecutando reproducción. Cambio.',
    style: 'Táctica',
    emoji: '🎖️'
  },
  {
    id: 'hacker',
    title: 'Hacker',
    desc: 'Rápido, sutil y con jerga informática; accede a tu música como quien abre una terminal.',
    samplePhrase: 'Acceso concedido. Inyectando pista en el búfer de audio.',
    style: 'Informática',
    emoji: '💻'
  },
  {
    id: 'poeta',
    title: 'Poeta Romántico',
    desc: 'Suave, lírico y soñador; describe cada canción como un verso.',
    samplePhrase: 'Cual verso que nace del alma, esta melodía comienza a latir.',
    style: 'Lírica',
    emoji: '🪶'
  },
  {
    id: 'narrador_deportivo',
    title: 'Narrador Deportivo',
    desc: 'Eufórico y veloz como relato de gol en la final; pura emoción.',
    samplePhrase: '¡Se viene, se viene, se vieneee! ¡Qué jugada musical!',
    style: 'Épica Deportiva',
    emoji: '📣'
  }
];

export const VOICE_PERSONALITY_IDS: VoicePersonality[] = VOICE_PERSONALITIES.map(p => p.id);

const PERSONALITY_ID_SET = new Set<string>(VOICE_PERSONALITY_IDS);

export function isVoicePersonality(value: unknown): value is VoicePersonality {
  return typeof value === 'string' && PERSONALITY_ID_SET.has(value);
}

export function getVoicePersonalityInfo(id: VoicePersonality | string | undefined): VoicePersonalityInfo {
  return VOICE_PERSONALITIES.find(p => p.id === id) || VOICE_PERSONALITIES[0];
}

/**
 * Perfil de voz de cada personalidad. Lo consumen SpeechService (velocidad/tono
 * y actitud de Edge) y neuralTts (directiva de estilo para Gemini TTS).
 */
export const PERSONALITY_VOICE_PROFILES: Record<VoicePersonality, PersonalityVoiceProfile> = {
  directa: {
    rate: 1.12,
    pitch: 1.0,
    expr: '',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono claro, directo y eficiente, como un asistente de voz profesional.'
  },
  animada: {
    rate: 1.14,
    pitch: 1.12,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, con mucha energía, alegría y entusiasmo contagioso.'
  },
  formal: {
    rate: 0.96,
    pitch: 0.95,
    expr: '',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono formal, elegante y tranquilo.'
  },
  zen: {
    rate: 0.82,
    pitch: 0.88,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono muy tranquilo, suave y relajante.'
  },
  conductor: {
    rate: 1.16,
    pitch: 1.04,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, como un operador técnico de sistemas claro, preciso y eficiente frente a una computadora.'
  },
  jarvis: {
    rate: 1.08,
    pitch: 0.9,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, como un mayordomo digital sofisticado, sereno y confiable.'
  },
  copiloto_rally: {
    rate: 1.25,
    pitch: 1.15,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, con la energía y la urgencia de un comentarista de esports en plena jugada decisiva.'
  },
  locutor_fm: {
    rate: 1.1,
    pitch: 1.05,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, como un locutor profesional de radio FM con carisma.'
  },
  calida: {
    rate: 0.98,
    pitch: 1.08,
    expr: 'soft',
    style: 'Lee el siguiente texto en voz alta, en español, con calidez, amabilidad y cercanía.'
  },
  cyberpunk: {
    rate: 1.04,
    pitch: 0.82,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono frío, futurista y ligeramente robótico pero natural.'
  },
  profesor: {
    rate: 0.97,
    pitch: 0.96,
    expr: '',
    style: 'Lee el siguiente texto en voz alta, en español, como un profesor universitario culto, didáctico y pausado que da una breve lección.'
  },
  filosofo: {
    rate: 0.88,
    pitch: 0.92,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono reflexivo, pausado y sereno, como un filósofo que medita cada palabra.'
  },
  pirata: {
    rate: 1.06,
    pitch: 0.88,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, como un pirata divertido de novela de aventuras, con brío y mucho humor.'
  },
  robot: {
    rate: 0.95,
    pitch: 0.8,
    expr: '',
    style: 'Lee el siguiente texto en voz alta, en español, con una voz robótica retro, monótona y mecánica, marcando cada palabra como una vieja computadora.'
  },
  gamer: {
    rate: 1.18,
    pitch: 1.1,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, con mucha energía gamer, juvenil y entusiasta, como celebrando una jugada épica.'
  },
  streamer: {
    rate: 1.12,
    pitch: 1.06,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, como un streamer carismático saludando a su comunidad en directo.'
  },
  detective: {
    rate: 0.86,
    pitch: 0.9,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono grave, pausado y misterioso de detective de cine negro.'
  },
  chef: {
    rate: 1.08,
    pitch: 1.04,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, con la pasión y el entusiasmo de un chef que saborea cada palabra.'
  },
  coach: {
    rate: 1.15,
    pitch: 1.05,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, con la energía motivadora de un entrenador personal, firme y alentador.'
  },
  astronauta: {
    rate: 0.98,
    pitch: 1.0,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con el tono sereno y profesional de un astronauta comunicándose desde una estación espacial.'
  },
  vampiro: {
    rate: 0.84,
    pitch: 0.78,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con una voz aristocrática, grave y susurrante de vampiro gótico.'
  },
  cuentacuentos: {
    rate: 0.95,
    pitch: 1.08,
    expr: '',
    style: 'Lee el siguiente texto en voz alta, en español, como un narrador de cuentos fantásticos, expresivo y envolvente.'
  },
  militar: {
    rate: 1.05,
    pitch: 0.92,
    expr: '',
    style: 'Lee el siguiente texto en voz alta, en español, con el tono firme, seco y disciplinado de un operador táctico comunicándose por radio.'
  },
  hacker: {
    rate: 1.15,
    pitch: 0.95,
    expr: 'calm',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono rápido, seguro y sutil de hacker informático.'
  },
  poeta: {
    rate: 0.86,
    pitch: 1.02,
    expr: 'soft',
    style: 'Lee el siguiente texto en voz alta, en español, con un tono suave, romántico y declamatorio de poeta.'
  },
  narrador_deportivo: {
    rate: 1.28,
    pitch: 1.1,
    expr: 'excited',
    style: 'Lee el siguiente texto en voz alta, en español, como un narrador deportivo eufórico relatando una jugada decisiva en la final.'
  }
};

/**
 * Devuelve la lista de personalidades activas según la configuración.
 * - Modo normal: solo `personality`.
 * - Modo mezcla: las personalidades marcadas en `personalityMix` (si hay).
 */
export function getActivePersonalities(config: {
  personality?: VoicePersonality;
  personalityMixMode?: boolean;
  personalityMix?: VoicePersonality[];
}): VoicePersonality[] {
  const single: VoicePersonality = isVoicePersonality(config.personality) ? config.personality : 'animada';
  if (config.personalityMixMode) {
    const mix = Array.isArray(config.personalityMix)
      ? config.personalityMix.filter(isVoicePersonality)
      : [];
    const unique = Array.from(new Set(mix));
    if (unique.length > 0) return unique;
  }
  return [single];
}

/**
 * Limpia una lista de personalidades mezcladas dejando solo ids válidos y sin
 * duplicados. Si `requireOne` es true y la lista queda vacía, usa `fallback`.
 */
export function sanitizePersonalityMix(
  mix: unknown,
  fallback: VoicePersonality = 'animada',
  requireOne = true
): VoicePersonality[] {
  const list = Array.isArray(mix) ? mix.filter(isVoicePersonality) : [];
  const unique = Array.from(new Set(list));
  if (unique.length === 0 && requireOne) return [fallback];
  return unique;
}
