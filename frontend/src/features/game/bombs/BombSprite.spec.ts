/**
 * @vitest-environment happy-dom
 */
import type { BombSnapshot } from '@transcendence/shared';
import { Sprite, Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';

import {
  bombsToSceneClock,
  nextSceneClockOffsetMs,
} from '../engine/sceneClock';

import { BombSprite } from './BombSprite';

const WHITE_TINT = 0xffffff;
const RED_TINT = 0xff4433;
const FUSE_MS = 3_000;

function bomb(detonateAt: number): BombSnapshot {
  return {
    id: 'b1',
    ownerId: 'p1',
    position: { x: 3, y: 5 },
    detonateAt,
    blastRadius: 2,
  };
}

/** Mismo número de fotogramas que `BOMB_FRAME_URLS`. */
function makeFrames(): Texture[] {
  const frames: Texture[] = [];

  for (let index = 0; index < 7; index++) {
    frames.push(new Texture({ source: Texture.EMPTY.source }));
  }

  return frames;
}

function makeSprite(snapshot: BombSnapshot): BombSprite {
  return new BombSprite(snapshot, makeFrames());
}

function bodyTint(sprite: BombSprite): number {
  const body = sprite.children[0];

  return body instanceof Sprite ? body.tint : WHITE_TINT;
}

describe('BombSprite fuse tint', () => {
  it('stays white while the fuse is far from running out', () => {
    const sprite = makeSprite(bomb(FUSE_MS));

    sprite.update(0);
    expect(bodyTint(sprite)).toBe(WHITE_TINT);

    sprite.update(FUSE_MS * 0.5);
    expect(bodyTint(sprite)).toBe(WHITE_TINT);
  });

  it('paints red as the fuse runs out', () => {
    const sprite = makeSprite(bomb(FUSE_MS));

    sprite.update(0);
    sprite.update(FUSE_MS - 600);
    expect(bodyTint(sprite)).not.toBe(WHITE_TINT);

    sprite.update(FUSE_MS);
    expect(bodyTint(sprite)).toBe(RED_TINT);
  });

  it('keeps the fuse window when the same bomb is repainted', () => {
    const sprite = makeSprite(bomb(FUSE_MS));
    const snapshot = bomb(FUSE_MS);

    sprite.update(0);
    // Los snapshots repintan la bomba 20 veces por segundo: el valor
    // no debe cambiar ni reiniciar la mecha.
    sprite.setBomb(snapshot);
    sprite.setBomb(snapshot);
    sprite.update(FUSE_MS);

    expect(bodyTint(sprite)).toBe(RED_TINT);
  });

  it('turns red for a bomb timed on the server clock', () => {
    // El servidor fecha en su reloj monotónico; sin anclarlo a la
    // escena la mecha nunca llegaría a pintarse de rojo.
    const offsetMs = nextSceneClockOffsetMs(null, 5_400_000, 0);
    const [mapped] = bombsToSceneClock([bomb(5_401_000)], offsetMs);

    const sprite = makeSprite(mapped);

    sprite.update(0);
    expect(bodyTint(sprite)).toBe(WHITE_TINT);

    sprite.update(1_000);
    expect(bodyTint(sprite)).toBe(RED_TINT);
  });
});
