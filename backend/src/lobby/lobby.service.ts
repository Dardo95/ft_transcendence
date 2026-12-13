/** In-memory lobby state, invitations, character colors, and game configuration management. */
import { Injectable, Logger } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_GAME_SETTINGS,
  DEFAULT_LOBBY_CONFIG,
  GAME_MODES,
  MAP_IDS,
  PLAYER_COLORS,
  PLAYER_LIMITS,
  TIMING_DEFAULTS,
  type GameMode,
  type LobbyConfig,
  type MapId,
  type PlayerColor,
} from '@transcendence/shared';

import type { WsUser } from '../auth/ws-jwt-auth.service.js';
import { normalizeGameSettings } from '../game/config/game-settings.js';

interface LobbyMemberRecord {
  userId: number;
  username: string;
  joinedAt: string;
  color: PlayerColor;
}

interface LobbyRecord {
  id: string;
  hostUserId: number;
  members: Map<number, LobbyMemberRecord>;
  config: LobbyConfig;
  createdAt: string;
}

export interface LobbyMemberView extends LobbyMemberRecord {
  isHost: boolean;
}

export interface LobbySnapshot {
  id: string;
  hostUserId: number;
  members: LobbyMemberView[];
  config: LobbyConfig;
  createdAt: string;
}

export interface LeaveLobbyResult {
  lobbyId: string;
  lobby: LobbySnapshot | null;
}

export interface LobbyMembershipChangedEvent {
  lobbyId: string;
  memberIds: number[];
}

type LobbyMembershipChangedListener = (
  event: LobbyMembershipChangedEvent
) => void;

interface LobbyInvitationRecord {
  id: string;
  lobbyId: string;
  inviterUserId: number;
  inviterUsername: string;
  targetUserId: number;
  createdAt: string;
  expiresAt: string;
}

export interface LobbyInvitationView {
  id: string;
  lobbyId: string;
  inviterUserId: number;
  inviterUsername: string;
  createdAt: string;
  expiresAt: string;
}

@Injectable()
export class LobbyService {
  private readonly lobbies = new Map<string, LobbyRecord>();

  private readonly lobbyIdByUserId = new Map<number, string>();

  private readonly invitations = new Map<string, LobbyInvitationRecord>();

  private readonly logger = new Logger(LobbyService.name);

  private readonly membershipChangedListeners =
    new Set<LobbyMembershipChangedListener>();

  /** Subscribes to lobby membership change events and returns an unsubscribe callback. */
  subscribeToMembershipChanges(
    listener: LobbyMembershipChangedListener
  ): () => void {
    this.membershipChangedListeners.add(listener);

    return () => {
      this.membershipChangedListeners.delete(listener);
    };
  }

  /** Creates a new lobby hosted by the user with default settings and notifies membership listeners. */
  createLobby(user: WsUser): LobbySnapshot {
    if (this.lobbyIdByUserId.has(user.id)) {
      throw new WsException('You are already in a lobby');
    }

    const now = new Date().toISOString();

    const lobby: LobbyRecord = {
      id: randomUUID(),
      hostUserId: user.id,
      members: new Map([
        [
          user.id,
          {
            userId: user.id,
            username: user.username,
            joinedAt: now,
            color: PLAYER_COLORS[0],
          },
        ],
      ]),
      config: {
        mode: DEFAULT_LOBBY_CONFIG.mode,
        mapId: DEFAULT_LOBBY_CONFIG.mapId,
        settings: { ...DEFAULT_LOBBY_CONFIG.settings },
      },
      createdAt: now,
    };

    this.lobbies.set(lobby.id, lobby);
    this.lobbyIdByUserId.set(user.id, lobby.id);
    this.notifyMembershipChanged(lobby);

    return this.toSnapshot(lobby);
  }

  /** Returns the user's current lobby snapshot or creates a new solo lobby if none exists. */
  getOrCreateLobby(user: WsUser): LobbySnapshot {
    const existingLobby = this.getLobbyForUser(user.id);

    if (existingLobby) {
      return existingLobby;
    }

    return this.createLobby(user);
  }

  /** Returns the user's current lobby snapshot, clearing any stale membership index entry. */
  getLobbyForUser(userId: number): LobbySnapshot | null {
    const lobbyId = this.lobbyIdByUserId.get(userId);

    if (!lobbyId) {
      return null;
    }

    const lobby = this.lobbies.get(lobbyId);

    if (!lobby) {
      this.lobbyIdByUserId.delete(userId);
      return null;
    }

    return this.toSnapshot(lobby);
  }

  getLobbyById(lobbyId: string): LobbySnapshot | null {
    const lobby = this.lobbies.get(lobbyId);

    return lobby ? this.toSnapshot(lobby) : null;
  }

  /** Updates a member's displayed username in their current lobby and returns the updated snapshot. */
  renameMember(userId: number, username: string): LobbySnapshot | null {
    const lobbyId = this.lobbyIdByUserId.get(userId);
    const lobby = lobbyId ? this.lobbies.get(lobbyId) : undefined;
    const member = lobby?.members.get(userId);

    if (!lobby || !member) {
      return null;
    }

    member.username = username;
    return this.toSnapshot(lobby);
  }

  /** Validates and assigns an unused character color to a lobby member. */
  setMemberColor(userId: number, color: unknown): LobbySnapshot {
    if (
      typeof color !== 'string' ||
      !(PLAYER_COLORS as readonly string[]).includes(color)
    ) {
      throw new WsException('Invalid character color');
    }

    const lobbyId = this.lobbyIdByUserId.get(userId);
    const lobby = lobbyId ? this.lobbies.get(lobbyId) : undefined;
    const member = lobby?.members.get(userId);
    if (!lobby || !member) throw new WsException('You are not in a lobby');

    const nextColor = color as PlayerColor;
    if (
      [...lobby.members.values()].some(
        (other) => other.userId !== userId && other.color === nextColor
      )
    ) {
      throw new WsException('Color is already taken');
    }

    member.color = nextColor;
    return this.toSnapshot(lobby);
  }

  /** Validates and updates the lobby's mode, map, and game settings (host only). */
  setConfig(userId: number, payload: unknown): LobbySnapshot {
    const lobbyId = this.lobbyIdByUserId.get(userId);
    const lobby = lobbyId ? this.lobbies.get(lobbyId) : undefined;

    if (!lobby) {
      throw new WsException('You are not in a lobby');
    }

    if (lobby.hostUserId !== userId) {
      throw new WsException('Only the host can update group settings');
    }

    if (
      typeof payload !== 'object' ||
      payload === null ||
      Array.isArray(payload)
    ) {
      throw new WsException('Invalid lobby configuration');
    }

    const raw = payload as Record<string, unknown>;

    let nextMode: GameMode = lobby.config.mode;
    if (raw.mode !== undefined) {
      if (
        typeof raw.mode !== 'string' ||
        !(GAME_MODES as readonly string[]).includes(raw.mode)
      ) {
        throw new WsException('Invalid game mode');
      }
      nextMode = raw.mode as GameMode;
    }

    let nextMapId: MapId = lobby.config.mapId;
    if (raw.mapId !== undefined) {
      if (
        typeof raw.mapId !== 'string' ||
        !(MAP_IDS as readonly string[]).includes(raw.mapId)
      ) {
        throw new WsException('Invalid map selected');
      }
      nextMapId = raw.mapId as MapId;
    }

    const nextSettings =
      nextMode === 'PUBLIC'
        ? { ...DEFAULT_GAME_SETTINGS }
        : raw.settings !== undefined
          ? normalizeGameSettings(raw.settings)
          : { ...lobby.config.settings };

    lobby.config = {
      mode: nextMode,
      mapId: nextMapId,
      settings: nextSettings,
    };

    return this.toSnapshot(lobby);
  }

  /** Removes a user from their lobby, transferring host or deleting the lobby if empty. */
  leaveLobby(userId: number): LeaveLobbyResult | null {
    const lobbyId = this.lobbyIdByUserId.get(userId);

    if (!lobbyId) {
      return null;
    }

    const lobby = this.lobbies.get(lobbyId);

    this.lobbyIdByUserId.delete(userId);

    if (!lobby) {
      return { lobbyId, lobby: null };
    }

    lobby.members.delete(userId);

    if (lobby.members.size === 0) {
      this.lobbies.delete(lobbyId);
      this.notifyMembershipChanged(lobby);

      return { lobbyId, lobby: null };
    }

    if (lobby.hostUserId === userId) {
      const nextMember = lobby.members.values().next().value;

      if (nextMember) {
        lobby.hostUserId = nextMember.userId;
      }
    }

    this.notifyMembershipChanged(lobby);

    return {
      lobbyId,
      lobby: this.toSnapshot(lobby),
    };
  }

  private toSnapshot(lobby: LobbyRecord): LobbySnapshot {
    return {
      id: lobby.id,
      hostUserId: lobby.hostUserId,
      createdAt: lobby.createdAt,
      config: {
        mode: lobby.config.mode,
        mapId: lobby.config.mapId,
        settings: { ...lobby.config.settings },
      },
      members: [...lobby.members.values()].map((member) => ({
        ...member,
        isHost: member.userId === lobby.hostUserId,
      })),
    };
  }

  /** Creates a time-limited lobby invitation from the host to an eligible target user. */
  createInvitation(
    inviter: WsUser,
    target: { id: number; username: string }
  ): LobbyInvitationView {
    this.cleanupExpiredInvitations();

    const lobbyId = this.lobbyIdByUserId.get(inviter.id);
    const lobby = lobbyId ? this.lobbies.get(lobbyId) : undefined;

    if (!lobby) {
      throw new WsException('You are not in a lobby');
    }

    if (lobby.hostUserId !== inviter.id) {
      throw new WsException('Only the host can invite friends');
    }

    if (target.id === inviter.id) {
      throw new WsException('Cannot invite yourself');
    }

    const targetLobby = this.getLobbyForUser(target.id);

    if (targetLobby && targetLobby.members.length > 1)
      throw new WsException('User is already in a lobby with other members');

    if (lobby.members.size >= PLAYER_LIMITS.maxPlayersPerMatch) {
      throw new WsException('Lobby is full');
    }

    const alreadyInvited = [...this.invitations.values()].some(
      (invitation) =>
        invitation.lobbyId === lobby.id && invitation.targetUserId === target.id
    );

    if (alreadyInvited) {
      throw new WsException('Invitation already exists');
    }

    const now = Date.now();

    const invitation: LobbyInvitationRecord = {
      id: randomUUID(),
      lobbyId: lobby.id,
      inviterUserId: inviter.id,
      inviterUsername: inviter.username,
      targetUserId: target.id,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + TIMING_DEFAULTS.lobbyInviteTtlMs).toISOString(),
    };

    this.invitations.set(invitation.id, invitation);

    return this.toInvitationView(invitation);
  }

  /** Purges expired invitations and returns all active pending invitations for the user. */
  getPendingInvitations(userId: number): LobbyInvitationView[] {
    this.cleanupExpiredInvitations();

    return [...this.invitations.values()]
      .filter((invitation) => invitation.targetUserId === userId)
      .map((invitation) => this.toInvitationView(invitation));
  }

  /** Accepts a lobby invitation, auto-leaving any solo lobby and clearing the user's pending invites. */
  acceptInvitation(invitationId: string, user: WsUser): LobbySnapshot {
    this.cleanupExpiredInvitations();

    const invitation = this.invitations.get(invitationId);

    if (!invitation || invitation.targetUserId !== user.id) {
      throw new WsException('Invitation not found');
    }

    const lobby = this.lobbies.get(invitation.lobbyId);

    if (!lobby) {
      throw new WsException('Lobby no longer exists');
    }

    // Idempotent if the user is already in the target lobby.
    if (lobby.members.has(user.id)) {
      this.invitations.delete(invitationId);
      return this.toSnapshot(lobby);
    }

    // Check capacity before leaving the user's current lobby.
    if (lobby.members.size >= PLAYER_LIMITS.maxPlayersPerMatch) {
      throw new WsException('Lobby is full');
    }

    const currentLobbyId = this.lobbyIdByUserId.get(user.id);

    if (currentLobbyId && currentLobbyId !== lobby.id) {
      const currentLobby = this.lobbies.get(currentLobbyId);

      // Only solo lobbies are left automatically; multi-member lobbies require leaving first.
      if (currentLobby && currentLobby.members.size > 1) {
        throw new WsException(
          'Leave your current lobby before accepting this invitation'
        );
      }

      if (currentLobby) {
        currentLobby.members.delete(user.id);

        if (currentLobby.members.size === 0) {
          this.lobbies.delete(currentLobby.id);
        }

        this.notifyMembershipChanged(currentLobby);
      }

      this.lobbyIdByUserId.delete(user.id);
    }

    const member: LobbyMemberRecord = {
      userId: user.id,
      username: user.username,
      joinedAt: new Date().toISOString(),
      color: this.nextAvailableColor(lobby),
    };

    lobby.members.set(user.id, member);
    this.lobbyIdByUserId.set(user.id, lobby.id);
    this.notifyMembershipChanged(lobby);

    // Clear the accepted invitation and any other pending ones for this user.
    this.invitations.delete(invitationId);

    for (const [id, pending] of this.invitations) {
      if (pending.targetUserId === user.id) {
        this.invitations.delete(id);
      }
    }

    return this.toSnapshot(lobby);
  }

  /** Declines and deletes a pending lobby invitation addressed to the user. */
  rejectInvitation(invitationId: string, userId: number): void {
    this.cleanupExpiredInvitations();

    const invitation = this.invitations.get(invitationId);

    if (!invitation || invitation.targetUserId !== userId) {
      throw new WsException('Invitation not found');
    }

    this.invitations.delete(invitationId);
  }

  private nextAvailableColor(lobby: LobbyRecord): PlayerColor {
    const used = new Set([...lobby.members.values()].map((m) => m.color));
    return PLAYER_COLORS.find((color) => !used.has(color)) ?? PLAYER_COLORS[0];
  }

  private notifyMembershipChanged(lobby: LobbyRecord): void {
    const event: LobbyMembershipChangedEvent = {
      lobbyId: lobby.id,
      memberIds: [...lobby.members.keys()],
    };

    for (const listener of this.membershipChangedListeners) {
      try {
        listener(event);
      } catch (error) {
        this.logger.error(
          `Lobby membership listener failed: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
    }
  }

  private cleanupExpiredInvitations(): void {
    const now = Date.now();

    for (const [id, invitation] of this.invitations) {
      if (Date.parse(invitation.expiresAt) <= now) {
        this.invitations.delete(id);
      }
    }
  }

  private toInvitationView(
    invitation: LobbyInvitationRecord
  ): LobbyInvitationView {
    return {
      id: invitation.id,
      lobbyId: invitation.lobbyId,
      inviterUserId: invitation.inviterUserId,
      inviterUsername: invitation.inviterUsername,
      createdAt: invitation.createdAt,
      expiresAt: invitation.expiresAt,
    };
  }
}
