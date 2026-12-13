/**
 * Shared match simulation defaults, speed conversion helpers, and XP progression rules.
 * Used by: backend game engine/stats recorder and frontend lobby, HUD, profiles, and leaderboard.
 */

/** Core simulation, timing, combat, and power-up defaults for standard matches. */
export const GAME_DEFAULTS = {
  // Simulation
  tickRateHz: 20, // Server simulation and snapshot broadcast frequency (Hz).

  // Match start and duration
  countdownMs: 3_000, // Pre-match countdown before players can move (ms).
  matchDurationMs: 90_000, // Regular match duration before sudden-death overtime starts (ms).

  // Sudden-death overtime wall closing
  overtimeFirstWallDelayMs: 1_000, // Warning delay before the first overtime wall closes (ms).
  overtimeWallIntervalMs: 250, // Interval between each subsequent closing wall tile (ms).

  // Bombs and explosions
  defaultFuseTime: 3, // Default bomb fuse duration selectable in lobby settings (seconds).
  explosionDurationMs: 500, // Lifetime of an active explosion flame on the board (ms).

  // Starting player stats
  defaultBombCapacity: 1, // Simultaneous bombs a player can place at match start.
  defaultBlastRadius: 1, // Initial explosion reach in tiles per direction.
  defaultSpeedLevel: 1, // Starting integer speed level shown in lobby/HUD.
  defaultSpeedTilesPerSecond: 3.5, // Base movement speed matching `defaultSpeedLevel` (tiles/s).

  // Power-up caps and step
  maxBombCapacity: 5, // Maximum simultaneous bombs after collecting Extra Bomb power-ups.
  maxBlastRadius: 8, // Maximum explosion reach in tiles per direction.
  maxSpeedTilesPerSecond: 7, // Hard speed cap in tiles/s.
  speedPowerUpIncrement: 0.5, // Speed gained per Speed power-up pickup (tiles/s).

  // Power-up drops
  powerUpDropChance: 0.6, // Probability (0..1) that a destroyed block drops a power-up.
} as const;

/** Allowed arena dimensions in tiles (~1.55:1 aspect ratio for 16:9 screens with fullscreen HUD). */
export const MAP_LIMITS = {
  minWidth: 3, // Minimum map width in tiles.
  minHeight: 3, // Minimum map height in tiles.
  maxWidth: 45, // Maximum map width in tiles.
  maxHeight: 29, // Maximum map height in tiles.
} as const;

/** Highest integer speed level corresponding to `GAME_DEFAULTS.maxSpeedTilesPerSecond`. */
export const MAX_SPEED_LEVEL =
  Math.round(
    (GAME_DEFAULTS.maxSpeedTilesPerSecond - GAME_DEFAULTS.defaultSpeedTilesPerSecond) /
      GAME_DEFAULTS.speedPowerUpIncrement,
  ) + GAME_DEFAULTS.defaultSpeedLevel;

/** Converts an integer lobby/HUD speed level (1..MAX_SPEED_LEVEL) into tiles/s for physics. */
export function speedLevelToTilesPerSecond(level: number): number {
  const clamped = Math.max(
    GAME_DEFAULTS.defaultSpeedLevel,
    Math.min(MAX_SPEED_LEVEL, Math.round(level)),
  );

  return (
    GAME_DEFAULTS.defaultSpeedTilesPerSecond +
    (clamped - GAME_DEFAULTS.defaultSpeedLevel) * GAME_DEFAULTS.speedPowerUpIncrement
  );
}

/** Converts an internal movement speed (tiles/s) into the integer level shown in the HUD. */
export function tilesPerSecondToSpeedLevel(speedTilesPerSecond: number): number {
  const raw =
    Math.round(
      (speedTilesPerSecond - GAME_DEFAULTS.defaultSpeedTilesPerSecond) /
        GAME_DEFAULTS.speedPowerUpIncrement,
    ) + GAME_DEFAULTS.defaultSpeedLevel;

  return Math.max(GAME_DEFAULTS.defaultSpeedLevel, Math.min(MAX_SPEED_LEVEL, raw));
}

/** Amount of XP required to gain one player level. */
export const XP_PER_LEVEL = 100;

/** XP awarded to each human player when a persisted (public or private) match finishes. */
export const MATCH_XP = {
  WIN: 40, // XP earned for winning a match.
  DRAW: 20, // XP earned for finishing in a draw.
  LOSS: 5, // XP earned for completing a match as a non-winner.
} as const;

/** Derives the player's current level from total accumulated XP. */
export function levelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL);
}

/** Returns XP progress within the current level (`0..XP_PER_LEVEL - 1`). */
export function xpProgressInLevel(xp: number): number {
  return Math.max(0, xp) % XP_PER_LEVEL;
}
