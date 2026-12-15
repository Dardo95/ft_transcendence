/**
 * Hook extracting match route params and query flags for the game view.
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

const DEFAULT_MAP_ID = 'map1';

interface GameParams {
  /** Match id from `/game/:id`, stored in a ref for tick reads. */
  gameIdRef: RefObject<string>;
  /** Uppercased map id from `?map=`, stored in a ref for tick reads. */
  mapIdRef: RefObject<string>;
  /** `?debug=1` enables performance overlays. */
  debugEnabled: boolean;
  /** `?mode=spectator` disables input and personal end screen. */
  isSpectator: boolean;
}

/**
 * Reads match route id and query flags, keeping ids in refs so the engine effect is not recreated.
 */
export function useGameParams(): GameParams {
  const { id: routeGameId } = useParams();
  const [searchParams] = useSearchParams();

  const gameIdRef = useRef(routeGameId ?? 'demo');
  const mapIdRef = useRef(
    (searchParams.get('map') ?? DEFAULT_MAP_ID).toUpperCase()
  );

  // Keep the ref up to date without recreating the engine; the tick reads `gameIdRef.current`.
  useEffect(() => {
    gameIdRef.current = routeGameId ?? 'demo';
  }, [routeGameId]);

  return useMemo(
    () => ({
      gameIdRef,
      mapIdRef,
      debugEnabled: searchParams.get('debug') === '1',
      isSpectator: searchParams.get('mode') === 'spectator',
    }),
    [searchParams]
  );
}
