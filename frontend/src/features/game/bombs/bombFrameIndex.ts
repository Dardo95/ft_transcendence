/** Duración de cada fotograma de la mecha de la bomba. */
export const BOMB_FRAME_MS = 100;

/**
 * Índice del fotograma de la bomba para un instante dado.
 * Función pura (sin pixi) para poder testearla sin entorno de
 * navegador.
 */
export function bombFrameIndex(
  nowMs: number,
  frameCount: number,
  frameDurationMs = BOMB_FRAME_MS
): number {
  if (frameCount <= 0 || frameDurationMs <= 0) {
    return 0;
  }

  const safeNowMs = Math.max(0, nowMs);
  return Math.floor(safeNowMs / frameDurationMs) % frameCount;
}
