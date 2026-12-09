import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GAME_SETTINGS,
  DEFAULT_LOBBY_CONFIG,
} from '@transcendence/shared';

import {
  LobbyService,
  type LobbyMembershipChangedEvent,
} from './lobby.service.js';

function user(id: number) {
  return {
    id,
    username: `player-${id}`,
  };
}

describe('LobbyService membership notifications', () => {
  it('notifies when a lobby is created', () => {
    const service = new LobbyService();

    const listener = vi.fn<(event: LobbyMembershipChangedEvent) => void>();

    const unsubscribe = service.subscribeToMembershipChanges(listener);

    const lobby = service.createLobby(user(1));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      lobbyId: lobby.id,
      memberIds: [1],
    });

    unsubscribe();
  });

  it('notifies when a member leaves and promotes a new host', () => {
    const service = new LobbyService();

    const host = user(1);
    const member = user(2);

    const lobby = service.createLobby(host);
    const invitation = service.createInvitation(host, member);

    service.acceptInvitation(invitation.id, member);

    const listener = vi.fn<(event: LobbyMembershipChangedEvent) => void>();

    const unsubscribe = service.subscribeToMembershipChanges(listener);

    const result = service.leaveLobby(host.id);

    expect(result).not.toBeNull();
    expect(result?.lobby?.hostUserId).toBe(member.id);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      lobbyId: lobby.id,
      memberIds: [member.id],
    });

    unsubscribe();
  });

  it('notifies both lobbies when a member accepts an invitation', () => {
    const service = new LobbyService();

    const host = user(1);
    const invitedUser = user(2);

    const targetLobby = service.createLobby(host);
    const sourceLobby = service.createLobby(invitedUser);

    const invitation = service.createInvitation(host, invitedUser);

    const listener = vi.fn<(event: LobbyMembershipChangedEvent) => void>();

    const unsubscribe = service.subscribeToMembershipChanges(listener);

    service.acceptInvitation(invitation.id, invitedUser);

    expect(listener).toHaveBeenCalledTimes(2);

    expect(listener.mock.calls.map(([event]) => event)).toEqual([
      {
        lobbyId: sourceLobby.id,
        memberIds: [],
      },
      {
        lobbyId: targetLobby.id,
        memberIds: [host.id, invitedUser.id],
      },
    ]);

    unsubscribe();
  });
});

describe('LobbyService.renameMember', () => {
  it('updates the member username in the lobby', () => {
    const service = new LobbyService();
    service.createLobby(user(1));

    const lobby = service.renameMember(1, 'new_name');

    expect(lobby?.members[0].username).toBe('new_name');
    expect(service.getLobbyForUser(1)?.members[0].username).toBe('new_name');
  });

  it('returns null when the user is not in a lobby', () => {
    expect(new LobbyService().renameMember(1, 'new_name')).toBeNull();
  });
});

describe('LobbyService.setConfig', () => {
  it('initializes new lobbies with DEFAULT_LOBBY_CONFIG and lets the host update it', () => {
    const service = new LobbyService();
    const initial = service.createLobby(user(1));

    expect(initial.config).toEqual(DEFAULT_LOBBY_CONFIG);

    const updated = service.setConfig(1, {
      mode: 'PRIVATE',
      mapId: 'map2',
      settings: {
        initialBombs: 3,
        initialSpeed: 4,
        initialBlastRadius: 5,
        fuseTime: 2,
        powerUpDropRate: 80,
        matchDurationSeconds: 90,
      },
    });

    expect(updated.config).toEqual({
      mode: 'PRIVATE',
      mapId: 'map2',
      settings: {
        initialBombs: 3,
        initialSpeed: 4,
        initialBlastRadius: 5,
        fuseTime: 2,
        powerUpDropRate: 80,
        matchDurationSeconds: 90,
      },
    });

    // Switching back to PUBLIC enforces fixed default settings.
    const backToPublic = service.setConfig(1, { mode: 'PUBLIC' });
    expect(backToPublic.config.mode).toBe('PUBLIC');
    expect(backToPublic.config.mapId).toBe('map2');
    expect(backToPublic.config.settings).toEqual(DEFAULT_GAME_SETTINGS);
  });

  it('rejects non-host members and invalid config payloads', () => {
    const service = new LobbyService();
    const host = user(1);
    const guest = user(2);

    service.createLobby(host);
    const invitation = service.createInvitation(host, guest);
    service.acceptInvitation(invitation.id, guest);

    expect(() => service.setConfig(guest.id, { mapId: 'map1' })).toThrow(
      'Only the host can update group settings'
    );
    expect(() => service.setConfig(host.id, { mapId: 'map99' })).toThrow(
      'Invalid map selected'
    );
    expect(() => service.setConfig(host.id, { mode: 'RANKED' })).toThrow(
      'Invalid game mode'
    );
  });
});
