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

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SideDrawer({ isOpen, onClose }: SideDrawerProps) {
  const { t } = useLanguage();
  const guardLink = useGuardedLink();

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
      <aside className={UI.overlay.drawerPanel}>
        <Button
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
