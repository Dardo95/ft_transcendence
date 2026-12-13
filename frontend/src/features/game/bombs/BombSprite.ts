/**
 * Animated PixiJS bomb sprite with escalating fuse pulse, frame cycling, and red warning tint.
 */

import type { BombSnapshot } from '@transcendence/shared';
import { Container, Sprite, Texture } from 'pixi.js';

import { TILE_SIZE } from '../map/TileMap';
import { bombFrameIndex } from './bombFrameIndex';

const MIN_FUSE_MS = 1;
const BASE_PULSE_HZ = 2;
const MAX_PULSE_HZ = 10;
const BASE_PULSE_SCALE = 0.06;
const MAX_PULSE_SCALE = 0.16;
const WHITE_TINT = 0xffffff;
const RED_TINT = 0xff4433;
const RED_FROM_RATIO = 0.4;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function lerpTint(from: number, to: number, t: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    const b = (to >> shift) & 0xff;
    return Math.round(a + (b - a) * t);
  };

  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** Renders a single ticking bomb with urgency-scaled pulse and tint feedback. */
export class BombSprite extends Container {
  readonly bombId: string;

  private readonly body: Sprite;
  private readonly frames: readonly Texture[];

  private detonateAt = 0;
  private fuseWindowMs = 0;
  private hasFuseWindow = false;
  private lastNowMs: number | null = null;
  private phase = 0;

  constructor(bomb: BombSnapshot, frames: readonly Texture[] | Texture) {
    super();

    this.bombId = bomb.id;

    const frameList = Array.isArray(frames) ? frames : [frames];
    this.frames = frameList.length > 0 ? frameList : [Texture.EMPTY];

    this.body = new Sprite(this.frames[0] ?? Texture.EMPTY);
    this.body.anchor.set(0.5);
    this.body.width = TILE_SIZE;
    this.body.height = TILE_SIZE;
    this.body.roundPixels = true;

    this.addChild(this.body);
    this.setBomb(bomb);
  }

  /** Syncs sprite position and resets fuse timing if `detonateAt` changes. */
  setBomb(bomb: BombSnapshot): void {
    this.position.set(
      (bomb.position.x + 0.5) * TILE_SIZE,
      (bomb.position.y + 0.5) * TILE_SIZE
    );

    if (bomb.detonateAt !== this.detonateAt) {
      this.detonateAt = bomb.detonateAt;
      this.fuseWindowMs = 0;
      this.hasFuseWindow = false;
      this.lastNowMs = null;
      this.phase = 0;
      this.body.texture = this.frames[0] ?? Texture.EMPTY;
    }
  }

  /** Updates scale pulse, fuse frame, and red urgency tint for the current timestamp. */
  update(nowMs: number): void {
    if (!this.hasFuseWindow) {
      // Observed fuse window on first frame avoids assuming a fixed backend fuse duration.
      this.fuseWindowMs = Math.max(this.detonateAt - nowMs, MIN_FUSE_MS);
      this.hasFuseWindow = true;
    }

    const deltaMs = this.lastNowMs === null ? 0 : nowMs - this.lastNowMs;
    this.lastNowMs = nowMs;

    const remainingMs = this.detonateAt - nowMs;
    const ratio = clamp01(remainingMs / this.fuseWindowMs);
    const urgency = 1 - ratio;

    const hertz = BASE_PULSE_HZ + (MAX_PULSE_HZ - BASE_PULSE_HZ) * urgency;
    this.phase = (this.phase + (deltaMs * hertz) / 1000) % 1;

    const pulse = 0.5 + 0.5 * Math.sin(this.phase * Math.PI * 2);
    const amplitude =
      BASE_PULSE_SCALE + (MAX_PULSE_SCALE - BASE_PULSE_SCALE) * urgency;

    this.body.scale.set(1 + amplitude * pulse);

    const frameIndex = bombFrameIndex(nowMs, this.frames.length);
    this.body.texture =
      this.frames[frameIndex] ?? this.frames[0] ?? Texture.EMPTY;

    const redT = clamp01((RED_FROM_RATIO - ratio) / RED_FROM_RATIO);
    this.body.tint = lerpTint(WHITE_TINT, RED_TINT, redT);
  }
}
