/**
 * Hook returning a match-guarded click handler for internal layout links.
 */
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useMatchGuardStore } from './useMatchGuardStore';

/**
 * Returns a click handler that defers internal navigation through the match guard when armed.
 * Shared by Header, SideDrawer, and Footer; runs `beforeProceed` after modifier checks.
 */
export function useGuardedLink() {
  const navigate = useNavigate();
  const request = useMatchGuardStore((state) => state.request);
  const abandon = useMatchGuardStore((state) => state.abandon);

  return (to: string, beforeProceed?: () => void) =>
    (event: MouseEvent<HTMLAnchorElement>): void => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      event.preventDefault();
      beforeProceed?.();
      request({ abandon, proceed: () => navigate(to) });
    };
}
