/**
 * Hook tracking and toggling browser fullscreen state for a target element.
 */
import { useEffect, useState, type RefObject } from 'react';

interface FullscreenControls {
  isFullscreen: boolean;
  toggleFullscreen: () => void;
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
      void document.exitFullscreen();
    } else {
      void containerRef.current?.requestFullscreen();
    }
  };

  return { isFullscreen, toggleFullscreen };
}
