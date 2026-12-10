import {
  collectPowerUps,
  movePlayerWithCollisions,
  resolveBombExplosions,
  type TerrainType,
} from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

const CORNER_TILES: TerrainType[][] = [
  ['WALL', 'WALL', 'WALL', 'WALL', 'WALL', 'WALL', 'WALL'],
  ['WALL', 'FLOOR', 'FLOOR', 'FLOOR', 'FLOOR', 'FLOOR', 'WALL'],
  ['WALL', 'FLOOR', 'FLOOR', 'WALL', 'FLOOR', 'FLOOR', 'WALL'],
  ['WALL', 'FLOOR', 'FLOOR', 'FLOOR', 'FLOOR', 'FLOOR', 'WALL'],
  ['WALL', 'WALL', 'WALL', 'WALL', 'WALL', 'WALL', 'WALL'],
];

const ROOM_TILES: TerrainType[][] = [
  ['WALL', 'WALL', 'WALL', 'WALL', 'WALL'],
  ['WALL', 'FLOOR', 'FLOOR', 'FLOOR', 'WALL'],
  ['WALL', 'FLOOR', 'DESTRUCTIBLE', 'FLOOR', 'WALL'],
  ['WALL', 'FLOOR', 'FLOOR', 'FLOOR', 'WALL'],
  ['WALL', 'WALL', 'WALL', 'WALL', 'WALL'],
];

describe('@transcendence/shared physics', () => {
  it('moves around a near-corner collision using the server correction', () => {
    const result = movePlayerWithCollisions({
      playerId: 'alice',
      position: { x: 2.65, y: 1.71 },
      speedTilesPerSecond: 3.5,
      priorities: ['right'],
      deltaSeconds: 0.05,
      tiles: CORNER_TILES,
    });

    expect(result.position.x).toBeGreaterThan(2.7);
    expect(result.position.y).toBeLessThan(1.71);
    expect(result.position.y).toBeGreaterThan(1.64);
    expect(result.movementInput.right).toBe(true);
  });

  it('resolves a chain reaction across bombs, even before the second fuse expires', () => {
    const result = resolveBombExplosions({
      tiles: ROOM_TILES,
      nowMs: 100,
      explosionDurationMs: 500,
      bombs: [
        {
          id: 'alice-bomb',
          ownerId: 'alice',
          position: { x: 1, y: 1 },
          detonateAtMs: 100,
          blastRadius: 2,
        },
        {
          id: 'bob-bomb',
          ownerId: 'bob',
          position: { x: 2, y: 1 },
          detonateAtMs: 5_000,
          blastRadius: 1,
        },
      ],
    });

    expect(result.detonatedBombIds).toEqual(['alice-bomb', 'bob-bomb']);
    expect(result.explosions.map((explosion) => explosion.ownerId)).toEqual([
      'alice',
      'bob',
    ]);
  });

  it('does not collect a power-up while the hitbox touches an active flame', () => {
    const result = collectPowerUps({
      players: [
        {
          id: 'alice',
          position: { x: 2.2, y: 2.5 },
          alive: true,
          bombCapacity: 1,
          blastRadius: 1,
          speed: 3.5,
        },
      ],
      powerUps: [
        {
          id: 'power-up-1',
          type: 'EXTRA_BOMB',
          position: { x: 2, y: 2 },
        },
      ],
      explosions: [
        {
          id: 'flame',
          ownerId: 'bob',
          cells: [{ x: 1, y: 2 }],
          expiresAtMs: 2_000,
        },
      ],
      nowMs: 1_000,
      maxBombCapacity: 5,
      maxBlastRadius: 8,
      maxSpeed: 7,
      speedIncrement: 0.5,
    });

    expect(result.collected).toEqual([]);
    expect(result.remainingPowerUpIds).toEqual(['power-up-1']);
    expect(result.players[0].bombCapacity).toBe(1);
  });

  it('collects and applies upgrades with consumer-specific speed units', () => {
    const result = collectPowerUps({
      players: [
        {
          id: 'alice',
          position: { x: 2.5, y: 2.5 },
          alive: true,
          bombCapacity: 1,
          blastRadius: 1,
          speed: 1,
        },
      ],
      powerUps: [
        {
          id: 'power-up-1',
          type: 'SPEED',
          position: { x: 2, y: 2 },
        },
      ],
      explosions: [],
      nowMs: 1_000,
      maxBombCapacity: 5,
      maxBlastRadius: 8,
      maxSpeed: 9,
      speedIncrement: 1,
    });

    expect(result.collected).toEqual([
      { powerUpId: 'power-up-1', playerId: 'alice', type: 'SPEED' },
    ]);
    expect(result.players[0].speed).toBe(2);
    expect(result.remainingPowerUpIds).toEqual([]);
  });
});
