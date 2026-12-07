import { PLAYER_LIMITS } from '@transcendence/shared';
import { useLanguage } from '@/locales/useLanguage';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';

import type { MatchmakingState } from '../types';

interface Props {
  matchmaking: MatchmakingState;
  countdown: number | null;
  onCancel: () => void;
  onStartNow?: () => void;
  embedded?: boolean;
}

function modeLabel(mode: string, t: (key: string) => string): string {
  switch (mode.toUpperCase()) {
    case 'PUBLIC':
      return t('app.lobby.modePublicShort') || 'PUBLIC';
    case 'PRIVATE':
      return t('app.lobby.modePrivateShort') || 'PRIVATE';
    default:
      return t('app.lobby.modePracticeShort') || 'PRACTICE';
  }
}

export function MatchmakingStatusBanner({
  matchmaking,
  countdown,
  onCancel,
  onStartNow,
  embedded = false,
}: Props) {
  const { t } = useLanguage();

  const title =
    matchmaking.status === 'COUNTDOWN'
      ? `${t('app.lobby.matchStartingIn') || 'Match starting in'} ${
          countdown ?? 0
        }s`
      : matchmaking.status === 'SEARCHING'
        ? t('app.lobby.searchingPlayers') || 'Searching for players...'
        : matchmaking.status === 'CREATED'
          ? t('app.lobby.creatingMatch') || 'Creating match...'
          : t('app.lobby.preparingSearch') || 'Preparing matchmaking...';

  const detail =
    matchmaking.status === 'COUNTDOWN'
      ? `${matchmaking.playersInCurrentMatch ?? 0} ${
          t('app.lobby.confirmedPlayers') || 'players confirmed'
        } · ${t('app.lobby.maxPlayers') || `max. ${PLAYER_LIMITS.maxPlayersPerMatch}`}`
      : matchmaking.status === 'SEARCHING'
        ? `${matchmaking.playerCount ?? 1} ${
            t('app.lobby.playersInGroup') || 'player(s) in your group'
          } · ${t('app.lobby.searchDoesNotExpire') || 'the search does not expire'}`
        : t('app.lobby.connectingEngine') || 'Connecting to the game engine...';

  const canCancel =
    matchmaking.status === 'SEARCHING' ||
    matchmaking.status === 'COUNTDOWN' ||
    matchmaking.status === 'REQUESTING';

  const canStartNow =
    Boolean(onStartNow) &&
    matchmaking.mode.toUpperCase() === 'PUBLIC' &&
    matchmaking.status === 'COUNTDOWN' &&
    (matchmaking.playersInCurrentMatch ?? 0) >=
      PLAYER_LIMITS.minPlayersPerMatch;

  if (embedded) {
    return (
      <div className={`${UI.lobbyNotifications.itemInfo} space-y-2`}>
        <div className="flex items-start gap-2.5">
          <span
            className="border-info/25 border-t-info mt-0.5 size-4 shrink-0 animate-spin rounded-full border-2"
            aria-hidden="true"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-info text-[0.62rem] font-extrabold tracking-wider uppercase">
                {t('app.lobby.searchingMatch') || 'SEARCHING FOR A MATCH'} ·{' '}
                {modeLabel(matchmaking.mode, t)}
              </span>

              {matchmaking.status === 'COUNTDOWN' && countdown !== null && (
                <span className={UI.lobbyNotifications.countdownPill}>
                  {countdown}s
                </span>
              )}
            </div>

            <strong className="text-foreground mt-0.5 block text-xs font-bold">
              {title}
            </strong>
            <span className="text-muted-foreground block text-[11px]">
              {detail}
            </span>
          </div>
        </div>

        {(canStartNow || canCancel) && (
          <div className={UI.row.actions}>
            {canStartNow && (
              <Button
                type="button"
                size="xs"
                className={`${UI.btn.chip} flex-1`}
                onClick={onStartNow}
              >
                {t('app.lobby.startNow') || 'Start now'}
              </Button>
            )}
            {canCancel && (
              <Button
                type="button"
                size="xs"
                variant="secondary"
                className={`${UI.btn.chip} flex-1`}
                onClick={onCancel}
              >
                {t('app.lobby.cancelSearch') || 'Cancel search'}
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <Card className="border-info/30 bg-info/5 my-4 flex flex-wrap items-center gap-4 p-4">
      <div className="border-info/25 border-t-info h-8 w-8 shrink-0 animate-spin rounded-full border-[3px]" />
      <div className="min-w-0 flex-1">
        <span className="text-info text-[0.65rem] font-extrabold tracking-widest uppercase">
          {t('app.lobby.searchingMatch') || 'SEARCHING FOR A MATCH'} ·{' '}
          {modeLabel(matchmaking.mode, t)}
        </span>
        <strong className="text-foreground mt-1 block text-[0.95rem]">
          {title}
        </strong>
        <span className="text-muted-foreground mt-0.5 block text-[0.7rem]">
          {detail}
        </span>
      </div>

      {(canStartNow || canCancel) && (
        <div className={UI.row.actions}>
          {canStartNow && (
            <Button
              type="button"
              className={UI.btn.action}
              onClick={onStartNow}
            >
              {t('app.lobby.startNow') || 'Start now'}
            </Button>
          )}
          {canCancel && (
            <Button
              type="button"
              variant="secondary"
              className={UI.btn.action}
              onClick={onCancel}
            >
              {t('app.lobby.cancelSearch') || 'Cancel search'}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
