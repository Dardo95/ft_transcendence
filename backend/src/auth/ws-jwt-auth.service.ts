/** Socket.IO middleware that authenticates WebSocket handshakes using the access_token cookie. */
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { parseCookie } from 'cookie';
import type { Namespace, Socket } from 'socket.io';

export interface WsUser {
  id: number;
  username: string;
  sessionId?: string;
}

interface AccessTokenPayload {
  sub: number;
  username: string;
  sid?: string;
}

@Injectable()
export class WsJwtAuthService {
  constructor(private readonly jwtService: JwtService) {}

  attach(namespace: Namespace): void {
    namespace.use((socket, next) => {
      void this.authenticate(socket, next);
    });
  }

  private async authenticate(
    socket: Socket,
    next: (err?: Error) => void
  ): Promise<void> {
    try {
      const cookieHeader = socket.handshake.headers.cookie ?? '';
      const token = parseCookie(cookieHeader).access_token;

      if (!token) {
        next(new Error('Unauthorized'));
        return;
      }

      const payload =
        await this.jwtService.verifyAsync<AccessTokenPayload>(token);

      if (
        !Number.isSafeInteger(payload.sub) ||
        payload.sub <= 0 ||
        typeof payload.username !== 'string' ||
        !payload.username
      ) {
        next(new Error('Unauthorized'));
        return;
      }

      // Tokens issued before `sid` existed count as their own session,
      // which keeps the old one-socket-per-user behaviour for them.
      socket.data.user = {
        id: payload.sub,
        username: payload.username,
        sessionId:
          typeof payload.sid === 'string' && payload.sid
            ? payload.sid
            : socket.id,
      } satisfies WsUser;

      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  }
}
