/**
 * Player facing directions, texture frame types, roster hex colors, and label helpers.
 */

import {
  PLAYER_COLORS,
  type GamePlayerSnapshot,
  type PlayerColor,
} from '@transcendence/shared';
import type { Texture } from 'pixi.js';

export { PLAYER_COLORS, type PlayerColor };

export const PLAYER_DIRECTIONS = ['UP', 'DOWN', 'LEFT', 'RIGHT'] as const;

export type PlayerDirection = (typeof PLAYER_DIRECTIONS)[number];

export const DEFAULT_PLAYER_DIRECTION: PlayerDirection = 'DOWN';

/** Idle pose and ordered walk-cycle frames for a single facing direction. */
export interface PlayerFrames {
  idle: Texture;
  walk: Texture[];
}

export type PlayerTextureSet = Partial<Record<PlayerDirection, PlayerFrames>>;

const DIRECTION_EPSILON = 0.001;

/** Returns the dominant facing direction from a movement delta, or `null` if stationary. */
export function directionFromDelta(
  dx: number,
  dy: number
): PlayerDirection | null {
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  if (absDx < DIRECTION_EPSILON && absDy < DIRECTION_EPSILON) {
    return null;
  }

  if (absDx >= absDy) {
    return dx > 0 ? 'RIGHT' : 'LEFT';
  }

  return dy > 0 ? 'DOWN' : 'UP';
}

/** Numeric color per roster slot, used by the Pixi highlight ring. */
export const PLAYER_COLOR_HEX: Record<PlayerColor, number> = {
  blue: 0x3b82f6,
  green: 0x10b981,
  red: 0xef4444,
  yellow: 0xeab308,
};

const LABEL_FALLBACK_LENGTH = 8;

/** Returns the player's trimmed display name, falling back to a truncated ID. */
export function getPlayerLabel(
  player: Pick<GamePlayerSnapshot, 'id' | 'displayName'>
): string {
  const name = player.displayName?.trim();

  if (name) {
    return name;
  }

  return player.id.slice(0, LABEL_FALLBACK_LENGTH);
}
