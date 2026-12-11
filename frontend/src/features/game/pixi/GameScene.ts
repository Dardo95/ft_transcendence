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

/**
 * Carga los overlays de mesa. Devuelve `null` en las posiciones
 * cuyo asset faltó para no romper el pintado del tablero.
 */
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

export class GameScene extends Container {
  private floorLayer = new Container();
  private bombLayer = new BombLayer();
  private powerUpLayer = new PowerUpLayer();
  // Tiles del mapa y cuerpos de jugadores en un mismo contenedor
  // ordenado por profundidad (`depth.ts`): quien pisa más abajo
  // se dibuja encima (Y-sort).
  private worldLayer = new Container();
  // Capa propia para las placas de nombre: `PlayerLayer` monta
  // cada `nameGroup` aquí para que las placas queden por encima
  // de los objetos sin mover el cuerpo del jugador arriba.
  private labelLayer = new Container();
  private playerLayer = new PlayerLayer(this.worldLayer, this.labelLayer);
  private explosionLayer = new ExplosionLayer();
  // Última capa: los muros que cierra el overtime se pintan por
  // encima de todo lo demás (decoraciones de mesa, cajas, power-ups,
  // bombas, jugadores y explosiones).
  private overtimeWallLayer = new Container();
  // Sprites de casillas (cajas, muros, indestructibles y su
  // decoración) dentro de `worldLayer`: se repintan juntos sin
  // tocar los jugadores que comparten el contenedor.
  private readonly mapSprites: Sprite[] = [];

  // Claves `x:y` de las casillas WALL vistas en el primer pintado
  // (bordes del mapa) y de las que el overtime convirtió en muro.
  // Disjuntas: una casilla es estática o es un cierre, nunca ambas.
  private readonly staticWallTiles = new Set<string>();
  private readonly closedWallTiles = new Set<string>();

  private map: number[][];
  // true cuando `buildMap` ya pintó el tablero: hasta entonces
  // `setTiles` solo guarda el mapa para que `init()` lo use.
  private mapBuilt = false;
  // true cuando `init()` cargó atlas y texturas: hasta entonces
  // los setters solo guardan el snapshot, para que los sprites no
  // nazcan con `Texture.EMPTY` (una fuente sin píxeles que Firefox
  // avisa al dibujarla: "lazy initialization").
  private assetsReady = false;
  // Overlays de mesa por índice de `TABLE_DECOR_URLS` (`null`
  // donde el asset faltó).
  private tableDecorTextures: (Texture | null)[] = [];
  private indestructibleDecorIndices = new Map<string, number>();
  private players: readonly GamePlayerSnapshot[];
  private bombs: readonly BombSnapshot[] = [];
  private explosions: readonly ExplosionSnapshot[] = [];
  private powerUps: readonly PowerUpSnapshot[] = [];
  private nowMs = 0;

  constructor(map: number[][], players: readonly GamePlayerSnapshot[] = []) {
    super();

    // Copia defensiva: la demo muta su mapa en el sitio y la
    // escena debe poder detectar el cambio en `setTiles`
    // (`sameBoard` compara contra su propio mapa).
    this.map = map.map((row) => [...row]);
    this.players = players;

    // Ambas capas ordenan a sus hijos por `zIndex`.
    this.worldLayer.sortableChildren = true;
    this.labelLayer.sortableChildren = true;

    // Orden fijo entre capas; dentro de `worldLayer` manda la
    // profundidad (Y-sort): detrás solo al norte de un objeto,
    // por encima al sur, este y oeste.
    this.addChild(this.floorLayer);
    // Power-ups sobre el piso y bajo los jugadores: se ven al
    // destruir la caja y se pisan para recogerlos.
    this.addChild(this.powerUpLayer);
    this.addChild(this.bombLayer);
    this.addChild(this.worldLayer);
    // Placas de nombre en su propia capa: siempre visibles por
    // encima de los objetos, sin subir el cuerpo del jugador.
    this.addChild(this.labelLayer);
    this.addChild(this.explosionLayer);
    // Última capa de la escena: los cierres del overtime quedan
    // por encima de decoraciones, cajas, jugadores y explosiones.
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
   * Aplica el tablero autoritativo del servidor. Los snapshots
   * llegan a 20 Hz, así que:
   * - Si el mapa no cambia (`sameBoard`), no se hace nada.
   * - Si cambia, se repintan los tiles de cajas y muros; el piso
   *   permanece pintado debajo de las casillas cambiantes.
   * - Si el atlas aún no cargó, `init()` construirá este mapa.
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
      // Caso teórico: el backend no cambia las dimensiones del
      // tablero en una partida. Si llegara a pasar, se repinta
      // entero en vez de dejar sprites fuera del nuevo tamaño.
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

      // Texturas listas: a partir de aquí los setters aplican a
      // las capas en vez de solo guardar el snapshot.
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

        // El piso se pinta siempre debajo de las cajas: cuando
        // una explosión la elimine, quedará el suelo y no un
        // hueco en el tablero.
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
   * Repinta los tiles de cajas destructibles, obstáculos
   * indestructibles y muros dentro de `worldLayer`. Normalmente
   * solo desaparecen cajas al explotar, pero durante
   * overtime también aparecen muros (`WALL`) sobre casillas de suelo o cajas:
   * esos cierres van a la capa superior (`overtimeWallLayer`) con
   * `OVERTIME_WALL_TEXTURE`, mientras los bordes siguen en `worldLayer`.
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
   * Pinta una casilla `WALL` en la capa que le corresponde.
   *
   * - `atBuild: true` (primer pintado o cambio de tamaño): toda
   *   casilla `WALL` es un borde del mapa y se registra como
   *   estática, salvo que ya fuera un cierre del overtime.
   * - `atBuild: false` (repintado tras un cambio de tablero): una
   *   casilla `WALL` sin registrar es una que acaba de cerrar el
   *   overtime → capa superior con `OVERTIME_WALL_TEXTURE`.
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
    // `destroy({ children: true })` no destruye las texturas
    // (compartidas del atlas), igual que en BombLayer/PlayerLayer.
    for (const child of layer.removeChildren()) {
      child.destroy({ children: true });
    }
  }

  /**
   * Añade un tile a `worldLayer` con su profundidad de fila y lo
   * registra para poder repintarlo sin tocar los jugadores que
   * comparten el contenedor.
   */
  private addMapSprite(sprite: Sprite, depth: number): void {
    sprite.zIndex = depth;
    this.worldLayer.addChild(sprite);
    this.mapSprites.push(sprite);
  }

  /** Destruye solo los tiles de `worldLayer` (los jugadores no). */
  private clearMapSprites(): void {
    for (const sprite of this.mapSprites) {
      sprite.removeFromParent();
      sprite.destroy({ children: true });
    }

    this.mapSprites.length = 0;
  }

  /**
   * Overlay aleatorio del electrodoméstico sobre la mesa: cada
   * casilla tira la suya al construir el mapa.
   */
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
    // Los muros eligen su pieza según la cara que dan al piso
    // (banda de unión); el resto de las casillas es fijo. Los
    // cierres del overtime fuerzan `OVERTIME_WALL_TEXTURE`.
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
