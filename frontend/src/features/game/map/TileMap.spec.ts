import { describe, expect, it } from 'vitest';

import { getWallTexture } from './TileMap';
import { TileType } from './types';

// Mapas reales del backend: se leen en cada corrida para que el
// spec no se desactualice si cambia la geometría.
const MAP_SOURCES = import.meta.glob<string>(
  '../../../../../backend/maps/map*.txt',
  { eager: true, query: '?raw', import: 'default' }
);

const KNOWN_TEXTURES: readonly string[] = [
  'the-wall-up.png',
  'the-wall-left.png',
  'the-wall-right.png',
  'tile_wall.png',
];

// Lado de la banda oscura que marca cada pieza (null = sin banda).
const BAND_SIDE: Record<string, string | null> = {
  'the-wall-up.png': 'down',
  'the-wall-left.png': 'right',
  'the-wall-right.png': 'left',
  'tile_wall.png': null,
};

// Pieza que corresponde cuando la pared tiene una sola cara.
const SINGLE_FACE: Record<string, string> = {
  down: 'the-wall-up.png',
  up: 'tile_wall.png',
  right: 'the-wall-left.png',
  left: 'the-wall-right.png',
};

function toTileType(cell: string): TileType {
  return cell === '#' ? TileType.WALL : TileType.FLOOR;
}

function parseMap(text: string): number[][] {
  return text
    .split('\n')
    .filter((row) => row.length > 0)
    .map((row) => Array.from(row, toTileType));
}

/** Anillo de muro alrededor de piso, como map1/map2. */
function ringMap(width: number, height: number): number[][] {
  const map: number[][] = [];

  for (let y = 0; y < height; y++) {
    const row: number[] = [];

    for (let x = 0; x < width; x++) {
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      row.push(border ? TileType.WALL : TileType.FLOOR);
    }

    map.push(row);
  }

  return map;
}

/** Vecinos que no son muro: los lados de la cara al piso. */
function openSides(map: number[][], x: number, y: number): Set<string> {
  const sides = new Set<string>();
  const height = map.length;
  const width = map[y].length;

  if (y + 1 < height && map[y + 1][x] !== TileType.WALL) {
    sides.add('down');
  }
  if (y > 0 && map[y - 1][x] !== TileType.WALL) {
    sides.add('up');
  }
  if (x + 1 < width && map[y][x + 1] !== TileType.WALL) {
    sides.add('right');
  }
  if (x > 0 && map[y][x - 1] !== TileType.WALL) {
    sides.add('left');
  }

  return sides;
}

function forEachWall(
  map: number[][],
  visit: (x: number, y: number) => void
): void {
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      if (map[y][x] === TileType.WALL) {
        visit(x, y);
      }
    }
  }
}

describe('getWallTexture', () => {
  it('picks the band side for each face of the ring', () => {
    const map = ringMap(13, 11);

    expect(getWallTexture(map, 5, 0)).toBe('the-wall-up.png');
    expect(getWallTexture(map, 5, 10)).toBe('tile_wall.png');
    expect(getWallTexture(map, 0, 5)).toBe('the-wall-left.png');
    expect(getWallTexture(map, 12, 5)).toBe('the-wall-right.png');
  });

  it('falls back to the plain tile on corners', () => {
    const map = ringMap(13, 11);

    expect(getWallTexture(map, 0, 0)).toBe('tile_wall.png');
    expect(getWallTexture(map, 12, 0)).toBe('tile_wall.png');
    expect(getWallTexture(map, 0, 10)).toBe('tile_wall.png');
    expect(getWallTexture(map, 12, 10)).toBe('tile_wall.png');
  });

  it('paints a vertical wall that splits the map plain', () => {
    // Piso a izq y dcha: la pared del medio del map3.
    const bothSides = [
      [TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.FLOOR, TileType.WALL, TileType.FLOOR],
      [TileType.WALL, TileType.WALL, TileType.WALL],
    ];

    expect(getWallTexture(bothSides, 1, 1)).toBe('tile_wall.png');

    // También cuando además hay piso abajo: gana izq+dcha.
    const bothSidesDown = [
      [TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.FLOOR, TileType.WALL, TileType.FLOOR],
      [TileType.WALL, TileType.FLOOR, TileType.WALL],
    ];

    expect(getWallTexture(bothSidesDown, 1, 1)).toBe('tile_wall.png');
  });

  it('applies the down → up → right → left priority', () => {
    // Piso abajo y a la dcha → gana abajo.
    const downRight = [
      [TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.WALL, TileType.WALL, TileType.FLOOR],
      [TileType.WALL, TileType.FLOOR, TileType.FLOOR],
    ];

    expect(getWallTexture(downRight, 1, 1)).toBe('the-wall-up.png');

    // Piso arriba y a la dcha → gana arriba (liso).
    const upRight = [
      [TileType.WALL, TileType.FLOOR, TileType.WALL],
      [TileType.WALL, TileType.WALL, TileType.FLOOR],
      [TileType.WALL, TileType.WALL, TileType.WALL],
    ];

    expect(getWallTexture(upRight, 1, 1)).toBe('tile_wall.png');

    // Solo piso a la dcha → banda dcha.
    const right = [
      [TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.WALL, TileType.WALL, TileType.FLOOR],
      [TileType.WALL, TileType.WALL, TileType.WALL],
    ];

    expect(getWallTexture(right, 1, 1)).toBe('the-wall-left.png');

    // Solo piso a la izq → banda izq.
    const left = [
      [TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.FLOOR, TileType.WALL, TileType.WALL],
      [TileType.WALL, TileType.WALL, TileType.WALL],
    ];

    expect(getWallTexture(left, 1, 1)).toBe('the-wall-right.png');
  });

  it('loads the backend maps', () => {
    expect(Object.keys(MAP_SOURCES).length).toBeGreaterThanOrEqual(3);
  });

  // Invariantes sobre los mapas reales: valen para cualquier
  // geometría, futura incluida.
  for (const [source, text] of Object.entries(MAP_SOURCES)) {
    const name = source.split('/').pop() ?? source;
    const map = parseMap(text);

    describe(`real map ${name}`, () => {
      it('gives every wall a known texture', () => {
        forEachWall(map, (x, y) => {
          expect(KNOWN_TEXTURES).toContain(getWallTexture(map, x, y));
        });
      });

      it('faces the band to an open side', () => {
        forEachWall(map, (x, y) => {
          const side = BAND_SIDE[getWallTexture(map, x, y)];

          if (side) {
            expect(openSides(map, x, y).has(side)).toBe(true);
          }
        });
      });

      it('matches the face when there is only one', () => {
        forEachWall(map, (x, y) => {
          const sides = openSides(map, x, y);

          if (sides.size === 1) {
            const [side] = sides;

            expect(getWallTexture(map, x, y)).toBe(SINGLE_FACE[side]);
          } else if (sides.size === 0) {
            expect(getWallTexture(map, x, y)).toBe('tile_wall.png');
          }
        });
      });
    });
  }
});
