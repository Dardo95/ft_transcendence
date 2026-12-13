/** Public footer displaying copyright info and navigation links to info/legal pages. */

import { Link } from 'react-router-dom';
import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '@/components/layout/layoutStyles';
import { APP_COPYRIGHT } from '@/lib/brand';

export function FooterPublic() {
  const { t } = useLanguage();
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'auto' });

  return (
    <footer className={UI.chrome.footer}>
      <nav className={UI.chrome.footerNav}>
        <span>{APP_COPYRIGHT}</span>
        <span aria-hidden="true" className={UI.chrome.footerSepPrimary}>
          ✦
        </span>

        <Link
          to="/about-us"
          onClick={scrollToTop}
          className={UI.nav.footerLink}
        >
          {t('app.general.aboutUs') || 'About Us'}
        </Link>
        <span aria-hidden="true" className={UI.chrome.footerSepSecondary}>
          ✦
        </span>
        <Link to="/rules" onClick={scrollToTop} className={UI.nav.footerLink}>
          {t('app.general.aboutGame') || 'About the Game'}
        </Link>
        <span aria-hidden="true" className={UI.chrome.footerSepPrimary}>
          ✦
        </span>
        <Link to="/project" onClick={scrollToTop} className={UI.nav.footerLink}>
          {t('app.general.aboutProject') || 'About the Project'}
        </Link>
        <span aria-hidden="true" className={UI.chrome.footerSepSecondary}>
          ✦
        </span>
        <Link to="/terms" onClick={scrollToTop} className={UI.nav.footerLink}>
          {t('app.general.termsOfService') || 'Terms of Service'}
        </Link>
        <span aria-hidden="true" className={UI.chrome.footerSepPrimary}>
          ✦
        </span>
        <Link to="/privacy" onClick={scrollToTop} className={UI.nav.footerLink}>
          {t('app.general.privacyPolicy') || 'Privacy Policy'}
        </Link>
      </nav>
    </footer>
  );
}
