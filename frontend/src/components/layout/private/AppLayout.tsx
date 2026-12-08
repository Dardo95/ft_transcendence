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

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { SideDrawer } from './SideDrawer';
import { SessionReplacedDialog } from './SessionReplacedDialog';
import { LeaveMatchDialog } from '@/features/game/components/LeaveMatchDialog';
import { UI } from '@/components/layout/layoutStyles';

export function AppLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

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
      <main className="flex w-full grow flex-col items-center justify-center px-4 py-3 md:px-8 md:py-5">
        <Outlet />
      </main>

      {/* Application footer */}
      <Footer />
    </div>
  );
}
