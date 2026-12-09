import { useEffect, useRef, useState } from 'react';
import { CircleIcon, CircleOffIcon, Users } from 'lucide-react';
import type { UserPublic } from '@transcendence/shared';

import defaultAvatar from '../../../assets/default.jpg';
import { ApiError, apiFetch } from '../../../api/api';
import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '../../../components/layout/layoutStyles';
import { useAuthStore } from '../../auth/store/useAuthStore';
import type { PlayerColor } from '../players/types';
import type { LocalHud, RivalHud } from '../hud/hudModel';
import {
  assignRosterColors,
  PLAYER_COLOR_CLASSES,
  PLAYER_COLOR_UNDERLINE_CLASSES,
} from '../hud/rosterColors';

interface RosterEntry {
  id: string;
  name: string;
  color?: PlayerColor;
  avatarUrl: string | null;
  isBot: boolean;
  alive: boolean;
  isLocal: boolean;
}

interface AvatarRequest {
  id: string;
  username: string;
}

interface SidebarPlayersProps {
  local: LocalHud;
  rivals: RivalHud[];
  playersRemaining: number;
  demo: boolean;
  gridLayout: boolean;
  responsive?: boolean;
}

export function SidebarPlayers({
  local,
  rivals,
  playersRemaining,
  demo,
  gridLayout,
  responsive = false,
}: SidebarPlayersProps) {
  const { t } = useLanguage();
  const localAvatarUrl = useAuthStore((state) => state.user?.avatarUrl ?? null);
  const [rivalAvatars, setRivalAvatars] = useState<
    Record<string, string | null>
  >({});
  const avatarRequests = rivals
    .filter((rival) => !demo && !rival.isBot)
    .map((rival) => ({ id: rival.id, username: rival.name }));
  const avatarRequestKey = JSON.stringify(avatarRequests);
  const avatarCache = useRef(new Map<string, Promise<string | null>>());

  useEffect(() => {
    let cancelled = false;
    const requests = JSON.parse(avatarRequestKey) as AvatarRequest[];

    void Promise.all(
      requests.map(async ({ id, username }) => {
        let avatarRequest = avatarCache.current.get(id);

        if (!avatarRequest) {
          avatarRequest = apiFetch<UserPublic>(
            `/users/${encodeURIComponent(username)}`,
            { method: 'GET' }
          )
            .then((user) => user.avatarUrl)
            .catch((error: unknown) => {
              if (!(error instanceof ApiError && error.status === 404)) {
                console.warn(
                  `[SidebarPlayers] Could not load avatar for ${username}.`,
                  error
                );
              }
              return null;
            });
          avatarCache.current.set(id, avatarRequest);
        }

        return { id, avatarUrl: await avatarRequest };
      })
    ).then((avatars) => {
      if (cancelled) return;

      setRivalAvatars((current) => {
        const next = { ...current };
        let changed = false;

        for (const { id, avatarUrl } of avatars) {
          if (current[id] !== avatarUrl) {
            next[id] = avatarUrl;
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

  const totalPlayers = 1 + rivals.length;

  const roster: RosterEntry[] = [
    {
      id: local.id,
      name: local.isBot ? local.name || 'Bot' : local.name,
      color: local.color,
      avatarUrl: demo || local.isBot ? null : localAvatarUrl,
      isBot: local.isBot,
      alive: local.alive,
      isLocal: true,
    },
    ...rivals.map((rival) => ({
      id: rival.id,
      name: rival.isBot ? rival.name || 'Bot' : rival.name,
      color: rival.color,
      avatarUrl: demo || rival.isBot ? null : (rivalAvatars[rival.id] ?? null),
      isBot: rival.isBot,
      alive: rival.alive,
      isLocal: false,
    })),
  ];

  const rosterWithColor = assignRosterColors(roster);

  return (
    <section
      className={
        responsive
          ? UI.game.sidebarResponsivePanel
          : gridLayout
            ? UI.game.sidebarGridPanel
            : UI.game.sidebarPanel
      }
    >
      {/* Jugadores de la partida */}
      <div className={UI.game.sidebarHeader}>
        <h2
          className={
            responsive
              ? UI.game.sidebarResponsiveHeading
              : gridLayout
                ? UI.game.sidebarGridHeading
                : UI.game.sidebarHeading
          }
        >
          <Users
            className={`${
              responsive
                ? 'h-3 w-3 shrink-0 lg:size-4'
                : gridLayout
                  ? 'h-3 w-3 shrink-0'
                  : UI.icon.sm
            } text-primary`}
            aria-hidden="true"
          />
          {t('app.sidebar.players') || 'Players'}
        </h2>
        <span
          className={
            responsive
              ? UI.game.sidebarResponsiveCount
              : gridLayout
                ? UI.game.sidebarGridCount
                : UI.game.sidebarCount
          }
        >
          {playersRemaining}/{totalPlayers}
        </span>
      </div>

      <ul
        className={`mt-2 flex flex-col gap-1.5${demo ? 'flex-1 justify-between' : ''}`}
      >
        {rosterWithColor.map((entry) => (
          <li
            key={entry.id}
            className={`${
              responsive
                ? UI.game.sidebarResponsiveRosterRow
                : gridLayout
                  ? UI.game.sidebarGridRosterRow
                  : UI.game.rosterRow
            } border-b-2 ${
              PLAYER_COLOR_UNDERLINE_CLASSES[entry.color]
            } ${entry.alive ? '' : 'opacity-60'}`}
          >
            <div
              className={`${
                responsive
                  ? UI.game.sidebarResponsivePlayerAvatar
                  : gridLayout
                    ? UI.game.sidebarGridPlayerAvatar
                    : 'size-9 shrink-0 overflow-hidden rounded-full border-4'
              } ${PLAYER_COLOR_CLASSES[entry.color]}`}
            >
              <img
                src={
                  demo || entry.isBot
                    ? defaultAvatar
                    : entry.avatarUrl || defaultAvatar
                }
                alt=""
                aria-hidden="true"
                className={`${UI.avatar.full} rounded-full`}
              />
            </div>

            <span className="min-w-0 flex-1">
              <span
                className={`${UI.game.playerName} ${
                  entry.alive ? '' : 'line-through'
                }`}
              >
                {entry.name}
              </span>
              {entry.isLocal && (
                <span className={UI.game.localPlayer}>
                  {t('app.sidebar.you')}
                </span>
              )}
            </span>

            {entry.alive ? (
              <CircleIcon
                className="fill-success text-success-foreground h-3 w-3 shrink-0"
                aria-label={t('app.hud.alive')}
              />
            ) : (
              <CircleOffIcon
                className="text-muted-foreground h-3.5 w-3.5 shrink-0"
                aria-label={t('app.hud.down')}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
