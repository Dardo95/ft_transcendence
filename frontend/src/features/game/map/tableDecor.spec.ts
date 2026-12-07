import { describe, expect, it } from 'vitest';

import { pickTableDecorIndex, TABLE_DECOR_URLS } from './tableDecor';

describe('pickTableDecorIndex', () => {
  it('maps the rng into the decor list range', () => {
    // Sin índices fijos: la lista puede crecer y los valores
    // concretos dependen de su longitud.
    const last = TABLE_DECOR_URLS.length - 1;

    expect(pickTableDecorIndex(() => 0)).toBe(0);
    expect(pickTableDecorIndex(() => 0.999)).toBe(last);

    const middle = pickTableDecorIndex(() => 0.5);

    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(last);
  });

  it('stays inside the decor list with the real rng', () => {
    for (let attempt = 0; attempt < 50; attempt++) {
      const picked = pickTableDecorIndex();

      expect(picked).toBeGreaterThanOrEqual(0);
      expect(picked).toBeLessThan(TABLE_DECOR_URLS.length);
    }
  });
});
