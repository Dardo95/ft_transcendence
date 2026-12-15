/**
 * Hook tracking and toggling browser fullscreen state for a target element.
 */
import { useEffect, useState, type RefObject } from 'react';

interface FullscreenControls {
  isFullscreen: boolean;
  toggleFullscreen: () => void;
}

/**
 * Leaves browser fullscreen (if any) and resolves once the browser processed
 * the exit.
 *
 * Callers that are about to remove the fullscreen element from the DOM must
 * await this first: otherwise browsers log "Exited fullscreen because
 * fullscreen element was removed from document." when React detaches it.
 */
export async function exitFullscreenIfActive(): Promise<void> {
  if (typeof document === 'undefined' || !document.fullscreenElement) {
    return;
  }

  try {
    await document.exitFullscreen();
  } catch {
    // The browser already left fullscreen; nothing left to undo.
  }
}

/**
 * Runs `action` after leaving browser fullscreen (synchronously when not in
 * fullscreen). Use it before route changes or remounts that detach the
 * fullscreen element.
 */
export function runAfterFullscreenExit(action: () => void): void {
  if (typeof document === 'undefined' || !document.fullscreenElement) {
    action();
    return;
  }

  void exitFullscreenIfActive().then(action);
}

/**
 * Tracks `document.fullscreenElement` for `containerRef` and exposes a toggle action.
 * Listens on `document` so external exits (e.g. Escape or F11) stay in sync.
 */
export function useFullscreen(
  containerRef: RefObject<HTMLElement | null>
): FullscreenControls {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [containerRef]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement === containerRef.current) {
      void exitFullscreenIfActive();
    } else {
      void containerRef.current?.requestFullscreen();
    }
  };

  return { isFullscreen, toggleFullscreen };
}
