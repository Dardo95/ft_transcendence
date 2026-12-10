import { useCallback, useState } from 'react';

import type { EndScreenState } from '../overlays/endScreen';

export interface EndScreenController {
  /** Resultado actual (`playing` = partido en curso). */
  state: EndScreenState;
  /** Ganador cuando gana otro jugador o bot; nombra al bot que ganó la demo. */
  winnerName: string | null;
  /** Tras "seguir viendo", oculta la pantalla hasta el próximo resultado. */
  dismissed: boolean;
  /** Resultado nuevo: lo registra y (re)abre la pantalla. */
  show: (state: EndScreenState, winnerName: string | null) => void;
  /** Oculta la pantalla sin perder el resultado ("seguir viendo"). */
  dismiss: () => void;
  /** Vuelve a `playing` (reinicia la demo). */
  reset: () => void;
}

/**
 * Estado de la pantalla de fin de partida (muerte/victoria/
 * derrota): resultado, ganador y su descarte manual hasta que
 * cambie el resultado. `show` es estable (`useCallback([])`) para
 * poder cablearlo al motor sin recrearlo.
 */
export function useEndScreenState(): EndScreenController {
  const [state, setState] = useState<EndScreenState>('playing');
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const show = useCallback((next: EndScreenState, winner: string | null) => {
    setState(next);
    setWinnerName(winner);
    // Un resultado nuevo vuelve a mostrar la pantalla (si el
    // jugador había descartado la de muerte).
    setDismissed(false);
  }, []);

  const dismiss = useCallback(() => setDismissed(true), []);

  const reset = useCallback(() => {
    setState('playing');
    setWinnerName(null);
    setDismissed(false);
  }, []);

  return { state, winnerName, dismissed, show, dismiss, reset };
}
