/**
 * Hook managing temporary HUD flash highlights (power-up pickup or rejected bomb).
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { TIMING_DEFAULTS } from '@transcendence/shared';

import type { HudFlash } from '../hud/hudModel';

/**
 * Manages a brief HUD flash that auto-clears after `TIMING_DEFAULTS.hudFlashMs`.
 * Returns a stable trigger (`useCallback([])`) so the engine is not recreated.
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

  // Clear any pending flash timer on unmount.
  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  return [hudFlash, triggerHudFlash];
}
