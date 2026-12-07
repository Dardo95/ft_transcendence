import { PLAYER_LIMITS } from '@transcendence/shared';
import { useLanguage } from '@/locales/useLanguage';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';

import type { GameMode, MatchmakingPayload } from '../types';

interface Props {
  mode: GameMode;
  payload: MatchmakingPayload;
  playersCount: number;
  isHost: boolean;
  isSearching: boolean;
  disabled?: boolean;
  countdown: number | null;
  onStart: (payload: MatchmakingPayload) => void;
  onCancelSearch: () => void;
}

function actionLabel(
  mode: GameMode,
  isHost: boolean,
  isSearching: boolean,
  countdown: number | null,
  t: (key: string) => string
): string {
  if (isSearching) {
    const base = t('app.lobby.searchingText') || 'SEARCHING...';
    return countdown !== null ? `${base} (${countdown}s)` : base;
  }

  if (mode === 'practice') {
    return t('app.lobby.matchmakingPracticeText') || 'START PRACTICE MATCH';
  }

  if (mode === 'private') {
    return isHost
      ? t('app.lobby.matchmakingPrivateHostText') || 'START PRIVATE MATCH'
      : t('app.lobby.matchmakingPrivateGuestText') || 'WAITING FOR HOST...';
  }

  return t('app.lobby.matchmakingPublicText') || 'SEARCH PLAYERS FOR A MATCH';
}

export function MatchmakingButton({
  mode,
  payload,
  playersCount,
  isHost,
  isSearching,
  disabled = false,
  countdown,
  onStart,
  onCancelSearch,
}: Props) {
  const { t } = useLanguage();
  const canStartPrivate =
    isHost && playersCount >= PLAYER_LIMITS.minPlayersPerMatch;
  const isEnabled =
    !disabled &&
    (mode === 'practice' ? true : mode === 'private' ? canStartPrivate : true);

  let statusClass: string = UI.matchmaking.noticeMuted;
  let statusText: string;

  if (isSearching) {
    statusClass = UI.matchmaking.noticeHint;
    statusText =
      t('app.lobby.cancelSearchHint') ||
      'You can cancel the search at any time.';
  } else if (mode === 'private' && !canStartPrivate) {
    statusClass = UI.matchmaking.noticeWarning;
    statusText = isHost
      ? t('app.lobby.needPrivateText') ||
        `You need at least ${PLAYER_LIMITS.minPlayersPerMatch} players in the group to start.`
      : t('app.lobby.hostOnlyStartText') ||
        'Only the host can start the private match.';
  } else if (mode === 'private') {
    statusText =
      t('app.lobby.matchmakingPrivateReadyHint') ||
      'Private match with your group members and custom settings.';
  } else if (mode === 'practice') {
    statusText =
      t('app.lobby.matchmakingPracticeHint') ||
      'Solo match against a bot using your current settings.';
  } else {
    statusText =
      t('app.lobby.matchmakingPublicHint') ||
      'Fixed classic server rules with open matchmaking.';
  }

  return (
    <Card className={UI.matchmaking.card}>
      <Button
        type="button"
        variant="default"
        className={`${UI.matchmaking.button} ${
          isSearching
            ? UI.matchmaking.buttonSearching
            : UI.matchmaking.buttonReady
        }`}
        onClick={isSearching ? onCancelSearch : () => onStart(payload)}
        disabled={!isSearching && !isEnabled}
      >
        {isSearching && (
          <span className={UI.matchmaking.spinner} aria-hidden="true" />
        )}
        {actionLabel(mode, isHost, isSearching, countdown, t)}
        {!isSearching && (
          <span className="ms-2" aria-hidden="true">
            ↗
          </span>
        )}
      </Button>

      <p className={statusClass}>{statusText}</p>
    </Card>
  );
}
