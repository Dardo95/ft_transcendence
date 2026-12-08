import {
  movementInputForDirection,
  movePlayerWithCollisions,
  normalizeMovementPriorities,
  shouldReleaseBombPassThrough,
  type MovementInput,
  type MovementPriorityInput,
} from '@transcendence/shared';

import type { GamePlayer, GameSession } from './game-state.js';

export type MovementInputResult =
  | { success: true }
  | {
      success: false;
      reason:
        | 'PLAYER_NOT_FOUND'
        | 'PLAYER_DEAD'
        | 'GAME_NOT_RUNNING'
        | 'BOT_CONTROLLED'
        | 'INVALID_MOVEMENT';
    };

function isActiveGame(session: GameSession): boolean {
  return session.status === 'RUNNING' || session.status === 'OVERTIME';
}

/**
 * Valida el emisor y guarda las prioridades de movimiento aceptadas.
 * La normalización cardinal es compartida con la demo.
 */
export function setPlayerMovementInput(
  session: GameSession,
  playerId: string,
  input: MovementPriorityInput | MovementInput
): MovementInputResult {
  const player = session.players.get(playerId);

  if (!player) {
    return { success: false, reason: 'PLAYER_NOT_FOUND' };
  }

  if (player.isBot) {
    return { success: false, reason: 'BOT_CONTROLLED' };
  }

  if (!player.alive) {
    return { success: false, reason: 'PLAYER_DEAD' };
  }

  if (!isActiveGame(session)) {
    return { success: false, reason: 'GAME_NOT_RUNNING' };
  }

  const priorities = normalizeMovementPriorities(input);
  if (!priorities) {
    return { success: false, reason: 'INVALID_MOVEMENT' };
  }

  player.movementPriorities = priorities;
  player.movementInput = movementInputForDirection(priorities[0]);

  return { success: true };
}

/**
 * Avanza el movimiento de los jugadores durante deltaSeconds. La geometría,
 * la colisión, los subpasos y la corrección de esquinas viven en shared; aquí
 * solo se adapta el estado mutable del servidor.
 */
export function updatePlayerMovement(
  session: GameSession,
  deltaSeconds: number
): void {
  if (!isActiveGame(session)) {
    return;
  }

  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return;
  }

  for (const player of session.players.values()) {
    if (player.alive) {
      movePlayer(session, player, deltaSeconds);
    }

    releaseBombPassThrough(session, player);
  }
}

function movePlayer(
  session: GameSession,
  player: GamePlayer,
  deltaSeconds: number
): void {
  const result = movePlayerWithCollisions({
    playerId: player.id,
    position: player.position,
    speedTilesPerSecond: player.speedTilesPerSecond,
    priorities: player.movementPriorities,
    deltaSeconds,
    tiles: session.board.tiles,
    bombs: [...session.bombs.values()],
  });

  player.position.x = result.position.x;
  player.position.y = result.position.y;
  player.movementInput = result.movementInput;
}

function releaseBombPassThrough(
  session: GameSession,
  player: GamePlayer
): void {
  for (const bomb of session.bombs.values()) {
    if (shouldReleaseBombPassThrough(player.id, player.position, bomb)) {
      bomb.passThroughPlayerIds.delete(player.id);
    }
  }
}
