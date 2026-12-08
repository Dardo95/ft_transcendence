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
 * Actualiza bombas y explosiones usando el mismo cálculo puro que la demo.
 * El adaptador conserva el estado autoritativo y las estadísticas del backend.
 */
export function updateBombsAndExplosions(
  session: GameSession,
  nowMs: number
): ExplosionUpdateResult {
  if (!Number.isFinite(nowMs)) {
    throw new RangeError('nowMs must be finite');
  }

  // Eliminar primero las llamas vencidas, también durante fases no activas.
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

  // La simulación calcula todos los rayos antes de destruir las cajas,
  // por lo que una caja alcanzada sigue deteniendo otros rayos del mismo tick.
  const destroyedWalls: Position[] = [];
  for (const position of resolution.destroyedWalls) {
    if (destroyDestructibleWallAt(session.board, position.x, position.y)) {
      destroyedWalls.push({ ...position });
    }
  }

  // Retirar bombas detonadas y devolver capacidad a sus propietarios.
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
