import {
  GAME_DEFAULTS,
  speedLevelToTilesPerSecond,
  type GameSettings as SharedGameSettings,
} from '@transcendence/shared';

export type GameMode = 'practice' | 'private' | 'public';

export type MapId = 'map1' | 'map2' | 'map3';

export type GameSettings = SharedGameSettings;

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  initialBombs: GAME_DEFAULTS.defaultBombCapacity,
  initialSpeed: GAME_DEFAULTS.defaultSpeedLevel,
  fuseTime: GAME_DEFAULTS.defaultFuseTime,
};

/**
 * Nivel del lobby (1–3) → casillas/s del motor (fuente única en `shared`).
 */
export function speedTilesPerSecond(level: number): number {
  return speedLevelToTilesPerSecond(level);
}

export interface MatchmakingPayload {
  mode: GameMode;
  mapId: MapId;
  settings: GameSettings;
}

export type MatchmakingStatus =
  'REQUESTING' | 'SEARCHING' | 'COUNTDOWN' | 'CANCELLED' | 'CREATED';

export interface MatchmakingState {
  mode: string;
  status: MatchmakingStatus;
  playerCount?: number;
  playersInCurrentMatch?: number;
  countdownEndsAt?: number;
}
