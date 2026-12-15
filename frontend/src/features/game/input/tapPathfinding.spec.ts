import { describe, expect, it } from 'vitest';

import { TileType } from '../map/types';
import { findShortestTilePath } from './tapPathfinding';

function floorMap(rows: string[]): number[][] {
  return rows.map((row) =>
    [...row].map((cell) => (cell === '#' ? TileType.WALL : TileType.FLOOR))
  );
}

describe('findShortestTilePath', () => {
  it('finds a shortest route around walls without moving diagonally', () => {
    const map = floorMap([
      '#######',
      '#..#..#',
      '#..#..#',
      '#.....#',
      '#######',
    ]);

    const path = findShortestTilePath(map, { x: 1, y: 1 }, { x: 5, y: 1 });

    expect(path[0]).toEqual({ x: 1, y: 1 });
    expect(path[path.length - 1]).toEqual({ x: 5, y: 1 });
    expect(path).toHaveLength(9);

    for (let index = 1; index < path.length; index++) {
      const previous = path[index - 1];
      const current = path[index];
      expect(
        Math.abs(current.x - previous.x) + Math.abs(current.y - previous.y)
      ).toBe(1);
      expect(map[current.y][current.x]).toBe(TileType.FLOOR);
    }
  });

  it('stops at the closest reachable tile when the target is separated', () => {
    const map = floorMap([
      '#######',
      '#..#..#',
      '#..#..#',
      '#..#..#',
      '#######',
    ]);

    const path = findShortestTilePath(map, { x: 1, y: 1 }, { x: 5, y: 1 });

    expect(path[path.length - 1]).toEqual({ x: 2, y: 1 });
  });

  it('routes around active bombs', () => {
    const map = floorMap([
      '#######',
      '#.....#',
      '#.....#',
      '#.....#',
      '#######',
    ]);

    const path = findShortestTilePath(map, { x: 1, y: 2 }, { x: 5, y: 2 }, [
      { position: { x: 3, y: 2 } },
    ]);

    expect(path).not.toContainEqual({ x: 3, y: 2 });
    expect(path[path.length - 1]).toEqual({ x: 5, y: 2 });
  });

  it('does not treat destructible or indestructible tiles as walkable', () => {
    const map = floorMap(['#####', '#...#', '#####']);
    map[1][2] = TileType.DESTRUCTIBLE;
    map[1][3] = TileType.INDESTRUCTIBLE;

    const path = findShortestTilePath(map, { x: 1, y: 1 }, { x: 3, y: 1 });

    expect(path).toEqual([{ x: 1, y: 1 }]);
  });

  it('allows the player to leave a bomb under the starting tile', () => {
    const map = floorMap(['#####', '#...#', '#####']);

    const path = findShortestTilePath(map, { x: 1, y: 1 }, { x: 3, y: 1 }, [
      { position: { x: 1, y: 1 } },
    ]);

    expect(path).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
    ]);
  });

  it('returns an empty path for invalid coordinates', () => {
    const map = floorMap(['###', '#.#', '###']);

    expect(findShortestTilePath(map, { x: 1, y: 1 }, { x: 8, y: 8 })).toEqual(
      []
    );
  });
});
