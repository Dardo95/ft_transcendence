/** Match outcome evaluation, elimination timestamping, and draw/winner resolution. */
import type { GameSession } from './game-state.js';

export interface GameOutcomeUpdate {
  finished: boolean;
  newlyFinished: boolean;
  winnerId: string | null;
  isDraw: boolean;
  alivePlayerIds: string[];
}

function getAlivePlayerIds(session: GameSession): string[] {
  return [...session.players.values()]
    .filter((player) => player.alive)
    .map((player) => player.id)
    .sort();
}

/** Checks whether the match has ended and updates session status for a winner or draw. */
export function checkGameOutcome(
  session: GameSession,
  nowMs: number
): GameOutcomeUpdate {
  if (!Number.isFinite(nowMs)) {
    throw new RangeError('nowMs must be finite');
  }

  const alivePlayerIds = getAlivePlayerIds(session);

  // A finished session is immutable.
  if (session.status === 'FINISHED') {
    return {
      finished: true,
      newlyFinished: false,
      winnerId: session.winnerId,
      isDraw: session.winnerId === null,
      alivePlayerIds,
    };
  }

  // Record when each player died regardless of cause (bomb, overtime, or disconnect) for tiebreakers and rankings.
  for (const player of session.players.values()) {
    if (!player.alive && player.eliminatedAtMs === undefined) {
      player.eliminatedAtMs = nowMs;
    }
  }

  // A match cannot end during countdown.
  if (session.status !== 'RUNNING' && session.status !== 'OVERTIME') {
    return {
      finished: false,
      newlyFinished: false,
      winnerId: null,
      isDraw: false,
      alivePlayerIds,
    };
  }

  if (alivePlayerIds.length > 1) {
    return {
      finished: false,
      newlyFinished: false,
      winnerId: null,
      isDraw: false,
      alivePlayerIds,
    };
  }

  const winnerId = alivePlayerIds.length === 1 ? alivePlayerIds[0] : null;

  session.status = 'FINISHED';
  session.finishedAtMs = nowMs;
  session.winnerId = winnerId;

  return {
    finished: true,
    newlyFinished: true,
    winnerId,
    isDraw: winnerId === null,
    alivePlayerIds,
  };
}
