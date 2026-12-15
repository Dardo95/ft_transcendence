/** Bomb placement validation and tile pass-through tracking for active sessions. */
import { overlapsTile, type Position } from '@transcendence/shared';

import { getTerrainAt } from './game-board.js';
import type { BombState, GameSession } from './game-state.js';

import { monotonicNowMs } from './clock.js';

function isActiveGame(session: GameSession): boolean {
  return session.status === 'RUNNING' || session.status === 'OVERTIME';
}

type PlaceBombFailureReason =
  | 'PLAYER_NOT_FOUND'
  | 'PLAYER_DEAD'
  | 'GAME_NOT_RUNNING'
  | 'BOT_CONTROLLED'
  | 'INVALID_BOMB_ID'
  | 'INVALID_TIME'
  | 'BLOCKED_TERRAIN'
  | 'BOMB_ALREADY_PRESENT'
  | 'BOMB_CAPACITY_REACHED';

export type PlaceBombResult =
  | {
      success: true;
      bombId: string;
      position: Position;
      detonateAtMs: number;
    }
  | {
      success: false;
      reason: PlaceBombFailureReason;
    };

/**
 * Places a bomb on the tile occupied by the player; detonation is handled by the simulation tick.
 */
export function placeBomb(
  session: GameSession,
  playerId: string,
  bombId: string,
  nowMs: number = monotonicNowMs(),
  options?: { allowBot?: boolean }
): PlaceBombResult {
  const player = session.players.get(playerId);

  if (!player) {
    return { success: false, reason: 'PLAYER_NOT_FOUND' };
  }

  if (!player.alive) {
    return { success: false, reason: 'PLAYER_DEAD' };
  }

  if (!isActiveGame(session)) {
    return { success: false, reason: 'GAME_NOT_RUNNING' };
  }

  // External clients must never place bombs on behalf of a bot.
  if (player.isBot && !options?.allowBot) {
    return { success: false, reason: 'BOT_CONTROLLED' };
  }

  if (!bombId.trim() || session.bombs.has(bombId)) {
    return { success: false, reason: 'INVALID_BOMB_ID' };
  }

  if (!Number.isFinite(nowMs)) {
    return { success: false, reason: 'INVALID_TIME' };
  }

  // Bombs always occupy an integer tile even though players move with fractional coordinates.
  const tilePosition: Position = {
    x: Math.floor(player.position.x),
    y: Math.floor(player.position.y),
  };

  if (getTerrainAt(session.board, tilePosition.x, tilePosition.y) !== 'FLOOR') {
    return { success: false, reason: 'BLOCKED_TERRAIN' };
  }

  const occupied = [...session.bombs.values()].some(
    (bomb) =>
      bomb.position.x === tilePosition.x && bomb.position.y === tilePosition.y
  );

  if (occupied) {
    return {
      success: false,
      reason: 'BOMB_ALREADY_PRESENT',
    };
  }

  if (player.activeBombIds.size >= player.bombCapacity) {
    return {
      success: false,
      reason: 'BOMB_CAPACITY_REACHED',
    };
  }

  // Allow players already overlapping this tile to walk out, but not re-enter once they leave.
  const passThroughPlayerIds = new Set<string>();

  for (const candidate of session.players.values()) {
    if (candidate.alive && overlapsTile(candidate.position, tilePosition)) {
      passThroughPlayerIds.add(candidate.id);
    }
  }

  // The owner must always be able to leave the tile.
  passThroughPlayerIds.add(player.id);

  const bomb: BombState = {
    id: bombId,
    ownerId: playerId,
    position: tilePosition,

    placedAtMs: nowMs,
    detonateAtMs: nowMs + session.settings.bombFuseMs,

    // Blast radius is snapshotted at placement time.
    blastRadius: player.blastRadius,

    passThroughPlayerIds,
  };

  session.bombs.set(bomb.id, bomb);
  player.activeBombIds.add(bomb.id);

  return {
    success: true,
    bombId: bomb.id,
    position: { ...bomb.position },
    detonateAtMs: bomb.detonateAtMs,
  };
}
