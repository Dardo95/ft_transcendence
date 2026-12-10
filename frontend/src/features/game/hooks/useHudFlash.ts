import { useCallback, useEffect, useRef, useState } from 'react';

import { TIMING_DEFAULTS } from '@transcendence/shared';

import type { HudFlash } from '../hud/hudModel';

/**
 * Aviso breve del HUD (power-up recogido o bomba rechazada):
 * el estado, el temporizador que lo limpia solo tras
 * `hudFlashMs` (para no dejar la clase de resalte pegada) y su
 * cancelación al desmontar.
 *
 * Devuelve `[hudFlash, triggerHudFlash]`; el disparador es
 * estable (`useCallback([])`) para no recrear el motor.
 */
export function useHudFlash(): [HudFlash | null, (flash: HudFlash) => void] {
  const [hudFlash, setHudFlash] = useState<HudFlash | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerHudFlash = useCallback((flash: HudFlash) => {
    setHudFlash(flash);

    if (flashTimerRef.current !== null) {
      clearTimeout(flashTimerRef.current);
    }

    flashTimerRef.current = setTimeout(() => {
      flashTimerRef.current = null;
      setHudFlash(null);
    }, TIMING_DEFAULTS.hudFlashMs);
  }, []);

  // Limpia el temporizador del flash al desmontar.
  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  return [hudFlash, triggerHudFlash];
}
