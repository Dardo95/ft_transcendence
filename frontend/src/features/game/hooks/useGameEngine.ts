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
  /** Contenedor del canvas (del componente o del padre en espectador). */
  containerRef: RefObject<HTMLDivElement | null>;
  /** Id de la partida en la ruta (`/game/:id`), ref para el tick. */
  gameIdRef: RefObject<string>;
  /** Mapa en `?map=`, en mayúsculas, ref para el tick. */
  mapIdRef: RefObject<string>;
  /** true → partida real contra el backend; false → demo local. */
  demo: boolean;
  /** Modo espectador (sin input ni pantalla de fin propia). */
  spectator: boolean;
  /** Resultado de partida; debe llegar estable (useCallback). */
  onEndScreen: (state: EndScreenState, winnerName: string | null) => void;
  /** Aviso breve del HUD; debe llegar estable (useCallback). */
  onHudFlash: (flash: HudFlash) => void;
  /** Último snapshot; vive en ref para no recrear el motor. */
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
  /** Falló el join inicial; vive en ref para no recrear el motor. */
  onJoinFailure?: (reason: GameJoinFailure) => void;
}

interface GameEngineController {
  /** Motor en vuelo (guardia de salida y foco de cámara). */
  engineRef: RefObject<GameEngine | null>;
  /** Id de montaje: incrementarlo recrea el motor entero. */
  runId: number;
  /** Modelo de HUD más reciente (`null` hasta el primer onHud). */
  hudModel: HudModel | null;
  /** Fase actual: `connecting` → `server`/`demo`. */
  viewMode: ViewMode;
  /** Muestreo de FPS del overlay (?debug=1). */
  debugFps: number | null;
  /** Falló el join inicial: sin sala o sin servidor. */
  joinFailure: GameJoinFailure | null;
  /** Fallo al inicializar el renderer WebGL/Pixi (FE-05). */
  rendererError: boolean;
  /** Caída temporal de red o socket durante la partida. */
  isReconnecting: boolean;
  /** Paso actual de la cuenta atrás inicial. */
  countdownStep: CountdownStep | null;
  /** false → la demo de Rules empieza pausada (GAME-F-29). */
  demoStarted: boolean;
  /** Reintento limpio dentro de la SPA (sin recargar). */
  retry: () => void;
  /** Reinicio de la demo: limpia avisos y recrea el motor. */
  restart: () => void;
  /** Arranque explícito de la demo (GAME-F-29). */
  startDemo: () => void;
}

/**
 * Ciclo de vida del `GameEngine`: creación/destrucción atada al
 * montaje, replicación de sus callbacks al estado de React y
 * acciones de reintento y reinicio.
 *
 * `onEndScreen` y `onHudFlash` deben llegar estables
 * (useCallback) para que el motor no se recree en cada render.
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
  // Overlay de rendimiento: solo con ?debug=1 en la URL.
  const [debugFps, setDebugFps] = useState<number | null>(null);
  // Fallo del join inicial (GAME-F-13): sin sala o sin
  // servidor. La demo ya no es el fallback de /game.
  const [joinFailure, setJoinFailure] = useState<GameJoinFailure | null>(null);
  // Fallo al inicializar el renderer Pixi/WebGL (FE-05): también cubre la demo de Rules.
  const [rendererError, setRendererError] = useState(false);
  // Caída temporal de red o socket durante una partida activa (GAME-F-11).
  const [isReconnecting, setIsReconnecting] = useState(false);
  // En RulesPage (`demo`), el tablero empieza visible pero pausado
  // hasta pulsar "Empezar demo" (GAME-F-29). La ref evita recrear
  // el motor al iniciar y mantiene arrancada la demo al reiniciar.
  const [demoStarted, setDemoStarted] = useState(!demo);
  const demoStartedRef = useRef(!demo);
  // Id de montaje del motor: incrementarlo lo recrea entero
  // (botón "Reiniciar" de la demo en Rules).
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
    // Las refs del hook son estables (useRef) y `onEndScreen`/
    // `onHudFlash` llegan como useCallback: listarlas calma a
    // exhaustive-deps sin recrear el motor. `demo` cambia el
    // modo, `spectator` el rol y `runId` lo recrea entero
    // (reiniciar la demo).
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

  // Reintento limpio dentro de la SPA (sin recargar la página completa).
  const retry = useCallback(() => {
    setJoinFailure(null);
    setRendererError(false);
    setIsReconnecting(false);
    setViewMode(demo ? 'demo' : 'connecting');
    setCountdownStep(null);
    setRunId((id) => id + 1);
  }, [demo]);

  // Reinicio de la demo: limpia los avisos y recrea el motor
  // (el nuevo empieza con todos los jugadores en pie).
  const restart = useCallback(() => {
    demoStartedRef.current = true;
    setDemoStarted(true);
    setJoinFailure(null);
    setRendererError(false);
    setIsReconnecting(false);
    setCountdownStep(null);
    setRunId((id) => id + 1);
  }, []);

  // Arranque explícito de la demo en RulesPage (GAME-F-29).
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
