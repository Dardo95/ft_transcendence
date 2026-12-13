import { GAME_DEFAULTS, MAX_SPEED_LEVEL } from "./defaults.js";
import type { GameSettings, LobbyConfig } from "./game.js";

/** Longitud máxima de un mensaje enviado al chat. */
export const CHAT_LIMITS = {
  maxMessageLength: 500,
} as const;

/** Número de jugadores permitido en una partida pública o privada. */
export const PLAYER_LIMITS = {
  minPlayersPerMatch: 2,
  maxPlayersPerMatch: 4,
} as const;

/** Rangos y pasos de los ajustes seleccionables desde el lobby. */
export const GAME_SETTINGS_LIMITS = {
  initialBombs: {
    min: GAME_DEFAULTS.defaultBombCapacity,
    max: GAME_DEFAULTS.maxBombCapacity,
    step: 1,
  },
  initialSpeed: {
    min: GAME_DEFAULTS.defaultSpeedLevel,
    max: MAX_SPEED_LEVEL,
    step: 1,
  },
  initialBlastRadius: {
    min: GAME_DEFAULTS.defaultBlastRadius,
    max: GAME_DEFAULTS.maxBlastRadius,
    step: 1,
  },
  fuseTime: { min: 1, max: 5, step: 1 },
  powerUpDropRate: { min: 0, max: 100, step: 10 },
  matchDurationSeconds: { min: 30, max: 300, step: 30 },
} as const satisfies Record<
  keyof Omit<GameSettings, "botBehavior" | "botCount">,
  { min: number; max: number; step: number }
>;

/** Ajustes iniciales comunes al lobby y al servidor. */
export const DEFAULT_GAME_SETTINGS: GameSettings = {
  initialBombs: GAME_DEFAULTS.defaultBombCapacity,
  initialSpeed: GAME_DEFAULTS.defaultSpeedLevel,
  initialBlastRadius: GAME_DEFAULTS.defaultBlastRadius,
  fuseTime: GAME_DEFAULTS.defaultFuseTime,
  powerUpDropRate: Math.round(GAME_DEFAULTS.powerUpDropChance * 100),
  matchDurationSeconds: Math.round(GAME_DEFAULTS.matchDurationMs / 1000),
};

/** Configuración inicial de un grupo recién creado en el lobby. */
export const DEFAULT_LOBBY_CONFIG: LobbyConfig = {
  mode: "PUBLIC",
  mapId: "map3",
  settings: DEFAULT_GAME_SETTINGS,
};

/** Límites por defecto de las consultas de estadísticas. */
export const STATS_LIMITS = {
  matchHistoryPageSize: 10,
  leaderboardLimit: 10,
} as const;

/** Límites compartidos de los datos de cuenta. */
export const EMAIL_MAX_LENGTH = 254;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MAX_SIZE_MB = AVATAR_MAX_BYTES / (1024 * 1024);
