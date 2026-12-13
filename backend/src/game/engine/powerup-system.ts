/** Power-up spawning from destroyed walls and collection by living players. */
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

/** Spawns power-ups on destroyed walls using the shared drop logic and updates session state. */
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

/** Collects power-ups overlapped by living players outside active flames. */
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
