import { useNavigate } from 'react-router-dom';
import { Loader2Icon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useLanguage } from '../../../locales/useLanguage';
import { useFullscreen } from '../hooks/useFullscreen';
import { useGameParams } from '../hooks/useGameParams';

import { TIMING_DEFAULTS, type GameSnapshot } from '@transcendence/shared';
import { GameEngine, type ViewMode } from '../engine/GameEngine';
import type { GameJoinFailure } from '../net/gameConnection';
import { useMatchGuardStore } from '../store/useMatchGuardStore';
import { Button } from '../../../components/ui/button';
import { DemoStartOverlay } from '../hud/DemoStartOverlay';
import { EndScreenOverlay } from '../hud/EndScreenOverlay';
import type { EndScreenState } from '../hud/endScreen';
import { GameSidebar } from '../hud/GameSidebar';
import {
  showFinalSecondsAlert,
  showSuddenDeathAlert,
  type HudFlash,
  type HudModel,
} from '../hud/hudModel';
import { GameTopBar } from '../hud/GameTopBar';
import { FullscreenHud } from '../hud/FullscreenHud';
import { CountdownOverlay } from '../hud/CountdownOverlay';
import type { CountdownStep } from '../hud/countdown';
import { MatchAlertBanner } from '../hud/MatchAlertBanner';
import { ReconnectingOverlay } from '../hud/ReconnectingOverlay';
import { UI } from '../../../components/layout/layoutStyles';

/**
 * Shell React de la partida: crea/destruye el `GameEngine`,
 * replica sus callbacks a `useState` y renderiza la UI alrededor
 * del canvas (topbar, overlays y sidebar). Toda la lógica
 * imperativa (Pixi, conexión, teclado, tick) vive en el motor.
 *
 * Con `demo` (embebida en Rules) arranca en modo local sin
 * backend, oculta "Salir" y la pantalla de fin ofrece reiniciar.
 */
interface GameViewportProps {
  demo?: boolean;
  /**
   * Spectator mode: no keyboard, no personal end screen and no
   * player topbar/sidebar (rendered by `SpectatorPage`).
   */
  spectator?: boolean;
  /** Latest server snapshot for external HUDs (spectator). */
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
  /** The join failed; the outer view decides how to recover. */
  onJoinFailure?: (reason: GameJoinFailure) => void;
  /** Spectator: player followed by the camera (`null` = zoomed out to whole map). */
  focusedPlayerId?: string | null;
  /** Spectator: ref attached to the canvas container so external topbar controls can toggle viewport fullscreen. */
  viewportRef?: RefObject<HTMLDivElement | null>;
  /** Spectator: overlays rendered inside the canvas container (e.g. EndScreenOverlay). */
  children?: ReactNode;
}

export function GameViewport({
  demo = false,
  spectator = false,
  onSnapshotUpdate,
  onJoinFailure,
  focusedPlayerId = null,
  viewportRef,
  children,
}: GameViewportProps) {
  const { t } = useLanguage();
  const internalContainerRef = useRef<HTMLDivElement>(null);
  const containerRef = viewportRef ?? internalContainerRef;
  const engineRef = useRef<GameEngine | null>(null);
  const [hudModel, setHudModel] = useState<HudModel | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(
    demo ? 'demo' : 'connecting'
  );

  // Jugador y demo enmarcan el mapa completo por defecto y pueden
  // hacer zoom sobre el jugador local con el toggle "Zoom in".
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  // Pantalla de fin (muerte/victoria/derrota) y su descarte
  // manual ("seguir viendo") hasta que cambie el resultado.
  // `endWinnerName` nombra al bot que ganó la demo (último en pie).
  const [endScreenState, setEndScreenState] =
    useState<EndScreenState>('playing');
  const [endWinnerName, setEndWinnerName] = useState<string | null>(null);
  const [endDismissed, setEndDismissed] = useState(false);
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
  // Aviso breve del HUD (power-up recogido / bomba rechazada):
  // se limpia solo para no dejar la clase de resalte pegada.
  const [hudFlash, setHudFlash] = useState<HudFlash | null>(null);
  const [countdownStep, setCountdownStep] = useState<CountdownStep | null>(
    null
  );
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const { gameIdRef, mapIdRef, debugEnabled } = useGameParams();
  // Opción fullscreen sobre el canvas: solo el viewport del
  // juego entra en pantalla completa y el FullscreenHud es la
  // única UI visible (el topbar y el sidebar quedan fuera).
  const { isFullscreen, toggleFullscreen } = useFullscreen(containerRef);

  // External callbacks in refs: the engine is not recreated when
  // the parent re-renders with new function identities.
  const onSnapshotUpdateRef = useRef(onSnapshotUpdate);
  const onJoinFailureRef = useRef(onJoinFailure);

  // salida (GAME-F-17) y aviso breve del HUD.
  const armGuard = useMatchGuardStore((state) => state.arm);
  const disarmGuard = useMatchGuardStore((state) => state.disarm);
  const requestGuard = useMatchGuardStore((state) => state.request);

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

  // salida (GAME-F-17)
  const guardArmed =
    !demo &&
    !spectator &&
    !joinFailure &&
    !rendererError &&
    viewMode === 'server' &&
    endScreenState === 'playing';

  useEffect(() => {
    if (!guardArmed) {
      return undefined;
    }

    armGuard(() => engineRef.current?.abandon());

    return () => {
      disarmGuard();
    };
  }, [guardArmed, armGuard, disarmGuard]);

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
        onEndScreen: (state, winnerName) => {
          setEndScreenState(state);
          setEndWinnerName(winnerName);
          // Un resultado nuevo vuelve a mostrar la pantalla (si
          // el jugador había descartado la de muerte).
          setEndDismissed(false);
        },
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
        onHudFlash: triggerHudFlash,
        onCountdown: setCountdownStep,
      },
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engineRef.current = null;
      engine.destroy();
    };
    // Las refs del hook son estables (useRef): listarlas calma
    // a exhaustive-deps sin recrear el motor. `demo` cambia el
    // modo, `spectator` el rol y `runId` lo recrea entero
    // (reiniciar la demo).
  }, [
    containerRef,
    gameIdRef,
    mapIdRef,
    demo,
    runId,
    spectator,
    triggerHudFlash,
  ]);

  const localPlayerId = hudModel?.local?.id ?? null;

  // Enmarcado y foco de cámara: los espectadores siguen al jugador seleccionado o enmarcan el mapa completo
  // los jugadores y la demo empiezan con zoom out y hacen zoom sobre el jugador local.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }

    const activeFocusedPlayerId = spectator
      ? focusedPlayerId
      : isZoomedIn
        ? localPlayerId
        : null;

    engine.setFocusedPlayerId(activeFocusedPlayerId);
    engine.setFitWholeMap(spectator ? !focusedPlayerId : !isZoomedIn);
  }, [focusedPlayerId, isZoomedIn, localPlayerId, runId, spectator]);

  // Arranque explícito de la demo en RulesPage (GAME-F-29).
  const handleStartDemo = (): void => {
    demoStartedRef.current = true;
    setDemoStarted(true);
    engineRef.current?.startDemo();
  };

  // Reintento limpio dentro de la SPA (sin recargar la página completa).
  const retryEngine = (): void => {
    setJoinFailure(null);
    setRendererError(false);
    setIsReconnecting(false);
    setViewMode(demo ? 'demo' : 'connecting');
    setCountdownStep(null);
    setRunId((id) => id + 1);
  };

  // Reinicio de la demo: limpia los avisos y recrea el motor
  // (el nuevo empieza con todos los jugadores en pie).
  const restartDemo = (): void => {
    demoStartedRef.current = true;
    setDemoStarted(true);
    setEndScreenState('playing');
    setEndWinnerName(null);
    setEndDismissed(false);
    setJoinFailure(null);
    setRendererError(false);
    setIsReconnecting(false);
    setCountdownStep(null);
    setRunId((id) => id + 1);
  };

  const renderLoadingOverlay = () => (
    <div
      className={UI.game.loadingOverlay}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Loader2Icon className={UI.game.loadingSpinner} aria-hidden="true" />
      <span className={UI.game.loadingText}>
        {t('app.common.connecting') || 'Connecting...'}
      </span>
    </div>
  );

  const renderRendererErrorOverlay = () => (
    <div className={UI.game.failureOverlay} role="alert">
      <p className={UI.game.failureTitle}>
        {t('app.game.rendererErrorTitle') ||
          'Could not start the game renderer'}
      </p>
      <p className={UI.game.failureDescription}>
        {t('app.game.rendererErrorSubtitle') ||
          'Check that WebGL or hardware acceleration is enabled and try again.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button type="button" size="lg" onClick={retryEngine}>
          {t('app.common.retry') || 'Retry'}
        </Button>
        {!demo && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate('/lobby')}
          >
            {t('app.common.backToLobby') || 'Back to lobby'}
          </Button>
        )}
      </div>
    </div>
  );

  // Spectator mode: the canvas is the engine's only piece; the
  // neutral header and scoreboard are rendered by `SpectatorPage`.
  if (spectator) {
    return (
      <div
        ref={containerRef}
        className={`${UI.game.viewportFrame} ${
          isFullscreen ? UI.game.viewportFullscreen : UI.game.viewportMatch
        }`}
        style={{ imageRendering: 'pixelated' }}
        aria-label={t('app.game.viewportLabel') || 'Game viewport'}
      >
        {viewMode === 'connecting' &&
          !joinFailure &&
          !rendererError &&
          renderLoadingOverlay()}
        {rendererError && renderRendererErrorOverlay()}
        {joinFailure && !rendererError && (
          <div className={UI.game.failureOverlay} role="alert">
            <p className={UI.game.failureTitle}>
              {joinFailure === 'rejected'
                ? t('app.joinFailure.notFoundTitle') || 'Match not found'
                : t('app.common.connectionLostTitle') ||
                  'Could not connect to the server'}
            </p>
            <p className={UI.game.failureDescription}>
              {joinFailure === 'rejected'
                ? t('app.common.matchUnavailableSubtitle') ||
                  'This match does not exist or has already ended.'
                : t('app.common.connectionLostSubtitle') ||
                  'The server did not respond in time.'}
            </p>
          </div>
        )}
        {debugEnabled && debugFps !== null && (
          <div className={UI.game.debugBadge}>FPS {debugFps}</div>
        )}
        {hudModel && showFinalSecondsAlert(hudModel) && (
          <MatchAlertBanner kind="finalSeconds" />
        )}
        {hudModel && showSuddenDeathAlert(hudModel) && (
          <MatchAlertBanner kind="suddenDeath" />
        )}
        <CountdownOverlay step={countdownStep} />
        {isFullscreen && hudModel && (
          <FullscreenHud model={hudModel} showAllStats />
        )}
        {isReconnecting && !joinFailure && !rendererError && (
          <ReconnectingOverlay />
        )}
        {children}
      </div>
    );
  }

  return (
    <div
      className={
        isFullscreen
          ? UI.game.viewportFullscreenLayout
          : demo
            ? UI.game.viewportCompactLayout
            : UI.game.viewportLayout
      }
    >
      <div
        className={
          isFullscreen
            ? UI.game.viewportFullscreenColumn
            : UI.game.viewportColumn
        }
      >
        {hudModel && (
          <GameTopBar
            model={hudModel}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onToggleZoom={() => setIsZoomedIn((value) => !value)}
            zoomMode="game"
            isZoomedIn={isZoomedIn}
            onLeave={
              demo
                ? undefined
                : () => {
                    // (GAME-F-17) salida del juego
                    requestGuard({
                      abandon: () => engineRef.current?.abandon(),
                      proceed: () => {
                        navigate('/lobby');
                      },
                    });
                  }
            }
          />
        )}
        {/* El contenedor define el tamaño del canvas: +64 px en modos de 70vh, espacio flexible en escritorio y pantalla completa al maximizar. */}
        <div
          ref={containerRef}
          className={`${UI.game.viewportFrame} ${
            isFullscreen
              ? UI.game.viewportFullscreen
              : demo
                ? UI.game.viewportCompact
                : UI.game.viewportMatch
          }`}
          style={{ imageRendering: 'pixelated' }}
          aria-label={t('app.game.viewportLabel') || 'Game viewport'}
        >
          {viewMode === 'connecting' &&
            !joinFailure &&
            !rendererError &&
            renderLoadingOverlay()}
          {rendererError && renderRendererErrorOverlay()}
          {joinFailure && !rendererError && (
            <div className={UI.game.failureOverlay} role="alert">
              <p className={UI.game.failureTitle}>
                {joinFailure === 'rejected'
                  ? t('app.joinFailure.notFoundTitle')
                  : t('app.common.connectionLostTitle')}
              </p>
              <p className={UI.game.failureDescription}>
                {joinFailure === 'rejected'
                  ? t('app.common.matchUnavailableSubtitle')
                  : t('app.common.connectionLostSubtitle')}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {joinFailure === 'timeout' && (
                  <Button type="button" size="lg" onClick={retryEngine}>
                    {t('app.common.retry')}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => navigate('/lobby')}
                >
                  {t('app.common.backToLobby')}
                </Button>
              </div>
            </div>
          )}
          {demo && !demoStarted && !rendererError && (
            <DemoStartOverlay onStart={handleStartDemo} />
          )}
          {endScreenState !== 'playing' && !endDismissed && (
            <EndScreenOverlay
              state={endScreenState}
              winnerName={endWinnerName}
              onReturnToLobby={() => navigate('/lobby')}
              onKeepWatching={() => setEndDismissed(true)}
              onRestart={demo ? restartDemo : undefined}
            />
          )}
          {isReconnecting &&
            !joinFailure &&
            !rendererError &&
            (endScreenState === 'playing' || endDismissed) && (
              <ReconnectingOverlay />
            )}
          {debugEnabled && debugFps !== null && (
            <div className={UI.game.debugBadge}>FPS {debugFps}</div>
          )}
          {/* Avisos de reloj: "¡Últimos 20 segundos!" solo los
              primeros 5 s de la ventana (20→15 s restantes) y
              muerte súbita los primeros 5 s de overtime.
              Dentro del viewport para verse en modo ventana y
              fullscreen; z-10 < EndScreenOverlay (z-20). */}
          {hudModel && showFinalSecondsAlert(hudModel) && (
            <MatchAlertBanner kind="finalSeconds" />
          )}
          {hudModel && showSuddenDeathAlert(hudModel) && (
            <MatchAlertBanner kind="suddenDeath" />
          )}
          <CountdownOverlay step={countdownStep} />
          {/* HUD superpuesto solo en pantalla completa: el
              topbar y el sidebar quedan fuera del elemento
              fullscreen, así que este overlay es la única UI.
              z-10 < EndScreenOverlay (z-20); sin eventos. */}
          {isFullscreen && hudModel && (
            <FullscreenHud model={hudModel} flash={hudFlash} />
          )}
        </div>
      </div>

      <aside
        className={
          isFullscreen
            ? UI.game.viewportFullscreenSidebar
            : demo
              ? UI.game.viewportCompactSidebar
              : UI.game.viewportSidebar
        }
        aria-label={t('app.game.sidebarLabel') || 'Game sidebar'}
      >
        {hudModel && (
          <GameSidebar
            model={hudModel}
            demo={demo}
            threeColumn={!isFullscreen}
            responsive={!demo && !isFullscreen}
            flash={hudFlash}
          />
        )}
      </aside>
    </div>
  );
}
