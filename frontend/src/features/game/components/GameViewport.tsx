/**
 * Main React shell for the match canvas, HUD, overlays, and sidebar.
 */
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
import { runAfterFullscreenExit, useFullscreen } from '../hooks/useFullscreen';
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

interface GameViewportProps {
  demo?: boolean;
  /**
   * Spectator mode: no keyboard, no personal end screen and no
   * player topbar/sidebar (rendered by `SpectatorPage`).
   */
  spectator?: boolean;
  /** Latest server snapshot for external HUDs (spectator). */
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
  /**
   * The join failed; the outer view decides how to recover and renders its
   * own UI, so the internal join-failure overlay is skipped.
   */
  onJoinFailure?: (reason: GameJoinFailure) => void;
  /** Spectator: player followed by the camera (`null` = zoomed out to whole map). */
  focusedPlayerId?: string | null;
  /** Spectator: ref attached to the canvas container so external topbar controls can toggle viewport fullscreen. */
  viewportRef?: RefObject<HTMLDivElement | null>;
  /** Spectator: overlays rendered inside the canvas container (e.g. EndScreenOverlay). */
  children?: ReactNode;
}

/**
 * Renders the game canvas and surrounding UI (topbar, overlays, sidebar).
 * Delegates imperative engine lifecycle to `useGameEngine`.
 */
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

  // Player and demo modes frame the full map by default and can zoom in on the local player.
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const endScreen = useEndScreenState();
  const [hudFlash, triggerHudFlash] = useHudFlash();
  const navigate = useNavigate();

  const { gameIdRef, mapIdRef, debugEnabled } = useGameParams();
  // Fullscreen targets only the canvas container, so FullscreenHud is the only visible UI.
  const { isFullscreen, toggleFullscreen } = useFullscreen(containerRef);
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

  // Match exit guard (GAME-F-17).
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
  }, [guardArmed, armGuard, disarmGuard, engineRef]);

  const localPlayerId = hudModel?.local?.id ?? null;

  // Camera focus and framing: spectators follow the selected player or fit the whole map;
  // players and demo start zoomed out and zoom in on the local player.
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
  }, [engineRef, focusedPlayerId, isZoomedIn, localPlayerId, runId, spectator]);

  // Demo restart: clears end-screen state and recreates the engine with all players alive.
  const restartDemo = (): void => {
    endScreen.reset();
    restart();
  };

  // Browsers log an error when the fullscreen element leaves the document, so
  // the viewport must exit fullscreen before the route unmounts it.
  const goToLobby = (): void => {
    runAfterFullscreenExit(() => navigate('/lobby'));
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
        {joinFailure &&
          !rendererError &&
          !onJoinFailure &&
          renderJoinFailureOverlay(false)}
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
        {/* Top HUD bar */}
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
                    requestGuard({
                      abandon: () => engineRef.current?.abandon(),
                      proceed: goToLobby,
                    });
                  }
            }
          />
        )}
        {/* Canvas & overlays */}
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
              onReturnToLobby={goToLobby}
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
          {/* Rendered inside the viewport so alerts appear in both windowed and fullscreen modes (z-10 < EndScreenOverlay z-20). */}
          {hudModel && showFinalSecondsAlert(hudModel) && (
            <LastSecondsOverlay kind="finalSeconds" />
          )}
          {hudModel && showSuddenDeathAlert(hudModel) && (
            <LastSecondsOverlay kind="suddenDeath" />
          )}
          <CountdownOverlay step={countdownStep} />
          {/* Overlay HUD for fullscreen only, since topbar and sidebar sit outside the fullscreen element. */}
          {isFullscreen && hudModel && (
            <FullscreenHud model={hudModel} flash={hudFlash} demo={demo} />
          )}
        </div>
      </div>

      {/* Game sidebar */}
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
