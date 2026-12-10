import { describe, expect, it } from 'vitest';

import { bombFrameIndex, BOMB_FRAME_MS } from './bombFrameIndex';

describe('bombFrameIndex', () => {
  it('starts at frame 0', () => {
    expect(bombFrameIndex(0, 7)).toBe(0);
  });

  it('advances one frame per frame duration', () => {
    expect(bombFrameIndex(BOMB_FRAME_MS, 7)).toBe(1);
    expect(bombFrameIndex(BOMB_FRAME_MS * 2, 7)).toBe(2);
  });

  it('wraps around frameCount', () => {
    expect(bombFrameIndex(BOMB_FRAME_MS * 7, 7)).toBe(0);
    expect(bombFrameIndex(BOMB_FRAME_MS * 8, 7)).toBe(1);
  });

  it('uses a custom frame duration', () => {
    expect(bombFrameIndex(50, 4, 25)).toBe(2);
    expect(bombFrameIndex(100, 4, 25)).toBe(0);
  });

  it('returns 0 for empty or invalid frames', () => {
    expect(bombFrameIndex(1000, 0)).toBe(0);
    expect(bombFrameIndex(1000, -1)).toBe(0);
    expect(bombFrameIndex(1000, 4, 0)).toBe(0);
  });

  it('clamps negative time to 0', () => {
    expect(bombFrameIndex(-1000, 4)).toBe(0);
  });
});
