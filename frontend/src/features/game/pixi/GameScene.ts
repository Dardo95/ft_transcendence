/**
 * Root Pixi scene container composing layered tilemap, power-ups, bombs,
 * Y-sorted world entities, nameplates, explosions, and overtime walls.
 */

import type {
  BombSnapshot,
  ExplosionSnapshot,
  GamePlayerSnapshot,
  PowerUpSnapshot,
} from '@transcendence/shared';
import { Assets, Container, Sprite, Texture } from 'pixi.js';

import { BombLayer } from '../bombs/BombLayer';
import { ExplosionLayer } from '../bombs/ExplosionLayer';
import { PowerUpLayer } from '../bombs/PowerUpLayer';
import { loadFxTextures } from '../bombs/textures';
import { sameBoard } from '../map/boardConversion';
import {
  getTileTexture,
  getWallTexture,
  OVERTIME_WALL_TEXTURE,
  TILE_SIZE,
} from '../map/TileMap';
import { pickTableDecorIndex, TABLE_DECOR_URLS } from '../map/tableDecor';
import { TileType } from '../map/types';
import { PlayerLayer } from '../players/PlayerLayer';
import { loadPlayerTextures } from '../players/textures';
import { decorDepth, tileDepth } from './depth';

/** Loads table decor overlay textures, returning `null` for any missing asset. */
async function loadTableDecorTextures(): Promise<(Texture | null)[]> {
  const results = await Promise.allSettled(
    TABLE_DECOR_URLS.map(async (url) => {
      const texture = await Assets.load<Texture>(url);
      texture.source.scaleMode = 'linear';
      texture.source.autoGenerateMipmaps = false;
      return texture;
    })
  );

  return TABLE_DECOR_URLS.map((_, index) => {
    const result = results[index];
    return result?.status === 'fulfilled' ? result.value : null;
  });
}

/** Pixi scene graph for the game board and all active match entities. */
export class GameScene extends Container {
  private floorLayer = new Container();
  private bombLayer = new BombLayer();
  private powerUpLayer = new PowerUpLayer();
  // Map obstacles and player bodies share this Y-sorted container (`depth.ts`).
  private worldLayer = new Container();
  // Separate nameplate layer so labels stay above obstacles without raising player bodies.
  private labelLayer = new Container();
  private playerLayer = new PlayerLayer(this.worldLayer, this.labelLayer);
  private explosionLayer = new ExplosionLayer();
  // Topmost layer: overtime closing walls render above all other layers.
  private overtimeWallLayer = new Container();
  // Tile sprites inside `worldLayer`, tracked so they can be rebuilt without touching players.
  private readonly mapSprites: Sprite[] = [];

  // Disjoint `x:y` sets distinguishing initial border walls from overtime-closed walls.
  private readonly staticWallTiles = new Set<string>();
  private readonly closedWallTiles = new Set<string>();

  private map: number[][];
  private mapBuilt = false;
  // Defer sprite creation until textures load so sprites never bind `Texture.EMPTY`
  // (which triggers Firefox's WebGL "lazy initialization" warning).
  private assetsReady = false;
  private tableDecorTextures: (Texture | null)[] = [];
  private indestructibleDecorIndices = new Map<string, number>();
  private players: readonly GamePlayerSnapshot[];
  private bombs: readonly BombSnapshot[] = [];
  private explosions: readonly ExplosionSnapshot[] = [];
  private powerUps: readonly PowerUpSnapshot[] = [];
  private nowMs = 0;

  constructor(map: number[][], players: readonly GamePlayerSnapshot[] = []) {
    super();

    // Defensive copy: demo mode mutates its map in place, and `setTiles` diffs via `sameBoard`.
    this.map = map.map((row) => [...row]);
    this.players = players;

    this.worldLayer.sortableChildren = true;
    this.labelLayer.sortableChildren = true;

    this.addChild(this.floorLayer);
    this.addChild(this.powerUpLayer);
    this.addChild(this.bombLayer);
    this.addChild(this.worldLayer);
    this.addChild(this.labelLayer);
    this.addChild(this.explosionLayer);
    this.addChild(this.overtimeWallLayer);

    void this.init();
  }

  get timeMs(): number {
    return this.nowMs;
  }

  setPlayers(players: readonly GamePlayerSnapshot[]): void {
    this.players = players;

    if (!this.assetsReady) {
      return;
    }

    this.playerLayer.setPlayers(players);
  }

  setBombs(bombs: readonly BombSnapshot[]): void {
    this.bombs = bombs;

    if (!this.assetsReady) {
      return;
    }

    this.bombLayer.setBombs(bombs);
  }

  setExplosions(explosions: readonly ExplosionSnapshot[]): void {
    this.explosions = explosions;

    if (!this.assetsReady) {
      return;
    }

    this.explosionLayer.setExplosions(explosions);
  }

  setPowerUps(powerUps: readonly PowerUpSnapshot[]): void {
    this.powerUps = powerUps;

    if (!this.assetsReady) {
      return;
    }

    this.powerUpLayer.setPowerUps(powerUps);
  }

  /**
   * Applies an authoritative tile map, skipping unchanged boards and rebuilding
   * only obstacle/wall sprites while preserving the floor layer underneath.
   */
  setTiles(map: number[][]): void {
    if (sameBoard(this.map, map)) {
      return;
    }

    const sizeChanged =
      map.length !== this.map.length || map[0]?.length !== this.map[0]?.length;

    this.map = map;

    if (!this.mapBuilt) {
      return;
    }

    if (sizeChanged) {
      // Rebuild everything if board dimensions ever change mid-match.
      this.clearLayer(this.floorLayer);
      this.clearMapSprites();
      this.clearLayer(this.overtimeWallLayer);
      this.buildMap();
      return;
    }

    this.rebuildObstacles();
  }

  setLabelsVisible(visible: boolean): void {
    this.playerLayer.setLabelsVisible(visible);
  }

  /** Highlights the focused player's sprite on the board. */
  setHighlightedPlayer(playerId: string | null): void {
    this.playerLayer.setHighlightedPlayer(playerId);
  }

  update(deltaMs: number): void {
    this.nowMs += deltaMs;

    this.playerLayer.update(deltaMs);
    this.powerUpLayer.update(this.nowMs);
    this.bombLayer.update(this.nowMs);
    this.explosionLayer.update(this.nowMs);
  }

  private async init(): Promise<void> {
    try {
      const [sheet, playerTextures, fxTextures, tableDecor] = await Promise.all(
        [
          Assets.load('/game/atlas/tileset.json'),
          loadPlayerTextures(),
          loadFxTextures(),
          loadTableDecorTextures(),
        ]
      );

      const atlas = sheet.textures as Record<string, Texture>;

      for (const key in atlas) {
        const texture = atlas[key];

        if (texture?.source) {
          texture.source.scaleMode = 'linear';
          texture.source.autoGenerateMipmaps = false;
        }
      }

      this.assetsReady = true;

      this.playerLayer.setTextures(playerTextures);
      this.playerLayer.setPlayers(this.players);
      this.bombLayer.setTextures(fxTextures);
      this.explosionLayer.setTextures(fxTextures);
      this.powerUpLayer.setTextures(fxTextures);
      this.tableDecorTextures = tableDecor;
      this.setBombs(this.bombs);
      this.setExplosions(this.explosions);
      this.setPowerUps(this.powerUps);
      this.buildMap();
    } catch (error) {
      console.error('[GameScene] Failed to load assets:', error);
    }
  }

  private buildMap(): void {
    for (let y = 0; y < this.map.length; y++) {
      for (let x = 0; x < this.map[y].length; x++) {
        const tile = this.map[y][x];

        // Always place floor under destructible crates so destroying them reveals floor.
        if (tile === TileType.DESTRUCTIBLE) {
          const floor = this.createTileSprite(TileType.FLOOR, x, y);

          if (floor) {
            this.floorLayer.addChild(floor);
          }
        }

        if (tile === TileType.WALL) {
          this.addWallSprite(x, y, true);
          continue;
        }

        const sprite = this.createTileSprite(tile, x, y);

        if (!sprite) {
          continue;
        }

        if (tile === TileType.FLOOR) {
          this.floorLayer.addChild(sprite);
        } else if (tile === TileType.DESTRUCTIBLE) {
          this.addMapSprite(sprite, tileDepth(y));
        } else if (tile === TileType.INDESTRUCTIBLE) {
          this.addMapSprite(sprite, tileDepth(y));

          const decor = this.createIndestructibleDecorSprite(x, y);

          if (decor) {
            this.addMapSprite(decor, decorDepth(y));
          }
        } else {
          this.floorLayer.addChild(sprite);
        }
      }
    }

    this.mapBuilt = true;
  }

  /**
   * Rebuilds destructible crates, indestructibles, and walls. Newly closed
   * overtime walls go to `overtimeWallLayer` with `OVERTIME_WALL_TEXTURE`.
   */
  private rebuildObstacles(): void {
    this.clearMapSprites();
    this.clearLayer(this.overtimeWallLayer);

    for (let y = 0; y < this.map.length; y++) {
      for (let x = 0; x < this.map[y].length; x++) {
        const tile = this.map[y][x];

        if (
          tile !== TileType.DESTRUCTIBLE &&
          tile !== TileType.INDESTRUCTIBLE &&
          tile !== TileType.WALL
        ) {
          continue;
        }

        if (tile === TileType.WALL) {
          this.addWallSprite(x, y, false);
          continue;
        }

        const sprite = this.createTileSprite(tile, x, y);

        if (!sprite) {
          continue;
        }

        if (tile === TileType.DESTRUCTIBLE) {
          this.addMapSprite(sprite, tileDepth(y));
        } else {
          this.addMapSprite(sprite, tileDepth(y));

          const decor = this.createIndestructibleDecorSprite(x, y);

          if (decor) {
            this.addMapSprite(decor, decorDepth(y));
          }
        }
      }
    }
  }

  /**
   * Places a `WALL` tile on either `worldLayer` (static border recorded at
   * build) or `overtimeWallLayer` (newly closed overtime wall).
   */
  private addWallSprite(x: number, y: number, atBuild: boolean): void {
    const key = `${x}:${y}`;
    const closed = atBuild
      ? this.closedWallTiles.has(key)
      : !this.staticWallTiles.has(key);

    if (closed) {
      this.closedWallTiles.add(key);
    } else {
      this.staticWallTiles.add(key);
    }

    const sprite = this.createTileSprite(
      TileType.WALL,
      x,
      y,
      closed ? OVERTIME_WALL_TEXTURE : undefined
    );

    if (!sprite) {
      return;
    }

    if (closed) {
      this.overtimeWallLayer.addChild(sprite);
    } else {
      this.addMapSprite(sprite, tileDepth(y));
    }
  }

  private clearLayer(layer: Container): void {
    // `destroy({ children: true })` preserves shared atlas textures.
    for (const child of layer.removeChildren()) {
      child.destroy({ children: true });
    }
  }

  private addMapSprite(sprite: Sprite, depth: number): void {
    sprite.zIndex = depth;
    this.worldLayer.addChild(sprite);
    this.mapSprites.push(sprite);
  }

  private clearMapSprites(): void {
    for (const sprite of this.mapSprites) {
      sprite.removeFromParent();
      sprite.destroy({ children: true });
    }

    this.mapSprites.length = 0;
  }

  private createIndestructibleDecorSprite(x: number, y: number): Sprite | null {
    const key = `${x}:${y}`;
    let decorIndex = this.indestructibleDecorIndices.get(key);

    if (decorIndex === undefined) {
      decorIndex = pickTableDecorIndex();
      this.indestructibleDecorIndices.set(key, decorIndex);
    }

    const texture = this.tableDecorTextures[decorIndex] ?? null;

    if (!texture) {
      return null;
    }

    const sprite = new Sprite(texture);
    sprite.roundPixels = true;
    sprite.width = TILE_SIZE;
    sprite.height = TILE_SIZE;
    sprite.x = Math.round(x * TILE_SIZE);
    sprite.y = Math.round(y * TILE_SIZE);

    return sprite;
  }

  private createTileSprite(
    tile: number,
    x: number,
    y: number,
    textureOverride?: string
  ): Sprite | null {
    // Walls pick their texture based on adjacent floor; overtime closures force `OVERTIME_WALL_TEXTURE`.
    const textureName =
      textureOverride ??
      (tile === TileType.WALL
        ? getWallTexture(this.map, x, y)
        : getTileTexture(tile));

    if (!textureName) {
      return null;
    }

    const sprite = Sprite.from(textureName);
    sprite.roundPixels = true;
    sprite.width = TILE_SIZE;
    sprite.height = TILE_SIZE;

    if (sprite.texture?.source) {
      sprite.texture.source.scaleMode = 'linear';
    }

    sprite.x = Math.round(x * TILE_SIZE);
    sprite.y = Math.round(y * TILE_SIZE);

    return sprite;
  }
}
