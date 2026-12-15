/**
 * Hook bridging the imperative `GameEngine` lifecycle and callbacks to React state.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

import type { GameSnapshot } from '@transcendence/shared';

import { GameEngine, type ViewMode } from '../engine/GameEngine';
import type { HudFlash, HudModel } from '../hud/hudModel';
import type { GameJoinFailure } from '../net/gameConnection';
import type { CountdownStep } from '../overlays/countdown';
import type { EndScreenState } from '../overlays/endScreen';

interface UseGameEngineOptions {
  /** Canvas container ref (internal or provided by the spectator page). */
  containerRef: RefObject<HTMLDivElement | null>;
  /** Match id from `/game/:id`, held in a ref for tick reads. */
  gameIdRef: RefObject<string>;
  /** Uppercased map id from `?map=`, held in a ref for tick reads. */
  mapIdRef: RefObject<string>;
  /** True for local demo mode; false for a live backend match. */
  demo: boolean;
  /** Spectator mode (no keyboard input or personal end screen). */
  spectator: boolean;
  /** Match outcome callback; must be stable (`useCallback`). */
  onEndScreen: (state: EndScreenState, winnerName: string | null) => void;
  /** Brief HUD flash callback; must be stable (`useCallback`). */
  onHudFlash: (flash: HudFlash) => void;
  /** Latest server snapshot callback; stored in a ref to avoid recreating the engine. */
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
  /** Initial join failure callback; stored in a ref to avoid recreating the engine. */
  onJoinFailure?: (reason: GameJoinFailure) => void;
}

interface GameEngineController {
  /** Active engine instance (used by exit guard and camera focus). */
  engineRef: RefObject<GameEngine | null>;
  /** Mount counter; incrementing it recreates the engine. */
  runId: number;
  /** Latest HUD model (`null` until the first `onHud` update). */
  hudModel: HudModel | null;
  /** Current engine phase: `connecting` -> `server` or `demo`. */
  viewMode: ViewMode;
  /** Sampled FPS for the `?debug=1` overlay. */
  debugFps: number | null;
  /** Initial join failure (missing room or unreachable server). */
  joinFailure: GameJoinFailure | null;
  /** WebGL/Pixi renderer initialization failure (FE-05). */
  rendererError: boolean;
  /** Temporary network or socket drop during an active match. */
  isReconnecting: boolean;
  /** Current initial countdown step. */
  countdownStep: CountdownStep | null;
  /** False while the Rules demo is waiting to be started (GAME-F-29). */
  demoStarted: boolean;
  /** Clean in-SPA retry without a full page reload. */
  retry: () => void;
  /** Restarts the demo by clearing alerts and recreating the engine. */
  restart: () => void;
  /** Explicitly starts the paused demo (GAME-F-29). */
  startDemo: () => void;
}

/**
 * Manages `GameEngine` creation/destruction and mirrors its callbacks into React state.
 * `onEndScreen` and `onHudFlash` must be stable (`useCallback`) to avoid recreating the engine.
 */
export function useGameEngine(
  options: UseGameEngineOptions
): GameEngineController {
  const {
    containerRef,
    gameIdRef,
    mapIdRef,
    demo,
    spectator,
    onEndScreen,
    onHudFlash,
    onSnapshotUpdate,
    onJoinFailure,
  } = options;

  const [hudModel, setHudModel] = useState<HudModel | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(
    demo ? 'demo' : 'connecting'
  );
  // Performance overlay enabled only with `?debug=1`.
  const [debugFps, setDebugFps] = useState<number | null>(null);
  // Initial join failure (GAME-F-13): missing room or unreachable server (no demo fallback on `/game`).
  const [joinFailure, setJoinFailure] = useState<GameJoinFailure | null>(null);
  // Pixi/WebGL renderer initialization failure (FE-05), including the Rules demo.
  const [rendererError, setRendererError] = useState(false);
  // Temporary network or socket drop during an active match (GAME-F-11).
  const [isReconnecting, setIsReconnecting] = useState(false);
  // In RulesPage (`demo`), the board starts paused until "Start demo" is clicked (GAME-F-29).
  // The ref avoids recreating the engine on start and keeps the demo running across restarts.
  const [demoStarted, setDemoStarted] = useState(!demo);
  const demoStartedRef = useRef(!demo);
  // Engine mount counter; incrementing it recreates the engine (e.g. demo restart).
  const [runId, setRunId] = useState(0);
  const [countdownStep, setCountdownStep] = useState<CountdownStep | null>(
    null
  );
  const engineRef = useRef<GameEngine | null>(null);

  // External callbacks in refs: the engine is not recreated when
  // the parent re-renders with new function identities.
  const onSnapshotUpdateRef = useRef(onSnapshotUpdate);
  const onJoinFailureRef = useRef(onJoinFailure);

  useEffect(() => {
    onSnapshotUpdateRef.current = onSnapshotUpdate;
  }, [onSnapshotUpdate]);

  useEffect(() => {
    onJoinFailureRef.current = onJoinFailure;
  }, [onJoinFailure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || engineRef.current) {
      return;
    }

    const engine = new GameEngine({
      container,
      gameIdRef,
      mapIdRef,
      server: !demo,
      demoPaused: demo && !demoStartedRef.current,
      spectator,
      callbacks: {
        onHud: setHudModel,
        onMode: setViewMode,
        onEndScreen,
        onFps: setDebugFps,
        onJoinFailed: (reason) => {
          setIsReconnecting(false);
          setJoinFailure(reason);
          onJoinFailureRef.current?.(reason);
        },
        onReconnecting: setIsReconnecting,
        onRendererFailed: () => {
          setIsReconnecting(false);
          setRendererError(true);
        },
        onSnapshotUpdate: (snapshot) => {
          onSnapshotUpdateRef.current?.(snapshot);
        },
        onHudFlash,
        onCountdown: setCountdownStep,
      },
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engineRef.current = null;
      engine.destroy();
    };
    // Refs are stable and `onEndScreen`/`onHudFlash` are memoized, so listing them
    // satisfies exhaustive-deps without recreating the engine. `demo`, `spectator`,
    // and `runId` intentionally trigger a full engine recreate.
  }, [
    containerRef,
    gameIdRef,
    mapIdRef,
    demo,
    runId,
    spectator,
    onHudFlash,
    onEndScreen,
  ]);

  // Clean in-SPA retry without a full page reload.
  const retry = useCallback(() => {
    setJoinFailure(null);
    setRendererError(false);
    setIsReconnecting(false);
    setViewMode(demo ? 'demo' : 'connecting');
    setCountdownStep(null);
    setRunId((id) => id + 1);
  }, [demo]);

  // Demo restart: clears alerts and recreates the engine with all players alive.
  const restart = useCallback(() => {
    demoStartedRef.current = true;
    setDemoStarted(true);
    setJoinFailure(null);
    setRendererError(false);
    setIsReconnecting(false);
    setCountdownStep(null);
    setRunId((id) => id + 1);
  }, []);

  // Explicit start for the RulesPage demo (GAME-F-29).
  const startDemo = useCallback(() => {
    demoStartedRef.current = true;
    setDemoStarted(true);
    engineRef.current?.startDemo();
  }, []);

  return {
    engineRef,
    runId,
    hudModel,
    viewMode,
    debugFps,
    joinFailure,
    rendererError,
    isReconnecting,
    countdownStep,
    demoStarted,
    retry,
    restart,
    startDemo,
  };
}
