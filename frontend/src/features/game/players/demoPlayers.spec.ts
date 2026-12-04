import { demoMap } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { boardToTileMap } from '../map/boardConversion';
import { TileType } from '../map/types';
import { demoPlayers } from './demoPlayers';

describe('demoPlayers', () => {
  it('places all demo players on demoMap floor tiles', () => {
    const demoTileMap = boardToTileMap(demoMap.tiles);

    expect(demoPlayers).toHaveLength(4);

    for (const player of demoPlayers) {
      const tileX = Math.floor(player.position.x);
      const tileY = Math.floor(player.position.y);

      expect(demoTileMap[tileY]?.[tileX]).toBe(TileType.FLOOR);
    }
  });
});
