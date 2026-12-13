/** Monotonic clock utility for measuring in-process game simulation intervals. */
import { performance } from 'node:perf_hooks';

/** Returns monotonic elapsed time in milliseconds (not wall-clock calendar time). */
export function monotonicNowMs(): number {
  return performance.now();
}
