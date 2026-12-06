import { describe, expect, it } from 'vitest';

import { GAME_DEFAULTS } from '../config/game-defaults.js';
import { parseMapText } from '../maps/map-loader.js';
import { placeBomb } from './bomb-system.js';
import { createGameSession } from './game-session.factory.js';
import { updateBombsAndExplosions } from './explosion-system.js';
import { getTerrainAt } from './game-board.js';

const FUSE_MS = GAME_DEFAULTS.defaultFuseTime * 1000;

const MAP_TEXT = [
  '#########',
  '#1.+...2#',
  '#.......#',
  '#.......#',
  '#3.....4#',
  '#########',
].join('\n');

function createRunningSession() {
  const map = parseMapText('test-map', MAP_TEXT);

  const session = createGameSession({
    id: 'game-test',
    mode: 'PRIVATE',
    map,
    players: [
      { id: 'alice', displayName: 'Alice' },
      { id: 'bob', displayName: 'Bob' },
    ],
  });

  session.status = 'RUNNING';

  return session;
}

describe('updateBombsAndExplosions', () => {
  it('does not detonate a bomb before its timer expires', () => {
    const session = createRunningSession();

    placeBomb(session, 'alice', 'bomb-1', 1000);

    const result = updateBombsAndExplosions(session, 1000 + FUSE_MS - 1);

    expect(result.detonatedBombIds).toEqual([]);
    expect(session.bombs.has('bomb-1')).toBe(true);
    expect(session.explosions.size).toBe(0);
  });

  it('keeps the player alive on top of their bomb until it detonates', () => {
    const session = createRunningSession();

    const placement = placeBomb(session, 'alice', 'bomb-1', 1000);

    expect(placement.success).toBe(true);

    const alice = session.players.get('alice')!;
    const bomb = session.bombs.get('bomb-1')!;

    // Alice puede permanecer encima de la bomba mientras está activa.
    expect(bomb.passThroughPlayerIds.has('alice')).toBe(true);
    expect(alice.alive).toBe(true);
    expect(alice.activeBombIds.has('bomb-1')).toBe(true);

    // Justo antes de agotarse la mecha, Alice sigue viva.
    const beforeDetonation = updateBombsAndExplosions(
      session,
      1000 + FUSE_MS - 1
    );

    expect(beforeDetonation.detonatedBombIds).toEqual([]);
    expect(beforeDetonation.killedPlayerIds).toEqual([]);
    expect(session.bombs.has('bomb-1')).toBe(true);
    expect(alice.alive).toBe(true);

    // En el instante de la detonación, Alice recibe el daño.
    const atDetonation = updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(atDetonation.detonatedBombIds).toEqual(['bomb-1']);
    expect(atDetonation.killedPlayerIds).toEqual(['alice']);

    expect(alice.alive).toBe(false);
    expect(session.bombs.has('bomb-1')).toBe(false);
    expect(alice.activeBombIds.size).toBe(0);
    expect(session.explosions.size).toBeGreaterThan(0);
  });

  it('detonates the bomb and destroys a destructible wall', () => {
    const session = createRunningSession();

    // Ensure the blast reaches the destructible wall at (3, 1) and would pass
    // through to (4, 1) if the wall did not stop the flame.
    session.players.get('alice')!.blastRadius =
      GAME_DEFAULTS.defaultBlastRadius + 2;

    placeBomb(session, 'alice', 'bomb-1', 1000);

    const result = updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(result.detonatedBombIds).toEqual(['bomb-1']);

    expect(result.destroyedWalls).toContainEqual({
      x: 3,
      y: 1,
    });

    expect(getTerrainAt(session.board, 3, 1)).toBe('FLOOR');

    // El fuego no atraviesa el muro destruido
    // durante la misma resolución de la explosión.
    const explosion = [...session.explosions.values()][0];

    expect(explosion.cells).toContainEqual({ x: 3, y: 1 });
    expect(explosion.cells).not.toContainEqual({ x: 4, y: 1 });

    expect(session.bombs.size).toBe(0);
    expect(session.players.get('alice')!.activeBombIds.size).toBe(0);

    expect(result.killedPlayerIds).toContain('alice');
    expect(session.players.get('alice')!.alive).toBe(false);
  });

  it('triggers another bomb in a chain reaction', () => {
    const session = createRunningSession();

    // Bob coloca una bomba en la casilla contigua a Alice.
    session.players.get('bob')!.position = {
      x: 2.5,
      y: 1.5,
    };

    placeBomb(session, 'bob', 'bomb-bob', 1001);
    placeBomb(session, 'alice', 'bomb-alice', 1000);

    // La bomba de Bob aún no habría agotado su tiempo,
    // pero la explosión de Alice la alcanza.
    const result = updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(result.detonatedBombIds).toContain('bomb-alice');
    expect(result.detonatedBombIds).toContain('bomb-bob');

    expect(session.bombs.size).toBe(0);

    expect(session.players.get('alice')!.activeBombIds.size).toBe(0);

    expect(session.players.get('bob')!.activeBombIds.size).toBe(0);

    // Each one dies in the other's flames: both get the kill.
    expect(session.players.get('alice')!.kills).toBe(1);
    expect(session.players.get('bob')!.kills).toBe(1);
  });

  it("gives the kill to the bomb's owner", () => {
    const session = createRunningSession();
    const alice = session.players.get('alice')!;
    const bob = session.players.get('bob')!;

    placeBomb(session, 'alice', 'bomb-1', 1000);

    // Alice walks away and Bob stands next to her bomb.
    alice.position = { x: 4.5, y: 3.5 };
    bob.position = { x: 2.5, y: 1.5 };

    updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(alice.alive).toBe(true);
    expect(bob.alive).toBe(false);
    expect(alice.kills).toBe(1);
    expect(bob.kills).toBe(0);
  });

  it('does not count a suicide as a kill', () => {
    const session = createRunningSession();
    const alice = session.players.get('alice')!;

    placeBomb(session, 'alice', 'bomb-1', 1000);

    updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(alice.alive).toBe(false);
    expect(alice.kills).toBe(0);
  });

  it('handles simultaneous overlapping explosions without duplicating deaths', () => {
    const session = createRunningSession();

    // Alice y Bob colocan bombas en casillas contiguas.
    session.players.get('bob')!.position = {
      x: 2.5,
      y: 1.5,
    };

    const alicePlacement = placeBomb(session, 'alice', 'bomb-alice', 1000);

    const bobPlacement = placeBomb(session, 'bob', 'bomb-bob', 1000);

    expect(alicePlacement.success).toBe(true);
    expect(bobPlacement.success).toBe(true);

    const alice = session.players.get('alice')!;
    const bob = session.players.get('bob')!;

    expect(session.bombs.size).toBe(2);
    expect(alice.activeBombIds.size).toBe(1);
    expect(bob.activeBombIds.size).toBe(1);

    // Las dos bombas llegan a su instante de detonación simultáneamente.
    // Ambas explosiones alcanzan las casillas de los dos jugadores.
    const detonationTime = 1000 + FUSE_MS;

    const result = updateBombsAndExplosions(session, detonationTime);

    // Las dos bombas deben procesarse exactamente una vez.
    expect(result.detonatedBombIds).toEqual(['bomb-alice', 'bomb-bob']);

    expect(result.detonatedBombIds).toHaveLength(2);

    // Aunque ambos jugadores reciben daño de varias explosiones,
    // cada uno debe aparecer una única vez en las bajas.
    expect(result.killedPlayerIds).toEqual(['alice', 'bob']);

    expect(new Set(result.killedPlayerIds).size).toBe(
      result.killedPlayerIds.length
    );

    expect(alice.alive).toBe(false);
    expect(bob.alive).toBe(false);

    // Todas las bombas deben desaparecer y liberar su capacidad.
    expect(session.bombs.size).toBe(0);
    expect(alice.activeBombIds.size).toBe(0);
    expect(bob.activeBombIds.size).toBe(0);

    // Se mantienen las dos explosiones independientes.
    expect(session.explosions.size).toBe(2);

    // Una actualización posterior no debe volver a detonar
    // las mismas bombas ni registrar nuevamente las bajas.
    const repeatedUpdate = updateBombsAndExplosions(
      session,
      detonationTime + 1
    );

    expect(repeatedUpdate.detonatedBombIds).toEqual([]);
    expect(repeatedUpdate.killedPlayerIds).toEqual([]);
    expect(session.bombs.size).toBe(0);
    expect(alice.alive).toBe(false);
    expect(bob.alive).toBe(false);
  });

  it('keeps flames active and kills a player who enters them', () => {
    const session = createRunningSession();

    placeBomb(session, 'alice', 'bomb-1', 1000);

    updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(session.explosions.size).toBeGreaterThan(0);

    // Bob entra en una casilla que sigue en llamas.
    session.players.get('bob')!.position = {
      x: 2.5,
      y: 1.5,
    };

    const result = updateBombsAndExplosions(session, 1000 + FUSE_MS + 100);

    expect(result.killedPlayerIds).toContain('bob');
    expect(session.players.get('bob')!.alive).toBe(false);
    expect(session.players.get('alice')!.kills).toBe(1);
  });

  it('removes expired flames', () => {
    const session = createRunningSession();

    placeBomb(session, 'alice', 'bomb-1', 1000);

    const detonationTime = 1000 + FUSE_MS;

    updateBombsAndExplosions(session, detonationTime);

    // Posición que habría sido alcanzada por la explosión.
    session.players.get('bob')!.position = {
      x: 2.5,
      y: 1.5,
    };

    const result = updateBombsAndExplosions(
      session,
      detonationTime + GAME_DEFAULTS.explosionDurationMs
    );

    expect(session.explosions.size).toBe(0);
    expect(result.killedPlayerIds).not.toContain('bob');
    expect(session.players.get('bob')!.alive).toBe(true);
  });

  it('stops explosion rays on WALL (#) and INDESTRUCTIBLE (X) tiles without destroying them', () => {
    const map = parseMapText(
      'wall-indestructible-test',
      ['#######', '#1...2#', '#.X.X.#', '#3...4#', '#######'].join('\n')
    );
    const session = createGameSession({
      id: 'game-wall-explosion',
      mode: 'PRIVATE',
      map,
      players: [
        { id: 'alice', displayName: 'Alice' },
        { id: 'bob', displayName: 'Bob' },
      ],
      nowMs: 1000,
    });
    session.status = 'RUNNING';
    session.players.get('alice')!.blastRadius = 3;

    placeBomb(session, 'alice', 'bomb-wall', 1000);
    const result = updateBombsAndExplosions(session, 1000 + FUSE_MS);

    expect(result.detonatedBombIds).toEqual(['bomb-wall']);
    expect(result.destroyedWalls).toEqual([]);
    expect(session.board.tiles[0][1]).toBe('WALL');
    expect(session.board.tiles[1][0]).toBe('WALL');
    expect(session.board.tiles[2][2]).toBe('INDESTRUCTIBLE');

    const explosion = [...session.explosions.values()][0];
    expect(explosion.cells).not.toContainEqual({ x: 0, y: 1 });
    expect(explosion.cells).not.toContainEqual({ x: 1, y: 0 });
  });
});
