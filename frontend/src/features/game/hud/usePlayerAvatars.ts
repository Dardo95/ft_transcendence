/**
 * Hook resolving and caching player avatar URLs for HUD and sidebar rosters.
 */
import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

import { ApiError, apiFetch } from '@/api/api';
import type { UserPublic } from '@transcendence/shared';

export interface PlayerAvatarTarget {
  id: string;
  name: string;
  isBot: boolean;
  isLocal?: boolean;
}

/**
 * Resolves avatar URLs for HUD and sidebar player rosters.
 * Local player comes from auth store; non-bot rivals are fetched once and cached.
 */
export function usePlayerAvatars(
  players: readonly PlayerAvatarTarget[],
  demo = false
): Record<string, string | null> {
  const localAvatarUrl = useAuthStore((state) => state.user?.avatarUrl ?? null);
  const [fetchedAvatars, setFetchedAvatars] = useState<
    Record<string, string | null>
  >({});

  const avatarRequests = demo
    ? []
    : players
        .filter((player) => !player.isBot && !player.isLocal)
        .map((player) => ({ id: player.id, username: player.name }));
  const avatarRequestKey = JSON.stringify(avatarRequests);
  const avatarCache = useRef(new Map<string, Promise<string | null>>());

  useEffect(() => {
    let cancelled = false;
    const requests = JSON.parse(avatarRequestKey) as Array<{
      id: string;
      username: string;
    }>;

    if (requests.length === 0) {
      return;
    }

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
              if (
                !(error instanceof ApiError && error.status === 404) &&
                !(error instanceof TypeError)
              ) {
                console.warn(
                  `[usePlayerAvatars] Could not load avatar for ${username}.`,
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

      setFetchedAvatars((current) => {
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

  const result: Record<string, string | null> = {};

  for (const player of players) {
    if (demo || player.isBot) {
      result[player.id] = null;
    } else if (player.isLocal) {
      result[player.id] = localAvatarUrl;
    } else {
      result[player.id] = fetchedAvatars[player.id] ?? null;
    }
  }

  return result;
}
