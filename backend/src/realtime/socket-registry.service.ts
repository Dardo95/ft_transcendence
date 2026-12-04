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

  // namespace -> (userId -> sesión activa)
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
      // Se registra la nueva sesión antes de expulsar la anterior, para que
      // sus desconexiones no se tomen como la salida del usuario.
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
   * Presencia autoritativa mientras el proceso está vivo. A diferencia de
   * `User.isOnline`, no se queda obsoleta tras un reinicio del backend: si
   * no hay socket registrado, el usuario está offline.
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
    // Sin sesión conocida, cada socket es su propia sesión.
    return user?.sessionId ?? socket.id;
  }
}
