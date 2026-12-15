/** Public header displaying the brand logo (outside /login) and language switcher. */

import { LanguageSwitcher } from '../LanguageSwitcher';
import logoUrl from '@/assets/ui_logo_line.svg';
import { useLocation, useNavigate } from 'react-router-dom';
import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

export function HeaderPublic() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const isLoginPage = pathname === '/login';

  return (
    <header
      className={
        isLoginPage ? UI.chrome.headerPublicFloating : UI.chrome.headerPublic
      }
    >
      {!isLoginPage && (
        <div className={UI.chrome.headerPublicLogoWrap}>
          <button
            type="button"
            className={UI.chrome.headerLogoButton}
            onClick={() => navigate('/login')}
          >
            <img
              src={logoUrl}
              alt={t('app.general.logoAlt') || 'ft_bomberman logo'}
              className={UI.chrome.headerLogoLine}
            />
          </button>
        </div>
      )}
      <div className="shrink-0">
        <LanguageSwitcher />
      </div>
    </header>
  );
}
