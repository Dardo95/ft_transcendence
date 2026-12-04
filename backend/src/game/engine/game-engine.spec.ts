import { describe, expect, it } from 'vitest';

import { GAME_DEFAULTS } from '../config/game-defaults.js';
import { parseMapText } from '../maps/map-loader.js';
import { placeBomb } from './bomb-system.js';
import { createGameSession } from './game-session.factory.js';
import { setPlayerMovementInput } from './movement-system.js';
import { GameEngine } from './game-engine.js';

const FUSE_MS = GAME_DEFAULTS.defaultFuseTime * 1000;

const MAP_TEXT = [
  '#######',
  '#1.+.2#',
  '#.#.#.#',
  '#.....#',
  '#3...4#',
  '#######',
].join('\n');

const TRAPPED_MAP_TEXT = [
  '#######',
  '#1#..2#',
  '##....#',
  '#.....#',
  '#3...4#',
  '#######',
].join('\n');

function createSession(mapText = MAP_TEXT) {
  const map = parseMapText('test-map', mapText);

  return createGameSession({
    id: 'game-engine-test',
    mode: 'PRIVATE',
    map,
    players: [
      { id: 'alice', displayName: 'Alice' },
      { id: 'bob', displayName: 'Bob' },
    ],
    nowMs: 1000,
  });
}

describe('GameEngine', () => {
  it('starts the game when the countdown finishes', () => {
    const engine = new GameEngine();
    const session = createSession();

    const beforeStart = engine.tick(session, 3999, 0.05);

    expect(beforeStart.started).toBe(false);
    expect(session.status).toBe('COUNTDOWN');

    const start = engine.tick(session, 4000, 0.05);

    expect(start.started).toBe(true);
    expect(session.status).toBe('RUNNING');
    expect(session.startedAtMs).toBe(4000);
  });

  it('coordinates continuous movement', () => {
    const engine = new GameEngine();
    const session = createSession();

    engine.tick(session, 4000, 0.05);

    setPlayerMovementInput(session, 'alice', {
      up: false,
      down: false,
      left: false,
      right: true,
    });

    engine.tick(session, 4050, 0.05);

    const position = session.players.get('alice')!.position;

    expect(position.x).toBeCloseTo(
      1.5 + GAME_DEFAULTS.defaultSpeedTilesPerSecond * 0.05,
      10
    );
    expect(position.y).toBeCloseTo(1.5, 10);
  });

  it('coordinates bomb detonation and victory', () => {
    const engine = new GameEngine();
    const session = createSession();

    engine.tick(session, 4000, 0.05);

    const placement = placeBomb(session, 'alice', 'bomb-alice', 4000);

    expect(placement.success).toBe(true);

    const result = engine.tick(session, 4000 + FUSE_MS, 0.05);

    expect(result.explosions?.detonatedBombIds).toContain('bomb-alice');

    expect(session.players.get('alice')!.alive).toBe(false);
    expect(session.players.get('bob')!.alive).toBe(true);

    expect(session.status).toBe('FINISHED');
    expect(session.winnerId).toBe('bob');

    expect(result.outcome?.newlyFinished).toBe(true);
  });

  it('keeps a trapped player on their bomb until it detonates', () => {
    const engine = new GameEngine();
    const session = createSession(TRAPPED_MAP_TEXT);

    const start = engine.tick(session, 4000, 0.05);

    expect(start.started).toBe(true);
    expect(session.status).toBe('RUNNING');

    const alice = session.players.get('alice')!;

    const initialPosition = { ...alice.position };

    const placement = placeBomb(session, 'alice', 'bomb-alice', 4000);

    expect(placement.success).toBe(true);
    expect(session.bombs.has('bomb-alice')).toBe(true);
    expect(alice.activeBombIds.has('bomb-alice')).toBe(true);

    const blockedDirections = [
      {
        up: true,
        down: false,
        left: false,
        right: false,
      },
      {
        up: false,
        down: false,
        left: false,
        right: true,
      },
      {
        up: false,
        down: true,
        left: false,
        right: false,
      },
      {
        up: false,
        down: false,
        left: true,
        right: false,
      },
    ];

    let nowMs = 4050;

    for (const direction of blockedDirections) {
      expect(setPlayerMovementInput(session, 'alice', direction)).toEqual({
        success: true,
      });

      for (let attempt = 0; attempt < 4; attempt++) {
        const result = engine.tick(session, nowMs, 0.05);

        expect(result.explosions?.detonatedBombIds ?? []).not.toContain(
          'bomb-alice'
        );

        nowMs += 50;
      }
    }

    expect(Math.floor(alice.position.x)).toBe(Math.floor(initialPosition.x));

    expect(Math.floor(alice.position.y)).toBe(Math.floor(initialPosition.y));

    expect(Number.isFinite(alice.position.x)).toBe(true);
    expect(Number.isFinite(alice.position.y)).toBe(true);

    expect(alice.alive).toBe(true);
    expect(session.status).toBe('RUNNING');
    expect(session.bombs.has('bomb-alice')).toBe(true);
    expect(alice.activeBombIds.has('bomb-alice')).toBe(true);

    // IMPORTANTE: tick necesita los tres argumentos:
    // session, nowMs y deltaSeconds.
    const detonation = engine.tick(session, 4000 + FUSE_MS, 0.05);

    expect(detonation.explosions).not.toBeNull();

    expect(detonation.explosions!.detonatedBombIds).toContain('bomb-alice');

    expect(detonation.explosions!.killedPlayerIds).toContain('alice');

    expect(alice.alive).toBe(false);
    expect(session.players.get('bob')!.alive).toBe(true);

    expect(session.status).toBe('FINISHED');
    expect(session.winnerId).toBe('bob');

    expect(session.bombs.size).toBe(0);
    expect(alice.activeBombIds.size).toBe(0);

    expect(session.explosions.size).toBeGreaterThan(0);

    expect(detonation.outcome?.finished).toBe(true);
    expect(detonation.outcome?.newlyFinished).toBe(true);
    expect(detonation.outcome?.winnerId).toBe('bob');
  });

  it('does not update a finished game', () => {
    const engine = new GameEngine();
    const session = createSession();

    engine.tick(session, 4000, 0.05);

    session.status = 'FINISHED';
    session.winnerId = 'alice';

    const previousPosition = {
      ...session.players.get('alice')!.position,
    };

    const result = engine.tick(session, 4050, 0.05);

    expect(result.explosions).toBeNull();
    expect(result.outcome).toBeNull();

    expect(session.players.get('alice')!.position).toEqual(previousPosition);
  });
});
