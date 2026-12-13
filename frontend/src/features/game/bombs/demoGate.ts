/**
 * Change-detection gate so demo mode only pushes bomb/explosion updates on actual state transitions.
 */

/** Last fixture list lengths applied to the scene. */
export interface DemoGateState {
  bombs: number;
  explosions: number;
}

export interface DemoGateInputs {
  /** Whether the demo pilot placed or detonated a bomb since the last sync. */
  pilotChanged: boolean;
  /** Current demo fixture list lengths. */
  fixtureBombs: number;
  fixtureExplosions: number;
}

/**
 * Returns the next gate state when demo bombs or explosions need re-syncing, or `null` if unchanged.
 * Avoids calling `setBombs`/`setExplosions` at 60 Hz when neither the fixture nor pilot changed.
 */
export function nextDemoGate(
  prev: DemoGateState,
  inputs: DemoGateInputs
): DemoGateState | null {
  const { pilotChanged, fixtureBombs, fixtureExplosions } = inputs;

  const fixtureChanged =
    fixtureBombs !== prev.bombs || fixtureExplosions !== prev.explosions;

  if (!pilotChanged && !fixtureChanged) {
    return null;
  }

  return { bombs: fixtureBombs, explosions: fixtureExplosions };
}
