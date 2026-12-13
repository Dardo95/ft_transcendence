/**
 * Constantes de configuración de partida, fuente única para el
 * backend (motor) y el frontend (lobby, HUD). El backend las
 * re-exporta desde `backend/src/game/config/game-defaults.ts`
 * y el frontend desde `shared/src/defaults.ts`.
 */
export const GAME_DEFAULTS = {
  // Simulación
  tickRateHz: 20,

  // Inicio y duración
  countdownMs: 3_000,
  matchDurationMs: 90_000,

  // Overtime: first tile closes after a short warning, then one tile per interval.
  overtimeFirstWallDelayMs: 1_000,
  overtimeWallIntervalMs: 250,

  // Bombas y explosiones
  // Mecha por defecto (ajuste del lobby), expresada en segundos.
  defaultFuseTime: 3,
  explosionDurationMs: 500,

  // Estadísticas iniciales del jugador
  defaultBombCapacity: 1,
  defaultBlastRadius: 1,
  defaultSpeedLevel: 1,
  defaultSpeedTilesPerSecond: 3.5,

  // Límites de las mejoras
  maxBombCapacity: 5,
  maxBlastRadius: 8,
  maxSpeedTilesPerSecond: 7,
  speedPowerUpIncrement: 0.5,

  // Probabilidad de que un muro destruido revele
  // un power-up
  powerUpDropChance: 0.6,
} as const;

/**
 * Límites de tamaño de mapa en casillas (ratio ~1.55:1 pensado para
 * pantallas 16:9 con la columna lateral de jugadores en fullscreen).
 */
export const MAP_LIMITS = {
  minWidth: 3,
  minHeight: 3,
  maxWidth: 45,
  maxHeight: 29,
} as const;

/**
 * Nivel máximo de velocidad (entero desde `defaultSpeedLevel` = 1,
 * +1 por cada paso de `speedPowerUpIncrement` hasta `maxSpeedTilesPerSecond`):
 *   1 → 3.0 · 2 → 3.5 · 3 → 4.0 · ... · 9 → 7.0 tiles/s
 */
export const MAX_SPEED_LEVEL =
  Math.round(
    (GAME_DEFAULTS.maxSpeedTilesPerSecond - GAME_DEFAULTS.defaultSpeedTilesPerSecond) /
      GAME_DEFAULTS.speedPowerUpIncrement,
  ) + GAME_DEFAULTS.defaultSpeedLevel;

/** Convierte un nivel entero de velocidad (1..MAX_SPEED_LEVEL) a tiles/s. */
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

/** Convierte velocidad interna en tiles/s al nivel entero mostrado en el HUD. */
export function tilesPerSecondToSpeedLevel(speedTilesPerSecond: number): number {
  const raw =
    Math.round(
      (speedTilesPerSecond - GAME_DEFAULTS.defaultSpeedTilesPerSecond) /
        GAME_DEFAULTS.speedPowerUpIncrement,
    ) + GAME_DEFAULTS.defaultSpeedLevel;

  return Math.max(GAME_DEFAULTS.defaultSpeedLevel, Math.min(MAX_SPEED_LEVEL, raw));
}

/** XP necesaria para subir cada nivel de jugador. */
export const XP_PER_LEVEL = 100;

/** XP otorgada al finalizar una partida persistida (pública o privada). */
export const MATCH_XP = {
  WIN: 40,
  DRAW: 20,
  LOSS: 5,
} as const;

/** Nivel actual derivado de la XP acumulada. */
export function levelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL);
}

/** XP acumulada dentro del nivel actual (0..XP_PER_LEVEL - 1). */
export function xpProgressInLevel(xp: number): number {
  return Math.max(0, xp) % XP_PER_LEVEL;
}
