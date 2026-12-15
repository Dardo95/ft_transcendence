/**
 * PixiJS container layer that reconciles active bomb snapshots with `BombSprite` instances.
 */

import type { BombSnapshot } from '@transcendence/shared';
import { Container } from 'pixi.js';

import { BombSprite } from './BombSprite';
import type { FxTextureMap } from './textures';

/** Renders and updates active bombs by diffing snapshots by bomb ID. */
export class BombLayer extends Container {
  private readonly sprites = new Map<string, BombSprite>();

  private textures: FxTextureMap = {};

  setTextures(textures: FxTextureMap): void {
    this.textures = textures;
  }

  /** Diffs incoming bomb snapshots, creating, updating, or destroying sprites as needed. */
  setBombs(bombs: readonly BombSnapshot[]): void {
    const currentIds = new Set(bombs.map((bomb) => bomb.id));

    for (const [id, sprite] of this.sprites) {
      if (currentIds.has(id)) {
        continue;
      }

      this.removeChild(sprite);
      sprite.destroy({ children: true });
      this.sprites.delete(id);
    }

    for (const bomb of bombs) {
      const existing = this.sprites.get(bomb.id);

      if (existing) {
        existing.setBomb(bomb);
        continue;
      }

      const frames = this.textures.bombFrames?.length
        ? [...this.textures.bombFrames]
        : this.textures.bomb
          ? [this.textures.bomb]
          : [];

      if (frames.length === 0) {
        continue;
      }

      const sprite = new BombSprite(bomb, frames);
      this.sprites.set(bomb.id, sprite);
      this.addChild(sprite);
    }
  }

  /** Advances fuse pulse and frame animations for all active bombs. */
  update(nowMs: number): void {
    for (const sprite of this.sprites.values()) {
      sprite.update(nowMs);
    }
  }
}
