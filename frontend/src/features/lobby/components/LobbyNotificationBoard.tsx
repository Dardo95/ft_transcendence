import { useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useLobbyStore } from '@/features/chat/store/useLobbyStore';
import { useFriendsStore } from '@/features/friends/store/useFriendsStore';
import { IncomingGroupRequest } from '@/features/friends/components/IncomingGroupRequest';
import { IncomingFriendRequest } from '@/features/friends/components/IncomingFriendRequest';
import { useLanguage } from '@/locales/useLanguage';

import { ActiveMatchBanner } from './ActiveMatchBanner';
import { ConnectingToMatchBanner } from './ConnectingToMatchBanner';
import { LobbyNotifications } from './LobbyNotifications';
import { MatchmakingStatusBanner } from './MatchmakingStatusBanner';
import type { MatchmakingState } from '../types';

interface LobbyNotificationBoardProps {
  error: string | null;
  gameError: string | null;
  notice: string | null;
  noticeData: string | null;
  onDismissError: () => void;
  onDismissGameError: () => void;
  onDismissNotice: () => void;
  onRetryGameError?: () => void;
  isConnectingToMatch: boolean;
  matchmaking: MatchmakingState | null;
  countdown: number | null;
  onCancelSearch: () => void;
  onStartNow?: () => void;
  activeGameId: string | null;
}

export function LobbyNotificationBoard({
  error,
  gameError,
  notice,
  noticeData,
  onDismissError,
  onDismissGameError,
  onDismissNotice,
  onRetryGameError,
  isConnectingToMatch,
  matchmaking,
  countdown,
  onCancelSearch,
  onStartNow,
  activeGameId,
}: LobbyNotificationBoardProps) {
  const { t } = useLanguage();
  const lobbyInvitations = useLobbyStore((state) => state.lobbyInvitations);
  const incomingFriendRequests = useFriendsStore(
    (state) => state.incomingFriendRequests
  );

  const boardRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const wasShowingMatchRef = useRef(false);

  const showMatchStatus = isConnectingToMatch || Boolean(matchmaking);
  const showActiveMatch = !isConnectingToMatch && Boolean(activeGameId);

  // Smoothly scroll the board into view ONLY when matchmaking/connecting starts.
  useEffect(() => {
    if (showMatchStatus && !wasShowingMatchRef.current) {
      if (typeof boardRef.current?.scrollIntoView === 'function') {
        boardRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
      if (typeof viewportRef.current?.scrollTo === 'function') {
        viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    wasShowingMatchRef.current = showMatchStatus;
  }, [showMatchStatus]);

  const totalCount =
    (showMatchStatus ? 1 : 0) +
    (showActiveMatch ? 1 : 0) +
    (error ? 1 : 0) +
    (gameError ? 1 : 0) +
    (notice ? 1 : 0) +
    lobbyInvitations.length +
    incomingFriendRequests.length;

  const hasItems = totalCount > 0;

  return (
    <Card
      ref={boardRef}
      className={`${UI.lobbyNotifications.boardCard} ${
        hasItems ? UI.lobbyNotifications.boardActive : ''
      }`}
    >
      <div className={UI.lobbyNotifications.boardHeader}>
        <h4 className={UI.lobbyNotifications.boardTitle}>
          <Bell className={`${UI.icon.sm} text-info`} aria-hidden="true" />
          <span>
            {t('app.lobby.notificationBoardTitle') || 'Notifications'}
          </span>
        </h4>

        <span
          className={
            hasItems
              ? UI.lobbyNotifications.boardCountActive
              : UI.lobbyNotifications.boardCountIdle
          }
        >
          {totalCount}
        </span>
      </div>

      <div
        ref={viewportRef}
        className={UI.lobbyNotifications.boardViewport}
        aria-live="polite"
      >
        {hasItems ? (
          <div className={UI.lobbyNotifications.boardStack}>
            {/* P0 — Active match / matchmaking states */}
            {isConnectingToMatch ? (
              <ConnectingToMatchBanner embedded />
            ) : (
              matchmaking && (
                <MatchmakingStatusBanner
                  embedded
                  matchmaking={matchmaking}
                  countdown={countdown}
                  onCancel={onCancelSearch}
                  onStartNow={onStartNow}
                />
              )
            )}

            {showActiveMatch && activeGameId && (
              <ActiveMatchBanner embedded gameId={activeGameId} />
            )}

            {/* P1 & P2 — Errors & transient info notices (auto-dismiss) */}
            <LobbyNotifications
              embedded
              error={error}
              gameError={gameError}
              notice={notice}
              noticeData={noticeData}
              onDismissError={onDismissError}
              onDismissGameError={onDismissGameError}
              onDismissNotice={onDismissNotice}
              onRetryGameError={onRetryGameError}
            />

            {/* P3 — Pending group invitations */}
            <IncomingGroupRequest variant="lobby" />

            {/* P4 — Pending friend requests */}
            <IncomingFriendRequest variant="lobby" />
          </div>
        ) : (
          <div className={UI.lobbyNotifications.boardEmpty}>
            <Bell
              className="text-muted-foreground/35 size-5"
              aria-hidden="true"
            />
            <p className="text-muted-foreground text-xs">
              {t('app.lobby.noNotifications') || 'No pending notifications.'}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
