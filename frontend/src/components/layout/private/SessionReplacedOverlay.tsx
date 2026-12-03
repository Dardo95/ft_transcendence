import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { UI } from '@/components/layout/layoutStyles';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useSocketStore } from '@/stores/useSocketStore';
import { useLanguage } from '../../../locales/useLanguage';

export function SessionReplacedOverlay() {
  const sessionReplaced = useSocketStore((state) => state.sessionReplaced);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  if (!sessionReplaced) return null;

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className={UI.ui.dialogOverlay}
    >
      <section className={UI.overlay.modalCard}>
        <h2 id={titleId} className={UI.text.sectionTitle}>
          {t('app.general.openSession') || 'Session opened in another browser'}
        </h2>
        <p id={descriptionId} className={UI.text.body}>
          {t('app.general.sessionReplaced') ||
            'This account was signed in on another browser or device. This browser has been disconnected.'}
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <Button
            type="button"
            variant="default"
            disabled={isLoggingOut}
            onClick={() => window.location.reload()}
            className="w-full"
          >
            {t('app.general.reloadSession') || 'Recover session'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full"
          >
            {t('app.general.logout') || 'Logout'}
          </Button>
        </div>
      </section>
    </div>,
    document.body
  );
}
