/**
 * Pure match end-screen derivation for live matches, demo mode, and spectator view.
 */
import type { GamePlayerSnapshot, GameSnapshot } from '@transcendence/shared';

/**
 * End-screen state derived from the latest snapshot (`playing`, `dead`, `victory`, `defeat`, or `draw`).
 */
export type EndScreenState = 'playing' | 'dead' | 'victory' | 'defeat' | 'draw';

/** Unified end-screen result for live matches, demo mode, and spectator view. */
export interface EndScreenResult {
  state: EndScreenState;
  /**
   * Winner display name when another player or bot wins (or in spectator mode);
   * `null` on local victory, draw, or while still playing.
   */
  winnerName: string | null;
}

function resolveWinnerName(
  players: readonly GamePlayerSnapshot[],
  winnerId: string
): string {
  const winner = players.find((player) => player.id === winnerId);
  const displayName = winner?.displayName?.trim();

  return displayName || winnerId;
}

/** Derives the end-screen state and winner name from a server snapshot. */
export function deriveEndScreen(
  snapshot: GameSnapshot,
  localId: string | null
): EndScreenResult {
  // Match completion takes precedence over death (e.g. if the winner died on the final tick).
  if (snapshot.status === 'FINISHED') {
    if (snapshot.winnerId === null) {
      return { state: 'draw', winnerName: null };
    }

    if (localId !== null && snapshot.winnerId === localId) {
      return { state: 'victory', winnerName: null };
    }

    return {
      state: 'defeat',
      winnerName: resolveWinnerName(snapshot.players, snapshot.winnerId),
    };
  }

  if (localId === null || snapshot.status === 'COUNTDOWN') {
    return { state: 'playing', winnerName: null };
  }

  const local = snapshot.players.find((player) => player.id === localId);

  // Only report death during active play; nobody can die during countdown.
  if (
    local &&
    !local.alive &&
    (snapshot.status === 'RUNNING' || snapshot.status === 'OVERTIME')
  ) {
    return { state: 'dead', winnerName: null };
  }

  return { state: 'playing', winnerName: null };
}

/** True once the match has a final outcome that must not mutate further. */
export function isTerminalEndScreen(state: EndScreenState): boolean {
  return state === 'victory' || state === 'defeat' || state === 'draw';
}

/**
 * Derives last-player-standing end-screen state for the local demo (GAME-F-13).
 * Locks terminal outcomes (`victory`, `defeat`, `draw`) so they do not mutate afterward.
 */
export function deriveDemoEndScreen(
  players: readonly GamePlayerSnapshot[],
  localId: string,
  previous?: EndScreenResult
): EndScreenResult {
  if (previous && isTerminalEndScreen(previous.state)) {
    return previous;
  }

  const opponents = players.filter((player) => player.id !== localId);
  const local = players.find((player) => player.id === localId);

  // Defensive guard: do not end the demo if there are no opponents.
  if (opponents.length === 0) {
    return { state: 'playing', winnerName: null };
  }

  const alive = players.filter((player) => player.alive);

  // Last player standing: 1 survivor wins; 0 survivors (simultaneous death) is a draw.
  if (alive.length <= 1) {
    const survivor = alive[0];

    if (!survivor) {
      return { state: 'draw', winnerName: null };
    }

    if (survivor.id === localId) {
      return { state: 'victory', winnerName: null };
    }

    return {
      state: 'defeat',
      winnerName: survivor.displayName?.trim() || survivor.id,
    };
  }

  if (local && !local.alive) {
    return { state: 'dead', winnerName: null };
  }

  return { state: 'playing', winnerName: null };
}
