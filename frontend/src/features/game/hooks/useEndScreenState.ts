/**
 * Hook managing end-screen outcome state and manual dismissal ("keep watching").
 */
import { useCallback, useState } from 'react';

import type { EndScreenState } from '../overlays/endScreen';

export interface EndScreenController {
  /** Current match outcome (`playing` while the match is in progress). */
  state: EndScreenState;
  /** Winner display name when another player or bot wins. */
  winnerName: string | null;
  /** Hides the overlay after "keep watching" until the outcome changes. */
  dismissed: boolean;
  /** Records a new outcome and re-opens the overlay. */
  show: (state: EndScreenState, winnerName: string | null) => void;
  /** Hides the overlay without clearing the outcome ("keep watching"). */
  dismiss: () => void;
  /** Resets back to `playing` (used when restarting the demo). */
  reset: () => void;
}

/**
 * Tracks end-screen outcome, winner name, and manual dismissal.
 * `show` is memoized (`useCallback([])`) so it can be wired to the engine without recreating it.
 */
export function useEndScreenState(): EndScreenController {
  const [state, setState] = useState<EndScreenState>('playing');
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const show = useCallback((next: EndScreenState, winner: string | null) => {
    setState(next);
    setWinnerName(winner);
    // A new outcome re-opens the overlay even if the player previously dismissed death.
    setDismissed(false);
  }, []);

  const dismiss = useCallback(() => setDismissed(true), []);

  const reset = useCallback(() => {
    setState('playing');
    setWinnerName(null);
    setDismissed(false);
  }, []);

  return { state, winnerName, dismissed, show, dismiss, reset };
}
