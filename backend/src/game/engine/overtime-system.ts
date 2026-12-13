/** Overtime activation and inward spiral wall-closing simulation. */
import {
  createOvertimeSpiral,
  overlapsTile,
  pickOvertimeCorner,
  type Position,
} from '@transcendence/shared';

import { GAME_DEFAULTS } from '../config/game-defaults.js';
import { getTerrainAt } from './game-board.js';
import type { GameSession, OvertimeState } from './game-state.js';

// Re-exported from @transcendence/shared to preserve existing backend imports.
export { createOvertimeSpiral } from '@transcendence/shared';
export type { OvertimeStartCorner } from '@transcendence/shared';

const STOPPED_MOVEMENT = {
  up: false,
  down: false,
  left: false,
  right: false,
} as const;

export interface OvertimeUpdateResult {
  /** True only on the tick that changes RUNNING to OVERTIME. */
  started: boolean;
  /** Tiles converted into closing walls during this update. */
  closedTiles: Position[];
  /** Players eliminated because a wall closed on their hitbox. */
  killedPlayerIds: string[];
}

function emptyResult(started = false): OvertimeUpdateResult {
  return { started, closedTiles: [], killedPlayerIds: [] };
}

function createOvertimeState(
  session: GameSession,
  startedAtMs: number
): OvertimeState {
  // Every tile is included in the spiral regardless of its initial terrain.
  const tileOrder = createOvertimeSpiral(
    session.board.width,
    session.board.height,
    pickOvertimeCorner(session.id)
  );

  return {
    startedAtMs,
    tileOrder,
    nextTileIndex: 0,
  };
}

function closeTile(session: GameSession, position: Position): string[] {
  const { x, y } = position;
  const terrain = getTerrainAt(session.board, x, y);

  if (terrain === null) {
    return [];
  }

  // Always overwrite terrain with WALL, replacing destructible and indestructible walls alike.
  session.board.tiles[y][x] = 'WALL';

  // Closing walls consume any bombs or power-ups on the tile.
  for (const [bombId, bomb] of session.bombs) {
    if (bomb.position.x === x && bomb.position.y === y) {
      session.bombs.delete(bombId);
      session.players.get(bomb.ownerId)?.activeBombIds.delete(bombId);
    }
  }

  for (const [powerUpId, powerUp] of session.powerUps) {
    if (powerUp.position.x === x && powerUp.position.y === y) {
      session.powerUps.delete(powerUpId);
    }
  }

  // Extinguish any active flame cells on the closed tile.
  for (const [explosionId, explosion] of session.explosions) {
    explosion.cells = explosion.cells.filter(
      (cell) => cell.x !== x || cell.y !== y
    );

    if (explosion.cells.length === 0) {
      session.explosions.delete(explosionId);
    }
  }

  const killedPlayerIds: string[] = [];

  // Eliminate any player whose hitbox overlaps the newly closed tile.
  for (const player of session.players.values()) {
    if (player.alive && overlapsTile(player.position, position)) {
      player.alive = false;
      player.movementInput = { ...STOPPED_MOVEMENT };
      player.movementPriorities = [];
      killedPlayerIds.push(player.id);
    }
  }

  return killedPlayerIds;
}

/**
 * Starts overtime when the authoritative match duration expires and closes
 * one interior tile after the warning delay, then one tile per interval.
 * If a tick is late, all tiles already due are processed in order.
 *
 * Every tile in the spiral is overwritten with WALL, regardless of its
 * previous terrain type.
 */
export function updateOvertime(
  session: GameSession,
  nowMs: number
): OvertimeUpdateResult {
  if (!Number.isFinite(nowMs)) {
    throw new RangeError('nowMs must be finite');
  }

  let started = false;

  if (
    session.status === 'RUNNING' &&
    session.startedAtMs !== null &&
    nowMs >= session.startedAtMs + session.settings.matchDurationMs
  ) {
    const overtimeStartedAtMs =
      session.startedAtMs + session.settings.matchDurationMs;

    session.status = 'OVERTIME';
    session.overtime = createOvertimeState(session, overtimeStartedAtMs);
    started = true;
  }

  if (session.status !== 'OVERTIME' || session.overtime === null) {
    return emptyResult(started);
  }

  const overtime = session.overtime;
  const closedTiles: Position[] = [];
  const killedPlayerIds: string[] = [];

  while (overtime.nextTileIndex < overtime.tileOrder.length) {
    const dueAtMs =
      overtime.startedAtMs +
      GAME_DEFAULTS.overtimeFirstWallDelayMs +
      overtime.nextTileIndex * GAME_DEFAULTS.overtimeWallIntervalMs;

    if (nowMs < dueAtMs) {
      break;
    }

    const position = overtime.tileOrder[overtime.nextTileIndex];
    overtime.nextTileIndex++;

    const terrainBeforeClose = getTerrainAt(
      session.board,
      position.x,
      position.y
    );

    const killed = closeTile(session, position);

    // Also notify tiles that already held a wall so the frontend updates its visual state.
    if (terrainBeforeClose !== null) {
      closedTiles.push({ ...position });
    }

    killedPlayerIds.push(...killed);
  }

  return { started, closedTiles, killedPlayerIds };
}
