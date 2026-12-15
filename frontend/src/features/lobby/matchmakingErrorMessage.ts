/** Maps raw game-gateway `exception` payloads from matchmaking to localized translation keys. */
import { PLAYER_LIMITS } from '@transcendence/shared';
import type { TranslationKey } from '@/locales/translations';

interface MatchmakingErrorRule {
  marker: string;
  key: TranslationKey;
}

const MATCHMAKING_ERROR_RULES: MatchmakingErrorRule[] = [
  {
    marker: 'already has an active game',
    key: 'app.lobby.matchmakingActiveGame',
  },
  {
    marker: `between ${PLAYER_LIMITS.minPlayersPerMatch} and ${PLAYER_LIMITS.maxPlayersPerMatch} players`,
    key: 'app.lobby.matchmakingPrivatePlayers',
  },
  {
    marker: 'already searching on a different map',
    key: 'app.lobby.matchmakingDifferentMap',
  },
  {
    marker: 'only the lobby host can start a private match',
    key: 'app.lobby.matchmakingHostOnly',
  },
  {
    marker: 'not in a lobby',
    key: 'app.lobby.matchmakingNotInLobby',
  },
  {
    marker: 'must be in a lobby',
    key: 'app.lobby.matchmakingNotInLobby',
  },
  {
    marker: 'already reserved for matchmaking',
    key: 'app.lobby.matchmakingAlreadyQueued',
  },
  {
    marker: 'lobby membership changed while matchmaking',
    key: 'app.lobby.matchmakingLobbyChanged',
  },
];

function serialize(payload: unknown): string {
  if (typeof payload === 'string') {
    return payload;
  }

  try {
    return JSON.stringify(payload) ?? '';
  } catch {
    return '';
  }
}

/**
 * Resolve a localized key from a serialized `WsException` payload.
 * Matches known English fragments because the backend does not emit error codes.
 */
export function resolveMatchmakingErrorKey(payload: unknown): TranslationKey {
  const serialized = serialize(payload).toLowerCase();
  const rule = MATCHMAKING_ERROR_RULES.find(({ marker }) =>
    serialized.includes(marker)
  );

  return rule?.key ?? 'app.lobby.matchmakingFailed';
}
