import { useNavigate } from 'react-router-dom';
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useLanguage } from '../../../locales/useLanguage';
import { useEndScreenState } from '../hooks/useEndScreenState';
import { useFullscreen } from '../hooks/useFullscreen';
import { useGameEngine } from '../hooks/useGameEngine';
import { useGameParams } from '../hooks/useGameParams';
import { useHudFlash } from '../hooks/useHudFlash';

import { type GameSnapshot } from '@transcendence/shared';
import type { GameJoinFailure } from '../net/gameConnection';
import { useMatchGuardStore } from '../store/useMatchGuardStore';
import { DemoStartOverlay } from '../overlays/DemoStartOverlay';
import { EndScreenOverlay } from '../overlays/EndScreenOverlay';
import { GameErrorOverlay } from '../overlays/GameErrorOverlay';
import { GameSidebar } from '../sidebar/GameSidebar';
import { showFinalSecondsAlert, showSuddenDeathAlert } from '../hud/hudModel';
import { GameTopBar } from '../hud/GameTopBar';
import { FullscreenHud } from '../hud/FullscreenHud';
import { CountdownOverlay } from '../overlays/CountdownOverlay';
import { LastSecondsOverlay } from '../overlays/LastSecondsOverlay';
import { LoadingOverlay } from '../overlays/LoadingOverlay';
import { ReconnectingOverlay } from '../overlays/ReconnectingOverlay';
import { UI } from '../../../components/layout/layoutStyles';

/**
 * Shell React de la partida: delega en `useGameEngine` la
 * creación/destrucción del motor y la réplica de sus callbacks
 * al estado, y renderiza la UI alrededor del canvas (topbar,
 * overlays y sidebar). Toda la lógica imperativa (Pixi,
 * conexión, teclado, tick) vive en el motor.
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

  // Jugador y demo enmarcan el mapa completo por defecto y pueden
  // hacer zoom sobre el jugador local con el toggle "Zoom in".
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  // Pantalla de fin (muerte/victoria/derrota) y su descarte
  // manual ("seguir viendo") hasta que cambie el resultado.
  const endScreen = useEndScreenState();
  // Aviso breve del HUD (power-up recogido / bomba rechazada).
  const [hudFlash, triggerHudFlash] = useHudFlash();
  const navigate = useNavigate();

  const { gameIdRef, mapIdRef, debugEnabled } = useGameParams();
  // Opción fullscreen sobre el canvas: solo el viewport del
  // juego entra en pantalla completa y el FullscreenHud es la
  // única UI visible (el topbar y el sidebar quedan fuera).
  const { isFullscreen, toggleFullscreen } = useFullscreen(containerRef);
  // Ciclo de vida del motor: crea/destruye el `GameEngine`,
  // replica sus callbacks a estado y expone las acciones de
  // reintento y reinicio.
  const {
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
  } = useGameEngine({
    containerRef,
    gameIdRef,
    mapIdRef,
    demo,
    spectator,
    onEndScreen: endScreen.show,
    onHudFlash: triggerHudFlash,
    onSnapshotUpdate,
    onJoinFailure,
  });

  // Guardia de salida (GAME-F-17).
  const armGuard = useMatchGuardStore((state) => state.arm);
  const disarmGuard = useMatchGuardStore((state) => state.disarm);
  const requestGuard = useMatchGuardStore((state) => state.request);

  const guardArmed =
    !demo &&
    !spectator &&
    !joinFailure &&
    !rendererError &&
    viewMode === 'server' &&
    endScreen.state === 'playing';

  useEffect(() => {
    if (!guardArmed) {
      return undefined;
    }

    armGuard(() => engineRef.current?.abandon());

    return () => {
      disarmGuard();
    };
  }, [guardArmed, armGuard, disarmGuard]);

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

  // Reinicio de la demo: limpia los avisos y recrea el motor
  // (el nuevo empieza con todos los jugadores en pie).
  const restartDemo = (): void => {
    endScreen.reset();
    restart();
  };

  const goToLobby = (): void => {
    navigate('/lobby');
  };

  const renderRendererErrorOverlay = () => (
    <GameErrorOverlay
      title={
        t('app.game.rendererErrorTitle') || 'Could not start the game renderer'
      }
      description={
        t('app.game.rendererErrorSubtitle') ||
        'Check that WebGL or hardware acceleration is enabled and try again.'
      }
      onRetry={retry}
      onReturnToLobby={demo ? undefined : goToLobby}
    />
  );

  const renderJoinFailureOverlay = (showActions: boolean) => {
    if (!joinFailure) return null;

    const isRejected = joinFailure === 'rejected';

    return (
      <GameErrorOverlay
        title={
          isRejected
            ? t('app.joinFailure.notFoundTitle') || 'Match not found'
            : t('app.common.connectionLostTitle') ||
              'Could not connect to the server'
        }
        description={
          isRejected
            ? t('app.common.matchUnavailableSubtitle') ||
              'This match does not exist or has already ended.'
            : t('app.common.connectionLostSubtitle') ||
              'The server did not respond in time.'
        }
        onRetry={showActions && !isRejected ? retry : undefined}
        onReturnToLobby={showActions ? goToLobby : undefined}
      />
    );
  };

  // Spectator mode: the canvas is the engine's only piece; the
  // neutral header and scoreboard are rendered by `SpectatorPage`.
  if (spectator) {
    return (
      <div
        ref={containerRef}
        className={`${UI.game.viewportFrame} ${
          isFullscreen ? UI.game.viewportFullscreen : UI.game.viewportSpectator
        }`}
        style={{ imageRendering: 'pixelated' }}
        aria-label={t('app.game.viewportLabel') || 'Game viewport'}
      >
        {viewMode === 'connecting' && !joinFailure && !rendererError && (
          <LoadingOverlay />
        )}
        {rendererError && renderRendererErrorOverlay()}
        {joinFailure && !rendererError && renderJoinFailureOverlay(false)}
        {debugEnabled && debugFps !== null && (
          <div className={UI.game.debugBadge}>FPS {debugFps}</div>
        )}
        {hudModel && showFinalSecondsAlert(hudModel) && (
          <LastSecondsOverlay kind="finalSeconds" />
        )}
        {hudModel && showSuddenDeathAlert(hudModel) && (
          <LastSecondsOverlay kind="suddenDeath" />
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
            showMap={!demo}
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
          {viewMode === 'connecting' && !joinFailure && !rendererError && (
            <LoadingOverlay />
          )}
          {rendererError && renderRendererErrorOverlay()}
          {joinFailure && !rendererError && renderJoinFailureOverlay(true)}
          {demo && !demoStarted && !rendererError && (
            <DemoStartOverlay onStart={startDemo} />
          )}
          {endScreen.state !== 'playing' && !endScreen.dismissed && (
            <EndScreenOverlay
              state={endScreen.state}
              winnerName={endScreen.winnerName}
              onReturnToLobby={() => navigate('/lobby')}
              onKeepWatching={endScreen.dismiss}
              onRestart={demo ? restartDemo : undefined}
            />
          )}
          {isReconnecting &&
            !joinFailure &&
            !rendererError &&
            (endScreen.state === 'playing' || endScreen.dismissed) && (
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
            <LastSecondsOverlay kind="finalSeconds" />
          )}
          {hudModel && showSuddenDeathAlert(hudModel) && (
            <LastSecondsOverlay kind="suddenDeath" />
          )}
          <CountdownOverlay step={countdownStep} />
          {/* HUD superpuesto solo en pantalla completa: el
              topbar y el sidebar quedan fuera del elemento
              fullscreen, así que este overlay es la única UI.
              z-10 < EndScreenOverlay (z-20); sin eventos. */}
          {isFullscreen && hudModel && (
            <FullscreenHud model={hudModel} flash={hudFlash} demo={demo} />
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
