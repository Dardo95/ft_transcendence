import type { PrismaService } from '../database/prisma.service.js';
import type { GameTickResult } from '../game/engine/game-engine.js';
import type { GameSession } from '../game/engine/game-state.js';
import type {
  GameManagerService,
  GameTickListener,
} from '../game/sessions/game-manager.service.js';
import { MATCH_XP, MatchRecorderService } from './match-recorder.service.js';

function createPrismaMock() {
  return {
    match: { create: vi.fn().mockReturnValue('match-op') },
    user: { update: vi.fn().mockReturnValue('xp-op') },
    $transaction: vi.fn().mockResolvedValue([]),
  };
}

type PrismaMock = ReturnType<typeof createPrismaMock>;

function player(
  id: string,
  userId?: string,
  eliminatedAtMs?: number,
  isBot = false,
  kills = 0
) {
  return { id, userId, isBot, eliminatedAtMs, kills };
}

function session(overrides: Partial<Record<string, unknown>> = {}) {
  // p1 wins, p3 falls at 61s (last), p2 at 30s (first out).
  const players = [
    player('p1', '1', undefined, false, 2),
    player('p2', '2', 30_000),
    player('p3', '3', 61_000),
  ];
  return {
    id: 'game-1',
    mode: 'PUBLIC',
    board: { id: 'map2' },
    players: new Map(players.map((p) => [p.id, p])),
    startedAtMs: 1_000,
    finishedAtMs: 61_000,
    winnerId: 'p1',
    ...overrides,
  } as unknown as GameSession;
}

describe('MatchRecorderService', () => {
  let prisma: PrismaMock;
  let listener: GameTickListener | undefined;
  let unsubscribe: ReturnType<typeof vi.fn>;
  let service: MatchRecorderService;

  beforeEach(() => {
    prisma = createPrismaMock();
    unsubscribe = vi.fn();
    const gameManager = {
      subscribeToTicks: vi.fn((fn: GameTickListener) => {
        listener = fn;
        return unsubscribe;
      }),
    };
    service = new MatchRecorderService(
      prisma as unknown as PrismaService,
      gameManager as unknown as GameManagerService
    );
  });

  it('records only when a game has just finished', () => {
    const record = vi.spyOn(service, 'record').mockResolvedValue();
    service.onModuleInit();

    listener!(session(), { outcome: null } as unknown as GameTickResult);
    listener!(session(), {
      outcome: { newlyFinished: false },
    } as unknown as GameTickResult);
    expect(record).not.toHaveBeenCalled();

    listener!(session(), {
      outcome: { newlyFinished: true },
    } as unknown as GameTickResult);
    expect(record).toHaveBeenCalledTimes(1);

    service.onModuleDestroy();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('saves a win for the winner and ranks the rest by elimination', async () => {
    await service.record(session());

    const { data } = prisma.match.create.mock.calls[0][0];
    expect(data).toMatchObject({ gameMode: 'PUBLIC', mapId: 'map2' });
    expect(data.players.create).toEqual([
      { userId: 1, result: 'WIN', position: 1, kills: 2 },
      { userId: 2, result: 'LOSS', position: 3, kills: 0 },
      { userId: 3, result: 'LOSS', position: 2, kills: 0 },
    ]);
    expect(data.finishedAt.getTime() - data.createdAt.getTime()).toBe(60_000);

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { xp: { increment: MATCH_XP.WIN } },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { xp: { increment: MATCH_XP.LOSS } },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'match-op',
      'xp-op',
      'xp-op',
      'xp-op',
    ]);
  });

  it('gives a draw only to the players who fell in the final tick', async () => {
    await service.record(
      session({
        winnerId: null,
        players: new Map([
          ['p1', player('p1', '1', 61_000)],
          ['p2', player('p2', '2', 30_000)],
          ['p3', player('p3', '3', 61_000)],
        ]),
      })
    );

    const { data } = prisma.match.create.mock.calls[0][0];
    expect(data.players.create).toEqual([
      { userId: 1, result: 'DRAW', position: 1, kills: 0 },
      { userId: 2, result: 'LOSS', position: 3, kills: 0 },
      { userId: 3, result: 'DRAW', position: 1, kills: 0 },
    ]);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { xp: { increment: MATCH_XP.DRAW } },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { xp: { increment: MATCH_XP.LOSS } },
    });
  });

  it('does not save practice games', async () => {
    await service.record(
      session({
        mode: 'PRACTICE',
        players: new Map([
          ['p1', player('p1', '1')],
          ['bot', player('bot', undefined, undefined, true)],
        ]),
      })
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('never throws when the database fails', async () => {
    prisma.$transaction.mockRejectedValue(new Error('db down'));
    const logError = vi
      .spyOn(
        (service as unknown as { logger: { error: () => void } }).logger,
        'error'
      )
      .mockImplementation(() => undefined);

    await expect(service.record(session())).resolves.toBeUndefined();
    expect(logError).toHaveBeenCalled();
  });
});
