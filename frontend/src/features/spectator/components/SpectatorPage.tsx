import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { GamePlayerSnapshot, GameSnapshot } from '@transcendence/shared';

import { UI } from '../../../components/layout/layoutStyles';
import { useLanguage } from '../../../locales/useLanguage';
import { GameViewport } from '@/features/game';
import { EndScreenOverlay } from '../../game/overlays/EndScreenOverlay';
import { deriveEndScreen } from '../../game/hud/endScreen';
import { useFullscreen } from '../../game/hooks/useFullscreen';
import { GameTopBar } from '../../game/hud/GameTopBar';
import { buildHudModel } from '../../game/hud/hudModel';
import type { GameJoinFailure } from '../../game/net/gameConnection';
import { SpectatorErrorCard } from './SpectatorErrorCard';
import { SpectatorHeaderCard } from './SpectatorHeaderCard';
import { SpectatorScoreboard } from './SpectatorScoreboard';

interface SpectatorPageProps {
  /** Match id from the route (`/game/:id`). */
  gameId: string;
}

const DEFAULT_MAP_ID = 'map1';

/**
 * Neutral view for watching a live match.
 *
 * Composes the shared game primitives (`GameTopBar`, `GameViewport`,
 * `FullscreenHud`, `EndScreenOverlay`, and `PlayerPanel`) alongside
 * spectator-only header, scoreboard, and join-error cards.
 */
export function SpectatorPage({ gameId }: SpectatorPageProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const viewportRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(viewportRef);

  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [joinFailure, setJoinFailure] = useState<GameJoinFailure | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [focusedPlayerId, setFocusedPlayerId] = useState<string | null>(null);

  const goToLobby = () => navigate('/lobby');
  const retry = () => {
    setJoinFailure(null);
    setSnapshot(null);
    setFocusedPlayerId(null);
    setRetryKey((current) => current + 1);
  };

  const players: GamePlayerSnapshot[] = snapshot?.players ?? [];
  const mapId = (searchParams.get('map') ?? DEFAULT_MAP_ID).toUpperCase();
  const hudModel = snapshot
    ? buildHudModel(
        snapshot.players,
        snapshot.bombs,
        null,
        snapshot.elapsedMs,
        {
          ...(snapshot.matchDurationMs !== undefined
            ? { durationMs: snapshot.matchDurationMs }
            : {}),
          mapWidth: snapshot.board.width,
          mapHeight: snapshot.board.height,
          mapId,
          gameId,
          isOvertime: snapshot.status === 'OVERTIME',
        }
      )
    : null;

  const endScreen = snapshot ? deriveEndScreen(snapshot, null) : null;

  return (
    <div className={UI.spectator.pageLayout} data-game-id={gameId}>
      <SpectatorHeaderCard />

      <div className={UI.spectator.bodyLayout}>
        <div className={UI.spectator.arenaColumn}>
          {hudModel && (
            <GameTopBar
              model={hudModel}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onToggleZoom={() => setFocusedPlayerId(null)}
              zoomMode="spectator"
              isZoomedIn={focusedPlayerId !== null}
              showMap={false}
              onLeave={goToLobby}
            />
          )}

          {joinFailure ? (
            <SpectatorErrorCard
              reason={joinFailure}
              onBack={goToLobby}
              onRetry={retry}
            />
          ) : (
            <GameViewport
              key={retryKey}
              spectator
              viewportRef={viewportRef}
              onSnapshotUpdate={setSnapshot}
              onJoinFailure={setJoinFailure}
              focusedPlayerId={focusedPlayerId}
            >
              {endScreen && endScreen.state !== 'playing' && (
                <EndScreenOverlay
                  state={endScreen.state}
                  winnerName={endScreen.winnerName}
                  subtitle={t('app.spectator.resultTitle') || 'Match result'}
                  onReturnToLobby={goToLobby}
                />
              )}
            </GameViewport>
          )}
        </div>

        <SpectatorScoreboard
          players={players}
          bombs={snapshot?.bombs ?? []}
          hasSnapshot={snapshot !== null}
          hasError={joinFailure !== null}
          focusedPlayerId={focusedPlayerId}
          onFocusPlayer={setFocusedPlayerId}
        />
      </div>
    </div>
  );
}
