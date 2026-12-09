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
