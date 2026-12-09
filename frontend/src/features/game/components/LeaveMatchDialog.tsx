import { useEffect } from 'react';

import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useLanguage } from '../../../locales/useLanguage';
import { useMatchGuardStore } from '../store/useMatchGuardStore';

/**
 * Confirmación de salida (GAME-F-17): montado en
 * `AppLayout` para cubrir todas las salidas (topbar, logout,
 * navegación interna). Con la partida en acción ofrece
 * abandonarla (derrota) o cancelar y seguir jugando, con el
 * mismo estilo de modal que el resto de la app.
 *
 * Mientras está también añade el aviso nativo de
 * `beforeunload` al refrescar o cerrar la pestaña.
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
      // Compatibilidad con navegadores antiguos: sin `returnValue`
      // no muestran el aviso nativo.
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
