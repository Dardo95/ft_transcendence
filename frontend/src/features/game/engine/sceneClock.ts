import type { BombSnapshot, ExplosionSnapshot } from '@transcendence/shared';

/**
 * Desfase mínimo para reanclar el reloj del servidor al de la escena.
 *
 * El desfase se calcula una sola vez para que las marcas de tiempo de
 * una misma bomba no cambien en cada snapshot (20 Hz): si cambiaran,
 * `BombSprite` reiniciaría su ventana de mecha y la animación nunca
 * llegaría a pintarse de rojo. Solo se vuelve a calcular cuando se
 * desvía más de este umbral (p. ej. al volver de una pestaña en
 * segundo plano, donde el reloj de la escena salta).
 */
export const SCENE_CLOCK_REANCHOR_MS = 500;

/**
 * Desfase escena − servidor: sumado a cualquier marca de tiempo del
 * servidor (`serverNowMs`, `detonateAt`, `expiresAt`) la expresa en el
 * reloj de la escena.
 *
 * `currentOffsetMs` es el desfase ya anclado (`null` en el primer
 * snapshot). Se conserva mientras la nueva medición no se desvíe más
 * de `SCENE_CLOCK_REANCHOR_MS`, para absorber el jitter de red sin
 * reiniciar las animaciones en marcha.
 */
export function nextSceneClockOffsetMs(
  currentOffsetMs: number | null,
  serverNowMs: number,
  sceneNowMs: number
): number {
  // Un servidor sin el ancla (o un valor corrupto) no debe romper el
  // pintado: se mantiene el desfase actual y, si no lo hay, 0.
  if (!Number.isFinite(serverNowMs)) {
    return currentOffsetMs ?? 0;
  }

  const nextOffsetMs = sceneNowMs - serverNowMs;

  if (currentOffsetMs === null) {
    return nextOffsetMs;
  }

  const driftedMs = Math.abs(nextOffsetMs - currentOffsetMs);

  return driftedMs >= SCENE_CLOCK_REANCHOR_MS ? nextOffsetMs : currentOffsetMs;
}

/** `bombs.detonateAt` (reloj del servidor) expresado en el de la escena. */
export function bombsToSceneClock(
  bombs: readonly BombSnapshot[],
  offsetMs: number
): BombSnapshot[] {
  return bombs.map((bomb) => ({
    ...bomb,
    detonateAt: bomb.detonateAt + offsetMs,
  }));
}

/** `explosions.expiresAt` (reloj del servidor) expresado en el de la escena. */
export function explosionsToSceneClock(
  explosions: readonly ExplosionSnapshot[],
  offsetMs: number
): ExplosionSnapshot[] {
  return explosions.map((explosion) => ({
    ...explosion,
    expiresAt: explosion.expiresAt + offsetMs,
  }));
}
