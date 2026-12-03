import type { BombSnapshot, GamePlayerSnapshot } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { increasedHudStats, nextHudGate, type HudGateState } from './hudGate';

function player(
  overrides: Partial<GamePlayerSnapshot> = {}
): GamePlayerSnapshot {
  return {
    id: 'p1',
    displayName: 'P1',
    isBot: false,
    position: { x: 1, y: 1 },
    alive: true,
    bombCapacity: 1,
    blastRadius: 2,
    speed: 4,
    ...overrides,
  };
}

function bomb(overrides: Partial<BombSnapshot> = {}): BombSnapshot {
  return {
    id: 'b1',
    ownerId: 'p1',
    position: { x: 1, y: 1 },
    detonateAt: 1_000,
    blastRadius: 2,
    ...overrides,
  };
}

const BASE: HudGateState = {
  second: 0,
  ownBombs: 0,
  aliveCount: 1,
  localId: 'p1',
  localAlive: true,
  capacity: 1,
  blast: 2,
  speed: 4,
  isOvertime: false,
};

const INPUTS = {
  players: [player()],
  bombs: [],
  localId: 'p1',
  elapsedMs: 0,
  isOvertime: false,
};

describe('nextHudGate', () => {
  it('returns null when nothing visible changed', () => {
    expect(nextHudGate(BASE, INPUTS)).toBeNull();
  });

  describe('increasedHudStats', () => {
    it('reports only the stat that went up', () => {
      const speedUp = { ...BASE, speed: 4.5 };
      const blastUp = { ...BASE, blast: 3 };
      const capacityUp = { ...BASE, capacity: 2 };

      expect(increasedHudStats(BASE, speedUp)).toEqual(['speed']);
      expect(increasedHudStats(BASE, blastUp)).toEqual(['blast']);
      expect(increasedHudStats(BASE, capacityUp)).toEqual(['capacity']);
    });

    it('reports every stat that went up in the same tick', () => {
      const bothUp = { ...BASE, blast: 3, speed: 4.5 };

      expect(increasedHudStats(BASE, bothUp)).toEqual(['blast', 'speed']);
    });

    it('does not treat a stat decrease as a power-up', () => {
      const decreased = { ...BASE, capacity: 0 };

      expect(increasedHudStats(BASE, decreased)).toEqual([]);
    });

    it('returns an empty list when nothing changed', () => {
      expect(increasedHudStats(BASE, BASE)).toEqual([]);
    });
  });

  it('changes when the clock second advances', () => {
    const next = nextHudGate(BASE, { ...INPUTS, elapsedMs: 1_000 });

    expect(next?.second).toBe(1);
  });

  it('changes when an own bomb is placed', () => {
    const next = nextHudGate(BASE, {
      ...INPUTS,
      bombs: [bomb()],
    });

    expect(next?.ownBombs).toBe(1);
  });

  it('counts only bombs owned by the local player', () => {
    const next = nextHudGate(BASE, {
      ...INPUTS,
      bombs: [bomb({ ownerId: 'other' })],
    });

    expect(next).toBeNull();
  });

  it('changes when a player dies', () => {
    const next = nextHudGate(BASE, {
      ...INPUTS,
      players: [player({ alive: false })],
    });

    expect(next?.aliveCount).toBe(0);
    expect(next?.localAlive).toBe(false);
  });

  it('changes when local stats change (power-up)', () => {
    const next = nextHudGate(BASE, {
      ...INPUTS,
      players: [player({ blastRadius: 3 })],
    });

    expect(next?.blast).toBe(3);
  });

  it('changes when the local id is not resolved yet', () => {
    const next = nextHudGate(BASE, {
      ...INPUTS,
      localId: '',
    });

    expect(next?.localId).toBe('');
    expect(next?.capacity).toBe(0);
  });

  it('returns a fresh state (never mutates prev)', () => {
    const next = nextHudGate(BASE, { ...INPUTS, elapsedMs: 2_000 });

    expect(next).not.toBe(BASE);
    expect(BASE.second).toBe(0);
  });

  it('changes when the match enters overtime', () => {
    const next = nextHudGate(BASE, {
      ...INPUTS,
      isOvertime: true,
    });

    expect(next?.isOvertime).toBe(true);
  });

  it('tracks aggregate player stats and bombs in spectator mode (localId null)', () => {
    const initial = nextHudGate(BASE, {
      players: [
        player({ id: 'p1', blastRadius: 2 }),
        player({ id: 'p2', blastRadius: 2 }),
      ],
      bombs: [],
      localId: null,
      elapsedMs: 0,
      isOvertime: false,
    });

    expect(initial?.localId).toBeNull();
    expect(initial?.blast).toBe(4);

    const unchanged = nextHudGate(initial!, {
      players: [
        player({ id: 'p1', blastRadius: 2 }),
        player({ id: 'p2', blastRadius: 2 }),
      ],
      bombs: [],
      localId: null,
      elapsedMs: 500,
      isOvertime: false,
    });
    expect(unchanged).toBeNull();

    const upgraded = nextHudGate(initial!, {
      players: [
        player({ id: 'p1', blastRadius: 2 }),
        player({ id: 'p2', blastRadius: 3 }),
      ],
      bombs: [bomb({ ownerId: 'p2' })],
      localId: null,
      elapsedMs: 500,
      isOvertime: false,
    });
    expect(upgraded?.blast).toBe(5);
    expect(upgraded?.ownBombs).toBe(1);
  });
});
