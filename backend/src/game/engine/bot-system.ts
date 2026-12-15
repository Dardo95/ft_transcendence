/** Server-side practice bot AI step using the shared bot decision engine. */
import {
  BOT_AI_TUNING,
  initialBotBrainState,
  isMoving,
  nextSharedBotDecision,
  type MovementInput,
  type MovementPriorityInput,
} from '@transcendence/shared';

import { placeBomb } from './bomb-system.js';
import type { GameSession } from './game-state.js';

const BLOCKED_EPSILON = 0.001;

function movementToPriorities(input: MovementInput): MovementPriorityInput {
  if (input.up) return ['up'];
  if (input.down) return ['down'];
  if (input.left) return ['left'];
  if (input.right) return ['right'];
  return [];
}

/** Steps the shared AI brain for all living bots in active-mode practice matches. */
export function updatePracticeBots(
  session: GameSession,
  nowMs: number,
  rng: () => number = Math.random
): void {
  if (
    session.mode !== 'PRACTICE' ||
    session.settings.botBehavior !== 'active'
  ) {
    return;
  }

  const bombs = [...session.bombs.values()].map((bomb) => ({
    position: bomb.position,
    blastRadius: bomb.blastRadius,
  }));
  const explosions = [...session.explosions.values()].map((explosion) => ({
    cells: explosion.cells,
  }));

  for (const player of session.players.values()) {
    if (!player.isBot || !player.alive) {
      continue;
    }

    const lastPos = player.botLastPosition;
    const blocked =
      Boolean(lastPos) &&
      isMoving(player.movementInput) &&
      Math.abs(player.position.x - lastPos!.x) < BLOCKED_EPSILON &&
      Math.abs(player.position.y - lastPos!.y) < BLOCKED_EPSILON;

    const maxEscapeDepth = Math.max(
      2,
      Math.min(
        6,
        Math.floor(
          player.speedTilesPerSecond *
            (session.settings.bombFuseMs / 1000) *
            0.55
        )
      )
    );

    const currentState = player.botBrainState ?? {
      ...initialBotBrainState(),
      nextBombAtMs: nowMs + BOT_AI_TUNING.practiceInitialDelayMs,
    };

    const enemies = [...session.players.values()]
      .filter((other) => other.id !== player.id && other.alive)
      .map((other) => other.position);

    const brain = nextSharedBotDecision(currentState, {
      nowMs,
      tiles: session.board.tiles,
      position: player.position,
      alive: player.alive,
      blocked,
      bombs,
      explosions,
      enemies,
      blastRadius: player.blastRadius,
      canPlaceBomb: player.activeBombIds.size < player.bombCapacity,
      maxEscapeDepth,
      bombCooldownMs: BOT_AI_TUNING.practiceBombCooldownMs,
      rng,
    });

    player.botBrainState = brain.state;
    player.botLastPosition = { ...player.position };
    player.movementInput = brain.decision.movement;
    player.movementPriorities = movementToPriorities(brain.decision.movement);

    if (brain.decision.placeBomb) {
      const seq = (player.botBombSeq ?? 0) + 1;
      player.botBombSeq = seq;
      const placed = placeBomb(
        session,
        player.id,
        `${player.id}:bomb:${seq}`,
        nowMs,
        { allowBot: true }
      );

      if (placed.success) {
        bombs.push({
          position: placed.position,
          blastRadius: player.blastRadius,
        });
      }
    }
  }
}
