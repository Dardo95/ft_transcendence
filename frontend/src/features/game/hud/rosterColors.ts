/**
 * Tailwind color class maps and deterministic roster color assignment for HUD players.
 */
import { PLAYER_COLORS, type PlayerColor } from '../players/types';

// Matches the canvas player sprite colors (`PLAYER_COLORS`) so HUD badges align with board characters.
export const PLAYER_COLOR_CLASSES: Record<PlayerColor, string> = {
  blue: 'bg-blue-950 text-blue-300 border-blue-700',
  green: 'bg-emerald-950 text-emerald-300 border-emerald-700',
  red: 'bg-red-950 text-red-300 border-red-700',
  yellow: 'bg-yellow-950 text-yellow-300 border-yellow-700',
};

/** Bottom border accent under each player row. */
export const PLAYER_COLOR_UNDERLINE_CLASSES: Record<PlayerColor, string> = {
  blue: 'border-b-blue-700',
  green: 'border-b-emerald-700',
  red: 'border-b-red-700',
  yellow: 'border-b-yellow-700',
};

/** Focus ring highlight matching each player's assigned roster color. */
export const PLAYER_COLOR_RING_CLASSES: Record<PlayerColor, string> = {
  blue: 'ring-blue-500',
  green: 'ring-emerald-500',
  red: 'ring-red-500',
  yellow: 'ring-yellow-500',
};

/** Background glow behind the character sprite in the lobby. */
export const PLAYER_COLOR_GLOW_CLASSES: Record<PlayerColor, string> = {
  blue: 'bg-blue-500/50',
  green: 'bg-emerald-500/45',
  red: 'bg-red-500/50',
  yellow: 'bg-yellow-400/45',
};

/** Fill and border classes for color picker swatches in settings. */
export const PLAYER_COLOR_SWATCH_CLASSES: Record<PlayerColor, string> = {
  blue: 'bg-blue-500 border-blue-300/70',
  green: 'bg-emerald-500 border-emerald-300/70',
  red: 'bg-red-500 border-red-300/70',
  yellow: 'bg-yellow-400 border-yellow-200/80',
};

/** Returns the player's saved character color from localStorage, or the default color. */
export function getSavedCharacterColor(): PlayerColor {
  const saved = localStorage.getItem('character_color');
  return PLAYER_COLORS.find((color) => color === saved) ?? PLAYER_COLORS[0];
}

/** Assigns unique roster colors to entries, honoring requested colors when unused. */
export function assignRosterColors<T extends object>(
  entries: readonly T[]
): (T & { color: PlayerColor })[] {
  const used = new Set<PlayerColor>();

  return entries.map((entry) => {
    const requested = (entry as { color?: PlayerColor }).color;
    const color =
      requested && !used.has(requested)
        ? requested
        : (PLAYER_COLORS.find((item) => !used.has(item)) ?? PLAYER_COLORS[0]);
    used.add(color);
    return { ...entry, color };
  });
}
