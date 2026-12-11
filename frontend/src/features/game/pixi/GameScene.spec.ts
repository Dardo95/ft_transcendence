/**
 * @vitest-environment happy-dom
 */
import { Assets, Container, Sprite, Texture } from 'pixi.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TABLE_DECOR_URLS } from '../map/tableDecor';
import { TileType } from '../map/types';

import { GameScene } from './GameScene';
import { tileDepth } from './depth';

interface GameSceneInternals {
  bombLayer: Container;
  explosionLayer: Container;
  floorLayer: Container;
  indestructibleDecorIndices: Map<string, number>;
  labelLayer: Container;
  mapBuilt: boolean;
  powerUpLayer: Container;
  worldLayer: Container;
  overtimeWallLayer: Container;
}

function internals(scene: GameScene): GameSceneInternals {
  return scene as unknown as GameSceneInternals;
}

function worldLayer(scene: GameScene): Container {
  return internals(scene).worldLayer;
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

function overtimeWallLayer(scene: GameScene): Container {
  return internals(scene).overtimeWallLayer;
}

function labelLayer(scene: GameScene): Container {
  return internals(scene).labelLayer;
}

function floorLayer(scene: GameScene): Container {
  return internals(scene).floorLayer;
}

function explosionLayer(scene: GameScene): Container {
  return internals(scene).explosionLayer;
}

function bombLayer(scene: GameScene): Container {
  return internals(scene).bombLayer;
}

function powerUpLayer(scene: GameScene): Container {
  return internals(scene).powerUpLayer;
}

/** Overlays `on-the-table-op-*` montados sobre los obstáculos. */
function decorSprites(scene: GameScene): Sprite[] {
  return worldLayer(scene).children.filter(
    (child): child is Sprite =>
      child instanceof Sprite &&
      child.texture.label?.startsWith('/game/decor/') === true
  );
}

/**
 * Sustituye la carga de assets por un mock que registra en
 * `requestedTextures` el nombre que `Sprite.from` recibe (las
 * texturas reales son `Texture.EMPTY`, sin label).
 */
function mockAssetLoading(requestedTextures: string[]): void {
  vi.restoreAllMocks();

  vi.spyOn(Sprite, 'from').mockImplementation(((...args: unknown[]) => {
    requestedTextures.push(String(args[0]));
    return new Sprite(Texture.EMPTY);
  }) as unknown as typeof Sprite.from);

  vi.spyOn(Assets, 'load').mockImplementation((async (url: string) => {
    if (url === '/game/atlas/tileset.json') {
      return { textures: {} };
    }

    if (url.startsWith('/game/decor/')) {
      return makeDecorTexture(url);
    }

    return Texture.EMPTY;
  }) as typeof Assets.load);
}

describe('GameScene indestructible decor', () => {
  beforeEach(() => {
    mockAssetLoading([]);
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

    // Casilla indestructible + su decoración + la caja contigua.
    expect(worldLayer(scene).children).toHaveLength(3);
    expect(decorSprites(scene)).toHaveLength(1);

    const initialIndex = decorIndices(scene).get('1:1') ?? -1;
    expect(initialIndex).toBeGreaterThanOrEqual(0);
    expect(initialIndex).toBeLessThan(TABLE_DECOR_URLS.length);

    const initialDecor = decorSprites(scene)[0];
    const initialDecorTexture = initialDecor.texture;
    expect(initialDecorTexture.label).toBe(TABLE_DECOR_URLS[initialIndex]);

    // Simula el redibujado tras una bomba: la caja destructible
    // desaparece, pero la indestructible no cambia.
    const afterBomb: number[][] = map.map((row) => [...row]);
    afterBomb[1][2] = TileType.FLOOR;

    scene.setTiles(afterBomb);

    // La caja sale del mundo (su suelo queda en `floorLayer`).
    expect(worldLayer(scene).children).toHaveLength(2);
    expect(decorSprites(scene)).toHaveLength(1);

    const rebuiltDecor = decorSprites(scene)[0];
    expect(rebuiltDecor).not.toBe(initialDecor);
    expect(rebuiltDecor.texture).toBe(initialDecorTexture);
    expect(rebuiltDecor.texture.label).toBe(TABLE_DECOR_URLS[initialIndex]);
    expect(decorIndices(scene).get('1:1')).toBe(initialIndex);

    // No se vuelve a sortear la decoración inicial.
    expect(decorIndices(scene).size).toBe(1);
  });
});

describe('GameScene overtime walls', () => {
  let requestedTextures: string[] = [];

  beforeEach(() => {
    requestedTextures = [];
    mockAssetLoading(requestedTextures);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Arena con bordes `WALL` y cuatro casillas de suelo en el centro. */
  function openMap(): number[][] {
    return [
      [TileType.WALL, TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.WALL, TileType.FLOOR, TileType.FLOOR, TileType.WALL],
      [TileType.WALL, TileType.FLOOR, TileType.FLOOR, TileType.WALL],
      [TileType.WALL, TileType.WALL, TileType.WALL, TileType.WALL],
    ];
  }

  it('leaves the border walls out of the overtime layer', async () => {
    const scene = await makeBuiltScene(openMap());

    expect(overtimeWallLayer(scene).children).toHaveLength(0);
    // Solo los bordes: el suelo va a `floorLayer`.
    expect(worldLayer(scene).children).toHaveLength(12);
    // Los bordes siguen eligiendo su pieza por cara.
    expect(requestedTextures).not.toContain('the-wall-down.png');
  });

  it('paints a tile closed by overtime with the-wall-down on the last layer', async () => {
    const scene = await makeBuiltScene(openMap());
    requestedTextures.length = 0;

    const closed = openMap();
    // Mesa con su decoración: el cierre tiene que quedar por
    // encima de las decoraciones, no solo de los jugadores.
    closed[2][2] = TileType.INDESTRUCTIBLE;
    closed[1][1] = TileType.WALL;
    scene.setTiles(closed);

    // El repintado vuelve a crear los bordes: solo uno es cierre.
    const closedTextures = requestedTextures.filter(
      (name) => name === 'the-wall-down.png'
    );
    expect(closedTextures).toEqual(['the-wall-down.png']);
    expect(overtimeWallLayer(scene).children).toHaveLength(1);
    // 12 bordes + la casilla indestructible con su decoración.
    expect(worldLayer(scene).children).toHaveLength(14);
    expect(decorSprites(scene)).toHaveLength(1);

    // El cierre queda por encima del mundo (tiles + jugadores).
    expect(scene.children.indexOf(overtimeWallLayer(scene))).toBeGreaterThan(
      scene.children.indexOf(worldLayer(scene))
    );

    // Es la última capa de la escena: cubre también a los jugadores.
    expect(scene.children[scene.children.length - 1]).toBe(
      overtimeWallLayer(scene)
    );
  });

  it('keeps every closed wall across rebuilds without duplicates', async () => {
    const scene = await makeBuiltScene(openMap());

    const first = openMap();
    first[1][1] = TileType.WALL;
    scene.setTiles(first);

    expect(overtimeWallLayer(scene).children).toHaveLength(1);
    requestedTextures.length = 0;

    const second = first.map((row) => [...row]);
    second[2][2] = TileType.WALL;
    scene.setTiles(second);

    const closedTextures = requestedTextures.filter(
      (name) => name === 'the-wall-down.png'
    );
    expect(closedTextures).toEqual(['the-wall-down.png', 'the-wall-down.png']);
    expect(overtimeWallLayer(scene).children).toHaveLength(2);
    // Los cierres salen del mundo: solo quedan los 12 bordes.
    expect(worldLayer(scene).children).toHaveLength(12);
  });
});

describe('GameScene draw order', () => {
  beforeEach(() => {
    mockAssetLoading([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('orders layers and gives map tiles a depth per row', async () => {
    const map: number[][] = [
      [TileType.WALL, TileType.WALL, TileType.WALL],
      [TileType.WALL, TileType.DESTRUCTIBLE, TileType.INDESTRUCTIBLE],
      [TileType.WALL, TileType.FLOOR, TileType.WALL],
    ];

    const scene = await makeBuiltScene(map);
    const children = scene.children;
    const index = (layer: Container) => children.indexOf(layer);

    // Orden fijo entre capas: piso, bombas, mundo (tiles +
    // jugadores), power-ups, placas, explosiones y cierre.
    expect(index(floorLayer(scene))).toBeLessThan(index(worldLayer(scene)));
    expect(index(bombLayer(scene))).toBeLessThan(index(worldLayer(scene)));
    expect(index(worldLayer(scene))).toBeLessThan(index(powerUpLayer(scene)));
    expect(index(powerUpLayer(scene))).toBeLessThan(index(labelLayer(scene)));
    expect(index(labelLayer(scene))).toBeLessThan(index(explosionLayer(scene)));

    // Cada tile lleva la profundidad de su fila (borde inferior):
    // los cuerpos (`entityDepth`) desempatan contra estos valores.
    const box = worldLayer(scene).children.find(
      (child) => child.x === 64 && child.y === 64
    );

    expect(box).toBeDefined();
    expect(box?.zIndex).toBe(tileDepth(1));
  });
});
