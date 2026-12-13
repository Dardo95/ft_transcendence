/** Collapsible notification board prioritizing live match status, alerts, and incoming requests. */
import { useEffect, useId, useRef, useState } from 'react';
import { Bell, ChevronDown } from 'lucide-react';

import { useLobbyStore } from '@/features/lobby/store/useLobbyStore';
import { useFriendsStore } from '@/features/friends/store/useFriendsStore';
import { useCollapsibleState } from '@/hooks/useCollapsibleState';
import { useLanguage } from '@/locales/useLanguage';

import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { IncomingGroupRequest } from '@/features/friends/components/IncomingGroupRequest';
import { IncomingFriendRequest } from '@/features/friends/components/IncomingFriendRequest';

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
  const panelId = useId();
  const lobbyInvitations = useLobbyStore((state) => state.lobbyInvitations);
  const incomingFriendRequests = useFriendsStore(
    (state) => state.incomingFriendRequests
  );
  const [userOpen, setUserOpen] = useCollapsibleState(
    'lobby_panel_notifications',
    true
  );
  const [seenRequestIds, setSeenRequestIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  const boardRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const wasShowingMatchRef = useRef(false);

  const showMatchStatus = isConnectingToMatch || Boolean(matchmaking);
  const showActiveMatch = !isConnectingToMatch && Boolean(activeGameId);

  const requestIds = [
    ...lobbyInvitations.map((inv) => `g:${inv.id}`),
    ...incomingFriendRequests.map((req) => `f:${req.id}`),
  ];
  const hasLiveAlert =
    showMatchStatus || showActiveMatch || Boolean(error || gameError || notice);
  const hasUnseenRequest = requestIds.some((id) => !seenRequestIds.has(id));
  const isExpanded = userOpen || hasLiveAlert || hasUnseenRequest;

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
    requestIds.length;

  const hasItems = totalCount > 0;
  const toggleLabel = isExpanded
    ? t('app.lobby.collapseSection') || 'Collapse section'
    : t('app.lobby.expandSection') || 'Expand section';

  const handleToggle = () => {
    if (hasLiveAlert) return;
    if (isExpanded) {
      setUserOpen(false);
      setSeenRequestIds(new Set(requestIds));
    } else {
      setUserOpen(true);
    }
  };

  return (
    <Card
      ref={boardRef}
      className={`${
        isExpanded
          ? UI.lobbyNotifications.boardCard
          : UI.lobbyNotifications.boardCardCollapsed
      } ${hasItems ? UI.lobbyNotifications.boardActive : ''}`}
    >
      <div
        className={
          isExpanded
            ? UI.lobbyNotifications.boardHeader
            : UI.lobbyNotifications.boardHeaderCollapsed
        }
      >
        {hasLiveAlert ? (
          <h4 className={UI.lobbyNotifications.boardTitle}>
            <Bell
              className={`${UI.icon.sm} text-secondary`}
              aria-hidden="true"
            />
            <span>
              {t('app.lobby.notificationBoardTitle') || 'Notifications'}
            </span>
          </h4>
        ) : (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={panelId}
            onClick={handleToggle}
            className={`${UI.lobbyNotifications.boardTitle} focus-visible:ring-foreground/50 cursor-pointer rounded-md focus-visible:ring-2 focus-visible:outline-none`}
          >
            <Bell
              className={`${UI.icon.sm} text-secondary`}
              aria-hidden="true"
            />
            <span>
              {t('app.lobby.notificationBoardTitle') || 'Notifications'}
            </span>
          </button>
        )}

        <div className="flex items-center gap-2">
          <span className={UI.badge.pillSecondary}>
            <Bell className={UI.icon.xs} aria-hidden="true" />
            {totalCount}
          </span>

          {!hasLiveAlert && (
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={panelId}
              aria-label={toggleLabel}
              title={toggleLabel}
              onClick={handleToggle}
              className={UI.lobbySettings.collapseToggle}
            >
              <ChevronDown
                className={`${UI.icon.sm} transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div
          id={panelId}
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
      )}
    </Card>
  );
}
