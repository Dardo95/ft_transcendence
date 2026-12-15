/** Public authentication landing page with login and registration tabs. */
import { useState } from 'react';
import { useLanguage } from '../locales/useLanguage';
import { useAuthStore } from '../features/auth/store/useAuthStore';

import { LoginForm } from '../features/auth/components/LoginForm';
import { RegisterForm } from '../features/auth/components/RegisterForm';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';

import logoUrl from '../assets/ui_logo.svg';
import backgroundImage from '../assets/ui_login_bg.webp';

export function LandingPage() {
  const { t } = useLanguage();
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  function handleTabChange(tab: 'login' | 'register') {
    setAuthTab(tab);
    useAuthStore.getState().clearError();
  }

  return (
    <>
      {/* Full-bleed 4K background illustration + subtle readability scrim */}
      <div aria-hidden="true" className={UI.landing.backdrop}>
        <img
          src={backgroundImage}
          alt=""
          width={3840}
          height={1923}
          fetchPriority="high"
          decoding="async"
          className={UI.landing.backdropImage}
        />
        <div className={UI.landing.scrimOverlay} />
      </div>

      <div className={UI.landing.content}>
        <div className={UI.landing.grid}>
          {/* Brand column */}
          <div className={UI.landing.brandCol}>
            <div className={UI.landing.logoWrap}>
              <img
                src={logoUrl}
                alt={t('app.general.logoAlt') || 'ft_bomberman logo'}
                className={UI.landing.logo}
              />
            </div>
          </div>

          {/* Auth card */}
          <div className={UI.landing.authCol}>
            <Card className={UI.landing.authCard}>
              {/* Auth mode tabs */}
              <div role="tablist" className={UI.landing.tabList}>
                <button
                  id="auth-tab-login"
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'login'}
                  aria-controls="auth-panel-login"
                  onClick={() => handleTabChange('login')}
                  className={`${UI.btn.tab} ${
                    authTab === 'login' ? UI.btn.tabActive : UI.btn.tabInactive
                  }`}
                >
                  {t('auth.login.tab') || 'Log in'}
                </button>
                <button
                  id="auth-tab-register"
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'register'}
                  aria-controls="auth-panel-register"
                  onClick={() => handleTabChange('register')}
                  className={`${UI.btn.tab} ${
                    authTab === 'register'
                      ? UI.btn.tabActiveSecondary
                      : UI.btn.tabInactive
                  }`}
                >
                  {t('auth.register.tab') || 'Create account'}
                </button>
              </div>

              {/* Active auth form */}
              <div
                id={
                  authTab === 'login'
                    ? 'auth-panel-login'
                    : 'auth-panel-register'
                }
                role="tabpanel"
                aria-labelledby={
                  authTab === 'login' ? 'auth-tab-login' : 'auth-tab-register'
                }
                className="w-full"
              >
                {authTab === 'login' ? (
                  <LoginForm key="login" />
                ) : (
                  <RegisterForm key="register" />
                )}
              </div>

              {/* Inferior Link Switch */}
              <div className={UI.landing.switchRow}>
                {authTab === 'login' ? (
                  <>
                    {t('auth.login.noAccount') || "Don't have an account?"}{' '}
                    <Button
                      type="button"
                      variant="link"
                      onClick={() => handleTabChange('register')}
                      className={`${UI.btn.link} text-secondary`}
                    >
                      {t('auth.login.registerInstead') || 'Sign up'}
                    </Button>
                  </>
                ) : (
                  <>
                    {t('auth.register.alreadyHaveAccount') ||
                      'Already have an account?'}{' '}
                    <Button
                      type="button"
                      variant="link"
                      onClick={() => handleTabChange('login')}
                      className={UI.btn.link}
                    >
                      {t('auth.register.loginInstead') || 'Log in'}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
