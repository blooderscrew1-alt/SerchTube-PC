import assert from 'node:assert/strict';
import { isPcMicInUseForPriority } from '../src/utils/micPriority';

// Caso que motivó la corrección: la PC solo espera la palabra clave, pero no la
// oyó. El teléfono sí la oye y debe poder activar su micrófono directo.
assert.equal(
  isPcMicInUseForPriority({
    isListening: false,
    isAwaitingCommandAfterWakeWord: false,
    delayedMicCountdownActive: false,
    recognizerWaitingWakeWord: true
  }),
  false,
  'La espera de la palabra clave en la PC no debe bloquear al teléfono'
);

assert.equal(
  isPcMicInUseForPriority({
    isListening: true,
    isAwaitingCommandAfterWakeWord: false,
    delayedMicCountdownActive: false
  }),
  true,
  'La PC está capturando una orden'
);

assert.equal(
  isPcMicInUseForPriority({
    isListening: false,
    isAwaitingCommandAfterWakeWord: true,
    delayedMicCountdownActive: false
  }),
  true,
  'La PC ya atiende una orden tras su palabra clave'
);

assert.equal(
  isPcMicInUseForPriority({
    isListening: false,
    isAwaitingCommandAfterWakeWord: false,
    delayedMicCountdownActive: true
  }),
  true,
  'La PC está por abrir su micrófono con cuenta regresiva'
);

assert.equal(
  isPcMicInUseForPriority({
    isListening: false,
    isAwaitingCommandAfterWakeWord: false,
    delayedMicCountdownActive: false
  }),
  false,
  'La PC inactiva no bloquea al teléfono'
);

console.log('Prioridad de micrófono: 5 pruebas OK');
