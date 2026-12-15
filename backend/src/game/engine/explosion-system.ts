/** Bomb detonation, flame expiration, wall destruction, and player hit resolution. */
import {
  activePhysicsExplosions,
  findPlayersHitByExplosions,
  resolveBombExplosions as resolveSharedBombExplosions,
  type Position,
} from '@transcendence/shared';

import { GAME_DEFAULTS } from '../config/game-defaults.js';
import { destroyDestructibleWallAt } from './game-board.js';
import type { GameSession } from './game-state.js';

export interface ExplosionUpdateResult {
  detonatedBombIds: string[];
  destroyedWalls: Position[];
  killedPlayerIds: string[];
}

/**
 * Updates bombs and explosions using the shared pure physics solver
 * while keeping authoritative session state and kill stats on the backend.
 */
export function updateBombsAndExplosions(
  session: GameSession,
  nowMs: number
): ExplosionUpdateResult {
  if (!Number.isFinite(nowMs)) {
    throw new RangeError('nowMs must be finite');
  }

  // Remove expired flames first, even during non-active phases.
  for (const [id, explosion] of session.explosions) {
    if (explosion.expiresAtMs <= nowMs) {
      session.explosions.delete(id);
    }
  }

  if (session.status !== 'RUNNING' && session.status !== 'OVERTIME') {
    return {
      detonatedBombIds: [],
      destroyedWalls: [],
      killedPlayerIds: [],
    };
  }

  const resolution = resolveSharedBombExplosions({
    tiles: session.board.tiles,
    bombs: [...session.bombs.values()],
    nowMs,
    explosionDurationMs: GAME_DEFAULTS.explosionDurationMs,
  });

  // The shared solver computes all rays before destroying crates,
  // so a hit crate still blocks other rays on the same tick.
  const destroyedWalls: Position[] = [];
  for (const position of resolution.destroyedWalls) {
    if (destroyDestructibleWallAt(session.board, position.x, position.y)) {
      destroyedWalls.push({ ...position });
    }
  }

  // Remove detonated bombs and return bomb capacity to their owners.
  for (const bombId of resolution.detonatedBombIds) {
    const bomb = session.bombs.get(bombId);
    if (!bomb) {
      continue;
    }

    session.bombs.delete(bombId);
    session.players.get(bomb.ownerId)?.activeBombIds.delete(bombId);
  }

  for (const explosion of resolution.explosions) {
    session.explosions.set(explosion.id, explosion);
  }

  const activeExplosions = activePhysicsExplosions(
    [...session.explosions.values()],
    nowMs
  );
  const hits = findPlayersHitByExplosions(
    [...session.players.values()],
    activeExplosions,
    nowMs
  );
  const killedPlayerIds: string[] = [];

  for (const hit of hits) {
    const player = session.players.get(hit.playerId);
    if (!player || !player.alive) {
      continue;
    }

    player.alive = false;
    player.movementInput = {
      up: false,
      down: false,
      left: false,
      right: false,
    };
    player.movementPriorities = [];
    killedPlayerIds.push(player.id);

    if (hit.killerId) {
      const killer = session.players.get(hit.killerId);
      if (killer) {
        killer.kills += 1;
      }
    }
  }

  return {
    detonatedBombIds: resolution.detonatedBombIds,
    destroyedWalls,
    killedPlayerIds,
  };
}
