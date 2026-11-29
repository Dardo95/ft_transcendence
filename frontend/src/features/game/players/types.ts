import type { GamePlayerSnapshot } from '@transcendence/shared';

export const PLAYER_COLORS = ['blue', 'green', 'red', 'yellow'] as const;

export type PlayerColor = (typeof PLAYER_COLORS)[number];

/** Numeric color per roster slot, used by the Pixi highlight ring. */
export const PLAYER_COLOR_HEX: Record<PlayerColor, number> = {
  blue: 0x3b82f6,
  green: 0x10b981,
  red: 0xef4444,
  yellow: 0xeab308,
};

const LABEL_FALLBACK_LENGTH = 8;

export function getPlayerLabel(
  player: Pick<GamePlayerSnapshot, 'id' | 'displayName'>
): string {
  const name = player.displayName?.trim();

  if (name) {
    return name;
  }

  return player.id.slice(0, LABEL_FALLBACK_LENGTH);
}
