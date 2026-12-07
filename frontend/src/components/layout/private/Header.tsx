/**
 * Application header.
 * Category: Layout Component
 *
 * Responsible for:
 * - Rendering the main navigation.
 * - Displaying application branding.
 * - Displaying global user actions.
 *
 * Does not:
 * - Implement authentication logic.
 * - Perform API requests directly.
 */

import { Link, useNavigate } from 'react-router-dom';
import { LogOutIcon, MenuIcon, UserIcon } from 'lucide-react';
import { useAuthStore } from '../../../features/auth/store/useAuthStore';
import { useMatchGuardStore } from '../../../features/game/store/useMatchGuardStore';
import { useGuardedLink } from '../../../features/game/store/useGuardedLink';
import { useLanguage } from '../../../locales/useLanguage';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UI } from '@/components/layout/layoutStyles';
import { LanguageSwitcher } from '../LanguageSwitcher';

import logoUrl from '@/assets/ui_logo_line.svg';
import defaultAvatar from '@/assets/default.jpg';

interface HeaderProps {
  onOpenDrawer: () => void;
  isDrawerOpen?: boolean;
}

export function Header({ onOpenDrawer, isDrawerOpen = false }: HeaderProps) {
  const { t } = useLanguage();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const requestGuard = useMatchGuardStore((state) => state.request);
  const abandon = useMatchGuardStore((state) => state.abandon);
  const guardLink = useGuardedLink();
  const navigate = useNavigate();

  async function doLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  function handleLogout() {
    // el modal elige entre abandonar (derrota)
    // o cancelar y seguir jugando (GAME-F-17)
    requestGuard({
      abandon,
      proceed: () => {
        void doLogout();
      },
    });
  }

  return (
    <header className={UI.chrome.header}>
      {/* Left section: Drawer toggle button */}
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        onClick={onOpenDrawer}
        className={UI.nav.iconBtn}
        aria-expanded={isDrawerOpen}
        aria-controls="app-side-drawer"
        aria-label={t('app.general.openMenu') || 'Open navigation menu'}
      >
        <MenuIcon className={UI.icon.md} aria-hidden="true" />
      </Button>

      {/* Center section: logo */}
      <div className={UI.chrome.headerLogoWrap}>
        <button
          type="button"
          className={UI.chrome.headerLogoButton}
          onClick={() =>
            requestGuard({ abandon, proceed: () => navigate('/lobby') })
          }
        >
          <img
            src={logoUrl}
            alt={t('app.general.logoAlt') || 'ft_bomberman logo'}
            className={UI.chrome.headerLogoLine}
          />
        </button>
      </div>

      {/* Right section: Language switcher and user profile dropdown */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <LanguageSwitcher />

        {/* User avatar menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              className="hover:ring-primary/60 rounded-full p-0.5 hover:ring-2"
              aria-label={t('app.general.userMenu') || 'User menu'}
            >
              <img
                src={user?.avatarUrl || defaultAvatar}
                alt={user?.username || t('app.general.avatarAlt') || 'Avatar'}
                className="border-input bg-secondary h-full w-full cursor-pointer rounded-full border object-cover"
                onError={(e) => {
                  // Fallback icon if image fails to load (lucide chef-hat)
                  (e.target as HTMLImageElement).src =
                    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="%23a1a1aa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/></svg>';
                }}
              />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className={UI.chrome.dropdown}
          >
            <div className="border-border border-b px-4 py-2">
              <p className={`${UI.text.small} font-semibold`}>
                {t('app.general.connectedAs') || 'Logged in as'}
              </p>
              <p className="text-foreground m-2 truncate text-center text-sm font-bold">
                {user?.username || t('app.general.userLabel') || 'User'}
              </p>
            </div>

            {/* Profile navigation link */}
            <DropdownMenuItem asChild className={UI.chrome.dropdownItem}>
              <Link to="/profile" onClick={guardLink('/profile')}>
                <UserIcon className={UI.icon.sm} aria-hidden="true" />
                <span>{t('app.general.profile') || 'Profile'}</span>
              </Link>
            </DropdownMenuItem>

            {/* Logout action */}
            <DropdownMenuItem
              onSelect={handleLogout}
              className={UI.chrome.dropdownDangerItem}
            >
              <LogOutIcon className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.general.logout') || 'Logout'}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
