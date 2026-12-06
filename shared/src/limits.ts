import { GAME_DEFAULTS } from "./defaults.js";
import type { GameSettings } from "./game.js";

/** Longitud máxima de un mensaje enviado al chat. */
export const CHAT_LIMITS = {
  maxMessageLength: 500,
} as const;

/** Número de jugadores permitido en una partida pública o privada. */
export const PLAYER_LIMITS = {
  minPlayersPerMatch: 2,
  maxPlayersPerMatch: 4,
} as const;

/** Rangos de los ajustes seleccionables desde el lobby. */
export const GAME_SETTINGS_LIMITS = {
  initialBombs: { min: 1, max: 3 },
  initialSpeed: { min: 1, max: 3 },
  fuseTime: { min: 2, max: 5 },
} as const satisfies Record<keyof GameSettings, { min: number; max: number }>;

/** Ajustes iniciales comunes al lobby y al servidor. */
export const DEFAULT_GAME_SETTINGS: GameSettings = {
  initialBombs: GAME_DEFAULTS.defaultBombCapacity,
  initialSpeed: GAME_DEFAULTS.defaultSpeedLevel,
  fuseTime: GAME_DEFAULTS.defaultFuseTime,
};

/** Límites compartidos de los datos de cuenta. */
export const EMAIL_MAX_LENGTH = 254;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MAX_SIZE_MB = AVATAR_MAX_BYTES / (1024 * 1024);
