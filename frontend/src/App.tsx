/**
 * Application root component.
 * Category: Application
 *
 * Responsible for:
 * - Defining the main application structure.
 * - Registering global providers and application-level components.
 * - Defining the main routing structure.
 *
 * Does not:
 * - Contain business logic.
 * - Perform API requests directly.
 * - Manage feature-specific state.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { useAuthStore } from './features/auth/store/useAuthStore';
import { useChatStore } from './features/chat/store/useChatStore';
import { useFriendsStore } from './features/friends/store/useFriendsStore';
import { useSocketStore } from './stores/useSocketStore';
import { useGlobalNotifications } from './components/layout/private/useGlobalNotifications';

import { DynamicLayout } from './components/layout/DynamicLayout';
import { RouteErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/layout/guards/ProtectedRoute';
import { PublicOnlyRoute } from './components/layout/guards/PublicOnlyRoute';
import { Toaster } from './components/ui/sonner';

import { AppLayout } from './components/layout/private/AppLayout';
import { AppLayoutPublic } from './components/layout/public/AppLayoutPublic';

// Route-level code splitting keeps the initial bundle below Vite's chunk-size
// warning threshold and only downloads the page the user actually visits.
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((module) => ({
    default: module.LandingPage,
  }))
);
const LobbyPage = lazy(() =>
  import('./pages/LobbyPage').then((module) => ({
    default: module.LobbyPage,
  }))
);
const GamePage = lazy(() =>
  import('./pages/GamePage').then((module) => ({
    default: module.GamePage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  }))
);
// const StatsPage = lazy(() =>
//   import('./pages/StatsPage').then((module) => ({
//     default: module.StatsPage,
//   }))
// );
const RulesPage = lazy(() =>
  import('./pages/RulesPage').then((module) => ({
    default: module.RulesPage,
  }))
);
const AboutUsPage = lazy(() =>
  import('./pages/AboutUsPage').then((module) => ({
    default: module.AboutUsPage,
  }))
);
const ProjectPage = lazy(() =>
  import('./pages/ProjectPage').then((module) => ({
    default: module.ProjectPage,
  }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((module) => ({
    default: module.TermsPage,
  }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((module) => ({
    default: module.PrivacyPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  }))
);

/**
 * Keeps the authenticated WebSocket connection, chat listeners, and global
 * notification toasts mounted once across all route groups so navigating
 * between private and shared layouts never drops and reconnects the sockets.
 */
function AuthenticatedSessionBridge() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const connect = useSocketStore((state) => state.connect);
  const disconnect = useSocketStore((state) => state.disconnect);
  const initChatListeners = useChatStore((state) => state.initChatListeners);
  const initFriendsListeners = useFriendsStore((state) => state.initListeners);

  useGlobalNotifications(isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return;

    const cleanupChatListeners = initChatListeners();
    const cleanupFriendsListeners = initFriendsListeners();
    connect();

    return () => {
      disconnect();
      cleanupFriendsListeners();
      cleanupChatListeners();
    };
  }, [
    isAuthenticated,
    connect,
    disconnect,
    initChatListeners,
    initFriendsListeners,
  ]);

  return null;
}

export default function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void checkAuth().finally(() => setReady(true));
  }, [checkAuth]);

  if (!ready) {
    return <div className="bg-background fixed inset-0" />;
  }

  return (
    <BrowserRouter>
      <AuthenticatedSessionBridge />
      <Toaster theme="dark" position="bottom-right" closeButton />
      <RouteErrorBoundary>
        <Suspense fallback={<div className="bg-background fixed inset-0" />}>
          <Routes>
            {/* Group 1: Entrypoint (only accessible if NOT logged in) */}
            <Route element={<PublicOnlyRoute />}>
              <Route element={<AppLayoutPublic />}>
                <Route path="/login" element={<LandingPage />} />
                <Route path="/" element={<Navigate to="/login" replace />} />
              </Route>
            </Route>

            {/* Group 2: Shared pages (DynamicLayout: uses AppLayout if logged in, or AppLayoutPublic if not logged in) */}
            <Route element={<DynamicLayout />}>
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/about-us" element={<AboutUsPage />} />
              <Route path="/project" element={<ProjectPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Group 3: Private pages (Mandatory login; use AppLayout with normal Header and Footer) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/lobby" element={<LobbyPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/:username" element={<ProfilePage />} />
                {/* <Route path="/stats" element={<StatsPage />} /> */}
                <Route path="/game/:id?" element={<GamePage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
}
