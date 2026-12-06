import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { io, type Socket } from 'socket.io-client';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { TIMING_DEFAULTS } from '@transcendence/shared';

import { PrismaService } from '../src/database/prisma.service.js';
import { GameModule } from '../src/game/game.module.js';
import {
  LobbyService,
  type LobbySnapshot,
} from '../src/lobby/lobby.service.js';

interface TestUser {
  id: number;
  username: string;
}

interface LobbyStatePayload {
  lobby: LobbySnapshot;
  invitations: unknown[];
}

interface MatchmakingStatusPayload {
  mode: 'PUBLIC';
  status: 'SEARCHING' | 'COUNTDOWN' | 'CANCELLED';
  queueId: string;
  lobbyId: string;
  playerCount: number;
  playersInCurrentMatch: number;
  countdownEndsAt?: number;
}

let app: INestApplication;
let jwtService: JwtService;
let lobbyService: LobbyService;
let socketBaseUrl = '';
let previousMapsDirectory: string | undefined;

const activeSockets = new Set<Socket>();
let nextTestUserId = 930_000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForSocketEvent<T>(
  socket: Socket,
  event: string,
  timeoutMs = 5_000,
  predicate: (payload: T) => boolean = () => true
): Promise<T> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;

    const cleanup = () => {
      clearTimeout(timer);
      socket.off(event, onEvent);
      socket.off('connect_error', onConnectError);
    };

    const onEvent = (payload: T) => {
      if (!predicate(payload)) return;
      cleanup();
      resolve(payload);
    };

    const onConnectError = (error: Error) => {
      cleanup();
      reject(new Error(`Socket connection failed: ${error.message}`));
    };

    timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timeout waiting for Socket.IO event "${event}"`));
    }, timeoutMs);

    socket.on(event, onEvent);

    if (event !== 'connect_error') {
      socket.once('connect_error', onConnectError);
    }
  });
}

async function connectAs(
  user: TestUser,
  namespace: 'chat' | 'game',
  sessionId = `browser-${user.id}`
): Promise<Socket> {
  const token = await jwtService.signAsync({
    sub: user.id,
    username: user.username,
    sid: sessionId,
  });

  const socket = io(`${socketBaseUrl}/${namespace}`, {
    autoConnect: false,
    forceNew: true,
    reconnection: false,
    transports: ['websocket'],
    timeout: 5_000,
    extraHeaders: {
      Cookie: `access_token=${token}`,
    },
  });

  activeSockets.add(socket);

  const connected = waitForSocketEvent<void>(socket, 'connect', 8_000);
  socket.connect();
  await connected;

  return socket;
}

function makeUser(label: string): TestUser {
  const id = nextTestUserId++;
  return { id, username: `lobby-e2e-${label}-${id}` };
}

function createTwoMemberLobby(host: TestUser, member: TestUser): LobbySnapshot {
  const lobby = lobbyService.createLobby(host);
  const invitation = lobbyService.createInvitation(host, member);
  lobbyService.acceptInvitation(invitation.id, member);

  const updatedLobby = lobbyService.getLobbyForUser(host.id);
  expect(updatedLobby).not.toBeNull();
  expect(updatedLobby?.id).toBe(lobby.id);
  expect(updatedLobby?.members.map((entry) => entry.userId).sort()).toEqual([
    host.id,
    member.id,
  ]);

  return updatedLobby!;
}

async function syncLobby(socket: Socket): Promise<LobbyStatePayload> {
  const state = waitForSocketEvent<LobbyStatePayload>(
    socket,
    'lobby:state',
    5_000
  );
  socket.emit('lobby:sync');
  return state;
}

beforeAll(async () => {
  previousMapsDirectory = process.env.MAPS_DIR;
  process.env.MAPS_DIR = fileURLToPath(new URL('../maps/', import.meta.url));

  const prismaMock = {
    user: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      update: vi.fn().mockResolvedValue({}),
    },
    friendship: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  };

  const moduleFixture = await Test.createTestingModule({
    imports: [GameModule],
  })
    .overrideProvider(PrismaService)
    .useValue(prismaMock)
    .compile();

  app = moduleFixture.createNestApplication();
  await app.listen(0, '127.0.0.1');

  const address = app.getHttpServer().address() as AddressInfo | null;

  if (!address || typeof address === 'string') {
    throw new Error('Could not determine the E2E server address');
  }

  socketBaseUrl = `http://127.0.0.1:${address.port}`;
  jwtService = app.get(JwtService);
  lobbyService = app.get(LobbyService);
});

afterEach(async () => {
  for (const socket of activeSockets) {
    socket.disconnect();
  }

  activeSockets.clear();

  // Let ChatGateway's one-second presence grace period finish before the next test.
  await delay(TIMING_DEFAULTS.presenceDisconnectGraceMs + 150);
});

afterAll(async () => {
  for (const socket of activeSockets) {
    socket.disconnect();
  }

  activeSockets.clear();

  if (app) {
    await app.close();
  }

  if (previousMapsDirectory === undefined) {
    delete process.env.MAPS_DIR;
  } else {
    process.env.MAPS_DIR = previousMapsDirectory;
  }
});

describe('ChatGateway lobby disconnect E2E', () => {
  it('removes a disconnected member, broadcasts the new lobby and cancels its public matchmaking group', async () => {
    const host = makeUser('host');
    const member = makeUser('member');
    const lobby = createTwoMemberLobby(host, member);

    const hostChatSocket = await connectAs(host, 'chat');
    const memberChatSocket = await connectAs(member, 'chat');
    await Promise.all([syncLobby(hostChatSocket), syncLobby(memberChatSocket)]);

    const hostGameSocket = await connectAs(host, 'game');
    const memberGameSocket = await connectAs(member, 'game');

    const hostCountdown = waitForSocketEvent<MatchmakingStatusPayload>(
      hostGameSocket,
      'game:matchmakingStatus',
      5_000,
      (event) => event.status === 'COUNTDOWN'
    );
    const memberCountdown = waitForSocketEvent<MatchmakingStatusPayload>(
      memberGameSocket,
      'game:matchmakingStatus',
      5_000,
      (event) => event.status === 'COUNTDOWN'
    );

    hostGameSocket.emit('game:matchmaking', {
      mode: 'PUBLIC',
      mapId: 'map1',
    });

    const [hostCountdownStatus, memberCountdownStatus] = await Promise.all([
      hostCountdown,
      memberCountdown,
    ]);

    expect(hostCountdownStatus).toMatchObject({
      mode: 'PUBLIC',
      status: 'COUNTDOWN',
      lobbyId: lobby.id,
      playerCount: 2,
    });
    expect(memberCountdownStatus).toMatchObject({
      mode: 'PUBLIC',
      status: 'COUNTDOWN',
      lobbyId: lobby.id,
      playerCount: 2,
    });

    const lobbyUpdated = waitForSocketEvent<LobbySnapshot>(
      hostChatSocket,
      'lobby:updated',
      5_000,
      (snapshot) => snapshot.members.length === 1
    );
    const hostCancelled = waitForSocketEvent<MatchmakingStatusPayload>(
      hostGameSocket,
      'game:matchmakingStatus',
      5_000,
      (event) => event.status === 'CANCELLED'
    );
    const memberCancelled = waitForSocketEvent<MatchmakingStatusPayload>(
      memberGameSocket,
      'game:matchmakingStatus',
      5_000,
      (event) => event.status === 'CANCELLED'
    );

    memberChatSocket.disconnect();

    const [updatedLobby, hostCancelledStatus, memberCancelledStatus] =
      await Promise.all([lobbyUpdated, hostCancelled, memberCancelled]);

    expect(updatedLobby).toMatchObject({
      id: lobby.id,
      hostUserId: host.id,
      members: [
        expect.objectContaining({
          userId: host.id,
          isHost: true,
        }),
      ],
    });
    expect(hostCancelledStatus).toMatchObject({
      status: 'CANCELLED',
      lobbyId: lobby.id,
    });
    expect(memberCancelledStatus).toMatchObject({
      status: 'CANCELLED',
      lobbyId: lobby.id,
    });
    expect(lobbyService.getLobbyForUser(member.id)).toBeNull();

    // The remaining player is no longer reserved by the cancelled group.
    const nextSearch = waitForSocketEvent<MatchmakingStatusPayload>(
      hostGameSocket,
      'game:matchmakingStatus',
      5_000,
      (event) => event.status === 'SEARCHING'
    );
    hostGameSocket.emit('game:matchmaking', {
      mode: 'PUBLIC',
      mapId: 'map1',
    });

    expect(await nextSearch).toMatchObject({
      mode: 'PUBLIC',
      status: 'SEARCHING',
      playerCount: 1,
      lobbyId: lobby.id,
    });
  }, 15_000);

  it('keeps the member in the lobby when one tab closes or the last tab reconnects during the grace period', async () => {
    const host = makeUser('tabs-host');
    const member = makeUser('tabs-member');
    const lobby = createTwoMemberLobby(host, member);
    const memberSessionId = `browser-${member.id}`;

    const hostSocket = await connectAs(host, 'chat');
    const firstMemberTab = await connectAs(member, 'chat', memberSessionId);
    const secondMemberTab = await connectAs(member, 'chat', memberSessionId);

    await Promise.all([
      syncLobby(hostSocket),
      syncLobby(firstMemberTab),
      syncLobby(secondMemberTab),
    ]);

    const lobbyUpdates: LobbySnapshot[] = [];
    hostSocket.on('lobby:updated', (snapshot: LobbySnapshot) => {
      lobbyUpdates.push(snapshot);
    });

    firstMemberTab.disconnect();
    await delay(TIMING_DEFAULTS.presenceDisconnectGraceMs + 150);

    expect(lobbyUpdates).toHaveLength(0);
    expect(lobbyService.getLobbyForUser(member.id)?.members).toHaveLength(2);

    secondMemberTab.disconnect();

    const reconnectedTab = await connectAs(member, 'chat', memberSessionId);
    await syncLobby(reconnectedTab);
    await delay(TIMING_DEFAULTS.presenceDisconnectGraceMs + 150);

    expect(lobbyUpdates).toHaveLength(0);
    expect(lobbyService.getLobbyForUser(member.id)?.members).toHaveLength(2);
    expect(lobbyService.getLobbyForUser(member.id)?.id).toBe(lobby.id);
  }, 15_000);
});
