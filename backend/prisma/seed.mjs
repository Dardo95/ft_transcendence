import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Demo1234!';

// Mirrors MATCH_XP in backend/src/stats/match-recorder.service.ts so every
// seeded account's XP matches the exact sum of its seeded matches.
const MATCH_XP = {
  WIN: 40,
  DRAW: 20,
  LOSS: 5,
};

const demoUsers = [
  {
    username: 'ozamora-',
    email: 'ozamora-@example.com',
    legacyEmail: 'demo2@example.com',
    avatarUrl: '/api/uploads/avatars/member1.jpg',
    oauthProvider: null,
    oauthId: null,
    createdAt: new Date('2026-10-20T18:00:00.000Z'),
  },
  {
    username: 'brivera',
    email: 'brivera@example.com',
    legacyEmail: 'demo1@example.com',
    avatarUrl: '/api/uploads/avatars/member2.png',
    oauthProvider: null,
    oauthId: null,
    createdAt: new Date('2026-10-20T18:00:00.000Z'),
  },
  {
    username: 'raperez-',
    email: 'raperez-@example.com',
    legacyEmail: 'demo3@example.com',
    avatarUrl: '/api/uploads/avatars/member3.jpg',
    oauthProvider: null,
    oauthId: null,
    createdAt: new Date('2026-10-20T18:00:00.000Z'),
  },
  {
    username: 'enogueir',
    email: 'enogueir@example.com',
    legacyEmail: 'demo4@example.com',
    avatarUrl: '/api/uploads/avatars/member4.jpg',
    oauthProvider: null,
    oauthId: null,
    createdAt: new Date('2026-10-20T18:00:00.000Z'),
  },
  {
    username: 'nsantand',
    email: 'nsantand@example.com',
    legacyEmail: 'demo5@example.com',
    avatarUrl: '/api/uploads/avatars/default.jpg',
    oauthProvider: null,
    oauthId: null,
    createdAt: new Date('2026-11-01T18:00:00.000Z'),
  },
  {
    username: 'testuser',
    email: 'testuser@example.com',
    legacyEmail: 'demo6@example.com',
    avatarUrl: '/api/uploads/avatars/default.jpg',
    oauthProvider: null,
    oauthId: null,
    createdAt: new Date('2026-11-01T18:00:00.000Z'),
  },
];

const demoFriendships = [
  ['ozamora-', 'brivera'],
  ['ozamora-', 'raperez-'],
  ['ozamora-', 'enogueir'],
  ['ozamora-', 'nsantand'],
  ['ozamora-', 'testuser'],
  ['brivera', 'raperez-'],
  ['brivera', 'enogueir'],
  ['brivera', 'nsantand'],
  ['brivera', 'testuser'],
  ['raperez-', 'enogueir'],
  ['raperez-', 'testuser'],
  ['enogueir', 'testuser'],
];

const p = (username, result, position, kills) => ({
  username,
  result,
  position,
  kills,
});

// Fixed dates and realistic 2-4 player outcomes so the seed is reproducible
// and every player's XP matches their match history (testuser/testuser2 stay at 0).
const demoMatches = [
  {
    gameMode: 'PUBLIC',
    mapId: 'map1',
    legacyMapId: 'seed-demo-1',
    finishedAt: new Date('2026-10-20T18:00:00.000Z'),
    durationSec: 95,
    players: [p('brivera', 'WIN', 1, 1), p('ozamora-', 'LOSS', 2, 0)],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map2',
    legacyMapId: 'seed-demo-2',
    finishedAt: new Date('2026-10-21T18:00:00.000Z'),
    durationSec: 142,
    players: [
      p('brivera', 'WIN', 1, 2),
      p('raperez-', 'LOSS', 2, 1),
      p('enogueir', 'LOSS', 3, 0),
      p('nsantand', 'LOSS', 4, 0),
    ],
  },
  {
    gameMode: 'PRIVATE',
    mapId: 'map3',
    legacyMapId: 'seed-demo-3',
    finishedAt: new Date('2026-10-22T18:00:00.000Z'),
    durationSec: 78,
    players: [
      p('ozamora-', 'WIN', 1, 2),
      p('brivera', 'LOSS', 2, 1),
      p('raperez-', 'LOSS', 3, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map1',
    legacyMapId: 'seed-demo-4',
    finishedAt: new Date('2026-10-23T18:00:00.000Z'),
    durationSec: 168,
    players: [
      p('ozamora-', 'WIN', 1, 3),
      p('enogueir', 'LOSS', 2, 0),
      p('brivera', 'LOSS', 3, 0),
      p('raperez-', 'LOSS', 4, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map2',
    legacyMapId: 'seed-demo-5',
    finishedAt: new Date('2026-10-24T18:00:00.000Z'),
    durationSec: 121,
    players: [
      p('raperez-', 'WIN', 1, 2),
      p('enogueir', 'LOSS', 2, 1),
      p('ozamora-', 'LOSS', 3, 0),
    ],
  },
  {
    gameMode: 'PRIVATE',
    mapId: 'map3',
    legacyMapId: 'seed-demo-6',
    finishedAt: new Date('2026-10-25T18:00:00.000Z'),
    durationSec: 186,
    players: [
      p('enogueir', 'WIN', 1, 2),
      p('brivera', 'LOSS', 2, 1),
      p('nsantand', 'LOSS', 3, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map1',
    finishedAt: new Date('2026-10-26T18:15:00.000Z'),
    durationSec: 154,
    players: [
      p('ozamora-', 'WIN', 1, 2),
      p('raperez-', 'LOSS', 2, 1),
      p('enogueir', 'LOSS', 3, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map1',
    finishedAt: new Date('2026-10-27T19:00:00.000Z'),
    durationSec: 192,
    players: [
      p('ozamora-', 'DRAW', 1, 1),
      p('brivera', 'DRAW', 1, 1),
      p('raperez-', 'LOSS', 3, 1),
      p('enogueir', 'LOSS', 4, 0),
    ],
  },
  {
    gameMode: 'PRIVATE',
    mapId: 'map2',
    finishedAt: new Date('2026-10-28T20:10:00.000Z'),
    durationSec: 134,
    players: [
      p('raperez-', 'WIN', 1, 2),
      p('ozamora-', 'LOSS', 2, 1),
      p('brivera', 'LOSS', 3, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map1',
    finishedAt: new Date('2026-10-29T18:45:00.000Z'),
    durationSec: 112,
    players: [
      p('brivera', 'WIN', 1, 2),
      p('enogueir', 'LOSS', 2, 1),
      p('raperez-', 'LOSS', 3, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map3',
    finishedAt: new Date('2026-10-30T17:30:00.000Z'),
    durationSec: 164,
    players: [
      p('ozamora-', 'WIN', 1, 2),
      p('brivera', 'LOSS', 2, 1),
      p('enogueir', 'LOSS', 3, 0),
      p('nsantand', 'LOSS', 4, 0),
    ],
  },
  {
    gameMode: 'PUBLIC',
    mapId: 'map3',
    finishedAt: new Date('2026-10-30T17:35:00.000Z'),
    durationSec: 84,
    players: [
      p('ozamora-', 'WIN', 1, 2),
      p('brivera', 'LOSS', 2, 1),
      p('enogueir', 'LOSS', 3, 0),
      p('nsantand', 'LOSS', 4, 0),
    ],
  },
  {
    gameMode: 'PRIVATE',
    mapId: 'map2',
    finishedAt: new Date('2026-11-01T19:20:00.000Z'),
    durationSec: 147,
    players: [
      p('enogueir', 'WIN', 1, 2),
      p('raperez-', 'LOSS', 2, 1),
      p('ozamora-', 'LOSS', 3, 0),
    ],
  },
];

function computeSeedXpByUsername(matches) {
  const totals = new Map();

  for (const match of matches) {
    for (const player of match.players) {
      const earned = MATCH_XP[player.result] ?? 0;
      totals.set(player.username, (totals.get(player.username) ?? 0) + earned);
    }
  }

  return totals;
}

async function upsertUser({
  username,
  email,
  legacyEmail,
  xp,
  avatarUrl,
  oauthProvider,
  oauthId,
  createdAt,
}) {
  const password = await argon2.hash(DEMO_PASSWORD);

  // Rename the previous demo account in place (same id, xp, friendships and
  // matches) instead of creating a duplicate. Once renamed, the next run
  // finds it by its new email.
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, ...(legacyEmail ? [{ email: legacyEmail }] : [])],
    },
    select: { id: true },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        username,
        email,
        password,
        avatarUrl,
        xp,
        oauthProvider,
        oauthId,
        createdAt,
      },
      select: { id: true, username: true },
    });
  }

  return prisma.user.create({
    data: {
      username,
      email,
      password,
      xp,
      avatarUrl,
      oauthProvider,
      oauthId,
      createdAt,
    },
    select: { id: true, username: true },
  });
}

async function ensureFriendship(requesterId, addresseeId) {
  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { requesterId, addresseeId },
        { requesterId: addresseeId, addresseeId: requesterId },
      ],
    },
  });

  if (existing) {
    if (existing.status !== 'ACCEPTED') {
      await prisma.friendship.update({
        where: { id: existing.id },
        data: { status: 'ACCEPTED' },
      });
    }
    return;
  }

  await prisma.friendship.create({
    data: { requesterId, addresseeId, status: 'ACCEPTED' },
  });
}

async function ensureMatch(match, idByUsername) {
  const createdAt = new Date(
    match.finishedAt.getTime() - match.durationSec * 1000
  );
  const playerRows = match.players.map((player) => ({
    userId: idByUsername.get(player.username),
    kills: player.kills,
    position: player.position,
    result: player.result,
  }));

  const existing = await prisma.match.findFirst({
    where: {
      OR: [
        { mapId: match.mapId, finishedAt: match.finishedAt },
        ...(match.legacyMapId ? [{ mapId: match.legacyMapId }] : []),
      ],
    },
    select: { id: true },
  });

  if (existing) {
    // Re-sync metadata and player rows so re-running `make seed` updates
    // older 2-player demo rows cleanly without duplicating matches.
    await prisma.match.update({
      where: { id: existing.id },
      data: {
        gameMode: match.gameMode,
        mapId: match.mapId,
        createdAt,
        finishedAt: match.finishedAt,
        players: {
          deleteMany: {},
          create: playerRows,
        },
      },
    });
    return;
  }

  await prisma.match.create({
    data: {
      gameMode: match.gameMode,
      mapId: match.mapId,
      createdAt,
      finishedAt: match.finishedAt,
      players: {
        create: playerRows,
      },
    },
  });
}

async function main() {
  const xpByUsername = computeSeedXpByUsername(demoMatches);
  const users = [];

  for (const demo of demoUsers) {
    users.push(
      await upsertUser({
        ...demo,
        xp: xpByUsername.get(demo.username) ?? 0,
      })
    );
  }

  const idByUsername = new Map(users.map((user) => [user.username, user.id]));

  for (const [a, b] of demoFriendships) {
    await ensureFriendship(idByUsername.get(a), idByUsername.get(b));
  }

  for (const match of demoMatches) {
    await ensureMatch(match, idByUsername);
  }

  console.log(
    `Seed OK: ${users.length} users, ${demoFriendships.length} friendships, ${demoMatches.length} matches`
  );
  console.log(`Login: ${demoUsers[0].email} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
