/**
 * Shared chat, player, game-setting, stats, and account validation limits.
 * Used by: backend gateways/DTOs/services and frontend forms, chat, lobby, and stats views.
 */

import { GAME_DEFAULTS, MAX_SPEED_LEVEL } from "./defaults.js";
import type { GameSettings, LobbyConfig } from "./game.js";

/** Chat message validation limits. */
export const CHAT_LIMITS = {
  maxMessageLength: 500, // Maximum length of a single chat message (characters).
} as const;

/** Player-count bounds for public and private matches. */
export const PLAYER_LIMITS = {
  minPlayersPerMatch: 2, // Minimum human players needed to start a public/private match.
  maxPlayersPerMatch: 4, // Maximum players per match and lobby group.
} as const;

/** Allowed ranges and slider increments for configurable lobby match settings. */
export const GAME_SETTINGS_LIMITS = {
  initialBombs: {
    min: GAME_DEFAULTS.defaultBombCapacity,
    max: GAME_DEFAULTS.maxBombCapacity,
    step: 1,
  }, // Starting simultaneous bombs (count).
  initialSpeed: {
    min: GAME_DEFAULTS.defaultSpeedLevel,
    max: MAX_SPEED_LEVEL,
    step: 1,
  }, // Starting speed level (integer level).
  initialBlastRadius: {
    min: GAME_DEFAULTS.defaultBlastRadius,
    max: GAME_DEFAULTS.maxBlastRadius,
    step: 1,
  }, // Starting flame reach (tiles).
  fuseTime: { min: 1, max: 5, step: 1 }, // Bomb fuse duration (seconds).
  powerUpDropRate: { min: 0, max: 100, step: 10 }, // Power-up drop probability (%).
  matchDurationSeconds: { min: 30, max: 300, step: 30 }, // Regular match duration before overtime (seconds).
} as const satisfies Record<
  keyof Omit<GameSettings, "botBehavior" | "botCount">,
  { min: number; max: number; step: number }
>;

/** Default match settings shared between public matches, server fallbacks, and the Classic preset. */
export const DEFAULT_GAME_SETTINGS: GameSettings = {
  initialBombs: GAME_DEFAULTS.defaultBombCapacity,
  initialSpeed: GAME_DEFAULTS.defaultSpeedLevel,
  initialBlastRadius: GAME_DEFAULTS.defaultBlastRadius,
  fuseTime: GAME_DEFAULTS.defaultFuseTime,
  powerUpDropRate: Math.round(GAME_DEFAULTS.powerUpDropChance * 100),
  matchDurationSeconds: Math.round(GAME_DEFAULTS.matchDurationMs / 1000),
};

/** Initial configuration assigned when a new lobby group is created. */
export const DEFAULT_LOBBY_CONFIG: LobbyConfig = {
  mode: "PUBLIC",
  mapId: "map3",
  settings: DEFAULT_GAME_SETTINGS,
};

/** Default query sizes for match history and leaderboard endpoints. */
export const STATS_LIMITS = {
  matchHistoryPageSize: 10, // Matches returned per page in match history.
  leaderboardLimit: 10, // Top players included in the global leaderboard.
} as const;

/** RFC 5321 maximum email address length (characters). */
export const EMAIL_MAX_LENGTH = 254;
/** Maximum uploaded avatar file size (bytes, 2 MB). */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
/** Maximum uploaded avatar file size in megabytes for UI messages. */
export const AVATAR_MAX_SIZE_MB = AVATAR_MAX_BYTES / (1024 * 1024);
