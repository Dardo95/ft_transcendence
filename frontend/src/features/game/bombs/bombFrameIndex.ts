/**
 * Pure frame-index calculation for the animated bomb fuse sprite sequence.
 */

/** Duration of each bomb fuse animation frame in ms. */
export const BOMB_FRAME_MS = 100;

/** Returns the bomb animation frame index for the given timestamp. */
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
