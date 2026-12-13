/** Active match detection helpers for reading and fetching the user's current game ID. */

import { apiFetch } from '@/lib/api';

export interface ActiveGameResponse {
  gameId: string | null;
}

/** `{ gameId }` → id, or `null` when absent/invalid. */
export function readActiveGameId(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }

  const gameId = (payload as { gameId?: unknown }).gameId;

  return typeof gameId === 'string' && gameId.trim() ? gameId : null;
}

/**
 * Returns the authenticated user's active match id, including practice and
 * private matches. Request failures propagate so the lobby can report that
 * the active match could not be checked.
 */
export async function fetchActiveGameId(): Promise<string | null> {
  const response = await apiFetch<ActiveGameResponse>('/users/me/active-game');
  return readActiveGameId(response);
}
