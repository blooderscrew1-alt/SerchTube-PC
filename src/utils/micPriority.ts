export interface PcMicActivity {
  /** La PC está escuchando una orden o tiene abierto su micrófono de captura. */
  isListening: boolean;
  /** La PC ya detectó una palabra clave y espera la orden del usuario. */
  isAwaitingCommandAfterWakeWord: boolean;
  /** La cuenta regresiva para abrir el micrófono de la PC está activa. */
  delayedMicCountdownActive: boolean;
  /**
   * El reconocedor de la PC está en espera de la palabra clave. Solo se incluye
   * para documentar que este estado NO significa que el micrófono esté en uso.
   */
  recognizerWaitingWakeWord?: boolean;
}

/**
 * Decide si la prioridad "PC primero" debe bloquear temporalmente a un satélite.
 * El reconocedor en espera de la palabra clave no cuenta como micrófono en uso:
 * si la PC no la oye y un teléfono sí, el teléfono debe poder activarse.
 */
export function isPcMicInUseForPriority(activity: PcMicActivity): boolean {
  return Boolean(
    activity.isListening ||
    activity.isAwaitingCommandAfterWakeWord ||
    activity.delayedMicCountdownActive
  );
}
