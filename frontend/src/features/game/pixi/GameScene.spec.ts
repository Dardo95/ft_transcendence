/**
 * @vitest-environment happy-dom
 */
import { Assets, Container, Sprite, Texture } from 'pixi.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TABLE_DECOR_URLS } from '../map/tableDecor';
import { TileType } from '../map/types';

import { GameScene } from './GameScene';

interface GameSceneInternals {
  indestructibleLayer: Container;
  indestructibleDecorIndices: Map<string, number>;
  mapBuilt: boolean;
}

function internals(scene: GameScene): GameSceneInternals {
  return scene as unknown as GameSceneInternals;
}

function indestructibleLayer(scene: GameScene): Container {
  return internals(scene).indestructibleLayer;
}

function decorIndices(scene: GameScene): Map<string, number> {
  return internals(scene).indestructibleDecorIndices;
}

function makeDecorTexture(url: string): Texture {
  return new Texture({ source: Texture.EMPTY.source, label: url });
}

async function makeBuiltScene(map: number[][]): Promise<GameScene> {
  const scene = new GameScene(map);

  await vi.waitFor(() => {
    expect(internals(scene).mapBuilt).toBe(true);
  });

  return scene;
}

describe('GameScene indestructible decor', () => {
  beforeEach(() => {
    vi.restoreAllMocks();

    vi.spyOn(Sprite, 'from').mockImplementation(
      (() => new Sprite(Texture.EMPTY)) as typeof Sprite.from
    );

    vi.spyOn(Assets, 'load').mockImplementation((async (url: string) => {
      if (url === '/game/atlas/tileset.json') {
        return { textures: {} };
      }

      if (url.startsWith('/game/decor/')) {
        return makeDecorTexture(url);
      }

      return Texture.EMPTY;
    }) as typeof Assets.load);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('re-adds the same decor overlay on indestructible tiles when obstacles are rebuilt', async () => {
    // Casilla indestructible en (1,1) con una caja destructible al lado.
    const map: number[][] = [
      [TileType.FLOOR, TileType.FLOOR, TileType.FLOOR],
      [TileType.FLOOR, TileType.INDESTRUCTIBLE, TileType.DESTRUCTIBLE],
      [TileType.FLOOR, TileType.FLOOR, TileType.FLOOR],
    ];

    const scene = await makeBuiltScene(map);

    // Base `tile_table` + overlay decorativo.
    expect(indestructibleLayer(scene).children).toHaveLength(2);

    const initialIndex = decorIndices(scene).get('1:1') ?? -1;
    expect(initialIndex).toBeGreaterThanOrEqual(0);
    expect(initialIndex).toBeLessThan(TABLE_DECOR_URLS.length);

    const initialDecor = indestructibleLayer(scene).children[1] as Sprite;
    const initialDecorTexture = initialDecor.texture;
    expect(initialDecorTexture.label).toBe(TABLE_DECOR_URLS[initialIndex]);

    // Simula el redibujado tras una bomba: la caja destructible
    // desaparece, pero la indestructible no cambia.
    const afterBomb: number[][] = map.map((row) => [...row]);
    afterBomb[1][2] = TileType.FLOOR;

    scene.setTiles(afterBomb);

    expect(indestructibleLayer(scene).children).toHaveLength(2);

    const rebuiltDecor = indestructibleLayer(scene).children[1] as Sprite;
    expect(rebuiltDecor).not.toBe(initialDecor);
    expect(rebuiltDecor.texture).toBe(initialDecorTexture);
    expect(rebuiltDecor.texture.label).toBe(TABLE_DECOR_URLS[initialIndex]);
    expect(decorIndices(scene).get('1:1')).toBe(initialIndex);

    // No se vuelve a sortear la decoración inicial.
    expect(decorIndices(scene).size).toBe(1);
  });
});
