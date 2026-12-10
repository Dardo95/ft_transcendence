import {
  demoMap,
  GAME_DEFAULTS,
  PLAYER_HALF_SIZE,
  speedLevelToTilesPerSecond,
  type ExplosionSnapshot,
  type GamePlayerSnapshot,
} from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { boardToTileMap } from '../map/boardConversion';
import { TileType } from '../map/types';
import { FUSE_MS } from '../bombs/demoBombs';
import { DemoWorld } from '../demo/demoWorld';
import { DemoPilot } from './demoPilot';

const DEMO_TILE_MAP = boardToTileMap(demoMap.tiles);

function createPilot(
  x: number,
  y: number
): {
  pilot: DemoPilot;
  players: GamePlayerSnapshot[];
  world: DemoWorld;
} {
  const players: GamePlayerSnapshot[] = [
    {
      id: 'bren',
      displayName: 'Bren',
      isBot: false,
      position: { x, y },
      alive: true,
      bombCapacity: 1,
      blastRadius: 2,
      speed: 1,
    },
  ];

  const world = new DemoWorld(DEMO_TILE_MAP);

  return { pilot: new DemoPilot(world, players, 'bren'), players, world };
}

describe('DemoPilot', () => {
  it('moves the local player with the held keys', () => {
    const { pilot, players } = createPilot(1.5, 1.5);
    const maxStepSeconds = 1 / GAME_DEFAULTS.tickRateHz;
    const expectedX = 1.5 + speedLevelToTilesPerSecond(1) * maxStepSeconds;

    pilot.setMovement({ up: false, down: false, left: false, right: true });
    pilot.update(0, 100);

    expect(players[0].position.x).toBeCloseTo(expectedX, 5);
    expect(pilot.consumeMoved()).toBe(true);
    expect(pilot.consumeMoved()).toBe(false);
  });

  it('uses the shared corner correction instead of sticking on a one-pixel misalignment', () => {
    const cornerMap = [
      [
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
      ],
      [
        TileType.WALL,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.WALL,
      ],
      [
        TileType.WALL,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.WALL,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.WALL,
      ],
      [
        TileType.WALL,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.FLOOR,
        TileType.WALL,
      ],
      [
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
        TileType.WALL,
      ],
    ];
    const players: GamePlayerSnapshot[] = [
      {
        id: 'bren',
        isBot: false,
        position: { x: 2.65, y: 1.71 },
        alive: true,
        bombCapacity: 1,
        blastRadius: 2,
        speed: 1,
      },
    ];
    const world = new DemoWorld(cornerMap);
    const pilot = new DemoPilot(world, players, 'bren');

    pilot.setMovement(['right']);
    pilot.update(0, 50);

    expect(players[0].position.x).toBeGreaterThan(2.7);
    expect(players[0].position.y).toBeLessThan(1.71);
    expect(players[0].position.y).toBeGreaterThan(1.64);
  });

  it('falls back to the next held direction when the priority is blocked', () => {
    const { pilot, players } = createPilot(1.5, 1.31);

    // Cerca del borde superior, ↑ choca con la pared; → está libre
    // y debe actuar como fallback.
    pilot.setMovement(['up', 'right']);
    pilot.update(0, 100);

    expect(players[0].position.x).toBeGreaterThan(1.5);
    expect(players[0].position.y).toBe(1.31);
  });

  it('uses the player speed after a speed power-up', () => {
    const { pilot, players } = createPilot(1.5, 1.5);
    const expectedX = 1.5 + speedLevelToTilesPerSecond(2) * 0.05;

    players[0].speed = 2;
    pilot.setMovement({ up: false, down: false, left: false, right: true });
    pilot.update(0, 50);

    expect(players[0].position.x).toBeCloseTo(expectedX, 5);
  });

  it('does not move when no key is held', () => {
    const { pilot, players } = createPilot(1.5, 1.5);

    pilot.update(0, 100);

    expect(players[0].position.x).toBe(1.5);
    expect(pilot.consumeMoved()).toBe(false);
  });

  it('reports bomb list changes once per change', () => {
    const { pilot } = createPilot(1.5, 1.5);

    // Colocación.
    pilot.placeBomb();
    expect(pilot.consumeChanged()).toBe(true);
    expect(pilot.consumeChanged()).toBe(false);

    // Detonación al vencer la mecha (bomba → explosión).
    pilot.update(FUSE_MS + 1, 16);
    expect(pilot.consumeChanged()).toBe(true);
    expect(pilot.consumeChanged()).toBe(false);
  });

  it('ignores diagonal input instead of moving on both axes', () => {
    const { pilot, players } = createPilot(11.5, 6.5);
    const initialPosition = { ...players[0].position };

    pilot.setMovement({ up: true, down: false, left: false, right: true });
    pilot.update(0, 100);

    expect(players[0].position).toEqual(initialPosition);
    expect(pilot.consumeMoved()).toBe(false);
  });

  it('stops at the border wall instead of leaving the map', () => {
    const { pilot, players } = createPilot(1.5, 1.5);

    pilot.setMovement({ up: false, down: false, left: true, right: false });

    for (let frame = 0; frame < 10; frame++) {
      pilot.update(frame * 16, 16);
    }

    // Hitbox 0.3 (shared): el jugador se queda a 0.3 del muro.
    expect(players[0].position.x).toBeGreaterThanOrEqual(1.3);
    expect(players[0].position.x).toBeLessThanOrEqual(1.4);
  });

  it('places one bomb at the player tile and respects capacity', () => {
    const { pilot } = createPilot(1.5, 1.5);

    expect(pilot.placeBomb()).toBe(true);
    // La casilla sigue ocupada por la bomba recién colocada.
    expect(pilot.placeBomb()).toBe(false);

    expect(pilot.getBombs()).toHaveLength(1);
    expect(pilot.getBombs()[0]).toMatchObject({
      ownerId: 'bren',
      position: { x: 1, y: 1 },
      blastRadius: 2,
      detonateAt: FUSE_MS,
    });
  });

  it('reports a rejected placement when no bomb is available', () => {
    const { pilot } = createPilot(1.5, 1.5);

    expect(pilot.placeBomb()).toBe(true);

    // Sale de la casilla (5 pasos de 0.2 tiles → x = 2.5): la
    // segunda bomba la rechaza la capacidad, no la casilla.
    pilot.setMovement({ up: false, down: false, left: false, right: true });

    for (let frame = 1; frame <= 5; frame++) {
      pilot.update(frame * 50, 50);
    }

    expect(pilot.placeBomb()).toBe(false);
    expect(pilot.getBombs()).toHaveLength(1);
  });

  it('keeps bomb ids unique across pilots sharing a world', () => {
    const { pilot, players, world } = createPilot(1.5, 1.5);

    // Segundo piloto (como un bot) en el mismo mundo.
    players.push({
      id: 'rival',
      displayName: 'Rival',
      isBot: true,
      position: { x: 5.5, y: 1.5 },
      alive: true,
      bombCapacity: 1,
      blastRadius: 1,
      speed: 4,
    });
    const rival = new DemoPilot(world, players, 'rival');

    expect(pilot.placeBomb()).toBe(true);
    expect(rival.placeBomb()).toBe(true);

    // Sin id compartido: cada bomba conserva su propio
    // registro en el mundo y su propio sprite en la escena.
    expect(pilot.getBombs()[0].id).not.toBe(rival.getBombs()[0].id);
    expect(world.blocksPlayer('rival', 1.5, 1.5)).toBe(true);
    expect(world.blocksPlayer('bren', 5.5, 1.5)).toBe(true);
  });

  it('detonates into a cross explosion and clears it after expiry', () => {
    const { pilot } = createPilot(1.5, 1.5);

    pilot.placeBomb();
    pilot.update(FUSE_MS, 16);

    expect(pilot.getBombs()).toHaveLength(0);
    expect(pilot.getExplosions()).toHaveLength(1);
    expect(pilot.getExplosions()[0].cells).toContainEqual({ x: 1, y: 1 });
    expect(pilot.getExplosions()[0].cells).toContainEqual({ x: 3, y: 1 });
    expect(pilot.getExplosions()[0].cells).not.toContainEqual({ x: 0, y: 1 });

    pilot.update(FUSE_MS + 500, 16);
    expect(pilot.getExplosions()).toHaveLength(0);
  });

  it('burns a crate through the shared world', () => {
    // Caja de demoMap en (5,2): la bomba en (5,1) la alcanza.
    const { pilot, world } = createPilot(5.5, 1.5);

    pilot.placeBomb();
    expect(world.map[2][5]).toBe(TileType.DESTRUCTIBLE);

    pilot.update(FUSE_MS + 1, 16);

    expect(world.map[2][5]).toBe(TileType.FLOOR);
    expect(world.consumeMapChanged()).toBe(true);
  });

  it('frees the bomb slot after detonation', () => {
    const { pilot, players } = createPilot(1.5, 1.5);
    const frameMs = 16;
    const distancePerFrame = speedLevelToTilesPerSecond(1) * (frameMs / 1000);
    // Aleja a Bren más allá del radio (blastRadius = 2 → casilla 4+) para cualquier velocidad base.
    const escapeFrames = Math.ceil(3 / distancePerFrame);

    pilot.placeBomb();
    pilot.setMovement({ up: false, down: false, left: false, right: true });

    for (let frame = 1; frame <= escapeFrames; frame++) {
      pilot.update(frame * frameMs, frameMs);
    }

    pilot.setMovement({ up: false, down: false, left: false, right: false });
    pilot.update(FUSE_MS, frameMs);

    expect(players[0].alive).toBe(true);

    pilot.placeBomb();

    expect(pilot.getBombs()).toHaveLength(1);
  });

  it('cannot walk back through the bomb it placed', () => {
    const { pilot, players } = createPilot(1.5, 1.5);
    const stepMs = 50;
    const stepDistance = speedLevelToTilesPerSecond(1) * (stepMs / 1000);
    // Pasos necesarios para superar x = 2 + PLAYER_HALF_SIZE y soltar el pass-through.
    const exitSteps = Math.ceil((0.5 + PLAYER_HALF_SIZE + 0.2) / stepDistance);

    pilot.placeBomb();

    pilot.setMovement({ up: false, down: false, left: false, right: true });

    for (let frame = 1; frame <= exitSteps; frame++) {
      pilot.update(frame * stepMs, stepMs);
    }

    const exitedX = players[0].position.x;
    expect(exitedX).toBeGreaterThan(2 + PLAYER_HALF_SIZE);
    expect(pilot.consumeMoved()).toBe(true);

    // Al volver hacia la izquierda, la bomba impide volver a entrar en su casilla.
    pilot.setMovement({ up: false, down: false, left: true, right: false });
    let nowMs = exitSteps * stepMs;
    for (let frame = 0; frame < exitSteps; frame++) {
      nowMs += stepMs;
      pilot.update(nowMs, stepMs);
    }

    expect(players[0].position.x).toBeGreaterThanOrEqual(2 + PLAYER_HALF_SIZE);
    expect(players[0].position.x).toBeLessThanOrEqual(exitedX);

    pilot.consumeMoved();
    pilot.update(nowMs + stepMs, stepMs);
    expect(pilot.consumeMoved()).toBe(false);
  });

  it('dies when its own explosion catches it', () => {
    const { pilot, players } = createPilot(1.5, 1.5);

    pilot.placeBomb();
    pilot.update(FUSE_MS, 16);

    expect(players[0].alive).toBe(false);
    expect(pilot.consumeMoved()).toBe(true);
  });

  it('cannot move or bomb after death', () => {
    const { pilot, players } = createPilot(1.5, 1.5);

    pilot.placeBomb();
    pilot.update(FUSE_MS, 16);

    const deadX = players[0].position.x;
    pilot.setMovement({ up: false, down: false, left: false, right: true });
    pilot.update(FUSE_MS + 100, 16);
    expect(pilot.placeBomb()).toBe(false);

    expect(players[0].position.x).toBe(deadX);
    expect(pilot.getBombs()).toHaveLength(0);
  });

  it('survives an external explosion on another tile', () => {
    const { pilot, players } = createPilot(1.5, 1.5);
    const fixtureExplosion: ExplosionSnapshot = {
      id: 'fixture',
      cells: [
        { x: 10, y: 1 },
        { x: 9, y: 1 },
        { x: 11, y: 1 },
      ],
      expiresAt: 3000,
    };

    pilot.update(2600, 16, [fixtureExplosion]);

    expect(players[0].alive).toBe(true);
  });

  it('dies standing on an external fixture explosion', () => {
    const { pilot, players } = createPilot(1.5, 1.5);
    const fixtureExplosion: ExplosionSnapshot = {
      id: 'fixture',
      cells: [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
      ],
      expiresAt: 3000,
    };

    pilot.update(2600, 16, [fixtureExplosion]);

    expect(players[0].alive).toBe(false);
  });

  it('uses the current clock when placing a bomb right after a countdown pause', () => {
    const { pilot, players } = createPilot(1.5, 1.5);

    pilot.syncTime(3000);
    expect(pilot.placeBomb(3016)).toBe(true);
    pilot.update(3016, 16);

    expect(players[0].alive).toBe(true);
    expect(pilot.getBombs()).toHaveLength(1);
    expect(pilot.getBombs()[0].detonateAt).toBe(3016 + FUSE_MS);
    expect(pilot.getExplosions()).toHaveLength(0);
  });
});
