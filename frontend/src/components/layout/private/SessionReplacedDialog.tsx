/** Blocking dialog shown when the user's session is taken over by another browser. */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useSocketStore } from '@/stores/useSocketStore';
import { useLanguage } from '../../../locales/useLanguage';

export function SessionReplacedDialog() {
  const sessionReplaced = useSocketStore((state) => state.sessionReplaced);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <ConfirmDialog
      open={sessionReplaced}
      preventDismiss
      title={
        t('app.general.openSession') || 'Session opened in another browser'
      }
      description={
        t('app.general.sessionReplaced') ||
        'This account was signed in on another browser or device. This browser has been disconnected.'
      }
      confirmLabel={t('app.general.reloadSession') || 'Recover session'}
      cancelLabel={t('app.general.logout') || 'Logout'}
      pending={isLoggingOut}
      onConfirm={() => window.location.reload()}
      onCancel={() => void handleLogout()}
    />
  );
}
