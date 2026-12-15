import { GAME_DEFAULTS, PLAYER_HALF_SIZE } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { parseMapText } from '../maps/map-loader.js';
import { createGameSession } from './game-session.factory.js';
import {
  setPlayerMovementInput,
  updatePlayerMovement,
} from './movement-system.js';

import { placeBomb } from './bomb-system.js';

const STEP_X_AFTER_50MS = 1.5 + GAME_DEFAULTS.defaultSpeedTilesPerSecond * 0.05;

const MAP_TEXT = [
  '#######',
  '#1.+.2#',
  '#.#.#.#',
  '#.....#',
  '#3...4#',
  '#######',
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

const RIGHT = {
  up: false,
  down: false,
  left: false,
  right: true,
};

const DOWN = {
  up: false,
  down: true,
  left: false,
  right: false,
};

const HORIZONTAL_CORNER_MAP = [
  '#######',
  '#1...2#',
  '#..#..#',
  '#.....#',
  '#3...4#',
  '#######',
].join('\n');

const VERTICAL_CORNER_MAP = [
  '#######',
  '#1...2#',
  '#.....#',
  '#.#...#',
  '#.....#',
  '#3...4#',
  '#######',
].join('\n');

function createCornerSession(id: string, mapText: string) {
  const map = parseMapText('corner-map', mapText);
  const session = createGameSession({
    id,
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

describe('continuous movement', () => {
  it('moves according to speed and elapsed time', () => {
    const session = createRunningSession();

    setPlayerMovementInput(session, 'alice', RIGHT);
    updatePlayerMovement(session, 0.05);

    expect(session.players.get('alice')?.position.x).toBeCloseTo(
      STEP_X_AFTER_50MS
    );

    expect(session.players.get('alice')?.position.y).toBeCloseTo(1.5);
  });

  it('does not pass through a destructible wall', () => {
    const session = createRunningSession();

    setPlayerMovementInput(session, 'alice', RIGHT);

    for (let i = 0; i < 20; i++) {
      updatePlayerMovement(session, 0.05);
    }

    const position = session.players.get('alice')!.position;

    // El muro ocupa la casilla x=3.
    // Con una semianchura de 0.3, el centro del
    // jugador no puede superar aproximadamente x=2.7.
    expect(position.x).toBeGreaterThan(2.65);
    expect(position.x).toBeLessThanOrEqual(2.700001);
    expect(position.y).toBeCloseTo(1.5);
  });

  it('corrects a one-pixel corner misalignment instead of sticking', () => {
    const session = createCornerSession('corner-test', HORIZONTAL_CORNER_MAP);
    const alice = session.players.get('alice')!;

    // El bloque está en (3, 2). A y=1.71 la hitbox roza su
    // esquina inferior por menos de un píxel de mundo.
    alice.position = { x: 2.5, y: 1.71 };

    setPlayerMovementInput(session, 'alice', RIGHT);
    updatePlayerMovement(session, 0.1);

    expect(alice.position.x).toBeGreaterThan(2.7);
    expect(alice.position.y).toBeLessThan(1.71);
    expect(alice.position.y).toBeGreaterThan(1.64);
  });

  it('applies the same corner correction while moving vertically', () => {
    const session = createCornerSession(
      'vertical-corner-test',
      VERTICAL_CORNER_MAP
    );
    const alice = session.players.get('alice')!;

    // El bloque está en (2, 3); la hitbox roza su esquina izquierda.
    alice.position = { x: 1.71, y: 2.5 };

    setPlayerMovementInput(session, 'alice', DOWN);
    updatePlayerMovement(session, 0.1);

    expect(alice.position.y).toBeGreaterThan(2.7);
    expect(alice.position.x).toBeLessThan(1.71);
    expect(alice.position.x).toBeGreaterThan(1.64);
  });

  it('slides gradually around a moderate corner misalignment instead of sticking', () => {
    const session = createCornerSession(
      'corner-slide-test',
      HORIZONTAL_CORNER_MAP
    );
    const alice = session.players.get('alice')!;

    // Descentrado 0.40 casillas del centro (dentro del margen de 0.48):
    // desliza gradualmente hacia y=1.5 y entra limpio en el pasillo.
    alice.position = { x: 2.5, y: 1.9 };

    setPlayerMovementInput(session, 'alice', RIGHT);
    updatePlayerMovement(session, 0.25);

    expect(alice.position.x).toBeGreaterThan(2.7);
    expect(alice.position.y).toBeLessThan(1.72);
  });

  it('does not over-correct a player facing a solid wall', () => {
    const session = createCornerSession(
      'corner-limit-test',
      HORIZONTAL_CORNER_MAP
    );
    const alice = session.players.get('alice')!;

    // En la propia fila del bloque (y=2.1): el centro de fila (2.5) está
    // bloqueado por el muro y no debe deslizar hacia otra fila.
    alice.position = { x: 2.5, y: 2.1 };

    setPlayerMovementInput(session, 'alice', RIGHT);
    updatePlayerMovement(session, 0.1);

    expect(alice.position.x).toBeLessThanOrEqual(2.700001);
    expect(alice.position.y).toBeCloseTo(2.1);
  });

  it('falls back to older directions and restores the priority when clear', () => {
    const map = parseMapText(
      'priority-map',
      ['#######', '#1....#', '##....#', '#..2..#', '#3...4#', '#######'].join(
        '\n'
      )
    );
    const session = createGameSession({
      id: 'priority-test',
      mode: 'PRIVATE',
      map,
      players: [
        { id: 'alice', displayName: 'Alice' },
        { id: 'bob', displayName: 'Bob' },
      ],
    });
    session.status = 'RUNNING';

    const alice = session.players.get('alice')!;
    alice.position = { x: 2.31, y: 2.5 };

    expect(setPlayerMovementInput(session, 'alice', ['left', 'up'])).toEqual({
      success: true,
    });

    // La izquierda está bloqueada por la pared; se utiliza ↑ como fallback.
    updatePlayerMovement(session, 0.1);

    expect(alice.position.x).toBeCloseTo(2.31, 5);
    expect(alice.position.y).toBeLessThan(2.5);
    expect(alice.movementInput.up).toBe(true);

    // Al superar la esquina, ← vuelve a estar libre y recupera prioridad
    // sin necesidad de soltar ni volver a pulsar ninguna tecla.
    updatePlayerMovement(session, 0.35);

    expect(alice.position.x).toBeLessThan(2.31);
    expect(alice.movementInput.left).toBe(true);
    expect(alice.movementPriorities).toEqual(['left', 'up']);
  });

  it('rejects diagonal input without changing the accepted movement', () => {
    const session = createRunningSession();
    const alice = session.players.get('alice')!;

    expect(setPlayerMovementInput(session, 'alice', RIGHT)).toEqual({
      success: true,
    });

    const result = setPlayerMovementInput(session, 'alice', {
      up: false,
      down: true,
      left: false,
      right: true,
    });

    expect(result).toEqual({
      success: false,
      reason: 'INVALID_MOVEMENT',
    });
    expect(alice.movementInput).toEqual(RIGHT);

    updatePlayerMovement(session, 0.05);

    expect(alice.position.x).toBeCloseTo(STEP_X_AFTER_50MS);
    expect(alice.position.y).toBeCloseTo(1.5);
  });

  it('stops when movement input is released', () => {
    const session = createRunningSession();

    setPlayerMovementInput(session, 'alice', RIGHT);
    updatePlayerMovement(session, 0.05);

    setPlayerMovementInput(session, 'alice', {
      up: false,
      down: false,
      left: false,
      right: false,
    });

    const positionAfterRelease = {
      ...session.players.get('alice')!.position,
    };

    updatePlayerMovement(session, 0.05);

    expect(session.players.get('alice')!.position).toEqual(
      positionAfterRelease
    );
  });

  it('rejects input during countdown', () => {
    const session = createRunningSession();
    session.status = 'COUNTDOWN';

    const result = setPlayerMovementInput(session, 'alice', RIGHT);

    expect(result).toEqual({
      success: false,
      reason: 'GAME_NOT_RUNNING',
    });
  });

  it('does not move dead players', () => {
    const session = createRunningSession();
    const alice = session.players.get('alice')!;

    alice.alive = false;

    const initialPosition = { ...alice.position };

    updatePlayerMovement(session, 0.05);

    expect(alice.position).toEqual(initialPosition);
  });

  it('does not allow external movement input for the bot', () => {
    const map = parseMapText('test-map', MAP_TEXT);

    const session = createGameSession({
      id: 'practice-test',
      mode: 'PRACTICE',
      map,
      players: [{ id: 'alice', displayName: 'Alice' }],
    });

    session.status = 'RUNNING';

    const bot = session.players.get('practice-test:bot')!;

    const initialPosition = { ...bot.position };

    expect(setPlayerMovementInput(session, bot.id, RIGHT)).toEqual({
      success: false,
      reason: 'BOT_CONTROLLED',
    });

    updatePlayerMovement(session, 0.05);

    expect(bot.position).toEqual(initialPosition);
  });

  it('allows the owner to leave a newly placed bomb', () => {
    const session = createRunningSession();

    placeBomb(session, 'alice', 'bomb-1', 1000);

    setPlayerMovementInput(session, 'alice', {
      up: false,
      down: false,
      left: false,
      right: true,
    });

    updatePlayerMovement(session, 0.05);

    expect(session.players.get('alice')!.position.x).toBeCloseTo(
      STEP_X_AFTER_50MS
    );

    expect(session.bombs.get('bomb-1')!.passThroughPlayerIds.has('alice')).toBe(
      true
    );
  });

  it('prevents the owner from re-entering the bomb tile', () => {
    const session = createRunningSession();

    placeBomb(session, 'alice', 'bomb-1', 1000);

    setPlayerMovementInput(session, 'alice', {
      up: false,
      down: false,
      left: false,
      right: true,
    });

    const stepDistance = GAME_DEFAULTS.defaultSpeedTilesPerSecond * 0.05;
    const exitSteps = Math.ceil((0.5 + PLAYER_HALF_SIZE + 0.2) / stepDistance);

    for (let i = 0; i < exitSteps; i++) {
      updatePlayerMovement(session, 0.05);
    }

    const bomb = session.bombs.get('bomb-1')!;
    const alice = session.players.get('alice')!;

    expect(bomb.passThroughPlayerIds.has('alice')).toBe(false);

    const positionAfterLeaving = { ...alice.position };

    setPlayerMovementInput(session, 'alice', {
      up: false,
      down: false,
      left: true,
      right: false,
    });

    updatePlayerMovement(session, 0.05);

    expect(alice.position.x).toBeGreaterThanOrEqual(2.29);
    expect(alice.position.x).toBeLessThanOrEqual(positionAfterLeaving.x);
  });

  it('prevents another player from entering a bomb tile', () => {
    const session = createRunningSession();

    placeBomb(session, 'alice', 'bomb-1', 1000);

    // Bob empieza a la derecha de la bomba.
    session.players.get('bob')!.position = {
      x: 2.5,
      y: 1.5,
    };

    setPlayerMovementInput(session, 'bob', {
      up: false,
      down: false,
      left: true,
      right: false,
    });

    updatePlayerMovement(session, 0.2);

    expect(session.players.get('bob')!.position.x).toBeGreaterThanOrEqual(2.29);
  });
});
