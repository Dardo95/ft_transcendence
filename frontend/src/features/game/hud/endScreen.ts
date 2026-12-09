import type { GamePlayerSnapshot, GameSnapshot } from '@transcendence/shared';

/**
 * Pantalla que corresponde mostrar según el último snapshot:
 * - `victory`: la partida terminó y ganó el jugador local.
 * - `defeat`: la partida terminó con otro ganador (jugador, bot o vista espectador).
 * - `draw`: la partida terminó sin ganador.
 * - `dead`: el local murió y la partida sigue sin él.
 * - `playing`: partida en curso o cuenta atrás.
 */
export type EndScreenState = 'playing' | 'dead' | 'victory' | 'defeat' | 'draw';

/** Resultado unificado de pantalla final para partida real, demo y espectador. */
export interface EndScreenResult {
  state: EndScreenState;
  /**
   * Nombre del ganador cuando ganó otro jugador o bot (o en modo espectador).
   * `null` cuando gana el local, hay empate o la partida sigue.
   */
  winnerName: string | null;
}

function resolveWinnerName(
  players: readonly GamePlayerSnapshot[],
  winnerId: string
): string {
  const winner = players.find((player) => player.id === winnerId);
  const displayName = winner?.displayName?.trim();

  return displayName || winnerId;
}

export function deriveEndScreen(
  snapshot: GameSnapshot,
  localId: string | null
): EndScreenResult {
  // El fin de partida manda sobre la muerte: si el local ganó
  // estando "muerto" (o el backend no marcó `alive`), gana el
  // resultado.
  if (snapshot.status === 'FINISHED') {
    if (snapshot.winnerId === null) {
      return { state: 'draw', winnerName: null };
    }

    if (localId !== null && snapshot.winnerId === localId) {
      return { state: 'victory', winnerName: null };
    }

    return {
      state: 'defeat',
      winnerName: resolveWinnerName(snapshot.players, snapshot.winnerId),
    };
  }

  if (localId === null || snapshot.status === 'COUNTDOWN') {
    return { state: 'playing', winnerName: null };
  }

  const local = snapshot.players.find((player) => player.id === localId);

  // Solo durante la partida en curso: en fase de cuenta atrás
  // nadie ha podido morir.
  if (
    local &&
    !local.alive &&
    (snapshot.status === 'RUNNING' || snapshot.status === 'OVERTIME')
  ) {
    return { state: 'dead', winnerName: null };
  }

  return { state: 'playing', winnerName: null };
}

/** True once the match has a final outcome that must not mutate further. */
export function isTerminalEndScreen(state: EndScreenState): boolean {
  return state === 'victory' || state === 'defeat' || state === 'draw';
}

/**
 * Resultado de la demo local (GAME-F-13): último en pie.
 * Comparte el mismo contrato (`EndScreenResult`) que partida real
 * y espectador. Una vez alcanzado un resultado final (`victory`,
 * `defeat` o `draw`), queda bloqueado para que no mute después.
 */
export function deriveDemoEndScreen(
  players: readonly GamePlayerSnapshot[],
  localId: string,
  previous?: EndScreenResult
): EndScreenResult {
  if (previous && isTerminalEndScreen(previous.state)) {
    return previous;
  }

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
      winnerName: survivor.displayName?.trim() || survivor.id,
    };
  }

  if (local && !local.alive) {
    return { state: 'dead', winnerName: null };
  }

  return { state: 'playing', winnerName: null };
}
