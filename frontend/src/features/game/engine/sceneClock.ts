/**
 * Anchors server monotonic timestamps to the local scene clock so bomb fuses
 * and explosion fades stay smooth despite network jitter.
 */

import type { BombSnapshot, ExplosionSnapshot } from '@transcendence/shared';

/**
 * Minimum drift before re-anchoring the server clock to the scene clock.
 *
 * The offset is computed once so a bomb's timestamps do not shift on every
 * 20 Hz snapshot (which would reset `BombSprite`'s fuse window before it turns
 * red). It only re-anchors on larger jumps, such as returning from a background
 * tab.
 */
export const SCENE_CLOCK_REANCHOR_MS = 500;

/**
 * Returns the `sceneNowMs - serverNowMs` offset, keeping `currentOffsetMs`
 * until drift exceeds `SCENE_CLOCK_REANCHOR_MS` to absorb network jitter.
 */
export function nextSceneClockOffsetMs(
  currentOffsetMs: number | null,
  serverNowMs: number,
  sceneNowMs: number
): number {
  // Keep the current offset (or 0) if the server timestamp is missing/corrupt.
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

/** Converts server `detonateAt` timestamps to the scene clock. */
export function bombsToSceneClock(
  bombs: readonly BombSnapshot[],
  offsetMs: number
): BombSnapshot[] {
  return bombs.map((bomb) => ({
    ...bomb,
    detonateAt: bomb.detonateAt + offsetMs,
  }));
}

/** Converts server `expiresAt` timestamps to the scene clock. */
export function explosionsToSceneClock(
  explosions: readonly ExplosionSnapshot[],
  offsetMs: number
): ExplosionSnapshot[] {
  return explosions.map((explosion) => ({
    ...explosion,
    expiresAt: explosion.expiresAt + offsetMs,
  }));
}
