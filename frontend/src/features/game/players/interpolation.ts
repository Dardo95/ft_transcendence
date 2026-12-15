/**
 * Linear snapshot-pair interpolation and snap-distance helpers for smooth
 * player movement at 20 Hz server tick rates.
 */

import { TILE_SIZE } from '../map/TileMap';

export const PLAYER_SNAP_DISTANCE_PX = TILE_SIZE * 2;

// Clamped arrival interval so packet bursts do not launch sprites forward
// and long pauses do not put them in slow motion.
const MIN_SEGMENT_MS = 25;
const MAX_SEGMENT_MS = 100;

/**
 * Linearly interpolates between two snapshots over `durationMs`, clamped to
 * `[0, 1]` so late snapshots wait at `to` instead of overshooting. Linear
 * interpolation keeps server speed constant and avoids the velocity wobble
 * of exponential smoothing on 20 Hz step updates.
 */
export function segmentPosition(
  from: number,
  to: number,
  ageMs: number,
  durationMs: number
): number {
  const t = durationMs <= 0 ? 1 : Math.min(1, Math.max(0, ageMs / durationMs));

  return from + (to - from) * t;
}

/** Clamps a measured snapshot arrival interval to `[MIN_SEGMENT_MS, MAX_SEGMENT_MS]`. */
export function segmentDuration(intervalMs: number): number {
  return Math.min(MAX_SEGMENT_MS, Math.max(MIN_SEGMENT_MS, intervalMs));
}

/** Returns true when the distance to the target exceeds `maxDistance` (triggers an immediate snap). */
export function exceedsSnapDistance(
  currentX: number,
  currentY: number,
  targetX: number,
  targetY: number,
  maxDistance = PLAYER_SNAP_DISTANCE_PX
): boolean {
  const dx = targetX - currentX;
  const dy = targetY - currentY;

  return dx * dx + dy * dy > maxDistance * maxDistance;
}
