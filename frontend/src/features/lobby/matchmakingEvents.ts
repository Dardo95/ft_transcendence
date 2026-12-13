/** Parsers and helpers for game-gateway matchmaking socket events and routes. */

export type MatchmakingUpdate =
  | { type: 'searching' }
  | { type: 'countdown'; endsAt: number }
  | { type: 'cancelled' }
  | { type: 'created'; gameId: string };

function asRecord(payload: unknown): Record<string, unknown> | null {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return null;
  }

  return payload as Record<string, unknown>;
}

function readGameId(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

/**
 * Parse a `game:matchmakingStatus` payload into a UI update.
 * Returns `null` for unknown statuses or a `COUNTDOWN` without a valid end time.
 */
export function readMatchmakingStatus(
  payload: unknown,
  nowMs = Date.now()
): MatchmakingUpdate | null {
  const data = asRecord(payload);

  if (!data) {
    return null;
  }

  if (data.status === 'CREATED') {
    const gameId = readGameId(data.gameId);
    return gameId ? { type: 'created', gameId } : null;
  }

  if (data.status === 'SEARCHING') {
    return { type: 'searching' };
  }

  if (data.status === 'CANCELLED') {
    return { type: 'cancelled' };
  }

  if (data.status === 'COUNTDOWN') {
    const remainingMs = data.countdownRemainingMs;

    if (
      typeof remainingMs === 'number' &&
      Number.isFinite(remainingMs) &&
      remainingMs >= 0
    ) {
      return { type: 'countdown', endsAt: nowMs + remainingMs };
    }

    const endsAt = data.countdownEndsAt;

    if (typeof endsAt !== 'number' || !Number.isFinite(endsAt)) {
      return null;
    }

    return { type: 'countdown', endsAt };
  }

  return null;
}

/** Extract the created match ID from a `game:found` payload, or `null` if invalid. */
export function readGameFoundId(payload: unknown): string | null {
  const data = asRecord(payload);
  return data ? readGameId(data.gameId) : null;
}

/** Check whether a `game:matchmakingCancelled` payload confirms cancellation. */
export function readCancelResult(payload: unknown): boolean {
  const data = asRecord(payload);
  return data?.cancelled === true;
}

/** Compute remaining seconds for a server countdown (clamped to 0). */
export function countdownSeconds(endsAt: number, nowMs: number): number {
  return Math.max(0, Math.ceil((endsAt - nowMs) / 1000));
}

/** Build the match route including the selected lobby map query parameter. */
export function gameRoute(gameId: string, mapId: string): string {
  return `/game/${gameId}?map=${mapId}`;
}
