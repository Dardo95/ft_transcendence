import type { GamePlayerSnapshot, GameSnapshot } from '@transcendence/shared';

/**
 * Pantalla que corresponde mostrar según el último snapshot:
 * - `victory`: la partida terminó y ganó el jugador local.
 * - `defeat`: la partida terminó con otro ganador (o sin ganador).
 * - `dead`: el local murió y la partida sigue sin él.
 * - `playing`: todo lo demás (demo, cuenta atrás, espectador
 *   sin identidad local).
 */
export type EndScreenState = 'playing' | 'dead' | 'victory' | 'defeat' | 'draw';

export function deriveEndScreen(
  snapshot: GameSnapshot,
  localId: string | null
): EndScreenState {
  // El fin de partida manda sobre la muerte: si el local ganó
  // estando "muerto" (o el backend no marcó `alive`), gana el
  // resultado.
  if (snapshot.status === 'FINISHED') {
    // Una partida terminada sin ganador es un empate.
    if (snapshot.winnerId === null) {
      return 'draw';
    }

    return localId !== null && snapshot.winnerId === localId
      ? 'victory'
      : 'defeat';
  }

  if (localId === null || snapshot.status === 'COUNTDOWN') {
    return 'playing';
  }

  const local = snapshot.players.find((player) => player.id === localId);

  // Solo durante la partida en curso: en fase de cuenta atrás
  // nadie ha podido morir.
  if (
    local &&
    !local.alive &&
    (snapshot.status === 'RUNNING' || snapshot.status === 'OVERTIME')
  ) {
    return 'dead';
  }

  return 'playing';
}

/** Resultado de la demo: estado actual + quién quedó en pie. */
export interface DemoEndScreen {
  /** `playing` mientras queden dos o más jugadores en pie. */
  state: EndScreenState;
  /**
   * Nombre del bot que ganó (último en pie). null cuando gana
   * el local, hay empate o la partida sigue.
   */
  winnerName: string | null;
}

/**
 * Resultado de la demo local (GAME-F-13): último en pie.
 * La demo termina cuando queda un solo jugador vivo (o ninguno):
 * el local → victoria; un bot → derrota con su nombre, para que
 * la pantalla diga "Ganó <nombre>" en vez de reclamar la
 * victoria de un jugador que ya murió; nadie → empate.
 * Mientras queden dos o más en pie, la muerte local muestra la
 * pantalla de "seguir viendo".
 */
export function deriveDemoEndScreen(
  players: readonly GamePlayerSnapshot[],
  localId: string
): DemoEndScreen {
  const opponents = players.filter((player) => player.id !== localId);
  const local = players.find((player) => player.id === localId);

  // Sin rivales no hay fin de demo (fixture defensivo).
  if (opponents.length === 0) {
    return { state: 'playing', winnerName: null };
  }

  const alive = players.filter((player) => player.alive);

  // Último en pie: con uno vivo la demo termina; con ninguno
  // (los últimos cayeron juntos) no hay ganador.
  if (alive.length <= 1) {
    const survivor = alive[0];

    if (!survivor) {
      return { state: 'draw', winnerName: null };
    }

    if (survivor.id === localId) {
      return { state: 'victory', winnerName: null };
    }

    return {
      state: 'defeat',
      winnerName: survivor.displayName ?? survivor.id,
    };
  }

  if (local && !local.alive) {
    return { state: 'dead', winnerName: null };
  }

  return { state: 'playing', winnerName: null };
}
