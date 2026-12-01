import type { GameSnapshot } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { deriveDemoEndScreen, deriveEndScreen } from './endScreen';

function snapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    gameId: 'g1',
    mode: 'PRACTICE',
    status: 'RUNNING',
    elapsedMs: 0,
    board: { width: 2, height: 2, tiles: [] },
    players: [
      {
        id: 'local',
        isBot: false,
        position: { x: 0, y: 0 },
        alive: true,
        bombCapacity: 1,
        blastRadius: 1,
        speed: 4,
      },
      {
        id: 'rival',
        isBot: true,
        position: { x: 1, y: 1 },
        alive: true,
        bombCapacity: 1,
        blastRadius: 1,
        speed: 4,
      },
    ],
    bombs: [],
    explosions: [],
    powerUps: [],
    winnerId: null,
    ...overrides,
  };
}

function playerAlive(id: string, alive: boolean, displayName = id) {
  return {
    id,
    displayName,
    isBot: false,
    position: { x: 0, y: 0 },
    alive,
    bombCapacity: 1,
    blastRadius: 1,
    speed: 4,
  };
}

describe('deriveEndScreen', () => {
  it('keeps playing while the local player is alive', () => {
    expect(deriveEndScreen(snapshot(), 'local')).toBe('playing');
  });

  it('shows the dead screen when the local player dies mid-match', () => {
    const state = snapshot({
      players: [playerAlive('local', false), playerAlive('rival', true)],
    });

    expect(deriveEndScreen(state, 'local')).toBe('dead');
  });

  it('does not show the dead screen during COUNTDOWN', () => {
    const state = snapshot({
      status: 'COUNTDOWN',
      players: [playerAlive('local', false)],
    });

    expect(deriveEndScreen(state, 'local')).toBe('playing');
  });

  it('shows victory when the local player won', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'local',
    });

    expect(deriveEndScreen(state, 'local')).toBe('victory');
  });

  it('shows defeat when another player won', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'rival',
    });

    expect(deriveEndScreen(state, 'local')).toBe('defeat');
  });

  it('shows draw when the match finished without a winner', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: null,
    });

    expect(deriveEndScreen(state, 'local')).toBe('draw');
  });

  it('recognizes a draw even when the local identity is unavailable', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: null,
    });

    expect(deriveEndScreen(state, null)).toBe('draw');
  });

  it('never claims victory without a local identity', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'local',
    });

    expect(deriveEndScreen(state, null)).toBe('defeat');
  });

  it('ignores the death screen when there is no local identity', () => {
    const state = snapshot({
      players: [playerAlive('local', false), playerAlive('rival', true)],
    });

    expect(deriveEndScreen(state, null)).toBe('playing');
  });

  it('keeps playing when the local player is missing from the snapshot', () => {
    const state = snapshot({
      players: [playerAlive('rival', true)],
    });

    expect(deriveEndScreen(state, 'local')).toBe('playing');
  });
});

describe('deriveDemoEndScreen', () => {
  it('keeps playing while everyone is alive', () => {
    const players = [playerAlive('bren', true), playerAlive('bot', true)];

    expect(deriveDemoEndScreen(players, 'bren')).toEqual({
      state: 'playing',
      winnerName: null,
    });
  });

  it('shows the dead screen while several rivals are still alive', () => {
    const players = [
      playerAlive('bren', false),
      playerAlive('bot1', true),
      playerAlive('bot2', true),
    ];

    expect(deriveDemoEndScreen(players, 'bren')).toEqual({
      state: 'dead',
      winnerName: null,
    });
  });

  it('ends in victory when the local player is the last one standing', () => {
    const players = [
      playerAlive('bren', true),
      playerAlive('bot1', false),
      playerAlive('bot2', false),
    ];

    expect(deriveDemoEndScreen(players, 'bren')).toEqual({
      state: 'victory',
      winnerName: null,
    });
  });

  it('names the last rival standing when the local already died', () => {
    // El local no puede reclamar la victoria: gana el bot en pie
    // y la pantalla lo nombra.
    const players = [
      playerAlive('bren', false),
      playerAlive('eduardo', true, 'Eduardo'),
      playerAlive('oliver', false),
    ];

    expect(deriveDemoEndScreen(players, 'bren')).toEqual({
      state: 'defeat',
      winnerName: 'Eduardo',
    });
  });

  it('falls back to the id when the winner has no display name', () => {
    const players = [
      playerAlive('bren', false),
      { ...playerAlive('bot', true), displayName: undefined },
    ];

    expect(deriveDemoEndScreen(players, 'bren')).toEqual({
      state: 'defeat',
      winnerName: 'bot',
    });
  });

  it('shows a draw when nobody survives', () => {
    // Los últimos dos cayeron juntos: sin sobreviviente no hay
    // ganador que nombrar.
    const players = [playerAlive('bren', false), playerAlive('bot1', false)];

    expect(deriveDemoEndScreen(players, 'bren')).toEqual({
      state: 'draw',
      winnerName: null,
    });
  });

  it('keeps playing when there are no opponents', () => {
    expect(deriveDemoEndScreen([playerAlive('bren', true)], 'bren')).toEqual({
      state: 'playing',
      winnerName: null,
    });
  });
});
