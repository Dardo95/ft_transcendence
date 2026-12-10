/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  HOP_DURATION_MS,
  HOP_KEYFRAMES,
  SHADOW_ALPHA_SCALE,
  hopOffset,
  hopShadowAlpha,
  hopShadowScale,
  itemPhase,
  powerUpShadowAlpha,
} from './motion';

// El lobby (CSS y sus clases) es la otra cara de estos criterios:
// se leen del disco en cada corrida para que el spec los capture si
// alguien los cambia. Vitest vacía los `.css` importados aunque se
// pidan con `?raw`, por eso es `node:fs` y no `import.meta.glob`.
function readSource(relativePath: string): string {
  const sourcePath = fileURLToPath(new URL(relativePath, import.meta.url));

  return readFileSync(sourcePath, 'utf8');
}

interface KeyframeBlock {
  percents: number[];
  body: string;
}

/** Bloques `porcentajes { valores }` de un `@keyframes` dado. */
function keyframeBlocks(css: string, name: string): KeyframeBlock[] {
  const match = css.match(
    new RegExp(`@keyframes\\s+${name}\\s*\\{([\\s\\S]*?)\\n\\}`)
  );

  if (!match) {
    return [];
  }

  const blocks: KeyframeBlock[] = [];
  const pattern = /([\d.,\s%]+)\{([^}]*)\}/g;
  let found = pattern.exec(match[1]);

  while (found) {
    const percents = (found[1].match(/\d+/g) ?? []).map(Number);
    blocks.push({ percents, body: found[2] });
    found = pattern.exec(match[1]);
  }

  return blocks;
}

/** Porcentaje → desplazamiento `translateY` de `lobby-char-hop`. */
function hopOffsets(css: string): Map<number, number> {
  const offsets = new Map<number, number>();

  for (const block of keyframeBlocks(css, 'lobby-char-hop')) {
    const match = block.body.match(/translateY\((-?[\d.]+)(?:px)?\)/);

    if (!match) {
      continue;
    }

    for (const percent of block.percents) {
      offsets.set(percent, Number(match[1]));
    }
  }

  return offsets;
}

interface ShadowPulse {
  scaleX: number;
  alpha: number;
}

/** Porcentaje → `scaleX`/`opacity` de `lobby-char-shadow-pulse`. */
function shadowPulse(css: string): Map<number, ShadowPulse> {
  const pulse = new Map<number, ShadowPulse>();

  for (const block of keyframeBlocks(css, 'lobby-char-shadow-pulse')) {
    const scaleX = block.body.match(/scaleX\(([\d.]+)\)/);
    const alpha = block.body.match(/opacity:\s*([\d.]+)/);

    if (!scaleX || !alpha) {
      continue;
    }

    for (const percent of block.percents) {
      const entry: ShadowPulse = {
        scaleX: Number(scaleX[1]),
        alpha: Number(alpha[1]),
      };
      pulse.set(percent, entry);
    }
  }

  return pulse;
}

describe('motion', () => {
  it('stays within the lobby bounds', () => {
    for (let elapsedMs = 0; elapsedMs <= HOP_DURATION_MS; elapsedMs += 7) {
      const offset = hopOffset(0, elapsedMs);
      expect(offset).toBeGreaterThanOrEqual(-8);
      expect(offset).toBeLessThanOrEqual(0);

      const scale = hopShadowScale(0, elapsedMs);
      expect(scale).toBeGreaterThanOrEqual(0.68);
      expect(scale).toBeLessThanOrEqual(1);

      const alpha = hopShadowAlpha(0, elapsedMs);
      expect(alpha).toBeGreaterThanOrEqual(0.45);
      expect(alpha).toBeLessThanOrEqual(0.95);
    }
  });

  it('repeats every HOP_DURATION_MS', () => {
    for (const elapsedMs of [0, 137, 308, 1000.5, 2199]) {
      const next = elapsedMs + HOP_DURATION_MS;

      expect(hopOffset(0, next)).toBeCloseTo(hopOffset(0, elapsedMs), 9);
      expect(hopShadowScale(0, next)).toBeCloseTo(
        hopShadowScale(0, elapsedMs),
        9
      );
      expect(hopShadowAlpha(0, next)).toBeCloseTo(
        hopShadowAlpha(0, elapsedMs),
        9
      );
    }
  });

  it('hits the lobby keyframes', () => {
    const at = (percent: number) => (HOP_DURATION_MS * percent) / 100;

    expect(hopOffset(0, at(0))).toBeCloseTo(0, 5);
    expect(hopOffset(0, at(14))).toBeCloseTo(-8, 5);
    expect(hopOffset(0, at(36))).toBeCloseTo(-3, 5);
    expect(hopShadowScale(0, at(14))).toBeCloseTo(0.68, 5);
    expect(hopShadowAlpha(0, at(14))).toBeCloseTo(0.45, 5);
    expect(hopShadowAlpha(0, at(36))).toBeCloseTo(0.72, 5);
  });

  it('keeps the shadow in step with the hop', () => {
    let peakMs = 0;
    let lowest = 0;

    for (let elapsedMs = 0; elapsedMs <= HOP_DURATION_MS; elapsedMs++) {
      if (hopOffset(0, elapsedMs) < lowest) {
        lowest = hopOffset(0, elapsedMs);
        peakMs = elapsedMs;
      }
    }

    expect(hopOffset(0, peakMs)).toBeCloseTo(-8, 3);
    expect(hopShadowScale(0, peakMs)).toBeCloseTo(0.68, 3);
    expect(hopShadowAlpha(0, peakMs)).toBeCloseTo(0.45, 3);
  });

  it('spreads item phases apart', () => {
    const phases: number[] = [];

    for (let index = 0; index < 8; index++) {
      const phase = itemPhase(index);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(HOP_DURATION_MS);
      phases.push(phase);
    }

    expect(phases[0]).toBe(0);
    expect(new Set(phases).size).toBe(phases.length);
  });

  it('dims the power-up shadow by SHADOW_ALPHA_SCALE', () => {
    for (let elapsedMs = 0; elapsedMs <= HOP_DURATION_MS; elapsedMs += 7) {
      const lobby = hopShadowAlpha(0, elapsedMs);
      const scaled = powerUpShadowAlpha(0, elapsedMs);

      expect(scaled).toBeCloseTo(lobby * SHADOW_ALPHA_SCALE, 10);
      expect(scaled).toBeLessThanOrEqual(lobby);
    }
  });
});

describe('motion criteria match the lobby CSS', () => {
  const css = readSource('../../../index.css');
  const styles = readSource('../../../components/layout/layoutStyles.ts');

  it('loads index.css and layoutStyles.ts', () => {
    expect(css).toContain('@keyframes lobby-char-hop');
    expect(styles).toContain('lobby-char-hop_');
  });

  it('has the lobby hop keyframes', () => {
    const offsets = hopOffsets(css);

    expect(offsets.size).toBe(HOP_KEYFRAMES.length);

    for (const keyframe of HOP_KEYFRAMES) {
      const offset = offsets.get(keyframe.atPercent);
      expect(offset).toBeCloseTo(keyframe.offsetPx, 5);
    }
  });

  it('has the lobby shadow keyframes', () => {
    const pulse = shadowPulse(css);

    expect(pulse.size).toBe(HOP_KEYFRAMES.length);

    for (const keyframe of HOP_KEYFRAMES) {
      const entry = pulse.get(keyframe.atPercent);
      expect(entry?.scaleX).toBeCloseTo(keyframe.shadowScaleX, 5);
      expect(entry?.alpha).toBeCloseTo(keyframe.shadowAlpha, 5);
    }
  });

  it('animates both with HOP_DURATION_MS and ease-in-out', () => {
    const seconds = HOP_DURATION_MS / 1000;

    expect(styles).toContain(`lobby-char-hop_${seconds}s_ease-in-out_infinite`);
    expect(styles).toContain(
      `lobby-char-shadow-pulse_${seconds}s_ease-in-out_infinite`
    );
  });
});
