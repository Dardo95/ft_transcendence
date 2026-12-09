import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { StatsService } from './stats.service.js';

function createPrismaMock() {
  return {
    user: { findUnique: vi.fn(), findMany: vi.fn() },
    matchPlayer: { findMany: vi.fn() },
    match: { count: vi.fn(), findMany: vi.fn() },
  };
}

type PrismaMock = ReturnType<typeof createPrismaMock>;

describe('StatsService', () => {
  let prisma: PrismaMock;
  let service: StatsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new StatsService(prisma as unknown as PrismaService);
  });

  describe('getByUserId', () => {
    it('throws when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getByUserId(99)).rejects.toBeInstanceOf(
        NotFoundException
      );
    });

    it('aggregates wins, losses and draws separately', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'brivera',
        xp: 0,
      });

      prisma.matchPlayer.findMany.mockResolvedValue([
        {
          kills: 5,
          result: 'WIN',
        },
        {
          kills: 4,
          result: 'DRAW',
        },
        {
          kills: 4,
          result: 'LOSS',
        },
        {
          kills: 2,
          result: null,
        },
      ]);

      await expect(service.getByUserId(1)).resolves.toEqual({
        userId: 1,
        username: 'brivera',
        matches: 4,
        wins: 1,
        losses: 2,
        draws: 1,
        kills: 15,
        winRate: 0.25,
        xp: 0,
      });

      expect(prisma.matchPlayer.findMany).toHaveBeenCalledWith({
        where: { userId: 1 },
        select: {
          kills: true,
          result: true,
        },
      });
    });

    it('returns a zero win rate when there are no matches', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 6,
        username: 'nsantand',
        xp: 0,
      });

      prisma.matchPlayer.findMany.mockResolvedValue([]);

      await expect(service.getByUserId(6)).resolves.toMatchObject({
        matches: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        kills: 0,
        winRate: 0,
      });
    });
  });

  describe('getByUsername', () => {
    it('looks the user up by username and throws when missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getByUsername('ghost')).rejects.toBeInstanceOf(
        NotFoundException
      );

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { username: 'ghost' },
        select: { id: true, username: true, xp: true },
      });
    });
  });

  describe('getMatches', () => {
    it('returns DRAW for a player in a drawn match', async () => {
      const finishedAt = new Date('2026-10-22T18:00:00.000Z');

      prisma.match.count.mockResolvedValue(4);
      prisma.match.findMany.mockResolvedValue([
        {
          id: 3,
          gameMode: 'PUBLIC',
          mapId: 'map3',
          createdAt: finishedAt,
          finishedAt,
          players: [
            {
              userId: 2,
              kills: 6,
              position: 1,
              result: 'WIN',
              user: { username: 'ozamora-' },
            },
            {
              userId: 1,
              kills: 4,
              position: 2,
              result: 'DRAW',
              user: { username: 'brivera' },
            },
          ],
        },
      ]);

      await expect(
        service.getMatches(1, { page: 2, limit: 5 })
      ).resolves.toEqual({
        data: [
          {
            matchId: 3,
            gameMode: 'PUBLIC',
            mapId: 'map3',
            createdAt: finishedAt,
            finishedAt,
            result: 'DRAW',
            kills: 4,
            position: 2,
            players: [
              {
                username: 'ozamora-',
                result: 'WIN',
                kills: 6,
                position: 1,
              },
              {
                username: 'brivera',
                result: 'DRAW',
                kills: 4,
                position: 2,
              },
            ],
          },
        ],
        total: 4,
        page: 2,
        limit: 5,
      });

      expect(prisma.match.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { players: { some: { userId: 1 } } },
          skip: 5,
          take: 5,
        })
      );
    });

    it('uses page 1 and limit 10 by default', async () => {
      prisma.match.count.mockResolvedValue(0);
      prisma.match.findMany.mockResolvedValue([]);

      await expect(service.getMatches(1, {})).resolves.toEqual({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
      });

      expect(prisma.match.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 10 })
      );
    });
  });

  describe('getGlobalStats', () => {
    it('aggregates arena totals, top map and ranked active players', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 1, username: 'ozamora-', avatarUrl: null, xp: 160 },
        { id: 2, username: 'brivera', avatarUrl: null, xp: 120 },
        { id: 3, username: 'testuser', avatarUrl: null, xp: 0 },
      ]);
      prisma.match.findMany.mockResolvedValue([
        { mapId: 'map1' },
        { mapId: 'map2' },
        { mapId: 'map1' },
      ]);
      prisma.matchPlayer.findMany.mockResolvedValue([
        { userId: 1, kills: 3, result: 'WIN' },
        { userId: 2, kills: 1, result: 'LOSS' },
        { userId: 2, kills: 2, result: 'WIN' },
        { userId: 1, kills: 1, result: 'WIN' },
      ]);

      const global = await service.getGlobalStats();
      expect(global).toMatchObject({
        totalPlayers: 3,
        totalMatches: 3,
        totalKills: 7,
        topMapId: 'map1',
      });
      expect(
        global.leaderboard.map((e) => [e.rank, e.username, e.wins])
      ).toEqual([
        [1, 'ozamora-', 2],
        [2, 'brivera', 1],
      ]);
    });
  });
});
