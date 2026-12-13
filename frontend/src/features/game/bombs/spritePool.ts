/**
 * Shared PixiJS sprite pool for short-lived bomb and explosion FX sprites.
 */

import { Sprite, Texture } from 'pixi.js';

import { ObjectPool } from '../lib/pool';

/** Recycles sprites for transient effects (e.g. explosions) instead of allocating/destroying per blast. */
export const spritePool = new ObjectPool<Sprite>(
  () => new Sprite(),
  (sprite) => {
    sprite.texture = Texture.EMPTY;
    sprite.position.set(0, 0);
    sprite.scale.set(1);
    sprite.alpha = 1;
    sprite.visible = true;
  }
);
