import {
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_LIMITS,
  speedLevelToTilesPerSecond,
  type GameSettings as SharedGameSettings,
} from '@transcendence/shared';

export type GameMode = 'practice' | 'private' | 'public';

export type MapId = 'map1' | 'map2' | 'map3';

export type LobbyLayoutPreset = 'compact' | 'balanced' | 'expanded';

export const LOBBY_PANEL_KEYS = {
  banner: 'lobby_panel_banner',
  mode: 'lobby_panel_mode',
  map: 'lobby_panel_map',
  settings: 'lobby_panel_settings',
  notifications: 'lobby_panel_notifications',
  friends: 'lobby_panel_friends',
  addFriend: 'lobby_panel_add_friend',
  chat: 'lobby_panel_chat',
} as const;

export const LOBBY_LAYOUT_PRESETS: Record<
  LobbyLayoutPreset,
  Record<string, boolean>
> = {
  compact: {
    [LOBBY_PANEL_KEYS.mode]: false,
    [LOBBY_PANEL_KEYS.map]: false,
    [LOBBY_PANEL_KEYS.settings]: false,
    [LOBBY_PANEL_KEYS.notifications]: false,
    [LOBBY_PANEL_KEYS.friends]: true,
    [LOBBY_PANEL_KEYS.addFriend]: false,
    [LOBBY_PANEL_KEYS.chat]: true,
  },
  balanced: {
    [LOBBY_PANEL_KEYS.mode]: true,
    [LOBBY_PANEL_KEYS.map]: false,
    [LOBBY_PANEL_KEYS.settings]: false,
    [LOBBY_PANEL_KEYS.notifications]: false,
    [LOBBY_PANEL_KEYS.friends]: true,
    [LOBBY_PANEL_KEYS.addFriend]: false,
    [LOBBY_PANEL_KEYS.chat]: true,
  },
  expanded: {
    [LOBBY_PANEL_KEYS.mode]: true,
    [LOBBY_PANEL_KEYS.map]: true,
    [LOBBY_PANEL_KEYS.settings]: true,
    [LOBBY_PANEL_KEYS.notifications]: true,
    [LOBBY_PANEL_KEYS.friends]: true,
    [LOBBY_PANEL_KEYS.addFriend]: true,
    [LOBBY_PANEL_KEYS.chat]: true,
  },
};

export type GameSettings = SharedGameSettings;

export interface SettingsPreset {
  id: string;
  labelKey: string;
  fallback: string;
  values: GameSettings;
}

export const QUICK_GAME_SETTINGS: GameSettings = {
  initialBombs: 2,
  initialSpeed: 4,
  initialBlastRadius: 3,
  fuseTime: 2,
  powerUpDropRate: 80,
  matchDurationSeconds: 60,
};

export const SETTINGS_PRESETS: readonly SettingsPreset[] = [
  {
    id: 'classic',
    labelKey: 'app.lobby.presetClassic',
    fallback: 'Classic',
    values: DEFAULT_GAME_SETTINGS,
  },
  {
    id: 'chaos',
    labelKey: 'app.lobby.presetChaos',
    fallback: 'Chaos',
    values: {
      initialBombs: GAME_SETTINGS_LIMITS.initialBombs.max,
      initialSpeed: 6,
      initialBlastRadius: 6,
      fuseTime: 2,
      powerUpDropRate: 100,
      matchDurationSeconds: 90,
    },
  },
  {
    id: 'pure',
    labelKey: 'app.lobby.presetPure',
    fallback: 'Pure',
    values: {
      initialBombs: 1,
      initialSpeed: 1,
      initialBlastRadius: 1,
      fuseTime: 3,
      powerUpDropRate: 0,
      matchDurationSeconds: DEFAULT_GAME_SETTINGS.matchDurationSeconds,
    },
  },
  {
    id: 'quick',
    labelKey: 'app.lobby.presetQuick',
    fallback: 'Quick',
    values: QUICK_GAME_SETTINGS,
  },
];

export function settingsEqual(a: GameSettings, b: GameSettings): boolean {
  return (
    a.initialBombs === b.initialBombs &&
    a.initialSpeed === b.initialSpeed &&
    a.initialBlastRadius === b.initialBlastRadius &&
    a.fuseTime === b.fuseTime &&
    a.powerUpDropRate === b.powerUpDropRate &&
    a.matchDurationSeconds === b.matchDurationSeconds
  );
}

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
