/** Authenticated footer displaying copyright info and match-guarded legal links. */

import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../locales/useLanguage';
import { useGuardedLink } from '../../../features/game/store/useGuardedLink';
import { UI } from '@/components/layout/layoutStyles';
import { APP_COPYRIGHT } from '@/lib/brand';

export function Footer() {
  const { t } = useLanguage();
  const guardLink = useGuardedLink();
  const handleLinkClick =
    (to: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      guardLink(to)(event);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

  return (
    <footer className={UI.chrome.footer}>
      <nav className={UI.chrome.footerNav}>
        {/* Copyright notice */}
        <span>{APP_COPYRIGHT}</span>

        <span aria-hidden="true" className={UI.chrome.footerSepPrimary}>
          ✦
        </span>

        {/* Legal links */}
        <Link
          to="/terms"
          onClick={handleLinkClick('/terms')}
          className={UI.nav.footerLink}
        >
          {t('app.general.termsOfService') || 'Terms of Service'}
        </Link>

        <span aria-hidden="true" className={UI.chrome.footerSepSecondary}>
          ✦
        </span>

        <Link
          to="/privacy"
          onClick={handleLinkClick('/privacy')}
          className={UI.nav.footerLink}
        >
          {t('app.general.privacyPolicy') || 'Privacy Policy'}
        </Link>
      </nav>
    </footer>
  );
}
