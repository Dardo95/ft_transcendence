/** Per-namespace active Socket.IO session registry enforcing one browser session per user. */
import { Injectable, Logger } from '@nestjs/common';
import type { Socket } from 'socket.io';
import type { WsUser } from '../auth/ws-jwt-auth.service.js';

/** The browser session that owns a user's realtime, and its tabs' sockets. */
interface UserSession {
  sessionId: string;
  sockets: Map<string, Socket>;
}

/**
 * One browser per user and namespace: tabs of the same browser share the
 * session and live together; a login from another browser replaces them.
 */
@Injectable()
export class SocketRegistryService {
  private readonly logger = new Logger(SocketRegistryService.name);

  // namespace -> (userId -> active session)
  private readonly sessions = new Map<string, Map<number, UserSession>>();

  register(namespace: string, userId: number, socket: Socket): void {
    const sessionId = this.sessionIdOf(socket);
    let byUser = this.sessions.get(namespace);

    if (!byUser) {
      byUser = new Map<number, UserSession>();
      this.sessions.set(namespace, byUser);
    }

    const current = byUser.get(userId);

    if (current && current.sessionId === sessionId) {
      current.sockets.set(socket.id, socket);
      return;
    }

    if (current) {
      this.logger.debug(
        `Replacing session for user ${userId} (${namespace}): ${current.sockets.size} socket(s) out`
      );
      // Register the new session before disconnecting the previous one so its
      // disconnect events are not treated as the user going offline.
      byUser.set(userId, {
        sessionId,
        sockets: new Map([[socket.id, socket]]),
      });

      for (const previous of current.sockets.values()) {
        previous.emit('session:replaced', { reason: 'another-window' });
        previous.disconnect(true);
      }
      return;
    }

    byUser.set(userId, { sessionId, sockets: new Map([[socket.id, socket]]) });
  }

  /**
   * Removes a socket. Returns true only when it was the user's last socket of
   * the active session, i.e. the user is leaving; false for a replaced socket
   * or for a tab whose siblings are still connected.
   */
  unregister(namespace: string, userId: number, socketId: string): boolean {
    const byUser = this.sessions.get(namespace);
    const current = byUser?.get(userId);

    if (!byUser || !current || !current.sockets.delete(socketId)) {
      return false;
    }

    if (current.sockets.size > 0) {
      return false;
    }

    byUser.delete(userId);

    if (byUser.size === 0) {
      this.sessions.delete(namespace);
    }

    return true;
  }

  /** Whether the socket belongs to the user's active browser session. */
  isCurrent(namespace: string, userId: number, socketId: string): boolean {
    return (
      this.sessions.get(namespace)?.get(userId)?.sockets.has(socketId) ?? false
    );
  }

  /**
   * Authoritative in-memory presence. Unlike `User.isOnline`, this cannot go
   * stale across backend restarts: no registered socket means offline.
   */
  isOnline(namespace: string, userId: number): boolean {
    return this.sessions.get(namespace)?.has(userId) ?? false;
  }

  /** Updates the username kept on the user's live sockets after a rename. */
  renameUser(userId: number, username: string): void {
    for (const byUser of this.sessions.values()) {
      const session = byUser.get(userId);
      if (!session) continue;

      for (const socket of session.sockets.values()) {
        const user = socket.data.user as WsUser | undefined;

        if (user) {
          socket.data.user = { ...user, username } satisfies WsUser;
        }
      }
    }
  }

  private sessionIdOf(socket: Socket): string {
    const user = socket.data.user as WsUser | undefined;
    // Without a known session ID, each socket acts as its own session.
    return user?.sessionId ?? socket.id;
  }
}
