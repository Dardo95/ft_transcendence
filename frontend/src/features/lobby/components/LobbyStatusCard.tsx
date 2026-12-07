import { useEffect, useRef, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import type { UserPublic } from '@transcendence/shared';

import defaultAvatar from '@/assets/default.jpg';
import charBlueUrl from '@/assets/sprites/char_blue_spritesheet.png';
import charGreenUrl from '@/assets/sprites/char_green_spritesheet.png';
import charRedUrl from '@/assets/sprites/char_red_spritesheet.png';
import charYellowUrl from '@/assets/sprites/char_yellow_spritesheet.png';
import { ApiError, apiFetch } from '@/api/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLobbyStore } from '@/features/chat/store/useLobbyStore';
import {
  assignRosterColors,
  PLAYER_COLOR_CLASSES,
  PLAYER_COLOR_GLOW_CLASSES,
  PLAYER_COLOR_UNDERLINE_CLASSES,
} from '@/features/game/hud/rosterColors';
import { PLAYER_LIMITS } from '@transcendence/shared';
import { PLAYER_COLORS, type PlayerColor } from '@/features/game/players/types';
import { useLanguage } from '@/locales/useLanguage';

interface AvatarRequest {
  userId: number;
  username: string;
}

const CHARACTER_SPRITES: Record<PlayerColor, string> = {
  blue: charBlueUrl,
  green: charGreenUrl,
  red: charRedUrl,
  yellow: charYellowUrl,
};

export function LobbyStatusCard() {
  const { t } = useLanguage();
  const user = useAuthStore((state) => state.user);
  const lobby = useLobbyStore((state) => state.lobby);
  const leaveLobby = useLobbyStore((state) => state.leaveLobby);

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
                  `[LobbyStatusCard] Could not load avatar for ${username}.`,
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

  const isHost = lobby?.hostUserId === user?.id;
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
          <div className={UI.lobbyStatus.header}>
            <div className={UI.lobbyStatus.titleGroup}>
              <Users className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.lobby.yourLobby') || 'Your lobby'}</span>
              <span className={UI.lobbyStatus.count}>
                ({lobby.members.length}/{PLAYER_LIMITS.maxPlayersPerMatch})
              </span>
            </div>

            {isHost && (
              <span className={UI.lobbyStatus.hostBadge}>
                {t('app.lobby.host') || 'Host'}
              </span>
            )}
          </div>

          <ul className={UI.lobbyStatus.slotsGrid}>
            {slots.map(({ color, member }, index) => {
              const spriteUrl = CHARACTER_SPRITES[color];

              if (!member) {
                return (
                  <li
                    key={`empty-${color}`}
                    className={UI.lobbyStatus.slotEmpty}
                  >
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
                  </li>
                );
              }

              const isLocal = member.userId === user?.id;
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
                'We are syncing your lobby with the server.'}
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
