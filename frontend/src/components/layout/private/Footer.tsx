/**
 * Application footer.
 * Category: Layout Component
 *
 * Responsible for:
 * - Rendering global footer content.
 * - Displaying application information and links.
 *
 * Does not:
 * - Contain application business logic.
 */

import { Link } from 'react-router-dom';
import { useLanguage } from '../../../locales/useLanguage';
import { useGuardedLink } from '../../../features/game/store/useGuardedLink';
import { UI } from '@/components/layout/layoutStyles';
import { APP_COPYRIGHT } from '@/lib/brand';

export function Footer() {
  const { t } = useLanguage();
  const guardLink = useGuardedLink();

  return (
    <footer className={UI.chrome.footer}>
      <nav className={UI.chrome.footerNav}>
        {/* Year and Application Title */}
        <span>{APP_COPYRIGHT}</span>

        <span aria-hidden="true" className={UI.chrome.footerSepPrimary}>
          ✦
        </span>

        {/* Links to legal pages */}
        <Link
          to="/terms"
          onClick={guardLink('/terms')}
          className={UI.nav.footerLink}
        >
          {t('app.general.termsOfService') || 'Terms of Service'}
        </Link>

        <span aria-hidden="true" className={UI.chrome.footerSepSecondary}>
          ✦
        </span>

        <Link
          to="/privacy"
          onClick={guardLink('/privacy')}
          className={UI.nav.footerLink}
        >
          {t('app.general.privacyPolicy') || 'Privacy Policy'}
        </Link>
      </nav>
    </footer>
  );
}
