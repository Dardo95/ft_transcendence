import { randomUUID } from 'node:crypto';

import {
  collectPowerUps as collectSharedPowerUps,
  spawnPowerUpsFromDestroyedWalls as spawnSharedPowerUps,
  type Position,
  type PowerUpType,
} from '@transcendence/shared';

import { GAME_DEFAULTS } from '../config/game-defaults.js';
import type { GameSession, PowerUpState } from './game-state.js';

export interface PowerUpSystemOptions {
  random?: () => number;
  createId?: () => string;
}

export interface CollectedPowerUp {
  powerUpId: string;
  playerId: string;
  type: PowerUpType;
}

function isActiveGame(session: GameSession): boolean {
  return session.status === 'RUNNING' || session.status === 'OVERTIME';
}

/**
 * Genera las mejoras de las cajas destruidas. El cálculo del drop, la
 * ocupación de casillas y la elección del tipo vive en shared; aquí solo se
 * conecta el RNG/UUID del servidor y se actualiza el Map de la sesión.
 */
export function spawnPowerUpsFromDestroyedWalls(
  session: GameSession,
  destroyedWalls: Position[],
  options: PowerUpSystemOptions = {}
): PowerUpState[] {
  if (!isActiveGame(session)) {
    return [];
  }

  const spawned = spawnSharedPowerUps(
    session.board.tiles,
    destroyedWalls,
    [...session.powerUps.values()],
    {
      dropChance: session.settings.powerUpDropChance,
      random: options.random ?? Math.random,
      createId: options.createId ?? randomUUID,
      occupiedBombs: [...session.bombs.values()].map((bomb) => bomb.position),
    }
  );

  for (const powerUp of spawned) {
    session.powerUps.set(powerUp.id, powerUp);
  }

  return spawned;
}

/**
 * Recoge las mejoras solapadas por jugadores vivos que estén fuera de llamas.
 * El cálculo compartido también se utiliza desde DemoWorld.
 */
export function collectPowerUps(session: GameSession): CollectedPowerUp[] {
  if (!isActiveGame(session)) {
    return [];
  }

  const result = collectSharedPowerUps({
    players: [...session.players.values()].map((player) => ({
      id: player.id,
      position: player.position,
      alive: player.alive,
      bombCapacity: player.bombCapacity,
      blastRadius: player.blastRadius,
      speed: player.speedTilesPerSecond,
    })),
    powerUps: [...session.powerUps.values()],
    explosions: [...session.explosions.values()],
    nowMs: Number.NEGATIVE_INFINITY,
    maxBombCapacity: GAME_DEFAULTS.maxBombCapacity,
    maxBlastRadius: GAME_DEFAULTS.maxBlastRadius,
    maxSpeed: GAME_DEFAULTS.maxSpeedTilesPerSecond,
    speedIncrement: GAME_DEFAULTS.speedPowerUpIncrement,
  });

  for (const updatedPlayer of result.players) {
    const player = session.players.get(updatedPlayer.id);
    if (!player) {
      continue;
    }

    player.bombCapacity = updatedPlayer.bombCapacity;
    player.blastRadius = updatedPlayer.blastRadius;
    player.speedTilesPerSecond = updatedPlayer.speed;
  }

  for (const powerUpId of session.powerUps.keys()) {
    if (!result.remainingPowerUpIds.includes(powerUpId)) {
      session.powerUps.delete(powerUpId);
    }
  }

  return result.collected;
}
