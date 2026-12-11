import type { GameSnapshot } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { deriveDemoEndScreen, deriveEndScreen } from './endScreen';

function snapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    gameId: 'g1',
    mode: 'PRACTICE',
    status: 'RUNNING',
    serverNowMs: 5_000,
    elapsedMs: 0,
    board: { width: 2, height: 2, tiles: [] },
    players: [
      {
        id: 'local',
        displayName: 'Local',
        isBot: false,
        position: { x: 0, y: 0 },
        alive: true,
        bombCapacity: 1,
        blastRadius: 1,
        speed: 4,
      },
      {
        id: 'rival',
        displayName: 'Rival',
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
    expect(deriveEndScreen(snapshot(), 'local')).toEqual({
      state: 'playing',
      winnerName: null,
    });
  });

  it('shows the dead screen when the local player dies mid-match', () => {
    const state = snapshot({
      players: [playerAlive('local', false), playerAlive('rival', true)],
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'dead',
      winnerName: null,
    });
  });

  it('does not show the dead screen during COUNTDOWN', () => {
    const state = snapshot({
      status: 'COUNTDOWN',
      players: [playerAlive('local', false)],
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'playing',
      winnerName: null,
    });
  });

  it('shows victory without winnerName when the local player won', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'local',
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'victory',
      winnerName: null,
    });
  });

  it('names the winning rival when another player or bot won', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'rival',
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'defeat',
      winnerName: 'Rival',
    });
  });

  it('falls back to winnerId when the winning player has no displayName', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'bot-1',
      players: [
        playerAlive('local', false),
        { ...playerAlive('bot-1', true), displayName: undefined },
      ],
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'defeat',
      winnerName: 'bot-1',
    });
  });

  it('shows draw when the match finished without a winner', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: null,
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'draw',
      winnerName: null,
    });
  });

  it('recognizes a draw even when the local identity is unavailable (spectator)', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: null,
    });

    expect(deriveEndScreen(state, null)).toEqual({
      state: 'draw',
      winnerName: null,
    });
  });

  it('never claims local victory without a local identity and names the winner', () => {
    const state = snapshot({
      status: 'FINISHED',
      winnerId: 'local',
    });

    expect(deriveEndScreen(state, null)).toEqual({
      state: 'defeat',
      winnerName: 'Local',
    });
  });

  it('ignores the death screen when there is no local identity', () => {
    const state = snapshot({
      players: [playerAlive('local', false), playerAlive('rival', true)],
    });

    expect(deriveEndScreen(state, null)).toEqual({
      state: 'playing',
      winnerName: null,
    });
  });

  it('keeps playing when the local player is missing from the snapshot', () => {
    const state = snapshot({
      players: [playerAlive('rival', true)],
    });

    expect(deriveEndScreen(state, 'local')).toEqual({
      state: 'playing',
      winnerName: null,
    });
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

  it('locks a terminal result so later deaths never overwrite victory or defeat with draw', () => {
    const allDead = [
      playerAlive('bren', false),
      playerAlive('eduardo', false, 'Eduardo'),
    ];

    expect(
      deriveDemoEndScreen(allDead, 'bren', {
        state: 'defeat',
        winnerName: 'Eduardo',
      })
    ).toEqual({
      state: 'defeat',
      winnerName: 'Eduardo',
    });

    expect(
      deriveDemoEndScreen(allDead, 'bren', {
        state: 'victory',
        winnerName: null,
      })
    ).toEqual({
      state: 'victory',
      winnerName: null,
    });
  });

  it('transitions from dead to defeat once only one rival remains', () => {
    const players = [
      playerAlive('bren', false),
      playerAlive('eduardo', true, 'Eduardo'),
      playerAlive('oliver', false),
    ];

    expect(
      deriveDemoEndScreen(players, 'bren', {
        state: 'dead',
        winnerName: null,
      })
    ).toEqual({
      state: 'defeat',
      winnerName: 'Eduardo',
    });
  });
});
