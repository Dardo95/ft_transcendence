/** Socket.IO `/chat` gateway handling global chat, online presence, friend status, and lobby events. */
import { randomUUID } from 'node:crypto';
import { CHAT_LIMITS, TIMING_DEFAULTS } from '@transcendence/shared';
import { UseFilters } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { LobbyService } from '../lobby/lobby.service.js';
import { PrismaService } from '../database/prisma.service.js';

import { WsJwtAuthService, type WsUser } from '../auth/ws-jwt-auth.service.js';
import { WsExceptionsFilter } from '../common/filters/ws-exception.filter.js';
import { websocketOptions } from '../realtime/websocket-options.js';
import { SocketRegistryService } from '../realtime/socket-registry.service.js';
import { ChatRateLimiter } from './chat-rate-limiter.js';

@WebSocketGateway({
  namespace: '/chat',
  ...websocketOptions,
})
@UseFilters(new WsExceptionsFilter())
export class ChatGateway
  implements OnGatewayInit, OnGatewayDisconnect, OnGatewayConnection
{
  @WebSocketServer()
  server!: Namespace;

  constructor(
    private readonly wsAuth: WsJwtAuthService,
    private readonly lobbyService: LobbyService,
    private readonly prisma: PrismaService,
    private readonly registry: SocketRegistryService
  ) {}

  private readonly pendingDisconnects = new Map<
    number,
    ReturnType<typeof setTimeout>
  >();

  // CHAT-B-06: per-user message rate is configured in @transcendence/shared.
  private readonly chatLimiter = new ChatRateLimiter();

  async handleConnection(client: Socket): Promise<void> {
    const user = client.data.user as WsUser | undefined;
    if (!user?.id) return;

    // Cancel pending disconnect if the user reconnects within the grace period.
    const wasPendingDisconnect = this.cancelPendingDisconnect(user.id);
    const wasOnline = this.registry.isOnline('chat', user.id);

    // Register the socket: tabs of the same browser live together, another
    // browser's session is replaced.
    this.registry.register('chat', user.id, client);

    // Personal room so invitations and notifications reach all tabs of this user.
    await client.join(`user:${user.id}`);

    // Notify friends only if this socket is still the active one.
    if (!this.registry.isCurrent('chat', user.id, client.id)) return;
    try {
      await this.notifyFriendsStatus(user.id, true);
    } catch {
      // Ignore DB failures so the gateway stays up.
    }
    if (!this.registry.isCurrent('chat', user.id, client.id)) return;
    // Do not announce replacement or grace-period reconnects as new presence.
    if (!wasOnline && !wasPendingDisconnect) {
      this.broadcastPresence(user.username, 'user_joined');
    }
  }

  handleDisconnect(client: Socket): void {
    const user = client.data.user as WsUser | undefined;
    if (!user?.id) return;

    // If superseded by a newer session, leave presence and lobby untouched.
    if (!this.registry.unregister('chat', user.id, client.id)) return;

    // We wait a grace period before marking the user as offline, in case they reconnect quickly.
    const timeout = setTimeout(() => {
      this.pendingDisconnects.delete(user.id);

      if (this.registry.isOnline('chat', user.id)) return;

      this.chatLimiter.forget(user.id);

      this.notifyFriendsStatus(user.id, false).catch(() => undefined);

      this.broadcastPresence(user.username, 'user_left');

      const result = this.lobbyService.leaveLobby(user.id);
      if (!result || !result.lobby) return;

      this.server
        .to(`lobby:${result.lobby.id}`)
        .emit('lobby:updated', result.lobby);
    }, TIMING_DEFAULTS.presenceDisconnectGraceMs);

    this.pendingDisconnects.set(user.id, timeout);
  }

  private cancelPendingDisconnect(userId: number): boolean {
    const timeout = this.pendingDisconnects.get(userId);
    if (!timeout) return false;

    clearTimeout(timeout);
    this.pendingDisconnects.delete(userId);
    return true;
  }

  // Called after a username change so live features use the new name.
  refreshUserIdentity(userId: number, username: string): void {
    this.registry.renameUser(userId, username);

    // Friends reload their list on 'friend:status', which now has the new name.
    this.notifyFriendsStatus(
      userId,
      this.registry.isOnline('chat', userId)
    ).catch(() => undefined);

    const lobby = this.lobbyService.renameMember(userId, username);
    if (!lobby) return;

    this.server.to(`lobby:${lobby.id}`).emit('lobby:updated', lobby);
  }

  private broadcastPresence(
    username: string,
    type: 'user_joined' | 'user_left'
  ): void {
    this.server.emit('chat:system', {
      id: randomUUID(),
      type,
      username,
      timestamp: new Date().toISOString(),
    });
  }

  async notifyFriendsStatus(userId: number, isOnline: boolean) {
    try {
      const friendships = await this.prisma.friendship.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [{ requesterId: userId }, { addresseeId: userId }],
        },
        include: {
          requester: { select: { id: true } },
          addressee: { select: { id: true } },
        },
      });
      const friendIds = new Set<number>();
      for (const f of friendships) {
        const friendId =
          f.requesterId === userId ? f.addresseeId : f.requesterId;
        friendIds.add(friendId);
      }
      for (const friendId of friendIds) {
        this.server
          .to(`user:${friendId}`)
          .emit('friend:status', { userId, isOnline });
      }

      // Also notify the user's own tabs in case they refreshed.
      this.server
        .to(`user:${userId}`)
        .emit('friend:status', { userId, isOnline });
    } catch {
      // Ignore notification errors.
    }
  }

  afterInit(server: Namespace): void {
    this.wsAuth.attach(server);
  }

  /** Validates friendship and sends a lobby invitation to the target user. */
  @SubscribeMessage('lobby:invite')
  async handleInvite(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): Promise<void> {
    try {
      const username = this.readString(body, 'username').trim();

      if (!username) {
        this.emitLobbyError(client, 'lobby:invite', 'Username is required');
        return;
      }

      const inviter = client.data.user as WsUser;

      // Usernames are unique case-insensitively (see registration), so match the same way.
      const invitee = await this.prisma.user.findFirst({
        where: { username: { equals: username, mode: 'insensitive' } },
        select: { id: true, username: true },
      });

      if (!invitee) {
        this.emitLobbyError(client, 'lobby:invite', 'User not found');
        return;
      }

      const friendship = await this.prisma.friendship.findFirst({
        where: {
          status: 'ACCEPTED',
          OR: [
            {
              requesterId: inviter.id,
              addresseeId: invitee.id,
            },
            {
              requesterId: invitee.id,
              addresseeId: inviter.id,
            },
          ],
        },
        select: { id: true },
      });

      if (!friendship) {
        this.emitLobbyError(
          client,
          'lobby:invite',
          'You can only invite accepted friends'
        );
        return;
      }

      const invitation = this.lobbyService.createInvitation(inviter, invitee);

      this.server.to(`user:${invitee.id}`).emit('lobby:invitation', invitation);

      client.emit('lobby:invitationSent', {
        lobbyId: invitation.lobbyId,
        username: invitee.username,
      });
    } catch (error) {
      this.emitLobbyError(client, 'lobby:invite', error);
    }
  }

  /**
   * Lobby rooms follow the user, not the socket: every tab of the active
   * browser session is in `user:<id>`, so all of them join or leave together.
   * The calling socket joins directly too, in case it is not in that room yet.
   */
  private joinLobbyRoom(client: Socket, userId: number, lobbyId: string): void {
    void client.join(`lobby:${lobbyId}`);
    this.server.in(`user:${userId}`).socketsJoin(`lobby:${lobbyId}`);
  }

  private leaveLobbyRoom(
    client: Socket,
    userId: number,
    lobbyId: string
  ): void {
    void client.leave(`lobby:${lobbyId}`);
    this.server.in(`user:${userId}`).socketsLeave(`lobby:${lobbyId}`);
  }

  private readString(body: unknown, key: string): string {
    if (typeof body !== 'object' || body === null) {
      return '';
    }

    const value = (body as Record<string, unknown>)[key];

    return typeof value === 'string' ? value : '';
  }

  /**
   * Lobby actions report their errors on `lobby:error`, which the lobby UI
   * shows. Same shape as the `exception` event: `{ event, message }`.
   */
  private emitLobbyError(client: Socket, event: string, error: unknown): void {
    const message =
      typeof error === 'string'
        ? error
        : error instanceof Error
          ? error.message
          : 'Lobby operation failed';

    client.emit('lobby:error', { event, message });
  }

  /** Accepts a lobby invitation, moves the user's sockets to the new lobby room, and broadcasts updates. */
  @SubscribeMessage('lobby:accept')
  async handleAcceptInvitation(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): Promise<void> {
    try {
      const invitationId = this.readString(body, 'invitationId');

      if (!invitationId) {
        this.emitLobbyError(
          client,
          'lobby:accept',
          'Invitation ID is required'
        );
        return;
      }

      const user = client.data.user as WsUser;

      const previousLobby = this.lobbyService.getLobbyForUser(user.id);
      const lobby = this.lobbyService.acceptInvitation(invitationId, user);

      if (previousLobby && previousLobby.id !== lobby.id) {
        this.leaveLobbyRoom(client, user.id, previousLobby.id);
      }

      this.joinLobbyRoom(client, user.id, lobby.id);

      // Sync the accepting user across all tabs, then notify lobby members.
      this.server.to(`user:${user.id}`).emit('lobby:joined', lobby);
      this.server.to(`lobby:${lobby.id}`).emit('lobby:updated', lobby);
    } catch (error) {
      this.emitLobbyError(client, 'lobby:accept', error);
    }
  }

  /** Rejects a pending lobby invitation and acknowledges the rejection to the sender. */
  @SubscribeMessage('lobby:reject')
  handleRejectInvitation(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): void {
    try {
      const invitationId = this.readString(body, 'invitationId');

      if (!invitationId) {
        this.emitLobbyError(
          client,
          'lobby:reject',
          'Invitation ID is required'
        );
        return;
      }

      const user = client.data.user as WsUser;

      this.lobbyService.rejectInvitation(invitationId, user.id);

      client.emit('lobby:invitationRejected', {
        invitationId,
      });
    } catch (error) {
      this.emitLobbyError(client, 'lobby:reject', error);
    }
  }

  /** Joins the user's current or solo lobby room and emits full lobby state and pending invitations. */
  @SubscribeMessage('lobby:sync')
  handleLobbySync(@ConnectedSocket() client: Socket): void {
    const user = client.data.user as WsUser;

    const lobby = this.lobbyService.getOrCreateLobby(user);
    this.joinLobbyRoom(client, user.id, lobby.id);
    const invitations = this.lobbyService.getPendingInvitations(user.id);

    client.emit('lobby:state', {
      lobby,
      invitations,
    });
  }

  /** Ensures the user has a lobby, joins its room, and emits the lobby payload. */
  @SubscribeMessage('lobby:create')
  handleCreateLobby(@ConnectedSocket() client: Socket): void {
    const user = client.data.user as WsUser;

    const lobby = this.lobbyService.getOrCreateLobby(user);
    this.joinLobbyRoom(client, user.id, lobby.id);
    client.emit('lobby:created', lobby);
  }

  /** Removes the user from their current lobby, notifies remaining members, and creates a new solo lobby. */
  @SubscribeMessage('lobby:leave')
  handleLeaveLobby(@ConnectedSocket() client: Socket): void {
    const user = client.data.user as WsUser;

    const previousLobby = this.lobbyService.getLobbyForUser(user.id);
    const result = this.lobbyService.leaveLobby(user.id);

    if (previousLobby) {
      this.leaveLobbyRoom(client, user.id, previousLobby.id);
    }

    if (result?.lobby) {
      // Tell the leaving client first, so its store shows the notice
      // before lobby:state hands it its new solo lobby.
      this.server
        .to(`user:${user.id}`)
        .emit('lobby:left', { lobbyId: result.lobbyId });

      this.server
        .to(`lobby:${result.lobbyId}`)
        .emit('lobby:updated', result.lobby);
    }

    const soloLobby = this.lobbyService.getOrCreateLobby(user);
    this.joinLobbyRoom(client, user.id, soloLobby.id);

    this.server.to(`user:${user.id}`).emit('lobby:state', {
      lobby: soloLobby,
      invitations: this.lobbyService.getPendingInvitations(user.id),
    });
  }

  /** Updates the member's paddle color in the lobby and broadcasts the updated lobby state. */
  @SubscribeMessage('lobby:setColor')
  handleSetLobbyColor(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { color?: unknown } | undefined
  ): void {
    const user = client.data.user as WsUser;
    try {
      const lobby = this.lobbyService.setMemberColor(user.id, body?.color);
      this.server.to(`lobby:${lobby.id}`).emit('lobby:updated', lobby);
    } catch (error) {
      this.emitLobbyError(client, 'lobby:setColor', error);
    }
  }

  /** Updates the lobby's match configuration and broadcasts the updated lobby state. */
  @SubscribeMessage('lobby:setConfig')
  handleSetLobbyConfig(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): void {
    const user = client.data.user as WsUser;
    try {
      const lobby = this.lobbyService.setConfig(user.id, body);
      this.server.to(`lobby:${lobby.id}`).emit('lobby:updated', lobby);
    } catch (error) {
      this.emitLobbyError(client, 'lobby:setConfig', error);
    }
  }

  /** Validates length and rate limits, attaches the sender's avatar, and broadcasts a global chat message. */
  @SubscribeMessage('chat:send')
  async handleSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): Promise<void> {
    const user = client.data.user as WsUser;

    const text = this.readString(body, 'text').trim();

    // Errors reach the client through WsExceptionsFilter as `exception`
    // (event 'chat:send'), not through lobby:error.
    if (!text || text.length > CHAT_LIMITS.maxMessageLength) {
      throw new WsException(
        `Message must contain between 1 and ${CHAT_LIMITS.maxMessageLength} characters`
      );
    }

    if (!this.chatLimiter.tryAcquire(user.id)) {
      throw new WsException('You are sending messages too fast');
    }

    let avatarUrl: string | null = null;

    try {
      const account = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: { avatarUrl: true },
      });

      avatarUrl = account?.avatarUrl ?? null;
    } catch {
      // Fall back to the default avatar if the DB lookup fails.
    }

    const message = {
      id: randomUUID(),
      senderId: user.id,
      sender: user.username,
      avatarUrl,
      text,
      timestamp: new Date().toISOString(),
    };

    this.server.emit('chat:message', message);
  }
}
