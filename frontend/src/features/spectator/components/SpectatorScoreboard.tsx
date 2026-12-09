import { useLanguage } from '../../../locales/useLanguage';
import { usePlayerAvatars } from '../../game/hud/usePlayerAvatars';

import { Loader2Icon, UsersIcon } from 'lucide-react';
import { UI } from '../../../components/layout/layoutStyles';
import { PlayerPanel } from '../../game/hud/FullscreenHud';
import { assignRosterColors } from '../../game/hud/rosterColors';

import type { BombSnapshot, GamePlayerSnapshot } from '@transcendence/shared';

interface SpectatorScoreboardProps {
  players: readonly GamePlayerSnapshot[];
  bombs: readonly BombSnapshot[];
  hasSnapshot: boolean;
  hasError?: boolean;
  focusedPlayerId: string | null;
  onFocusPlayer: (playerId: string | null) => void;
}

/**
 * Neutral live players scoreboard reusing `PlayerPanel` in a 2-column grid
 * with camera focus controls.
 */
export function SpectatorScoreboard({
  players,
  bombs,
  hasSnapshot,
  hasError = false,
  focusedPlayerId,
  onFocusPlayer,
}: SpectatorScoreboardProps) {
  const { t } = useLanguage();
  const aliveCount = players.filter((player) => player.alive).length;
  const rosterWithColor = assignRosterColors(players);
  const avatars = usePlayerAvatars(
    players.map((player) => ({
      id: player.id,
      name: player.displayName ?? player.id,
      isBot: player.isBot,
    }))
  );
  const activeBombsByOwner = new Map<string, number>();

  for (const bomb of bombs) {
    activeBombsByOwner.set(
      bomb.ownerId,
      (activeBombsByOwner.get(bomb.ownerId) ?? 0) + 1
    );
  }

  return (
    <aside
      className={UI.spectator.scoreboardPanel}
      aria-label={
        t('app.spectator.playersScoreboard') || 'Live players scoreboard'
      }
    >
      <div className={UI.game.sidebarHeader}>
        <h2 className={UI.game.sidebarHeading}>
          <UsersIcon
            className={`${UI.icon.sm} text-secondary`}
            aria-hidden="true"
          />
          {t('app.spectator.playersScoreboard') || 'Live players scoreboard'}
        </h2>
        {hasSnapshot && (
          <span className={UI.spectator.scoreboardCount}>
            {aliveCount}/{players.length}
          </span>
        )}
      </div>

      {!hasSnapshot ? (
        hasError ? (
          <p className={`${UI.text.muted} mt-2`}>
            {t('app.spectator.matchUnavailable') || 'Match unavailable'}
          </p>
        ) : (
          <div
            className={UI.spectator.scoreboardLoading}
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <Loader2Icon
              className={UI.spectator.scoreboardSpinner}
              aria-hidden="true"
            />
            <span>
              {t('app.common.connectingToMatch') || 'Connecting to match...'}
            </span>
          </div>
        )
      ) : (
        <>
          <ul className={UI.spectator.scoreboardGrid}>
            {rosterWithColor.map((player) => {
              const activeBombs = activeBombsByOwner.get(player.id) ?? 0;
              const availableBombs = Math.max(
                0,
                player.bombCapacity - activeBombs
              );

              return (
                <li key={player.id} className="min-w-0">
                  <PlayerPanel
                    name={player.displayName ?? player.id}
                    alive={player.alive}
                    color={player.color}
                    isLocal={false}
                    avatarUrl={avatars[player.id]}
                    fullWidth
                    stats={[
                      {
                        label: t('app.common.bombs') || 'Bombs',
                        value: String(availableBombs),
                      },
                      {
                        label: t('app.common.blast') || 'Blast',
                        value: String(player.blastRadius),
                      },
                      {
                        label: t('app.common.speed') || 'Speed',
                        value: String(Math.round(player.speed)),
                      },
                    ]}
                    onClick={() => onFocusPlayer(player.id)}
                    focused={focusedPlayerId === player.id}
                    ariaLabel={`${t('app.spectator.focusPlayer') || 'Focus player'}: ${player.displayName ?? player.id}`}
                  />
                </li>
              );
            })}
          </ul>

          <div className={UI.spectator.scoreboardFooter}>
            <p className={UI.text.hint}>
              {t('app.spectator.focusHint') ||
                'Select a player to follow their view.'}
            </p>
          </div>
        </>
      )}
    </aside>
  );
}
