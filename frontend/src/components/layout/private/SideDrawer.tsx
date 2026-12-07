import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  ChefHatIcon,
  GamepadIcon,
  PackageIcon,
  // TrophyIcon,
  XIcon,
} from 'lucide-react';
import { useLanguage } from '../../../locales/useLanguage';
import { useGuardedLink } from '../../../features/game/store/useGuardedLink';
import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';
import logoLineUrl from '@/assets/ui_logo_line.svg';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SideDrawer({ isOpen, onClose }: SideDrawerProps) {
  const { t } = useLanguage();
  const guardLink = useGuardedLink();
  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    closeBtnRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panelRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panelRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop overlay */}
      <div
        className={UI.overlay.backdrop}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer slide-out panel */}
      <aside
        id="app-side-drawer"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('app.general.openMenu') || 'Navigation menu'}
        className={UI.overlay.drawerPanel}
      >
        <Button
          ref={closeBtnRef}
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          className={UI.chrome.drawerCloseBtn}
          aria-label={t('app.general.closeMenu') || 'Close navigation menu'}
        >
          <XIcon className={UI.icon.md} aria-hidden="true" />
        </Button>

        <div className="flex flex-col gap-6">
          <div className={UI.chrome.drawerHeader}>
            <img
              src={logoLineUrl}
              alt={t('app.general.logoAlt') || 'ft_bomberman logo'}
              className={UI.chrome.drawerLogoLine}
            />
          </div>

          {/* Navigation links */}
          <nav className="flex flex-col gap-2">
            <Link
              to="/lobby"
              onClick={guardLink('/lobby', onClose)}
              className={UI.nav.drawerLink}
            >
              <GamepadIcon className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.lobby.lobbyTitle') || 'Lobby'}</span>
            </Link>

            {/* <Link to="/stats" onClick={onClose} className={UI.nav.drawerLink}>
              <TrophyIcon className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.general.stats') || 'Game Statistics'}</span>
            </Link> */}
            <Link
              to="/rules"
              onClick={guardLink('/rules', onClose)}
              className={UI.nav.drawerLink}
            >
              <BookOpenIcon className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.general.aboutGame') || 'Rules'}</span>
            </Link>

            <Link
              to="/project"
              onClick={guardLink('/project', onClose)}
              className={UI.nav.drawerLink}
            >
              <PackageIcon className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.general.aboutProject') || 'Project'}</span>
            </Link>

            <Link
              to="/about-us"
              onClick={guardLink('/about-us', onClose)}
              className={UI.nav.drawerLink}
            >
              <ChefHatIcon className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.general.aboutUs') || 'About Us'}</span>
            </Link>
          </nav>
        </div>
      </aside>
    </div>
  );
}
