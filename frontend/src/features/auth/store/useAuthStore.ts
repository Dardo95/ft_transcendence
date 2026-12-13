/** Zustand store managing authenticated user state, session lifecycle, and cross-tab logout sync. */
import { create } from 'zustand';
import { toast } from 'sonner';
import { setUnauthorizedHandler } from '@/lib/api';
import { setSocketUnauthorizedHandler } from '@/stores/useSocketStore';
import {
  loginUser,
  logoutUser,
  registerUser,
  fetchSession,
} from '../service/authService';
import type { AuthCredentials, UserPrivate } from '@transcendence/shared';
import { resolveAuthErrorKey } from '../utils/authErrorMessage';
import { resetUserStores } from '../utils/sessionCleanup';
import { translations, type TranslationKey } from '@/locales/translations';
import { useLanguageStore } from '@/locales/useLanguageStore';
import { notifySessionChannel, onSessionChannel } from '@/lib/sessionChannel';

export interface AuthState {
  // State
  user: UserPrivate | null;
  isAuthenticated: boolean;
  isAuthChecked: boolean;
  error: string | null;
  authErrorKey: TranslationKey | null;

  // Actions
  checkAuth: () => Promise<void>;
  login: (credentials: AuthCredentials) => Promise<void>;
  register: (credentials: AuthCredentials) => Promise<void>;
  logout: () => Promise<void>;
  expireSession: () => void;
  clearError: () => void;
  setAuthErrorKey: (key: TranslationKey | null) => void;
}

/** Global authentication store wired to HTTP/socket 401 handlers and cross-tab logout events. */
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isAuthChecked: false,
  error: null,
  authErrorKey: null,

  checkAuth: async () => {
    set({ error: null, authErrorKey: null });

    try {
      const user = await fetchSession();

      // `fetchSession` only resolves to null when the server confirmed that
      // there is no valid session, so stale user state must be cleared.
      set({
        user,
        isAuthenticated: user !== null,
        isAuthChecked: true,
        error: null,
        authErrorKey: null,
      });
    } catch {
      // Network or server failures are not proof that the session is gone:
      // keep the current user and only mark the check as finished.
      set({
        isAuthChecked: true,
        error: null,
        authErrorKey: null,
      });
    }
  },

  login: async (credentials: AuthCredentials) => {
    set({ error: null, authErrorKey: null });
    try {
      await loginUser(credentials);
      const user = await fetchSession();
      if (!user) throw new Error('Unable to load user session');
      set({
        user,
        isAuthenticated: true,
        isAuthChecked: true,
        error: null,
        authErrorKey: null,
      });
    } catch (error) {
      const key = resolveAuthErrorKey(error, 'login');
      set({
        user: null,
        isAuthenticated: false,
        error: error instanceof Error ? error.message : 'Login error',
        authErrorKey: key,
        isAuthChecked: true,
      });
    }
  },

  register: async (credentials: AuthCredentials) => {
    set({ error: null, authErrorKey: null });
    try {
      await registerUser(credentials);
      await loginUser({
        email: credentials.email,
        password: credentials.password,
      });
      const user = await fetchSession();
      if (!user) throw new Error('Unable to load user session');
      set({
        user,
        isAuthenticated: true,
        isAuthChecked: true,
        error: null,
        authErrorKey: null,
      });
    } catch (error) {
      const key = resolveAuthErrorKey(error, 'register');
      set({
        user: null,
        isAuthenticated: false,
        error: error instanceof Error ? error.message : 'Register error',
        authErrorKey: key,
        isAuthChecked: true,
      });
    }
  },

  logout: async () => {
    set({ error: null, authErrorKey: null });
    try {
      await logoutUser();
    } catch {
      // Best-effort server logout: if the cookie is already missing or the
      // network fails, we still clear local session state cleanly below.
    } finally {
      notifySessionChannel('logged-out', { notifyLocal: true });
      set({
        user: null,
        isAuthenticated: false,
        error: null,
        authErrorKey: null,
      });
      resetUserStores();
    }
  },

  expireSession: () => {
    // Deduplicate concurrent 401/WS failures: only expire once per active session.
    if (!get().isAuthenticated) {
      return;
    }

    set({
      user: null,
      isAuthenticated: false,
      isAuthChecked: true,
      error: null,
      authErrorKey: null,
    });
    resetUserStores();

    const language = useLanguageStore.getState().language;
    const message =
      translations[language]?.auth.errors.sessionExpired ??
      translations.es.auth.errors.sessionExpired;
    toast.error(message, { id: 'session-expired' });
  },

  clearError: () => set({ error: null, authErrorKey: null }),
  setAuthErrorKey: (key: TranslationKey | null) => set({ authErrorKey: key }),
}));

// Expire the local session whenever an HTTP or socket request reports 401.
setUnauthorizedHandler(() => {
  useAuthStore.getState().expireSession();
});

setSocketUnauthorizedHandler(() => {
  useAuthStore.getState().expireSession();
});

// If another tab in this browser logs out, clear local auth state so
// ProtectedRoute redirects to /login without waiting for a reload.
onSessionChannel((event) => {
  if (event === 'logged-out') {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      error: null,
      authErrorKey: null,
    });
    resetUserStores();
  }
});
