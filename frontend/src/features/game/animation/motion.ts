/**
 * Pure animation curves and shadow math shared between the Pixi canvas and lobby CSS.
 * `HOP_KEYFRAMES` mirrors `lobby-char-hop` and `lobby-char-shadow-pulse` in `index.css` (verified by `motion.spec.ts`).
 */

/** Cycle duration, matching the `2.2s` lobby CSS animations. */
export const HOP_DURATION_MS = 2200;

export interface HopKeyframe {
  /** Cycle percentage (0..100), matching CSS keyframes. */
  readonly atPercent: number;
  /** Vertical offset in px (negative = upward). */
  readonly offsetPx: number;
  /** Horizontal shadow scale (1 = resting). */
  readonly shadowScaleX: number;
  /** Shadow alpha (0.95 at rest). */
  readonly shadowAlpha: number;
}

/**
 * Keyframes for `lobby-char-hop` and `lobby-char-shadow-pulse`:
 * double hop (peak at 14%, small bounce at 36%) with a synced shadow that narrows and fades at each peak.
 */
export const HOP_KEYFRAMES: readonly HopKeyframe[] = [
  { atPercent: 0, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
  { atPercent: 14, offsetPx: -8, shadowScaleX: 0.68, shadowAlpha: 0.45 },
  { atPercent: 28, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
  { atPercent: 36, offsetPx: -3, shadowScaleX: 0.86, shadowAlpha: 0.72 },
  { atPercent: 45, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
  { atPercent: 100, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
];

/**
 * Ground ellipse proportions matching the lobby shadow
 * (64 px character = TILE_SIZE, `inset-x-1.5`, `h-3`, `bottom-0`).
 */
export const SHADOW_OFFSET_Y_RATIO = 0.5625;
export const SHADOW_RX_RATIO = 0.40625;
export const SHADOW_RY_RATIO = 0.09375;
export const SHADOW_COLOR = 0x1c53ca;
/** Concentric ring radii and alphas approximating the lobby radial-gradient. */
export const SHADOW_RING_RADII: readonly number[] = [1, 0.7, 0.45];
export const SHADOW_RING_ALPHAS: readonly number[] = [0.25, 0.5, 0.85];

/** Global opacity multiplier for power-up shadows relative to the lobby curve. */
export const SHADOW_ALPHA_SCALE = 0.25;

const CHANNEL_OFFSET = 0;
const CHANNEL_SCALE_X = 1;
const CHANNEL_ALPHA = 2;

function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function keyframeValue(keyframe: HopKeyframe, channel: number): number {
  if (channel === CHANNEL_OFFSET) {
    return keyframe.offsetPx;
  }

  if (channel === CHANNEL_SCALE_X) {
    return keyframe.shadowScaleX;
  }

  return keyframe.shadowAlpha;
}

/** Samples one channel of the lobby hop curve at the given timestamp. */
function sampleHop(
  phaseMs: number,
  elapsedMs: number,
  channel: number
): number {
  const localMs = positiveMod(phaseMs + elapsedMs, HOP_DURATION_MS);
  const percent = (localMs / HOP_DURATION_MS) * 100;

  let from = HOP_KEYFRAMES[0];
  let to = HOP_KEYFRAMES[HOP_KEYFRAMES.length - 1];

  for (let i = 1; i < HOP_KEYFRAMES.length; i++) {
    const keyframe = HOP_KEYFRAMES[i];

    if (percent <= keyframe.atPercent) {
      to = keyframe;
      break;
    }

    from = keyframe;
  }

  const span = to.atPercent - from.atPercent;

  if (span <= 0) {
    return keyframeValue(from, channel);
  }

  const progress = easeInOut((percent - from.atPercent) / span);
  const start = keyframeValue(from, channel);
  const end = keyframeValue(to, channel);

  return start + (end - start) * progress;
}

/** CSS `ease-in-out` (`cubic-bezier(0.42, 0, 0.58, 1)`) solved via Newton's method. */
function easeInOut(t: number): number {
  const clamped = t <= 0 ? 0 : t >= 1 ? 1 : t;
  let parameter = clamped;

  for (let i = 0; i < 6; i++) {
    const error = bezierAxis(0.42, 0.58, parameter) - clamped;

    if (error < 1e-5 && error > -1e-5) {
      break;
    }

    const slope = bezierSlope(0.42, 0.58, parameter);

    if (slope < 1e-6 && slope > -1e-6) {
      break;
    }

    parameter -= error / slope;
  }

  const bounded = parameter < 0 ? 0 : parameter > 1 ? 1 : parameter;

  return bezierAxis(0, 1, bounded);
}

function bezierAxis(start: number, end: number, t: number): number {
  const u = 1 - t;

  return 3 * u * u * t * start + 3 * u * t * t * end + t * t * t;
}

function bezierSlope(start: number, end: number, t: number): number {
  const u = 1 - t;

  return 3 * u * u * start + 6 * u * t * (end - start) + 3 * t * t * (1 - end);
}

/** Vertical hop offset in px for the given phase and elapsed time. */
export function hopOffset(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_OFFSET);
}

/** Horizontal shadow scale synced with the hop animation. */
export function hopShadowScale(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_SCALE_X);
}

/** Shadow alpha synced with the hop animation. */
export function hopShadowAlpha(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_ALPHA);
}

/** Power-up shadow alpha scaled by `SHADOW_ALPHA_SCALE`. */
export function powerUpShadowAlpha(phaseMs: number, elapsedMs: number): number {
  return hopShadowAlpha(phaseMs, elapsedMs) * SHADOW_ALPHA_SCALE;
}

/** Golden-ratio phase offset in ms so items do not hop in unison. */
export function itemPhase(index: number): number {
  const fraction = index * 0.6180339887498949;

  return (fraction - Math.floor(fraction)) * HOP_DURATION_MS;
}

/* --- Players (canvas only): walk cycle and ground shadow --- */

/** Duration of each walk cycle frame (~7.7 fps). */
export const WALK_FRAME_MS = 130;

/** Walk cycle mode: `full` ping-pongs all poses; `legs` alternates first and last to keep the torso still. */
export type WalkCycle = 'full' | 'legs';

/**
 * Computes the walk frame index for a step.
 * `legs` skips the middle frame, which shifts the torso in side views and reads as a bounce.
 */
export function walkFrameIndex(
  step: number,
  frameCount: number,
  cycle: WalkCycle
): number {
  if (frameCount <= 1) {
    return 0;
  }

  if (cycle === 'legs') {
    return step % 2 === 0 ? 0 : frameCount - 1;
  }

  const period = 2 * (frameCount - 1);
  const position = step % period;

  return position < frameCount ? position : period - position;
}

/**
 * Player shadow Y offset (+27.5 px) anchored right at the character's feet (+24..26 px)
 * so players look grounded; power-ups keep `SHADOW_OFFSET_Y_RATIO` because they hop above it.
 */
export const PLAYER_SHADOW_OFFSET_Y_RATIO = 0.43;

/** Walk shadow pulse period (2 frames per step). */
export const WALK_SHADOW_PULSE_MS = WALK_FRAME_MS * 2;

/** Idle shadow breathing period. */
export const IDLE_SHADOW_BREATH_MS = 1800;

function waveAngle(periodMs: number, elapsedMs: number): number {
  return (2 * Math.PI * elapsedMs) / periodMs;
}

/** Horizontal shadow scale while walking (1 at foot contact, 0.90 mid-stride). */
export function walkShadowScaleX(elapsedMs: number): number {
  return 0.95 + 0.05 * Math.cos(waveAngle(WALK_SHADOW_PULSE_MS, elapsedMs));
}

/** Shadow alpha while walking (0.85..1), in phase with `walkShadowScaleX`. */
export function walkShadowAlpha(elapsedMs: number): number {
  return 0.925 + 0.075 * Math.cos(waveAngle(WALK_SHADOW_PULSE_MS, elapsedMs));
}

/** Subtle ±1.5% horizontal shadow breathing while idle. */
export function idleShadowScaleX(elapsedMs: number): number {
  return 1 + 0.015 * Math.sin(waveAngle(IDLE_SHADOW_BREATH_MS, elapsedMs));
}

/** Subtle shadow alpha breathing (0.94..1) while idle. */
export function idleShadowAlpha(elapsedMs: number): number {
  return 0.97 + 0.03 * Math.sin(waveAngle(IDLE_SHADOW_BREATH_MS, elapsedMs));
}
