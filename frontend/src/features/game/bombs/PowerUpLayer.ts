/**
 * PixiJS container layer rendering ground power-ups with lobby-matched hop animations and shadows.
 */

import type { PowerUpSnapshot } from '@transcendence/shared';
import { Container, Sprite, type Graphics } from 'pixi.js';

import {
  hopOffset,
  hopShadowScale,
  itemPhase,
  powerUpShadowAlpha,
} from '../animation/motion';
import { createFloorShadow } from '../animation/shadowShape';
import { TILE_SIZE } from '../map/TileMap';
import { powerUpTextureName } from './powerUpTexture';
import type { FxTextureMap } from './textures';

interface PowerUpView {
  container: Container;
  sprite: Sprite;
  /** Ground shadow drawn once; only scale and alpha animate per frame. */
  shadow: Graphics;
  /** Per-item hop cycle phase offset. */
  phase: number;
}

/**
 * Renders active ground power-ups by diffing snapshots by ID.
 * Each item uses a golden-ratio phase offset so pickups do not hop in unison.
 */
export class PowerUpLayer extends Container {
  private readonly views = new Map<string, PowerUpView>();
  private phaseCounter = 0;

  private textures: FxTextureMap = {};

  setTextures(textures: FxTextureMap): void {
    this.textures = textures;
  }

  /** Diffs incoming power-up snapshots, spawning new views and removing collected ones. */
  setPowerUps(powerUps: readonly PowerUpSnapshot[]): void {
    const currentIds = new Set(powerUps.map((powerUp) => powerUp.id));

    for (const [id, view] of this.views) {
      if (currentIds.has(id)) {
        continue;
      }

      this.removeChild(view.container);
      view.container.destroy({ children: true });
      this.views.delete(id);
    }

    for (const powerUp of powerUps) {
      if (this.views.has(powerUp.id)) {
        continue;
      }

      const textureName = powerUpTextureName(powerUp.type);
      const texture = textureName ? this.textures[textureName] : null;

      if (!texture) {
        continue;
      }

      const sprite = new Sprite(texture);
      sprite.anchor.set(0.5);
      sprite.width = TILE_SIZE;
      sprite.height = TILE_SIZE;
      sprite.roundPixels = true;

      const shadow = createFloorShadow();
      const container = new Container();
      container.position.set(
        (powerUp.position.x + 0.5) * TILE_SIZE,
        (powerUp.position.y + 0.5) * TILE_SIZE
      );
      container.addChild(shadow, sprite);

      this.views.set(powerUp.id, {
        container,
        sprite,
        shadow,
        phase: itemPhase(this.phaseCounter++),
      });
      this.addChild(container);
    }
  }

  /** Animates each power-up's hop offset and ground shadow using the lobby curve. */
  update(nowMs: number): void {
    for (const view of this.views.values()) {
      view.sprite.y = hopOffset(view.phase, nowMs);
      view.shadow.scale.x = hopShadowScale(view.phase, nowMs);
      view.shadow.alpha = powerUpShadowAlpha(view.phase, nowMs);
    }
  }
}
