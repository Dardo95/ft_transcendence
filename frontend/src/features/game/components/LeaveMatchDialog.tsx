/**
 * Match exit confirmation dialog and `beforeunload` guard (GAME-F-17).
 */
import { useEffect } from 'react';

import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useLanguage } from '../../../locales/useLanguage';
import { useMatchGuardStore } from '../store/useMatchGuardStore';

/**
 * Mounted in `AppLayout` to confirm leaving an active match across all exit paths
 * and attach a native `beforeunload` prompt while armed.
 */
export function LeaveMatchDialog() {
  const { t } = useLanguage();
  const armed = useMatchGuardStore((state) => state.armed);
  const open = useMatchGuardStore((state) => state.open);
  const confirmAbandon = useMatchGuardStore((state) => state.confirmAbandon);
  const cancel = useMatchGuardStore((state) => state.cancel);

  useEffect(() => {
    if (!armed) {
      return undefined;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Legacy browser compatibility: setting `returnValue` triggers the native prompt.
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [armed]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          cancel();
        }
      }}
      title={t('app.game.leaveConfirm.title') || 'Abandon the match?'}
      confirmLabel={t('app.game.leaveConfirm.yes') || 'Yes'}
      cancelLabel={t('app.game.leaveConfirm.no') || 'No'}
      onConfirm={confirmAbandon}
      onCancel={cancel}
    />
  );
}
