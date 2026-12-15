/** Lobby party card displaying player slots, character color picker, and quick friend invites. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Send, UserPlus, Users, X } from 'lucide-react';
import {
  PLAYER_COLORS,
  PLAYER_LIMITS,
  type PlayerColor,
  type UserPublic,
} from '@transcendence/shared';

import defaultAvatar from '@/assets/default.jpg';
import charBlueUrl from '@/assets/sprites/char_blue_spritesheet.png';
import charGreenUrl from '@/assets/sprites/char_green_spritesheet.png';
import charRedUrl from '@/assets/sprites/char_red_spritesheet.png';
import charYellowUrl from '@/assets/sprites/char_yellow_spritesheet.png';
import { ApiError, apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UI } from '@/components/layout/layoutStyles';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLobbyStore } from '@/features/lobby/store/useLobbyStore';
import { useFriendsStore } from '@/features/friends/store/useFriendsStore';
import {
  assignRosterColors,
  getSavedCharacterColor,
  PLAYER_COLOR_CLASSES,
  PLAYER_COLOR_GLOW_CLASSES,
  PLAYER_COLOR_SWATCH_CLASSES,
  PLAYER_COLOR_UNDERLINE_CLASSES,
} from '@/features/game/hud/rosterColors';
import { useLanguage } from '@/locales/useLanguage';

interface AvatarRequest {
  userId: number;
  username: string;
}

interface LobbyGroupCardProps {
  disabled?: boolean;
}

const CHARACTER_SPRITES: Record<PlayerColor, string> = {
  blue: charBlueUrl,
  green: charGreenUrl,
  red: charRedUrl,
  yellow: charYellowUrl,
};

export function LobbyGroupCard({ disabled = false }: LobbyGroupCardProps) {
  const { t } = useLanguage();
  const user = useAuthStore((state) => state.user);
  const lobby = useLobbyStore((state) => state.lobby);
  const leaveLobby = useLobbyStore((state) => state.leaveLobby);
  const setMemberColor = useLobbyStore((state) => state.setMemberColor);
  const inviteFriendToLobby = useLobbyStore(
    (state) => state.inviteFriendToLobby
  );
  const friends = useFriendsStore((state) => state.friends);

  const [savedColor, setSavedColor] = useState<PlayerColor>(
    getSavedCharacterColor
  );
  const [memberAvatars, setMemberAvatars] = useState<
    Record<number, string | null>
  >({});
  const avatarCache = useRef(new Map<number, Promise<string | null>>());

  const avatarRequests: AvatarRequest[] = (lobby?.members ?? [])
    .filter((member) => member.userId !== user?.id)
    .map((member) => ({ userId: member.userId, username: member.username }));
  const avatarRequestKey = JSON.stringify(avatarRequests);

  useEffect(() => {
    let cancelled = false;
    const requests = JSON.parse(avatarRequestKey) as AvatarRequest[];

    if (requests.length === 0) return;

    void Promise.all(
      requests.map(async ({ userId, username }) => {
        let request = avatarCache.current.get(userId);

        if (!request) {
          request = apiFetch<UserPublic>(
            `/users/${encodeURIComponent(username)}`,
            { method: 'GET' }
          )
            .then((profile) => profile.avatarUrl)
            .catch((error: unknown) => {
              if (!(error instanceof ApiError && error.status === 404)) {
                console.warn(
                  `[LobbyGroupCard] Could not load avatar for ${username}.`,
                  error
                );
              }
              return null;
            });
          avatarCache.current.set(userId, request);
        }

        return { userId, avatarUrl: await request };
      })
    ).then((avatars) => {
      if (cancelled) return;

      setMemberAvatars((current) => {
        const next = { ...current };
        let changed = false;

        for (const { userId, avatarUrl } of avatars) {
          if (current[userId] !== avatarUrl) {
            next[userId] = avatarUrl;
            changed = true;
          }
        }

        return changed ? next : current;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [avatarRequestKey]);

  const userId = user?.id ?? null;
  const isHost = lobby?.hostUserId === userId;
  const canQuickInvite = Boolean(isHost && !disabled);
  const activeColor =
    lobby?.members.find((m) => m.userId === userId)?.color ?? savedColor;

  const invitableFriends = useMemo(() => {
    const memberIds = new Set((lobby?.members ?? []).map((m) => m.userId));
    return friends
      .filter(
        (friend) =>
          friend.status?.toLowerCase() === 'online' && !memberIds.has(friend.id)
      )
      .sort((a, b) =>
        a.username.localeCompare(b.username, undefined, { sensitivity: 'base' })
      );
  }, [friends, lobby?.members]);

  const handleSelectColor = (color: PlayerColor) => {
    localStorage.setItem('character_color', color);
    setSavedColor(color);
    if (lobby) setMemberColor(color);
  };

  const members = lobby ? assignRosterColors(lobby.members) : [];
  const used = new Set(members.map((m) => m.color));
  const slots = [
    ...members.map((member) => ({ color: member.color, member })),
    ...PLAYER_COLORS.filter((color) => !used.has(color)).map((color) => ({
      color,
      member: null,
    })),
  ];

  return (
    <Card className={UI.lobbyStatus.card}>
      {lobby ? (
        <div className={UI.lobbyStatus.stack}>
          {/* Header & host badge */}
          <div className={UI.lobbyStatus.header}>
            <div className={UI.lobbyStatus.titleGroup}>
              <Users
                className={`${UI.icon.sm} text-primary`}
                aria-hidden="true"
              />
              <span>{t('app.lobby.yourLobby') || 'Your group'}</span>
              <span className={UI.lobbyStatus.count}>
                ({lobby.members.length}/{PLAYER_LIMITS.maxPlayersPerMatch})
              </span>
            </div>

            {isHost && (
              <span className={UI.badge.pill}>
                {t('app.lobby.host') || 'Host'}
              </span>
            )}
          </div>

          {/* Player slots & quick invite */}
          <ul className={UI.lobbyStatus.slotsGrid}>
            {slots.map(({ color, member }, index) => {
              const spriteUrl = CHARACTER_SPRITES[color];

              if (!member) {
                const emptySlotBody = (
                  <>
                    <div
                      className={UI.lobbyStatus.avatarEmpty}
                      aria-hidden="true"
                    >
                      <UserPlus className={UI.icon.sm} />
                    </div>

                    <div className={UI.lobbyStatus.memberInfo}>
                      <span className={UI.lobbyStatus.emptyLabel}>
                        {t('app.lobby.openSlot') || 'Open slot'}
                      </span>
                      {canQuickInvite && (
                        <span className={UI.lobbyStatus.emptyHint}>
                          {t('app.lobby.clickToInvite') || 'Click to invite'}
                        </span>
                      )}
                    </div>

                    <div
                      className={UI.lobbyStatus.charStage}
                      aria-hidden="true"
                    >
                      <img
                        src={spriteUrl}
                        alt=""
                        width={64}
                        height={64}
                        className={UI.lobbyStatus.charSpriteEmpty}
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </div>
                  </>
                );

                if (!canQuickInvite) {
                  return (
                    <li
                      key={`empty-${color}`}
                      className={UI.lobbyStatus.slotEmpty}
                    >
                      {emptySlotBody}
                    </li>
                  );
                }

                return (
                  <li key={`empty-${color}`} className="min-w-0">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          disabled={disabled}
                          className={UI.lobbyStatus.slotEmptyInteractive}
                        >
                          {emptySlotBody}
                        </button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent
                        align="start"
                        className={UI.lobbyStatus.quickInviteMenu}
                      >
                        <p className={UI.lobbyStatus.quickInviteHeader}>
                          {t('app.lobby.quickInviteTitle') ||
                            'Invite online friend'}
                        </p>

                        {invitableFriends.length > 0 ? (
                          invitableFriends.map((friend) => (
                            <DropdownMenuItem
                              key={friend.id}
                              onSelect={() =>
                                inviteFriendToLobby(friend.username)
                              }
                              className={UI.lobbyStatus.quickInviteItem}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`${UI.feedback.dot} bg-success shrink-0`}
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {friend.username}
                                </span>
                              </span>
                              <Send
                                className={`${UI.icon.xs} text-secondary shrink-0`}
                                aria-hidden="true"
                              />
                            </DropdownMenuItem>
                          ))
                        ) : (
                          <p className={UI.lobbyStatus.quickInviteEmpty}>
                            {t('app.lobby.noOnlineFriendsToInvite') ||
                              'No online friends available'}
                          </p>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                );
              }

              const isLocal = member.userId === userId;
              const avatarUrl = isLocal
                ? (user?.avatarUrl ?? null)
                : (memberAvatars[member.userId] ?? null);
              const animDelay = `${index * -0.55}s`;

              return (
                <li
                  key={member.userId}
                  className={`${UI.lobbyStatus.slotOccupied} ${PLAYER_COLOR_UNDERLINE_CLASSES[color]}`}
                >
                  <div
                    className={`${UI.lobbyStatus.avatarFrame} ${PLAYER_COLOR_CLASSES[color]}`}
                  >
                    <img
                      src={avatarUrl || defaultAvatar}
                      alt=""
                      aria-hidden="true"
                      className={`${UI.avatar.full} rounded-full`}
                    />
                  </div>

                  <div className={UI.lobbyStatus.memberInfo}>
                    <span className={UI.lobbyStatus.memberName}>
                      {member.username}
                    </span>
                    <span className={UI.lobbyStatus.memberRole}>
                      <span>
                        {member.isHost
                          ? t('app.lobby.host') || 'Host'
                          : t('app.lobby.guest') || 'Guest'}
                      </span>
                      {isLocal && (
                        <span className={UI.game.localPlayer}>
                          {t('app.sidebar.you') || 'You'}
                        </span>
                      )}
                    </span>
                  </div>

                  <div className={UI.lobbyStatus.charStage} aria-hidden="true">
                    <span
                      className={`${UI.lobbyStatus.charGlow} ${PLAYER_COLOR_GLOW_CLASSES[color]}`}
                    />
                    <span
                      className={UI.lobbyStatus.charFloorShadow}
                      style={{ animationDelay: animDelay }}
                    />
                    <img
                      src={spriteUrl}
                      alt=""
                      width={64}
                      height={64}
                      className={UI.lobbyStatus.charSprite}
                      style={{
                        imageRendering: 'pixelated',
                        animationDelay: animDelay,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Character color picker */}
          <div
            className={`${UI.lobbySettings.colorRow} mt-0 ${
              disabled ? 'opacity-60 select-none' : ''
            }`}
          >
            <span className={UI.lobbySettings.colorLabel}>
              {t('app.lobby.characterColorLabel') || 'Character color'}
            </span>

            <div
              role="radiogroup"
              aria-label={
                t('app.lobby.characterColorLabel') || 'Character color'
              }
              className={UI.lobbySettings.colorGroup}
            >
              {PLAYER_COLORS.map((color) => {
                const takenBy = lobby.members.find(
                  (m) => m.userId !== userId && m.color === color
                );
                const isSelected = activeColor === color;
                const isOptionDisabled = disabled || Boolean(takenBy);

                return (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={
                      takenBy ? `${color} (${takenBy.username})` : color
                    }
                    title={takenBy ? `${color} (${takenBy.username})` : color}
                    disabled={isOptionDisabled}
                    onClick={() => handleSelectColor(color)}
                    className={`${UI.lobbySettings.swatch} ${
                      PLAYER_COLOR_SWATCH_CLASSES[color]
                    } ${
                      isSelected
                        ? UI.lobbySettings.swatchSelected
                        : isOptionDisabled
                          ? UI.lobbySettings.swatchDisabled
                          : UI.lobbySettings.swatchIdle
                    }`}
                  >
                    {takenBy && (
                      <X
                        className={UI.lobbySettings.swatchTakenIcon}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Group actions */}
          {lobby.members.length > 1 && (
            <Button type="button" variant="destructive" onClick={leaveLobby}>
              {t('app.lobby.leaveGroup') || 'Leave group'}
            </Button>
          )}
        </div>
      ) : (
        <div
          className={UI.lobbyStatus.loading}
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <div>
            <h2 className="text-primary text-lg font-bold">
              {t('app.lobby.preparingGroup') || 'Preparing your group...'}
            </h2>

            <p className="text-muted-foreground mt-2 text-sm">
              {t('app.lobby.syncingLobby') ||
                'We are syncing your group with the server.'}
            </p>
          </div>

          <span className="text-primary animate-pulse">
            {t('app.common.connecting') || 'Connecting...'}
          </span>
        </div>
      )}
    </Card>
  );
}
