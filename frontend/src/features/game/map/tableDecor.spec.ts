import { describe, expect, it } from 'vitest';

import { pickTableDecorIndex, TABLE_DECOR_URLS } from './tableDecor';

describe('pickTableDecorIndex', () => {
  it('maps the rng into the decor list range', () => {
    expect(pickTableDecorIndex(() => 0)).toBe(0);
    expect(pickTableDecorIndex(() => 0.25)).toBe(1);
    expect(pickTableDecorIndex(() => 0.5)).toBe(2);
    expect(pickTableDecorIndex(() => 0.999)).toBe(3);
  });

  it('stays inside the decor list with the real rng', () => {
    for (let attempt = 0; attempt < 50; attempt++) {
      const picked = pickTableDecorIndex();

      expect(picked).toBeGreaterThanOrEqual(0);
      expect(picked).toBeLessThan(TABLE_DECOR_URLS.length);
    }
  });
});
