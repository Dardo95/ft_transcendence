import { LanguageSwitcher } from '../LanguageSwitcher';
import logoUrl from '@/assets/ui_logo.svg';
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
          <img
            src={logoUrl}
            alt={t('app.general.logoAlt') || 'ft_bomberman logo'}
            className={`h-12 ${UI.chrome.logo}`}
            onClick={() => navigate('/login')}
          />
        </div>
      )}
      <LanguageSwitcher />
    </header>
  );
}
