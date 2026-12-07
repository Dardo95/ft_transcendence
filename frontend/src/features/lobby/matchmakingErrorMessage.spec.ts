import { PLAYER_LIMITS } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { resolveMatchmakingErrorKey } from './matchmakingErrorMessage';

describe('resolveMatchmakingErrorKey', () => {
  it('maps an active-game rejection to its own key', () => {
    expect(
      resolveMatchmakingErrorKey('Player 7 already has an active game')
    ).toBe('app.lobby.matchmakingActiveGame');
  });

  it('maps recoverable room failures to their own keys', () => {
    expect(
      resolveMatchmakingErrorKey(
        `Private matches require between ${PLAYER_LIMITS.minPlayersPerMatch} and ${PLAYER_LIMITS.maxPlayersPerMatch} players`
      )
    ).toBe('app.lobby.matchmakingPrivatePlayers');

    expect(
      resolveMatchmakingErrorKey(
        'Your lobby is already searching on a different map'
      )
    ).toBe('app.lobby.matchmakingDifferentMap');

    expect(
      resolveMatchmakingErrorKey(
        'Only the lobby host can start a private match'
      )
    ).toBe('app.lobby.matchmakingHostOnly');

    expect(resolveMatchmakingErrorKey('You are not in a lobby')).toBe(
      'app.lobby.matchmakingNotInLobby'
    );

    expect(
      resolveMatchmakingErrorKey('You must be in a lobby to start this match')
    ).toBe('app.lobby.matchmakingNotInLobby');

    expect(
      resolveMatchmakingErrorKey('Player 4 is already reserved for matchmaking')
    ).toBe('app.lobby.matchmakingAlreadyQueued');

    expect(
      resolveMatchmakingErrorKey(
        'Lobby membership changed while matchmaking; cancel and search again'
      )
    ).toBe('app.lobby.matchmakingLobbyChanged');
  });

  it('recognises the marker inside an object payload', () => {
    expect(
      resolveMatchmakingErrorKey({
        message: 'Player 7 already has an active game',
      })
    ).toBe('app.lobby.matchmakingActiveGame');
  });

  it('falls back to the generic key for any other failure', () => {
    expect(resolveMatchmakingErrorKey('Map "nope" does not exist')).toBe(
      'app.lobby.matchmakingFailed'
    );
    expect(resolveMatchmakingErrorKey({ message: 'Invalid request' })).toBe(
      'app.lobby.matchmakingFailed'
    );
  });

  it('falls back when the payload cannot be read', () => {
    expect(resolveMatchmakingErrorKey(undefined)).toBe(
      'app.lobby.matchmakingFailed'
    );

    const circular: Record<string, unknown> = {};
    circular.self = circular;

    expect(resolveMatchmakingErrorKey(circular)).toBe(
      'app.lobby.matchmakingFailed'
    );
  });
});
