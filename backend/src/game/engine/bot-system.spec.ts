import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEFAULT_GAME_SETTINGS } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { parseMapText } from '../maps/map-loader.js';
import { GameEngine } from './game-engine.js';
import { createGameSession } from './game-session.factory.js';

const QUICK_SETTINGS = {
  initialBombs: 2,
  initialSpeed: 4,
  initialBlastRadius: 3,
  fuseTime: 2,
  powerUpDropRate: 80,
  matchDurationSeconds: 60,
  botBehavior: 'active' as const,
};

function loadRealMap(name: 'map1' | 'map2' | 'map3') {
  const filePath = resolve(process.cwd(), 'maps', `${name}.txt`);
  return parseMapText(name, readFileSync(filePath, 'utf8'));
}

describe('Practice bot AI', () => {
  it('keeps the bot stationary when botBehavior is static', () => {
    const session = createGameSession({
      id: 'practice-static',
      mode: 'PRACTICE',
      map: loadRealMap('map1'),
      players: [{ id: 'alice', displayName: 'Alice' }],
      settings: { ...DEFAULT_GAME_SETTINGS, botBehavior: 'static' },
      nowMs: 0,
    });
    session.status = 'RUNNING';
    const bot = session.players.get('practice-static:bot')!;
    const initial = { ...bot.position };

    const engine = new GameEngine();
    for (let tick = 1; tick <= 20; tick++) {
      engine.tick(session, tick * 50, 0.05);
    }

    expect(bot.position).toEqual(initial);
    expect(session.bombs.size).toBe(0);
  });

  it('spawns 3 distinct bots when botCount is 3', () => {
    const session = createGameSession({
      id: 'practice-3',
      mode: 'PRACTICE',
      map: loadRealMap('map1'),
      players: [{ id: 'alice', displayName: 'Alice' }],
      settings: { ...DEFAULT_GAME_SETTINGS, botCount: 3 },
      nowMs: 0,
    });

    const bots = [...session.players.values()].filter((p) => p.isBot);
    expect(bots.map((b) => b.displayName)).toEqual(['Bot 1', 'Bot 2', 'Bot 3']);
    expect(session.players.size).toBe(4);
  });

  it.each(['map1', 'map2', 'map3'] as const)(
    'bombs crates and survives 20s in %s with Quick settings (blastRadius=3, fuseTime=2s)',
    (mapName) => {
      const session = createGameSession({
        id: `practice-${mapName}`,
        mode: 'PRACTICE',
        map: loadRealMap(mapName),
        players: [{ id: 'alice', displayName: 'Alice' }],
        settings: QUICK_SETTINGS,
        nowMs: 0,
      });
      session.status = 'RUNNING';

      const bot = session.players.get(`practice-${mapName}:bot`)!;
      const initial = { ...bot.position };
      const engine = new GameEngine();
      let destroyedWalls = 0;
      let movedFromSpawn = false;

      for (let tick = 1; tick <= 400; tick++) {
        const result = engine.tick(session, tick * 50, 0.05);
        destroyedWalls += result.explosions?.destroyedWalls.length ?? 0;
        if (bot.position.x !== initial.x || bot.position.y !== initial.y) {
          movedFromSpawn = true;
        }
      }

      expect(bot.alive).toBe(true);
      expect(movedFromSpawn).toBe(true);
      expect(destroyedWalls).toBeGreaterThan(0);
    }
  );
});
