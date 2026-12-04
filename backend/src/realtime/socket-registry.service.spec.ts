import type { Socket } from 'socket.io';
import { SocketRegistryService } from './socket-registry.service.js';

interface FakeSocket {
  socket: Socket;
  emit: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

function fakeSocket(
  id: string,
  userId: number,
  username: string,
  sessionId?: string
): FakeSocket {
  const emit = vi.fn();
  const disconnect = vi.fn();
  const socket = {
    id,
    data: { user: { id: userId, username, sessionId } },
    emit,
    disconnect,
  } as unknown as Socket;
  return { socket, emit, disconnect };
}

describe('SocketRegistryService.register', () => {
  it('keeps tabs of the same browser session together', () => {
    const registry = new SocketRegistryService();
    const tab1 = fakeSocket('s1', 1, 'alice', 'browser-a');
    const tab2 = fakeSocket('s2', 1, 'alice', 'browser-a');

    registry.register('chat', 1, tab1.socket);
    registry.register('chat', 1, tab2.socket);

    expect(tab1.disconnect).not.toHaveBeenCalled();
    expect(registry.isCurrent('chat', 1, 's1')).toBe(true);
    expect(registry.isCurrent('chat', 1, 's2')).toBe(true);
  });

  it('replaces every tab of another browser session', () => {
    const registry = new SocketRegistryService();
    const tab1 = fakeSocket('s1', 1, 'alice', 'browser-a');
    const tab2 = fakeSocket('s2', 1, 'alice', 'browser-a');
    const other = fakeSocket('s3', 1, 'alice', 'browser-b');
    registry.register('chat', 1, tab1.socket);
    registry.register('chat', 1, tab2.socket);

    registry.register('chat', 1, other.socket);

    for (const tab of [tab1, tab2]) {
      expect(tab.emit).toHaveBeenCalledWith('session:replaced', {
        reason: 'another-window',
      });
      expect(tab.disconnect).toHaveBeenCalledWith(true);
    }
    expect(registry.isCurrent('chat', 1, 's1')).toBe(false);
    expect(registry.isCurrent('chat', 1, 's3')).toBe(true);
  });

  it('treats sockets without a session id as separate sessions', () => {
    const registry = new SocketRegistryService();
    const first = fakeSocket('s1', 1, 'alice');
    const second = fakeSocket('s2', 1, 'alice');
    registry.register('chat', 1, first.socket);

    registry.register('chat', 1, second.socket);

    expect(first.disconnect).toHaveBeenCalledWith(true);
    expect(registry.isCurrent('chat', 1, 's2')).toBe(true);
  });

  it('does not mix namespaces', () => {
    const registry = new SocketRegistryService();
    const chat = fakeSocket('s1', 1, 'alice', 'browser-a');
    const game = fakeSocket('s2', 1, 'alice', 'browser-b');
    registry.register('chat', 1, chat.socket);

    registry.register('game', 1, game.socket);

    expect(chat.disconnect).not.toHaveBeenCalled();
  });
});

describe('SocketRegistryService.unregister', () => {
  it('reports the user as leaving only when the last tab closes', () => {
    const registry = new SocketRegistryService();
    registry.register(
      'chat',
      1,
      fakeSocket('s1', 1, 'alice', 'browser-a').socket
    );
    registry.register(
      'chat',
      1,
      fakeSocket('s2', 1, 'alice', 'browser-a').socket
    );

    expect(registry.unregister('chat', 1, 's1')).toBe(false);
    expect(registry.isOnline('chat', 1)).toBe(true);

    expect(registry.unregister('chat', 1, 's2')).toBe(true);
    expect(registry.isOnline('chat', 1)).toBe(false);
  });

  it('ignores sockets of a replaced session', () => {
    const registry = new SocketRegistryService();
    registry.register(
      'chat',
      1,
      fakeSocket('s1', 1, 'alice', 'browser-a').socket
    );
    registry.register(
      'chat',
      1,
      fakeSocket('s2', 1, 'alice', 'browser-b').socket
    );

    expect(registry.unregister('chat', 1, 's1')).toBe(false);
    expect(registry.isOnline('chat', 1)).toBe(true);
  });

  it('does not report the user as leaving when a replaced tab disconnects during the replacement', () => {
    const registry = new SocketRegistryService();
    const old = fakeSocket('s1', 1, 'alice', 'browser-a');
    // Socket.IO runs the disconnect handler synchronously inside disconnect().
    let result: boolean | undefined;
    old.disconnect.mockImplementation(() => {
      result = registry.unregister('chat', 1, 's1');
    });
    registry.register('chat', 1, old.socket);

    registry.register(
      'chat',
      1,
      fakeSocket('s2', 1, 'alice', 'browser-b').socket
    );

    expect(result).toBe(false);
    expect(registry.isOnline('chat', 1)).toBe(true);
  });
});

describe('SocketRegistryService.renameUser', () => {
  it('updates the username on every live socket of the user', () => {
    const registry = new SocketRegistryService();
    const chat = fakeSocket('s1', 1, 'old_name', 'browser-a');
    const chatTab = fakeSocket('s4', 1, 'old_name', 'browser-a');
    const game = fakeSocket('s2', 1, 'old_name', 'browser-a');
    const other = fakeSocket('s3', 2, 'someone', 'browser-b');
    registry.register('chat', 1, chat.socket);
    registry.register('chat', 1, chatTab.socket);
    registry.register('game', 1, game.socket);
    registry.register('chat', 2, other.socket);

    registry.renameUser(1, 'new_name');

    for (const { socket } of [chat, chatTab, game]) {
      expect(socket.data.user).toEqual({
        id: 1,
        username: 'new_name',
        sessionId: 'browser-a',
      });
    }
    expect(other.socket.data.user).toEqual({
      id: 2,
      username: 'someone',
      sessionId: 'browser-b',
    });
  });

  it('does nothing when the user has no live sockets', () => {
    const registry = new SocketRegistryService();

    expect(() => registry.renameUser(1, 'new_name')).not.toThrow();
  });
});
