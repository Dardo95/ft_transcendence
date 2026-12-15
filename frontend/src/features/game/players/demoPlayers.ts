/**
 * Default player roster fixture used by the local offline demo mode.
 */

import type { GamePlayerSnapshot } from '@transcendence/shared';
import { demoMap, GAME_DEFAULTS } from '@transcendence/shared';

const DEFAULT_STATS = {
  isBot: false,
  alive: true,
  bombCapacity: GAME_DEFAULTS.defaultBombCapacity,
  blastRadius: GAME_DEFAULTS.defaultBlastRadius,
  speed: GAME_DEFAULTS.defaultSpeedLevel,
} as const;

function spawnCenter(slot: 1 | 2 | 3 | 4): { x: number; y: number } {
  const spawn = demoMap.spawnPoints[slot];
  return { x: spawn.x + 0.5, y: spawn.y + 0.5 };
}

export const demoPlayers: readonly GamePlayerSnapshot[] = [
  {
    id: 'bren',
    displayName: 'Bren',
    color: 'blue',
    position: spawnCenter(1),
    ...DEFAULT_STATS,
  },
  {
    id: 'eduardo',
    displayName: 'Eduardo',
    color: 'green',
    position: spawnCenter(2),
    ...DEFAULT_STATS,
  },
  {
    id: 'oliver',
    displayName: 'Oliver',
    color: 'yellow',
    position: spawnCenter(3),
    ...DEFAULT_STATS,
  },
  {
    id: 'raul',
    displayName: 'Raúl',
    color: 'red',
    position: spawnCenter(4),
    ...DEFAULT_STATS,
  },
];
