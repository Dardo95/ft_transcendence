/** Authenticated application shell combining header, side drawer, modals, main outlet, and footer. */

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
      {/* Global session & match guard modals */}
      <SessionReplacedDialog />
      <LeaveMatchDialog />

      {/* Top navigation header */}
      <Header
        onOpenDrawer={() => setIsDrawerOpen(true)}
        isDrawerOpen={isDrawerOpen}
      />

      {/* Slide-out navigation drawer */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />

      {/* Main page content */}
      <main className={UI.chrome.appMain}>
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
