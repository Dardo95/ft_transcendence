/**
 * Pure countdown state machine driving the initial 3-2-1-GO! match overlay.
 */
import { GAME_DEFAULTS, type GameSnapshot } from '@transcendence/shared';

export type CountdownStep = 3 | 2 | 1 | 'GO';

/** Duration of the brief "GO!" flash once the match begins running. */
export const COUNTDOWN_GO_MS = 600;

/**
 * Converts remaining countdown milliseconds into a 3/2/1 step.
 * Returns null once the countdown reaches 0 or receives a non-finite value.
 */
export function countdownNumberFromMs(remainingMs: number): 3 | 2 | 1 | null {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return null;
  }

  const seconds = Math.ceil(remainingMs / 1000);

  if (seconds >= 3) {
    return 3;
  }

  if (seconds === 2) {
    return 2;
  }

  return 1;
}

/** Persistent state for tracking the server-driven match countdown. */
export interface ServerCountdownState {
  /** True while snapshots remain in `COUNTDOWN`. */
  wasInCountdown: boolean;
  /** Local fallback timer when the server omits remaining ms (`null` when inactive). */
  fallbackRemainingMs: number | null;
  /** Remaining ms for the "GO!" flash (`0` when inactive). */
  goRemainingMs: number;
}

/** Next countdown state and the overlay step to display. */
export interface ServerCountdownResult {
  state: ServerCountdownState;
  step: CountdownStep | null;
}

/**
 * Advances the server countdown by `deltaMs`, falling back to a local timer if needed,
 * triggering the brief "GO!" flash on `RUNNING`, and clearing on `FINISHED`.
 */
export function nextServerCountdown(
  state: ServerCountdownState,
  snapshot: Pick<GameSnapshot, 'status' | 'countdownRemainingMs'>,
  deltaMs: number
): ServerCountdownResult {
  if (snapshot.status === 'COUNTDOWN') {
    let remainingMs: number;
    let fallbackRemainingMs: number;

    if (typeof snapshot.countdownRemainingMs === 'number') {
      remainingMs = snapshot.countdownRemainingMs;
      fallbackRemainingMs = remainingMs;
    } else if (state.fallbackRemainingMs === null) {
      fallbackRemainingMs = GAME_DEFAULTS.countdownMs;
      remainingMs = fallbackRemainingMs;
    } else {
      fallbackRemainingMs = Math.max(0, state.fallbackRemainingMs - deltaMs);
      remainingMs = fallbackRemainingMs;
    }

    return {
      state: {
        wasInCountdown: true,
        fallbackRemainingMs,
        goRemainingMs: 0,
      },
      step: countdownNumberFromMs(remainingMs) ?? 1,
    };
  }

  if (snapshot.status === 'FINISHED') {
    return {
      state: {
        wasInCountdown: false,
        fallbackRemainingMs: null,
        goRemainingMs: 0,
      },
      step: null,
    };
  }

  const next: ServerCountdownState = { ...state };

  if (next.wasInCountdown) {
    next.wasInCountdown = false;
    next.fallbackRemainingMs = null;

    if (snapshot.status === 'RUNNING') {
      next.goRemainingMs = COUNTDOWN_GO_MS;
    }
  }

  if (next.goRemainingMs > 0) {
    next.goRemainingMs = Math.max(0, next.goRemainingMs - deltaMs);
    return { state: next, step: next.goRemainingMs > 0 ? 'GO' : null };
  }

  return { state: next, step: null };
}
