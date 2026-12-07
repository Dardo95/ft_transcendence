/**
 * Main application layout.
 * Category: Layout Component
 *
 * Responsible for:
 * - Defining the common application page structure.
 * - Rendering shared layout elements.
 * - Providing the main content area.
 *
 * Typical structure:
 * - Header
 * - Main content
 * - Footer
 *
 * Does not:
 * - Contain feature-specific business logic.
 */

import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { SideDrawer } from './SideDrawer';
import { SessionReplacedDialog } from './SessionReplacedDialog';
import { useGlobalNotifications } from './useGlobalNotifications';
import { LeaveMatchDialog } from '@/features/game/components/LeaveMatchDialog';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useChatStore } from '@/features/chat/store/useChatStore';
import { useSocketStore } from '@/stores/useSocketStore';
import { UI } from '@/components/layout/layoutStyles';

export function AppLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const connect = useSocketStore((state) => state.connect);
  const disconnect = useSocketStore((state) => state.disconnect);
  const initChatListeners = useChatStore((state) => state.initChatListeners);

  useGlobalNotifications(isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return;

    const cleanupChatListeners = initChatListeners();
    connect();

    return () => {
      disconnect();
      cleanupChatListeners();
    };
  }, [isAuthenticated, connect, disconnect, initChatListeners]);

  return (
    <div className={UI.chrome.appFrame}>
      {/* Modal for session replacement */}
      <SessionReplacedDialog />

      {/* Confirmación de salida (GAME-F-17) */}
      <LeaveMatchDialog />

      {/* Top navigation bar */}
      <Header
        onOpenDrawer={() => setIsDrawerOpen(true)}
        isDrawerOpen={isDrawerOpen}
      />

      {/* Collapsible left navigation drawer */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />

      {/* Main view container rendered by React Router */}
      <main className="flex w-full grow flex-col items-center justify-center p-4 md:p-8">
        <Outlet />
      </main>

      {/* Application footer */}
      <Footer />
    </div>
  );
}
