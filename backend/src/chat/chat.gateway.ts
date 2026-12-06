import { randomUUID } from 'node:crypto';
import { CHAT_LIMITS, TIMING_DEFAULTS } from '@transcendence/shared';
import { type OnModuleInit, UseFilters } from '@nestjs/common';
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
  implements
    OnGatewayInit,
    OnGatewayDisconnect,
    OnGatewayConnection,
    OnModuleInit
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

  async onModuleInit(): Promise<void> {
    // Al arrancar no hay nadie conectado: limpiamos la presencia
    // que pudo quedar colgada si el backend se cerró sin desconectar a nadie.
    try {
      await this.prisma.user.updateMany({
        where: { isOnline: true },
        data: { isOnline: false },
      });
    } catch {
      // Si la BD falla aquí no impedimos que arranque el backend.
    }
  }

  async handleConnection(client: Socket): Promise<void> {
    const user = client.data.user as WsUser | undefined;
    if (!user?.id) return;

    // Cancel pending disconnect if the user reconnects within the grace period.
    const wasPendingDisconnect = this.cancelPendingDisconnect(user.id);
    const wasOnline = this.registry.isOnline('chat', user.id);

    // Register the socket: tabs of the same browser live together, another
    // browser's session is replaced.
    this.registry.register('chat', user.id, client);

    //  Sala personal: invitaciones y avisos llegan a todas sus pestañas.
    await client.join(`user:${user.id}`);

    //  Marca online solo si este socket sigue siendo el activo.
    try {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isOnline: true },
      });

      if (!this.registry.isCurrent('chat', user.id, client.id)) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { isOnline: false },
        });
        return;
      }

      await this.notifyFriendsStatus(user.id, true);
    } catch {
      // Si falla la BD no tumbamos el gateway.
    }
    // Si este socket no es el activo, no toca presencia ni lobby.
    if (!this.registry.isCurrent('chat', user.id, client.id)) return;
    // Do not announce replacement or grace-period reconnects as new presence.
    if (!wasOnline && !wasPendingDisconnect) {
      this.broadcastPresence(user.username, 'user_joined');
    }
  }

  handleDisconnect(client: Socket): void {
    const user = client.data.user as WsUser | undefined;
    if (!user?.id) return;

    // Si fue reemplazado, no toca presencia ni lobby.
    if (!this.registry.unregister('chat', user.id, client.id)) return;

    // We wait a grace period before marking the user as offline, in case they reconnect quickly.
    const timeout = setTimeout(() => {
      this.pendingDisconnects.delete(user.id);

      if (this.registry.isOnline('chat', user.id)) return;

      this.chatLimiter.forget(user.id);

      this.prisma.user
        .update({ where: { id: user.id }, data: { isOnline: false } })
        .catch(() => undefined);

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

      // También notificar al propio usuario conectado por si refresca
      this.server
        .to(`user:${userId}`)
        .emit('friend:status', { userId, isOnline });
    } catch {
      // Silenciar errores de notificación
    }
  }

  afterInit(server: Namespace): void {
    this.wsAuth.attach(server);
  }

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

      // 1. Buscar al destinatario por su nombre de usuario.
      // Usernames are unique case-insensitively (see registration), so match the same way.
      const invitee = await this.prisma.user.findFirst({
        where: { username: { equals: username, mode: 'insensitive' } },
        select: { id: true, username: true },
      });

      if (!invitee) {
        this.emitLobbyError(client, 'lobby:invite', 'User not found');
        return;
      }

      // 2. Comprobar que existe una amistad aceptada.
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

      // 3. Crear la invitación en memoria.
      const invitation = this.lobbyService.createInvitation(inviter, invitee);

      // 4. Notificar al destinatario si está conectado.
      this.server.to(`user:${invitee.id}`).emit('lobby:invitation', invitation);

      // 5. Confirmar el envío al anfitrión.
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

      // 1. Recordar el lobby anterior antes de modificar el servicio.
      const previousLobby = this.lobbyService.getLobbyForUser(user.id);

      // 2. Validar la invitación y actualizar los mapas en memoria.
      const lobby = this.lobbyService.acceptInvitation(invitationId, user);

      // 3. Abandonar la sala anterior si hemos cambiado de lobby.
      if (previousLobby && previousLobby.id !== lobby.id) {
        this.leaveLobbyRoom(client, user.id, previousLobby.id);
      }

      // 4. Entrar en la sala del lobby de destino.
      this.joinLobbyRoom(client, user.id, lobby.id);

      // 5. Actualizar el estado del usuario que acepta, en todas sus pestañas.
      this.server.to(`user:${user.id}`).emit('lobby:joined', lobby);

      // 6. Notificar a los miembros del lobby de destino.
      this.server.to(`lobby:${lobby.id}`).emit('lobby:updated', lobby);
    } catch (error) {
      this.emitLobbyError(client, 'lobby:accept', error);
    }
  }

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

  @SubscribeMessage('lobby:sync')
  handleLobbySync(@ConnectedSocket() client: Socket): void {
    const user = client.data.user as WsUser;

    // Obtener el lobby actual o crear uno individual.
    const lobby = this.lobbyService.getOrCreateLobby(user);

    // Asegurar que las pestañas del usuario pertenecen a su sala.
    this.joinLobbyRoom(client, user.id, lobby.id);

    // Recuperar las invitaciones pendientes.
    const invitations = this.lobbyService.getPendingInvitations(user.id);

    // Enviar el estado inicial al frontend.
    client.emit('lobby:state', {
      lobby,
      invitations,
    });
  }

  @SubscribeMessage('lobby:create')
  handleCreateLobby(@ConnectedSocket() client: Socket): void {
    const user = client.data.user as WsUser;

    // 1. Crear el lobby en memoria.
    const lobby = this.lobbyService.getOrCreateLobby(user);

    // 2. Unir las pestañas del usuario a la sala de Socket.IO.
    this.joinLobbyRoom(client, user.id, lobby.id);

    // 3. Enviar el estado inicial al creador.
    client.emit('lobby:created', lobby);
  }

  @SubscribeMessage('lobby:leave')
  handleLeaveLobby(@ConnectedSocket() client: Socket): void {
    const user = client.data.user as WsUser;

    // Recordamos el lobby anterior.
    const previousLobby = this.lobbyService.getLobbyForUser(user.id);

    // Salimos del grupo actual.
    const result = this.lobbyService.leaveLobby(user.id);

    // Abandonamos la sala anterior de Socket.IO.
    if (previousLobby) {
      this.leaveLobbyRoom(client, user.id, previousLobby.id);
    }

    // Notificar salida del lobby
    if (result?.lobby) {
      // Tell the leaving client first, so its store shows the notice
      // before lobby:state hands it its new solo lobby.
      this.server
        .to(`user:${user.id}`)
        .emit('lobby:left', { lobbyId: result.lobbyId });

      // Actualizamos a los antiguos compañeros.
      this.server
        .to(`lobby:${result.lobbyId}`)
        .emit('lobby:updated', result.lobby);
    }

    // Creamos o recuperamos el lobby individual.
    const soloLobby = this.lobbyService.getOrCreateLobby(user);

    // Entramos en la nueva sala.
    this.joinLobbyRoom(client, user.id, soloLobby.id);

    // Actualizamos la interfaz de todas sus pestañas con el estado definitivo.
    this.server.to(`user:${user.id}`).emit('lobby:state', {
      lobby: soloLobby,
      invitations: this.lobbyService.getPendingInvitations(user.id),
    });
  }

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

  @SubscribeMessage('chat:send')
  async handleSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): Promise<void> {
    const user = client.data.user as WsUser;

    // 1. Leer y validar el texto.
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

    // 2. Recuperar el avatar actual del remitente para adjuntarlo al mensaje.
    let avatarUrl: string | null = null;

    try {
      const account = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: { avatarUrl: true },
      });

      avatarUrl = account?.avatarUrl ?? null;
    } catch {
      // Si la BD falla, el mensaje se envía igualmente con el avatar por defecto.
    }

    // 3. Construir el mensaje con la identidad autenticada.
    const message = {
      id: randomUUID(),
      senderId: user.id,
      sender: user.username,
      avatarUrl,
      text,
      timestamp: new Date().toISOString(),
    };

    // 4. El chat es global: se envía a todos los clientes conectados.
    this.server.emit('chat:message', message);
  }
}
