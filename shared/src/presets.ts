import type { GameSettings } from "./game.js";
import { DEFAULT_GAME_SETTINGS, GAME_SETTINGS_LIMITS } from "./limits.js";

/** Preset rápido para partidas cortas con más ritmo. */
export const QUICK_GAME_SETTINGS: GameSettings = {
  initialBombs: 2,
  initialSpeed: 4,
  initialBlastRadius: 3,
  fuseTime: 2,
  powerUpDropRate: 80,
  matchDurationSeconds: 60,
};

/** Presets de ajustes de partida seleccionables en el lobby. */
export const GAME_PRESETS = {
  classic: DEFAULT_GAME_SETTINGS,
  chaos: {
    initialBombs: GAME_SETTINGS_LIMITS.initialBombs.max,
    initialSpeed: 6,
    initialBlastRadius: 6,
    fuseTime: 3,
    powerUpDropRate: 100,
    matchDurationSeconds: 90,
  },
  pure: {
    initialBombs: 1,
    initialSpeed: 1,
    initialBlastRadius: 1,
    fuseTime: 3,
    powerUpDropRate: 0,
    matchDurationSeconds: DEFAULT_GAME_SETTINGS.matchDurationSeconds,
  },
  quick: QUICK_GAME_SETTINGS,
} as const satisfies Record<string, GameSettings>;
