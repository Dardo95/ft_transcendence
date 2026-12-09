import { WsException } from '@nestjs/websockets';

import {
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_LIMITS,
  PRACTICE_BOT_BEHAVIORS,
  PRACTICE_BOT_COUNTS,
  speedLevelToTilesPerSecond,
  type GameSettings,
  type PracticeBotBehavior,
  type PracticeBotCount,
} from '@transcendence/shared';

import { GAME_DEFAULTS } from './game-defaults.js';

/** Default values and limits are owned by @transcendence/shared. */
export {
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_LIMITS,
} from '@transcendence/shared';

/**
 * Ajustes ya traducidos a las unidades que usa el motor.
 */
export interface ResolvedGameSettings {
  bombCapacity: number;
  speedTilesPerSecond: number;
  blastRadius: number;
  bombFuseMs: number;
  powerUpDropChance: number;
  matchDurationMs: number;
  botBehavior: PracticeBotBehavior;
  botCount: PracticeBotCount;
}

function readBotBehavior(value: unknown): PracticeBotBehavior | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (
    typeof value !== 'string' ||
    !PRACTICE_BOT_BEHAVIORS.includes(value as PracticeBotBehavior)
  ) {
    throw new WsException('Setting "botBehavior" must be "static" or "active"');
  }

  return value as PracticeBotBehavior;
}

function readBotCount(value: unknown): PracticeBotCount | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (
    typeof value !== 'number' ||
    !PRACTICE_BOT_COUNTS.includes(value as PracticeBotCount)
  ) {
    throw new WsException('Setting "botCount" must be 1, 2, or 3');
  }

  return value as PracticeBotCount;
}

function readInteger(
  value: unknown,
  name: keyof typeof GAME_SETTINGS_LIMITS,
  fallback: number
): number {
  if (value === undefined || value === null) {
    return fallback;
  }

  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new WsException(`Setting "${name}" must be an integer`);
  }

  const { min, max, step } = GAME_SETTINGS_LIMITS[name];

  if (value < min || value > max) {
    throw new WsException(
      `Setting "${name}" must be between ${min} and ${max}`
    );
  }

  if (step > 1 && (value - min) % step !== 0) {
    throw new WsException(
      `Setting "${name}" must change in increments of ${step}`
    );
  }

  return value;
}

/**
 * Valida y normaliza los ajustes recibidos del cliente.
 * Los campos ausentes toman el valor por defecto.
 */
export function normalizeGameSettings(settings: unknown): GameSettings {
  if (settings === undefined || settings === null) {
    return { ...DEFAULT_GAME_SETTINGS };
  }

  if (typeof settings !== 'object' || Array.isArray(settings)) {
    throw new WsException('Invalid matchmaking settings');
  }

  const value = settings as Record<string, unknown>;

  const botBehavior = readBotBehavior(value.botBehavior);
  const botCount = readBotCount(value.botCount);

  return {
    initialBombs: readInteger(
      value.initialBombs,
      'initialBombs',
      DEFAULT_GAME_SETTINGS.initialBombs
    ),
    initialSpeed: readInteger(
      value.initialSpeed,
      'initialSpeed',
      DEFAULT_GAME_SETTINGS.initialSpeed
    ),
    initialBlastRadius: readInteger(
      value.initialBlastRadius,
      'initialBlastRadius',
      DEFAULT_GAME_SETTINGS.initialBlastRadius
    ),
    fuseTime: readInteger(
      value.fuseTime,
      'fuseTime',
      DEFAULT_GAME_SETTINGS.fuseTime
    ),
    powerUpDropRate: readInteger(
      value.powerUpDropRate,
      'powerUpDropRate',
      DEFAULT_GAME_SETTINGS.powerUpDropRate
    ),
    matchDurationSeconds: readInteger(
      value.matchDurationSeconds,
      'matchDurationSeconds',
      DEFAULT_GAME_SETTINGS.matchDurationSeconds
    ),
    ...(botBehavior ? { botBehavior } : {}),
    ...(botCount ? { botCount } : {}),
  };
}

/**
 * Convierte los ajustes públicos a valores del motor.
 *
 * - Cada nivel de velocidad parte de la velocidad por defecto.
 * - La mecha y la duración se expresan en segundos en el lobby y en milisegundos en el motor.
 * - La probabilidad de potenciadores pasa de porcentaje entero (0–100) a proporción (0–1).
 *
 * Sin ajustes explícitos se conservan los valores base del backend.
 */
export function resolveGameSettings(
  settings?: GameSettings
): ResolvedGameSettings {
  if (!settings) {
    return {
      bombCapacity: GAME_DEFAULTS.defaultBombCapacity,
      speedTilesPerSecond: GAME_DEFAULTS.defaultSpeedTilesPerSecond,
      blastRadius: GAME_DEFAULTS.defaultBlastRadius,
      bombFuseMs: GAME_DEFAULTS.defaultFuseTime * 1000,
      powerUpDropChance: GAME_DEFAULTS.powerUpDropChance,
      matchDurationMs: GAME_DEFAULTS.matchDurationMs,
      botBehavior: 'static',
      botCount: 1,
    };
  }

  return {
    bombCapacity: Math.min(
      GAME_DEFAULTS.maxBombCapacity,
      Math.max(GAME_DEFAULTS.defaultBombCapacity, settings.initialBombs)
    ),
    speedTilesPerSecond: speedLevelToTilesPerSecond(settings.initialSpeed),
    blastRadius: Math.min(
      GAME_DEFAULTS.maxBlastRadius,
      Math.max(GAME_DEFAULTS.defaultBlastRadius, settings.initialBlastRadius)
    ),
    bombFuseMs: Math.round(settings.fuseTime * 1000),
    powerUpDropChance: Math.min(1, Math.max(0, settings.powerUpDropRate / 100)),
    matchDurationMs: Math.round(settings.matchDurationSeconds * 1000),
    botBehavior: settings.botBehavior ?? 'static',
    botCount: settings.botCount ?? 1,
  };
}
