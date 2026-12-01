import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useMatchGuardStore } from './useMatchGuardStore';

/**
 * `onClick` protegido para los links internos del layout
 * (GAME-F-17): con el guard armado aplaza la navegación y abre
 * el modal de confirmación; sin partida en vuelo navega directo.
 *
 * El helper comparte la lógica de Header, SideDrawer y Footer
 * para que ningún link nuevo se quede sin confirmación.
 * `beforeProceed` corre tras el chequeo de modificadores (cerrar
 * dropdown o drawer) antes de pedir confirmación.
 */
export function useGuardedLink() {
  const navigate = useNavigate();
  const request = useMatchGuardStore((state) => state.request);
  const abandon = useMatchGuardStore((state) => state.abandon);

  return (to: string, beforeProceed?: () => void) =>
    (event: MouseEvent<HTMLAnchorElement>): void => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      event.preventDefault();
      beforeProceed?.();
      request({ abandon, proceed: () => navigate(to) });
    };
}
