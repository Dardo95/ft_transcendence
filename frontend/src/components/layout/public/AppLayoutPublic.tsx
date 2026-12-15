/** Public shell layout with header, main outlet, and footer for unauthenticated routes. */

import { Outlet, useLocation } from 'react-router-dom';
import { FooterPublic } from './FooterPublic';
import { HeaderPublic } from './HeaderPublic';
import { UI } from '@/components/layout/layoutStyles';

export function AppLayoutPublic() {
  const { pathname } = useLocation();
  const isLoginPage = pathname === '/login';

  return (
    <div className={UI.chrome.publicFrame}>
      <HeaderPublic />

      <main
        className={
          isLoginPage ? UI.chrome.publicMainFullBleed : UI.chrome.publicMain
        }
      >
        <Outlet />
      </main>

      <FooterPublic />
    </div>
  );
}
