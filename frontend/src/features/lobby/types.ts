import {
  speedLevelToTilesPerSecond,
  type GameSettings as SharedGameSettings,
} from '@transcendence/shared';

export type GameMode = 'practice' | 'private' | 'public';

export type MapId = 'map1' | 'map2' | 'map3';

export type GameSettings = SharedGameSettings;

/**
 * Nivel del lobby (1–MAX_SPEED_LEVEL) → casillas/s del motor (fuente única en `shared`).
 */
export function speedTilesPerSecond(level: number): number {
  return speedLevelToTilesPerSecond(level);
}

/** Formatea una duración en segundos como "M:SS" (ej. 150 → "2:30"). */
export function formatDurationSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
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
