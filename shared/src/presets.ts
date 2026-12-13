/**
 * Selectable lobby game-settings presets.
 * Used by: frontend lobby settings selector (`SETTINGS_PRESETS`).
 */

import type { GameSettings } from "./game.js";
import { DEFAULT_GAME_SETTINGS, GAME_SETTINGS_LIMITS } from "./limits.js";

/** Fast-paced preset with shorter match duration, faster fuse, and higher starting stats. */
export const QUICK_GAME_SETTINGS: GameSettings = {
  initialBombs: 2,
  initialSpeed: 4,
  initialBlastRadius: 3,
  fuseTime: 2,
  powerUpDropRate: 80,
  matchDurationSeconds: 60,
};

/** Named lobby presets selectable in Private and Practice modes. */
export const GAME_PRESETS = {
  classic: DEFAULT_GAME_SETTINGS, // Standard balanced rules matching Public matches.
  chaos: {
    initialBombs: GAME_SETTINGS_LIMITS.initialBombs.max,
    initialSpeed: 6,
    initialBlastRadius: 6,
    fuseTime: 3,
    powerUpDropRate: 100,
    matchDurationSeconds: 90,
  }, // High-action preset with max bombs, high speed/blast, and 100% power-up drops.
  pure: {
    initialBombs: 1,
    initialSpeed: 1,
    initialBlastRadius: 1,
    fuseTime: 3,
    powerUpDropRate: 0,
    matchDurationSeconds: DEFAULT_GAME_SETTINGS.matchDurationSeconds,
  }, // No power-ups (0% drop rate) with base stats only.
  quick: QUICK_GAME_SETTINGS, // Short 60s match with boosted starting stats and 2s fuse.
} as const satisfies Record<string, GameSettings>;
