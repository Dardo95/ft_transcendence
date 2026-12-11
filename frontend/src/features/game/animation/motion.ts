/**
 * Criterios de animación compartidos entre el canvas (Pixi) y el
 * lobby (CSS). `HOP_KEYFRAMES` replica `lobby-char-hop` y
 * `lobby-char-shadow-pulse` de `index.css`; `motion.spec.ts`
 * verifica que ambos sigan coincidiendo.
 *
 * Funciones puras: primitivos → primitivos, sin pixi y sin
 * alocaciones por frame.
 */

/** Duración del ciclo, igual al `2.2s` de las animaciones del lobby. */
export const HOP_DURATION_MS = 2200;

export interface HopKeyframe {
  /** Porcentaje del ciclo (0..100), como en el CSS. */
  readonly atPercent: number;
  /** Desplazamiento vertical en px (negativo = hacia arriba). */
  readonly offsetPx: number;
  /** Escala horizontal de la sombra (1 = reposo). */
  readonly shadowScaleX: number;
  /** Alfa de la sombra (0.95 en reposo). */
  readonly shadowAlpha: number;
}

/**
 * Keyframes de `lobby-char-hop` + `lobby-char-shadow-pulse`:
 * doble salto (pico en 14%, rebote chico en 36%) con la sombra
 * síncrona, más angosta y más tenue en cada pico.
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
 * Elipse de suelo: mismas proporciones que el shadow del lobby
 * (char de 64 px = TILE_SIZE, `inset-x-1.5`, `h-3`, `bottom-0`).
 */
export const SHADOW_OFFSET_Y_RATIO = 0.5625;
export const SHADOW_RX_RATIO = 0.40625;
export const SHADOW_RY_RATIO = 0.09375;
export const SHADOW_COLOR = 0x1c53ca;
/** Aproximación del radial-gradient del lobby (radio y alfa). */
export const SHADOW_RING_RADII: readonly number[] = [1, 0.7, 0.45];
export const SHADOW_RING_ALPHAS: readonly number[] = [0.25, 0.5, 0.85];

/**
 * Opacidad de las sombras de los power-ups contra la curva del
 * lobby: 1 = idéntica al CSS, 0.5 = media. Un solo número para
 * bajar o subir todas las sombras de golpe.
 */
export const SHADOW_ALPHA_SCALE = 0.25;

const CHANNEL_OFFSET = 0;
const CHANNEL_SCALE_X = 1;
const CHANNEL_ALPHA = 2;

/** Resto siempre no negativo (fase + tiempo creciente). */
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

/** Muestrea un canal de la curva del lobby en el instante dado. */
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

/**
 * `ease-in-out` del CSS: cubic-bezier(0.42, 0, 0.58, 1). Newton
 * sobre x(s) para recuperar el parámetro y evaluar y(s).
 */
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

/** B(t) de la bezier con extremos 0 y 1 (p1 = `start`, p2 = `end`). */
function bezierAxis(start: number, end: number, t: number): number {
  const u = 1 - t;

  return 3 * u * u * t * start + 3 * u * t * t * end + t * t * t;
}

/** B'(t) de la misma bezier, para Newton. */
function bezierSlope(start: number, end: number, t: number): number {
  const u = 1 - t;

  return 3 * u * u * start + 6 * u * t * (end - start) + 3 * t * t * (1 - end);
}

/** Desplazamiento vertical del salto en px para la fase dada. */
export function hopOffset(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_OFFSET);
}

/** Escala horizontal de la sombra, síncrona con el salto. */
export function hopShadowScale(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_SCALE_X);
}

/** Alfa de la sombra, síncrona con el salto. */
export function hopShadowAlpha(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_ALPHA);
}

/** Alfa de la sombra de un power-up: curva del lobby × opacidad. */
export function powerUpShadowAlpha(phaseMs: number, elapsedMs: number): number {
  return hopShadowAlpha(phaseMs, elapsedMs) * SHADOW_ALPHA_SCALE;
}

/**
 * Multiplicador de la altura del salto de los power-ups con
 * respecto a la curva del lobby (1 = idéntica al lobby).
 */
export const POWERUP_HOP_SCALE = 2;

/** Desplazamiento vertical del salto de un power-up en px. */
export function powerUpHopOffset(phaseMs: number, elapsedMs: number): number {
  return hopOffset(phaseMs, elapsedMs) * POWERUP_HOP_SCALE;
}

/**
 * Fase en ms del ítem `index`: reparto dorado para que los ítems
 * no salten todos juntos.
 */
export function itemPhase(index: number): number {
  const fraction = index * 0.6180339887498949;

  return (fraction - Math.floor(fraction)) * HOP_DURATION_MS;
}

/* --- Jugadores (solo canvas): caminar y sombra de suelo --- */

/** Duración de cada frame del ciclo de caminar (≈7.7 fps). */
export const WALK_FRAME_MS = 130;

/**
 * Forma del ciclo de caminar. `full` recorre las tres poses en
 * ping-pong (1→2→3→2→…); `legs` alterna solo la primera y la
 * última (1→3→1→3), las que dejan el torso quieto.
 */
export type WalkCycle = 'full' | 'legs';

/**
 * Índice de frame del ciclo de caminar. En `full` hace ping-pong
 * sobre todas las poses; en `legs` salta la intermedia, que en
 * las vistas laterales mueve el torso con la zancada y se leía
 * como rebote. Con un solo frame devuelve 0.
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
 * Offset Y de la sombra de los jugadores: el centro de la elipse
 * queda a +27.5 px, justo en los pies del arte (+24..26 px), para
 * que el personaje apoye en el suelo y no parezca flotar. Los
 * power-ups conservan `SHADOW_OFFSET_Y_RATIO`: saltan por encima.
 */
export const PLAYER_SHADOW_OFFSET_Y_RATIO = 0.43;

/** Periodo del pulso de la sombra al caminar (2 frames por paso). */
export const WALK_SHADOW_PULSE_MS = WALK_FRAME_MS * 2;

/** Periodo de la respiración de la sombra en reposo. */
export const IDLE_SHADOW_BREATH_MS = 1800;

/** Ángulo de la onda con el periodo dado (escala y alfa en fase). */
function waveAngle(periodMs: number, elapsedMs: number): number {
  return (2 * Math.PI * elapsedMs) / periodMs;
}

/**
 * Escala X de la sombra al caminar: 1 en el contacto del paso y
 * 0.90 en la mitad, en fase con el ciclo de frames.
 */
export function walkShadowScaleX(elapsedMs: number): number {
  return 0.95 + 0.05 * Math.cos(waveAngle(WALK_SHADOW_PULSE_MS, elapsedMs));
}

/** Alfa de la sombra al caminar: 1 a 0.85, en fase con la escala. */
export function walkShadowAlpha(elapsedMs: number): number {
  return 0.925 + 0.075 * Math.cos(waveAngle(WALK_SHADOW_PULSE_MS, elapsedMs));
}

/** Escala X de la sombra en reposo: respiración de ±1.5%. */
export function idleShadowScaleX(elapsedMs: number): number {
  return 1 + 0.015 * Math.sin(waveAngle(IDLE_SHADOW_BREATH_MS, elapsedMs));
}

/** Alfa de la sombra en reposo: respiración muy sutil (0.94..1). */
export function idleShadowAlpha(elapsedMs: number): number {
  return 0.97 + 0.03 * Math.sin(waveAngle(IDLE_SHADOW_BREATH_MS, elapsedMs));
}
