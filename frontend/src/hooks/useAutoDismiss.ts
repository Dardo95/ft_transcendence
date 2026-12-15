/** Hook that auto-dismisses transient UI feedback after a configurable delay. */

import { TIMING_DEFAULTS } from '@transcendence/shared';
import { useEffect, useRef } from 'react';

/**
 * Automatically invokes `onDismiss` after `delay` ms whenever `value` is truthy.
 * Stores `onDismiss` in a ref so inline callbacks do not reset the active timer.
 */
export function useAutoDismiss(
  value: unknown,
  onDismiss: () => void,
  delay = TIMING_DEFAULTS.feedbackAutoDismissMs
): void {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!value) return;

    const timer = window.setTimeout(() => onDismissRef.current(), delay);

    return () => window.clearTimeout(timer);
  }, [value, delay]);
}
