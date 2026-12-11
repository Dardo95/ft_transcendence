import type { BombSnapshot, ExplosionSnapshot } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import {
  bombsToSceneClock,
  explosionsToSceneClock,
  nextSceneClockOffsetMs,
  SCENE_CLOCK_REANCHOR_MS,
} from './sceneClock';

function bomb(detonateAt: number): BombSnapshot {
  return {
    id: 'b1',
    ownerId: 'p1',
    position: { x: 3, y: 5 },
    detonateAt,
    blastRadius: 2,
  };
}

function explosion(expiresAt: number): ExplosionSnapshot {
  return {
    id: 'e1',
    cells: [{ x: 3, y: 5 }],
    expiresAt,
  };
}

describe('nextSceneClockOffsetMs', () => {
  it('anchors the server clock on the first snapshot', () => {
    // Reloj del servidor (arranca en 0 al boot) 
    expect(nextSceneClockOffsetMs(null, 5_400_000, 1_200)).toBe(-5_398_800);
  });

  it('keeps the anchor while snapshot latency jitters', () => {
    const anchor = nextSceneClockOffsetMs(null, 5_400_000, 1_200);

    // 20 Hz con latencia variable: la medición baila unos pocos ms.
    const jittered = nextSceneClockOffsetMs(
      anchor,
      5_400_050 + 40,
      1_250 + 40 + 35
    );

    expect(jittered).toBe(anchor);
  });

  it('re-anchors after a jump bigger than the tolerance', () => {
    const anchor = nextSceneClockOffsetMs(null, 5_400_000, 1_200);

    // La pestaña estuvo en segundo plano: el reloj de la escena salta.
    const jumped = nextSceneClockOffsetMs(
      anchor,
      5_400_100,
      1_200 + 100 + SCENE_CLOCK_REANCHOR_MS
    );

    expect(jumped).not.toBe(anchor);
    expect(jumped).toBe(1_200 + 100 + SCENE_CLOCK_REANCHOR_MS - 5_400_100);
  });

  it('keeps the current anchor when the server clock is missing', () => {
    const anchor = nextSceneClockOffsetMs(null, 5_400_000, 1_200);

    expect(nextSceneClockOffsetMs(anchor, Number.NaN, 5_000)).toBe(anchor);
    // Sin ancla previa tampoco se rompe el pintado.
    expect(nextSceneClockOffsetMs(null, Number.NaN, 5_000)).toBe(0);
  });
});

describe('bombsToSceneClock', () => {
  it('expresses detonateAt in the scene clock', () => {
    const offsetMs = nextSceneClockOffsetMs(null, 5_400_000, 1_200);
    // Mecha de 3 s colocada en el servidor 2 s antes del snapshot.
    const [converted] = bombsToSceneClock([bomb(5_401_000)], offsetMs);

    expect(converted?.detonateAt).toBe(2_200);
  });

  it('leaves the rest of the snapshot untouched', () => {
    const original = bomb(5_401_000);
    const [converted] = bombsToSceneClock([original], -1_000);

    expect(converted).not.toBe(original);
    expect(converted).toEqual({ ...original, detonateAt: 4_400_000 });
    expect(original.detonateAt).toBe(5_401_000);
  });

  it('keeps a stable detonateAt across snapshots with a fixed offset', () => {
    const offsetMs = nextSceneClockOffsetMs(null, 5_400_000, 1_200);
    const first = bombsToSceneClock([bomb(5_401_000)], offsetMs);
    const second = bombsToSceneClock([bomb(5_401_000)], offsetMs);

    expect(second[0]?.detonateAt).toBe(first[0]?.detonateAt);
  });
});

describe('explosionsToSceneClock', () => {
  it('expresses expiresAt in the scene clock', () => {
    const offsetMs = nextSceneClockOffsetMs(null, 5_400_000, 1_200);
    const [converted] = explosionsToSceneClock(
      [explosion(5_400_400)],
      offsetMs
    );

    expect(converted?.expiresAt).toBe(1_600);
  });
});
