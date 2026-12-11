/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { TILE_SIZE } from '../map/TileMap';
import {
  HOP_DURATION_MS,
  HOP_KEYFRAMES,
  IDLE_SHADOW_BREATH_MS,
  PLAYER_SHADOW_OFFSET_Y_RATIO,
  POWERUP_HOP_SCALE,
  SHADOW_ALPHA_SCALE,
  WALK_FRAME_MS,
  WALK_SHADOW_PULSE_MS,
  hopOffset,
  hopShadowAlpha,
  hopShadowScale,
  idleShadowAlpha,
  idleShadowScaleX,
  itemPhase,
  powerUpHopOffset,
  powerUpShadowAlpha,
  walkFrameIndex,
  walkShadowAlpha,
  walkShadowScaleX,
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

  it('scales the power-up hop by POWERUP_HOP_SCALE', () => {
    for (let elapsedMs = 0; elapsedMs <= HOP_DURATION_MS; elapsedMs += 7) {
      expect(powerUpHopOffset(0, elapsedMs)).toBeCloseTo(
        hopOffset(0, elapsedMs) * POWERUP_HOP_SCALE,
        10
      );
    }
  });

  it('peaks twice as high as the lobby hop', () => {
    const at = (percent: number) => (HOP_DURATION_MS * percent) / 100;

    expect(powerUpHopOffset(0, at(0))).toBeCloseTo(0, 5);
    expect(powerUpHopOffset(0, at(14))).toBeCloseTo(-16, 5);
    expect(powerUpHopOffset(0, at(36))).toBeCloseTo(-6, 5);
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

describe('player walk and floor shadow', () => {
  // 0.95 + 0.05*cos(pi) es 0.8999999999999999 en double: los
  // bounds estrictos llevan margen.
  const EPSILON = 1e-9;

  it('anchors the shadow at the player feet', () => {
    const offsetY = PLAYER_SHADOW_OFFSET_Y_RATIO * TILE_SIZE;

    // Pies del arte a +24..26 px; el centro de la elipse en
    // +27.5 px no deja aire debajo del personaje.
    expect(offsetY).toBeGreaterThan(26);
    expect(offsetY).toBeLessThan(32);
  });

  it('links the walk pulse to the frame cadence', () => {
    expect(WALK_SHADOW_PULSE_MS).toBe(WALK_FRAME_MS * 2);
  });

  it('cycles frames per direction', () => {
    // Front/back: las tres poses en ping-pong (1→2→3→2→…).
    const full = [0, 1, 2, 1, 0, 1];

    for (let step = 0; step < full.length; step++) {
      expect(walkFrameIndex(step, 3, 'full')).toBe(full[step]);
    }

    // Laterales: solo zancadas (1→3→1→3), el torso no se mueve.
    const legs = [0, 2, 0, 2, 0, 2];

    for (let step = 0; step < legs.length; step++) {
      expect(walkFrameIndex(step, 3, 'legs')).toBe(legs[step]);
    }

    // Direcciones con frames incompletos o uno solo.
    expect(walkFrameIndex(5, 2, 'full')).toBe(1);
    expect(walkFrameIndex(5, 2, 'legs')).toBe(1);
    expect(walkFrameIndex(5, 1, 'full')).toBe(0);
    expect(walkFrameIndex(0, 0, 'legs')).toBe(0);
  });

  it('keeps the walk pulse within scale and alpha bounds', () => {
    for (let elapsedMs = 0; elapsedMs <= 4000; elapsedMs += 11) {
      const scale = walkShadowScaleX(elapsedMs);
      const alpha = walkShadowAlpha(elapsedMs);

      expect(scale).toBeGreaterThanOrEqual(0.9 - EPSILON);
      expect(scale).toBeLessThanOrEqual(1 + EPSILON);
      expect(alpha).toBeGreaterThanOrEqual(0.85 - EPSILON);
      expect(alpha).toBeLessThanOrEqual(1 + EPSILON);
    }
  });

  it('repeats the walk pulse every WALK_SHADOW_PULSE_MS', () => {
    for (let elapsedMs = 0; elapsedMs <= 1000; elapsedMs += 37) {
      const nextScale = walkShadowScaleX(elapsedMs + WALK_SHADOW_PULSE_MS);
      const nextAlpha = walkShadowAlpha(elapsedMs + WALK_SHADOW_PULSE_MS);

      expect(walkShadowScaleX(elapsedMs)).toBeCloseTo(nextScale, 9);
      expect(walkShadowAlpha(elapsedMs)).toBeCloseTo(nextAlpha, 9);
    }
  });

  it('breathes within subtle idle bounds', () => {
    for (let elapsedMs = 0; elapsedMs <= 4000; elapsedMs += 13) {
      const scale = idleShadowScaleX(elapsedMs);
      const alpha = idleShadowAlpha(elapsedMs);

      expect(scale).toBeGreaterThanOrEqual(0.985 - EPSILON);
      expect(scale).toBeLessThanOrEqual(1.015 + EPSILON);
      expect(alpha).toBeGreaterThanOrEqual(0.94 - EPSILON);
      expect(alpha).toBeLessThanOrEqual(1 + EPSILON);
    }
  });

  it('repeats the idle breath every IDLE_SHADOW_BREATH_MS', () => {
    for (let elapsedMs = 0; elapsedMs <= 1000; elapsedMs += 37) {
      const nextScale = idleShadowScaleX(elapsedMs + IDLE_SHADOW_BREATH_MS);
      const nextAlpha = idleShadowAlpha(elapsedMs + IDLE_SHADOW_BREATH_MS);

      expect(idleShadowScaleX(elapsedMs)).toBeCloseTo(nextScale, 9);
      expect(idleShadowAlpha(elapsedMs)).toBeCloseTo(nextAlpha, 9);
    }
  });
});
