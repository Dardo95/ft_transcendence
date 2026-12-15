/**
 * Zustand store coordinating match exit confirmation across the app.
 */
import { create } from 'zustand';

/**
 * Intercepts match exits while a live server match is active (`armed`);
 * outside a match `request` runs `proceed` immediately.
 * Browser back navigation is not intercepted (BrowserRouter lacks `useBlocker`);
 * demo and spectator exclusion is managed by `GameViewport`.
 */

export interface MatchGuardState {
  /** True only during an active non-spectator server match. */
  armed: boolean;
  /** Abandon callback registered by `GameViewport`. */
  abandon: (() => void) | null;
  /** Whether the confirmation modal is visible. */
  open: boolean;
  /** Deferred exit action awaiting player confirmation. */
  pending: PendingMatchExit | null;
  arm: (abandon: () => void) => void;
  disarm: () => void;
  /** Opens confirmation when armed, or runs `proceed` immediately otherwise. */
  request: (exit: {
    abandon?: (() => void) | null;
    proceed: () => void;
  }) => void;
  /** Abandons the match (loss) and continues the deferred exit. */
  confirmAbandon: () => void;
  /** Closes the modal without leaving. */
  cancel: () => void;
}

interface PendingMatchExit {
  abandon: (() => void) | null;
  proceed: () => void;
}

export const useMatchGuardStore = create<MatchGuardState>((set, get) => ({
  armed: false,
  abandon: null,
  open: false,
  pending: null,

  arm: (abandon) => set({ armed: true, abandon }),

  disarm: () =>
    set({ armed: false, abandon: null, open: false, pending: null }),

  request: ({ abandon, proceed }) => {
    if (!get().armed) {
      proceed();
      return;
    }

    set({
      open: true,
      pending: { abandon: abandon ?? get().abandon, proceed },
    });
  },

  confirmAbandon: () => {
    const { pending } = get();
    set({ open: false, pending: null });
    pending?.abandon?.();
    pending?.proceed();
  },

  cancel: () => set({ open: false, pending: null }),
}));
