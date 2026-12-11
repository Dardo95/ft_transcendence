import {
  demoMap,
  GAME_DEFAULTS,
  type BombSnapshot,
  type ExplosionSnapshot,
  type GamePlayerSnapshot,
  type GameSnapshot,
  type MovementInput,
  type MovementPriorityInput,
} from '@transcendence/shared';
import { Application, Point, type Ticker } from 'pixi.js';
import type { RefObject } from 'react';

import { useAuthStore } from '../../auth/store/useAuthStore';
import { gameSocket } from '../../../lib/socket';

import { nextDemoGate, type DemoGateState } from '../bombs/demoGate';
// Bombas ambientales del fixture, desactivadas de momento.
// Descomentar para reactivarlas
// import { demoBombStateAt } from '../bombs/demoBombs';
import {
  deriveDemoEndScreen,
  deriveEndScreen,
  isTerminalEndScreen,
  type EndScreenResult,
  type EndScreenState,
} from '../overlays/endScreen';
import {
  COUNTDOWN_GO_MS,
  countdownNumberFromMs,
  nextServerCountdown,
  type CountdownStep,
} from '../overlays/countdown';
import {
  increasedHudStats,
  nextHudGate,
  type HudGateState,
} from '../hud/hudGate';
import { buildHudModel, type HudFlash, type HudModel } from '../hud/hudModel';
import { DemoPilot } from '../input/demoPilot';
import { DemoWorld } from '../demo/demoWorld';
import { DemoOvertime } from '../demo/demoOvertime';
import {
  initialBotBrainState,
  isMoving,
  nextBotDecision,
  STOPPED_MOVEMENT,
  type BotBrainState,
} from '../input/botBrain';
import { KeyboardController } from '../input/keyboard';
import {
  findShortestTilePath,
  type GridPosition,
} from '../input/tapPathfinding';
import { boardToTileMap } from '../map/boardConversion';
import { TILE_SIZE } from '../map/TileMap';
import { GameConnection, type GameJoinFailure } from '../net/gameConnection';
import { demoPlayers } from '../players/demoPlayers';
import { GameScene } from '../pixi/GameScene';
import { approach, type CameraViewport } from '../pixi/camera';
import { CameraRig, type CameraAim } from '../pixi/cameraRig';
import {
  bombsToSceneClock,
  explosionsToSceneClock,
  nextSceneClockOffsetMs,
} from './sceneClock';

const LOCAL_PLAYER_ID = 'bren';
// Suavizado de la cámara (mismo enfoque exponencial que la
// interpolación de jugadores): estable a 60 y 120 fps.
const CAMERA_FOLLOW = 8;
// Cadencia del muestreo del overlay de FPS (?debug=1).
const FPS_SAMPLE_MS = 1000;

/**
 * Fases de la vista:
 * - `connecting`: esperando el snapshot inicial del servidor.
 * - `server`: la partida la gobierna el backend (snapshots 20 Hz).
 * - `demo`: sin servidor, la demo local (F-01..F-07) como fallback.
 */
export type ViewMode = 'connecting' | 'server' | 'demo';

/** Un bot de la demo: su piloto (físicas) + su brain (comportamiento). */
interface DemoBot {
  player: GamePlayerSnapshot;
  pilot: DemoPilot;
  state: BotBrainState;
  /** Teclas pedidas en el tick anterior (para detectar muros). */
  asked: MovementInput;
  /** Avanzó en el tick anterior (false = estaba bloqueado). */
  movedLast: boolean;
}

/** Datos de un frame de `tick`, compartidos por sus fases. */
interface TickFrame {
  /** Jugadores de la escena (alimentan el HUD y el guard). */
  scenePlayers: readonly GamePlayerSnapshot[];
  /** Bombas para el HUD (piloto en demo, snapshot en servidor). */
  sceneBombs: readonly BombSnapshot[];
  /** Cronómetro de partida (0 durante la cuenta atrás). */
  elapsedMs: number;
  /** Duración fijada por el servidor (`undefined` en la demo). */
  matchDurationMs: number | undefined;
  /** true cuando el backend ya ha entrado en muerte súbita. */
  isOvertime: boolean;
  /** Jugador local para el HUD (`null` en espectador). */
  hudLocalId: string | null;
  /** Resultado a emitir si cambia respecto al frame anterior. */
  endScreen: EndScreenState;
  /** Nombre del ganador si ha ganado otro jugador o bot. */
  winnerName: string | null;
}

export interface GameEngineCallbacks {
  /** Modelo de HUD reconstruido (solo cuando cambia algo visible). */
  onHud: (model: HudModel) => void;
  /** Resultado nuevo de la partida (muerte/victoria/derrota). */
  onEndScreen: (state: EndScreenState, winnerName: string | null) => void;
  /** Cambio de fase (solo cuando cambia de verdad). */
  onMode: (mode: ViewMode) => void;
  /** Muestreo de FPS del overlay (?debug=1). */
  onFps: (fps: number) => void;
  /** El join inicial falló: sin sala (`rejected`) o sin servidor (`timeout`). */
  onJoinFailed: (reason: GameJoinFailure) => void;
  /** Caída temporal de red o socket en una partida activa (GAME-F-11). */
  onReconnecting?: (reconnecting: boolean) => void;
  /** Fallo al inicializar el renderer WebGL/Pixi (FE-05). */
  onRendererFailed?: () => void;
  /** Aviso breve del HUD: power-up recogido o bomba rechazada. */
  onHudFlash?: (flash: HudFlash) => void;
  /** Paso actual de la cuenta atrás inicial (`3, 2, 1, GO` o `null`). */
  onCountdown?: (step: CountdownStep | null) => void;
  /**
   * Latest server snapshot (only when a new one arrives).
   * The spectator view uses it for its neutral HUD.
   */
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
}

export interface GameEngineOptions {
  container: HTMLElement;
  /** Id de la partida en la ruta (`/game/:id`), ref para el tick. */
  gameIdRef: RefObject<string>;
  /** Mapa en `?map=`, en mayúsculas, ref para el tick. */
  mapIdRef: RefObject<string>;
  /**
   * false → arranca directo en modo demo local, sin join ni
   * socket (la demo embebida en Rules, GAME-F-13). Por defecto
   * true: partida real contra el backend.
   */
  server?: boolean;
  /**
   * En modo demo (`server: false`), arranca con el tablero visible
   * en pausa (sin bots, sin cuenta atrás ni teclado) hasta llamar a
   * `startDemo()` (GAME-F-29).
   */
  demoPaused?: boolean;
  /**
   * Forces spectator mode (`?mode=spectator`). When omitted, the
   * URL flag is read for backwards compatibility.
   */
  spectator?: boolean;
  callbacks: GameEngineCallbacks;
}

/**
 * Motor imperativo de la partida: posee el `Application` de Pixi,
 * la escena, la conexión, el teclado, el piloto de la demo, la
 * cámara y el loop de tick.
 *
 * La vista React (`GameViewport`) solo lo crea, replica sus
 * callbacks a `useState` y lo destruye al desmontar. La semántica
 * de StrictMode es idéntica a la del efecto original: `start()` es
 * idempotente por guardas y `destroy()` es seguro aunque `app.init`
 * siga en vuelo.
 */
export class GameEngine {
  private readonly container: HTMLElement;
  private readonly gameIdRef: RefObject<string>;
  private readonly mapIdRef: RefObject<string>;
  private readonly callbacks: GameEngineCallbacks;
  // false → arranca en modo demo sin tocar el backend.
  private readonly serverMode: boolean;

  private readonly app = new Application();
  private connection!: GameConnection;
  private keyboard!: KeyboardController;
  /** Destino solicitado con puntero, expresado en coordenadas de casilla. */
  private tapTarget: GridPosition | null = null;
  /** Ruta mínima de casillas, incluida la casilla de origen. */
  private tapPath: GridPosition[] = [];
  private tapPathIndex = 0;
  /** Firma del tablero y bombas con los que se calculó la ruta actual. */
  private tapPathSignature = '';
  private tapMovement: MovementPriorityInput = [];
  private resizeObserver: ResizeObserver | null = null;

  private scene: GameScene | null = null;
  private destroyed = false;
  // true cuando `app.init` terminó bien: `destroy()` solo
  // destruye una app inicializada (destruir a medio crear
  // lanza y ensuciaría la consola en StrictMode).
  private initialized = false;

  // Fase actual (se refleja en el estado de React para el
  // overlay de "Conectando..." vía `onMode`).
  private currentMode: ViewMode = 'connecting';
  // Caída temporal de socket o red durante una partida activa (GAME-F-11).
  private socketDisconnected = false;
  private browserOffline = false;
  private reconnecting = false;

  // Copia local del fixture: el piloto mueve a Bren y no
  // debemos mutar el array compartido de demoPlayers (si no,
  // al salir y volver Bren aparecería en la última posición).
  private readonly players = demoPlayers.map((player) => ({
    ...player,
    position: { ...player.position },
  }));
  private readonly pilot: DemoPilot;
  /** Un piloto + brain por bot del fixture (sin el local). */
  private readonly bots: DemoBot[];
  /** Mundo vivo de la demo: mapa (cajas quemadas) y power-ups. */
  private readonly demoWorld: DemoWorld;
  /** Muerte súbita de la demo: cierra muros como el backend. */
  private readonly demoOvertime: DemoOvertime;

  // Estado del modo servidor: el último snapshot recibido y
  // el último ya aplicado a la escena (20 Hz, por identidad).
  private latestSnapshot: GameSnapshot | null = null;
  private appliedSnapshot: GameSnapshot | null = null;
  // Desfase reloj servidor → escena (ver `sceneClock.ts`): las
  // marcas de tiempo del snapshot viajan en el reloj monotónico del
  // backend y hay que expresarlas en el de la escena (arranca en 0)
  // para que la mecha de las bombas avance y se pinte de rojo.
  private serverSceneOffsetMs: number | null = null;

  // Mapa activo: la demo vive en `demoWorld.map` (cajas
  // quemadas); el servidor, el board del snapshot. La cámara,
  // el HUD y el brain de los bots leen estas medidas.
  private activeMap: readonly number[][];
  private readonly mapSize = {
    width: demoMap.width * TILE_SIZE,
    height: demoMap.height * TILE_SIZE,
  };

  // Resuelto cuando la app de Pixi termina de inicializar:
  // la escena puede querer crearse antes (snapshot temprano).
  private resolveAppReady: () => void = () => undefined;
  private readonly appReady: Promise<void>;

  // Debug (?debug=1): muestreo del FPS a 1 Hz.
  private debugFpsEnabled!: boolean;
  // ?mode=spectator → sin pantalla de fin ni input propio.
  private spectatorMode!: boolean;
  private lastFpsAt = 0;

  // Último estado del HUD aplicado: el modelo solo se
  // reconstruye cuando cambia algo visible (reloj, bombas
  // propias, jugadores en pie o stats) en vez de a 60 Hz.
  private lastHudGate: HudGateState = {
    second: -1,
    ownBombs: -1,
    aliveCount: -1,
    localId: '',
    localAlive: false,
    capacity: -1,
    blast: -1,
    speed: -1,
    isOvertime: false,
  };
  // Último estado de fin de partida aplicado: solo avisamos a
  // React cuando cambia el resultado.
  private lastEndScreen: EndScreenState = 'playing';

  /** Nombre del bot que ganó la demo (último en pie), si lo hay. */
  private lastWinnerName: string | null = null;
  // Fases del fixture de demo ya aplicadas a la escena.
  private lastDemoGate: DemoGateState = { bombs: -1, explosions: -1 };

  // Cámara: viewport visible + desplazamiento actual de la
  // escena. El objetivo se recalcula cada tick siguiendo al
  // jugador local.
  private readonly viewport: CameraViewport = { width: 0, height: 0 };
  private readonly camera = { x: 0, y: 0 };
  // Geometría de encuadre: comparte cámara/viewport/mapSize
  // con este motor por referencia y lee escena vía getters.
  private readonly rig: CameraRig;
  private fitWholeMap = false;

  // Jugador seguido por la cámara (null = zoom out al mapa completo).
  private focusedPlayerId: string | null = null;

  // Cuenta atrás inicial (GAME-F-23): 3 → 2 → 1 → GO! → null.
  private lastCountdownStep: CountdownStep | null = null;
  private serverWasInCountdown = false;
  private serverCountdownFallbackRemainingMs: number | null = null;
  private goRemainingMs = 0;
  private demoPaused!: boolean;
  private demoCountdownRemainingMs!: number;
  private demoElapsedMs = 0;
  private demoFinished: EndScreenResult | null = null;

  constructor(options: GameEngineOptions) {
    this.container = options.container;
    this.gameIdRef = options.gameIdRef;
    this.mapIdRef = options.mapIdRef;
    this.callbacks = options.callbacks;
    this.serverMode = options.server !== false;

    this.applyOptions(options);

    // El rig comparte el estado de cámara que vive en este
    // motor y se actualiza por referencia en cada uso.
    this.rig = new CameraRig({
      container: this.container,
      app: this.app,
      camera: this.camera,
      viewport: this.viewport,
      mapSize: this.mapSize,
      getScene: () => this.scene,
      isDestroyed: () => this.destroyed,
    });

    // Mundo de la demo: copia viva del mapa compartido (`demoMap`)
    // para no mutar la definición entre montajes, compartida por
    // Bren, los bots y la escena.
    this.demoWorld = new DemoWorld(boardToTileMap(demoMap.tiles));
    this.activeMap = this.demoWorld.map;
    this.demoOvertime = new DemoOvertime(this.demoWorld, this.mapIdRef.current);

    this.pilot = new DemoPilot(this.demoWorld, this.players, LOCAL_PLAYER_ID);

    // Un piloto por bot: mismas físicas que el local (muro,
    // bomba, muerte), gobernado por su brain en cada tick.
    this.bots = this.players
      .filter((player) => player.id !== LOCAL_PLAYER_ID)
      .map((player) => ({
        player,
        pilot: new DemoPilot(this.demoWorld, this.players, player.id),
        state: initialBotBrainState(),
        asked: STOPPED_MOVEMENT,
        movedLast: false,
      }));

    this.appReady = new Promise<void>((resolve) => {
      this.resolveAppReady = () => resolve();
    });

    this.registerListeners();
  }

  /**
   * Aplica las options de arranque y los flags de la URL:
   * fase inicial, pausa de la demo y overlay de rendimiento.
   */
  private applyOptions(options: GameEngineOptions): void {
    // Fase inicial según el modo: demo local sin "Conectando..."
    // (asignación simple, sin `setMode`, para no sincronizar
    // setState con el effect que nos crea).
    this.currentMode = this.serverMode ? 'connecting' : 'demo';
    this.demoPaused = !this.serverMode && options.demoPaused === true;
    this.demoCountdownRemainingMs =
      this.serverMode || this.demoPaused ? 0 : GAME_DEFAULTS.countdownMs;

    // `debug`/`mode` se leen de la URL en el arranque, igual
    // que los leía el efecto original antes de crear la
    // conexión.
    this.debugFpsEnabled =
      new URLSearchParams(window.location.search).get('debug') === '1';
    this.spectatorMode =
      options.spectator ??
      new URLSearchParams(window.location.search).get('mode') === 'spectator';
  }

  /** Crea la conexión de partida y el teclado con sus listeners. */
  private registerListeners(): void {
    // GameConnection owns join/reconnect/input protocol details. This
    // engine translates its snapshots into the Pixi scene and HUD.
    this.connection = new GameConnection(gameSocket, {
      onJoined: (snapshot) => {
        if (this.destroyed) {
          return;
        }

        this.latestSnapshot = snapshot;
        this.socketDisconnected = false;
        this.browserOffline = false;
        this.syncReconnecting();
        this.setMode('server');
        this.callbacks.onSnapshotUpdate?.(snapshot);
        void this.ensureScene(
          boardToTileMap(snapshot.board.tiles),
          snapshot.players
        );
      },
      onState: (snapshot) => {
        if (this.destroyed) {
          return;
        }

        this.latestSnapshot = snapshot;

        if (snapshot.status === 'FINISHED') {
          this.socketDisconnected = false;
          this.browserOffline = false;
          this.syncReconnecting();
        } else if (this.browserOffline) {
          this.browserOffline = false;
          this.syncReconnecting();
        }
      },
      onDisconnected: () => {
        if (
          this.destroyed ||
          this.currentMode !== 'server' ||
          this.latestSnapshot?.status === 'FINISHED'
        ) {
          return;
        }

        this.socketDisconnected = true;
        this.syncReconnecting();
      },
      onFailed: (reason) => {
        // Rinde el join inicial o un re-join fallido (p. ej.
        // ventana de gracia agotada o partida terminada durante
        // la desconexión). Sin fallback a la demo (GAME-F-13).
        if (
          this.destroyed ||
          (this.currentMode !== 'connecting' && !this.reconnecting)
        ) {
          return;
        }

        this.socketDisconnected = false;
        this.browserOffline = false;
        this.syncReconnecting();
        this.connection.destroy();
        this.callbacks.onJoinFailed(reason);
      },
      onInputRejected: (rejected) => {
        if (this.destroyed) {
          return;
        }

        // Solo interesa la bomba para el aviso del HUD.
        if (rejected.action === 'place-bomb') {
          this.callbacks.onHudFlash?.({ kind: 'bombRejected' });
        }
      },
    });

    this.keyboard = new KeyboardController({
      onMovement: (movement) => {
        // El teclado toma el control y cancela cualquier destino táctil.
        this.clearTapNavigation();
        this.setMovement(movement);
      },
      onPlaceBomb: () => {
        this.clearTapNavigation();
        this.setMovement([]);
        this.placeBomb();
      },
    });
  }

  /**
   * Arranca el motor: teclado, Pixi, escena (demo) o join al
   * servidor, y observer de resize. Llamar una sola vez por
   * montado (el shell lo hace dentro de su effect).
   */
  start(): void {
    // Spectators do not control any player and paused demos wait for
    // explicit user opt-in (`startDemo()`), so keyboard is not attached yet.
    if (!this.spectatorMode && !this.demoPaused) {
      this.keyboard.attach();
    }

    void this.init();

    if (this.serverMode) {
      window.addEventListener('offline', this.handleBrowserOffline);
      window.addEventListener('online', this.handleBrowserOnline);
      // Unirse al servidor. Si el id no existe o el backend no
      // responde, `onFailed` avisa a la vista (GAME-F-13) para
      // que muestre su pantalla — y como ese camino es
      // asíncrono (timer/excepción), nunca hay setState
      // síncrono en el effect (regla react-hooks/set-state-in-effect).
      this.connection.join(this.gameIdRef.current, {
        spectator: this.spectatorMode,
      });
    } else {
      // Demo local (Rules): escena del mapa vivo sin tocar el
      // backend (sin join ni socket).
      void this.ensureScene(this.demoWorld.map, this.players);
    }

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });
    this.resizeObserver.observe(this.container);
  }

  /** Redimensiona el renderer al contenedor y reencuadra el mapa. */
  resize(): void {
    if (this.destroyed || !this.app.renderer) {
      return;
    }
    const { clientWidth, clientHeight } = this.container;
    if (clientWidth === 0 || clientHeight === 0) {
      return;
    }
    this.app.renderer.resize(clientWidth, clientHeight);
    this.fitMap();
  }

  /**
   * Arranca la demo desde el estado pausado inicial (GAME-F-29):
   * engancha el teclado e inicia la cuenta atrás 3-2-1-GO!.
   */
  startDemo(): void {
    if (this.destroyed || this.serverMode || !this.demoPaused) {
      return;
    }

    this.demoPaused = false;
    this.demoCountdownRemainingMs = GAME_DEFAULTS.countdownMs;
    this.setCountdownStep(
      countdownNumberFromMs(this.demoCountdownRemainingMs) ?? 3
    );
    this.keyboard.attach();
  }

  /** El jugador ha elegido salir: se notifica como abandono voluntario. */
  abandon(): void {
    this.keyboard.destroy();
    this.connection.abandon();
  }

  setFitWholeMap(enabled: boolean): void {
    if (this.fitWholeMap === enabled) {
      return;
    }

    this.fitWholeMap = enabled;
    this.fitMap();
  }

  setFocusedPlayerId(playerId: string | null): void {
    if (this.focusedPlayerId === playerId) {
      return;
    }

    this.focusedPlayerId = playerId;
    this.rig.snap(this.cameraAim());
  }

  /** Limpieza total. Segura aunque `app.init` siga en vuelo. */
  destroy(): void {
    this.destroyed = true;
    if (this.serverMode) {
      window.removeEventListener('offline', this.handleBrowserOffline);
      window.removeEventListener('online', this.handleBrowserOnline);
    }
    this.connection.destroy();
    this.app.canvas?.removeEventListener(
      'pointerdown',
      this.handleCanvasPointerDown
    );
    this.clearTapNavigation();
    this.resizeObserver?.disconnect();

    // La app puede no haber terminado de inicializar
    // (StrictMode desmonta antes de que `app.init` resuelva):
    // el ticker aún no existe y `destroy` puede lanzar.
    try {
      this.app.ticker?.remove(this.tick);
    } catch {
      // Sin ticker que retirar.
    }

    this.keyboard.destroy();

    if (this.scene) {
      this.scene.destroy({ children: true });
      this.scene = null;
    }

    // Solo destruir si `app.init` terminó: si el desmontaje
    // llega antes, la app no tiene recursos que liberar y
    // `destroy` sobre un estado a medio crear puede lanzar.
    if (this.initialized) {
      try {
        this.app.destroy(
          { removeView: true },
          { children: true, texture: true }
        );
      } catch (error) {
        console.warn(
          '[GameEngine] Failed to destroy Pixi Application safely:',
          error
        );
      }
    }
  }

  private setMode(next: ViewMode): void {
    if (this.currentMode !== next) {
      this.currentMode = next;
      this.callbacks.onMode(next);
    }
  }

  private syncReconnecting(): void {
    const next = this.socketDisconnected || this.browserOffline;

    if (this.reconnecting !== next) {
      this.reconnecting = next;
      this.callbacks.onReconnecting?.(next);
    }
  }

  private readonly handleBrowserOffline = (): void => {
    if (
      this.destroyed ||
      this.currentMode !== 'server' ||
      this.latestSnapshot?.status === 'FINISHED'
    ) {
      return;
    }

    this.browserOffline = true;
    this.syncReconnecting();
  };

  private readonly handleBrowserOnline = (): void => {
    if (this.destroyed || !this.serverMode) {
      return;
    }

    this.connection.reconnectIfNeeded();
  };

  private setCountdownStep(next: CountdownStep | null): void {
    if (this.lastCountdownStep !== next) {
      this.lastCountdownStep = next;
      this.callbacks.onCountdown?.(next);
    }
  }

  /** Delega la cuenta atrás del servidor en su helper puro. */
  private updateServerCountdown(snapshot: GameSnapshot, deltaMs: number): void {
    const { state, step } = nextServerCountdown(
      {
        wasInCountdown: this.serverWasInCountdown,
        fallbackRemainingMs: this.serverCountdownFallbackRemainingMs,
        goRemainingMs: this.goRemainingMs,
      },
      snapshot,
      deltaMs
    );

    this.serverWasInCountdown = state.wasInCountdown;
    this.serverCountdownFallbackRemainingMs = state.fallbackRemainingMs;
    this.goRemainingMs = state.goRemainingMs;
    this.setCountdownStep(step);
  }

  // Se lee en cada uso: `checkAuth` es asíncrono y `user`
  // puede seguir siendo null cuando este motor arranca.
  private serverLocalId(): string | null {
    const userId = useAuthStore.getState().user?.id;
    return userId != null ? String(userId) : null;
  }

  private currentLocalPlayer(): GamePlayerSnapshot | null {
    if (this.currentMode === 'server') {
      const snapshot = this.latestSnapshot;

      if (!snapshot) {
        return null;
      }

      const localId = this.serverLocalId();
      const local =
        localId !== null
          ? snapshot.players.find(
              (player: GamePlayerSnapshot) => player.id === localId
            )
          : undefined;

      return local ?? snapshot.players[0] ?? null;
    }

    return (
      this.players.find((player) => player.id === LOCAL_PLAYER_ID) ??
      this.players[0]
    );
  }

  /** Estado de partida que la cámara necesita para encuadrar. */
  private cameraAim(): CameraAim {
    return {
      focused: this.focusedPlayer(),
      local: this.currentLocalPlayer(),
      fitWholeMap: this.fitWholeMap,
    };
  }

  /** Player followed by the camera, if still in the match. */
  private focusedPlayer(): GamePlayerSnapshot | null {
    if (!this.focusedPlayerId) {
      return null;
    }

    const players =
      this.currentMode === 'server'
        ? this.latestSnapshot?.players
        : this.players;

    return (
      players?.find((player) => player.id === this.focusedPlayerId) ?? null
    );
  }

  /** Ajusta el renderer al contenedor y (re)encuadra el mapa. */
  private fitMap(): void {
    this.rig.fit(this.cameraAim());
  }

  private async ensureScene(
    map: number[][],
    initialPlayers: readonly GamePlayerSnapshot[]
  ): Promise<void> {
    if (this.destroyed || this.scene) {
      return;
    }

    await this.appReady;

    if (this.destroyed || this.scene || !this.app.stage) {
      return;
    }

    const scene = new GameScene(map, initialPlayers);
    this.scene = scene;
    this.activeMap = map;
    this.mapSize.width = map[0].length * TILE_SIZE;
    this.mapSize.height = map.length * TILE_SIZE;
    this.app.stage.addChild(scene);
    this.fitMap();
  }

  private readonly init = async (): Promise<void> => {
    try {
      await this.app.init({
        background: '#0f1026',
        antialias: false,
        // Pide la GPU dedicada al navegador: la animación y la
        // sombra son casi gratis, lo caro es el relleno del zoom.
        powerPreference: 'high-performance',
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      if (this.destroyed) {
        // La limpieza ya se ejecutó (StrictMode): destruir aquí
        // es redundante y `destroy` sobre una app ya destruida
        // puede lanzar. Se ignora a propósito.
        this.resolveAppReady();
        return;
      }

      this.app.renderer.resize(
        this.container.clientWidth,
        this.container.clientHeight
      );
      // Sacar el canvas del flujo de layout: evita que el tamaño inline que
      // escribe Pixi (`autoDensity`) impida encoger al contenedor al salir
      // de pantalla completa.
      this.app.canvas.style.position = 'absolute';
      this.app.canvas.style.inset = '0';
      this.app.canvas.style.display = 'block';
      // El canvas recibe pointerdown tanto de ratón como de pantalla táctil.
      this.app.canvas.style.touchAction = 'none';
      this.app.canvas.addEventListener(
        'pointerdown',
        this.handleCanvasPointerDown
      );
      this.container.appendChild(this.app.canvas);
      this.app.ticker.add(this.tick);
      this.initialized = true;
      this.resolveAppReady();
    } catch (error) {
      console.error(
        '[GameEngine] Failed to initialize Pixi Application:',
        error
      );
      if (!this.destroyed) {
        this.callbacks.onRendererFailed?.();
      }
      this.resolveAppReady();
    }
  };

  private readonly tick = (ticker: Ticker): void => {
    if (this.debugFpsEnabled) {
      const now = performance.now();

      if (now - this.lastFpsAt >= FPS_SAMPLE_MS) {
        this.lastFpsAt = now;
        this.callbacks.onFps(Math.round(this.app.ticker.FPS));
      }
    }

    const scene = this.scene;

    if (!scene) {
      return;
    }

    scene.update(ticker.deltaMS);

    // Fin de partida: la rama servidor lo deriva del snapshot;
    // la demo, de sus jugadores (último en pie). Ambas ramas
    // comparten `EndScreenResult` (`state` + `winnerName`).
    const frame =
      this.currentMode === 'server'
        ? this.tickServer(scene, ticker)
        : this.tickDemo(scene, ticker);

    // Sin snapshot inicial la rama servidor se detiene aquí.
    if (!frame) {
      return;
    }

    this.updateTapMovement(frame.scenePlayers);
    this.tickCamera(scene, ticker);

    const { scenePlayers, hudLocalId } = frame;

    if (
      !this.spectatorMode &&
      (!hudLocalId || !scenePlayers.some((player) => player.id === hudLocalId))
    ) {
      return;
    }

    this.tickHud(frame);

    if (
      frame.endScreen !== this.lastEndScreen ||
      frame.winnerName !== this.lastWinnerName
    ) {
      this.lastEndScreen = frame.endScreen;
      this.lastWinnerName = frame.winnerName;
      this.callbacks.onEndScreen(frame.endScreen, frame.winnerName);
    }
  };

  /**
   * Fase servidor de `tick`: cuenta atrás, aplicación del
   * snapshot nuevo y derivación de HUD y resultado. Devuelve
   * `null` mientras no llega el snapshot inicial.
   */
  private tickServer(scene: GameScene, ticker: Ticker): TickFrame | null {
    const snapshot = this.latestSnapshot;

    if (!snapshot) {
      return null;
    }

    this.updateServerCountdown(snapshot, ticker.deltaMS);

    const isNewSnapshot = snapshot !== this.appliedSnapshot;
    // Mismo fallback que la cámara: si la identidad local no
    // está disponible aún, se pinta con el primer jugador en
    // vez de dejar el HUD vacío.
    const hudLocalId = this.spectatorMode
      ? null
      : (this.serverLocalId() ?? snapshot.players[0]?.id ?? null);

    let endScreen: EndScreenState;
    let winnerName: string | null;

    // Aplicar el snapshot solo cuando llega uno nuevo: el
    // resto de frames se encarga la interpolación.
    if (isNewSnapshot) {
      this.appliedSnapshot = snapshot;
      this.callbacks.onSnapshotUpdate?.(snapshot);

      // `detonateAt`/`expiresAt` llegan en el reloj del servidor:
      // se anclan al de la escena para que bombas y explosiones
      // (se pinta de rojo, desvanecimiento).
      this.serverSceneOffsetMs = nextSceneClockOffsetMs(
        this.serverSceneOffsetMs,
        snapshot.serverNowMs,
        scene.timeMs
      );
      const timedBombs = bombsToSceneClock(
        snapshot.bombs,
        this.serverSceneOffsetMs
      );

      scene.setPlayers(snapshot.players);
      scene.setBombs(timedBombs);
      scene.setExplosions(
        explosionsToSceneClock(snapshot.explosions, this.serverSceneOffsetMs)
      );
      scene.setPowerUps(snapshot.powerUps);
      // El tablero viaja en cada snapshot; la escena decide
      // si repinta (solo cuando una explosión cambia casillas).
      const nextMap = boardToTileMap(snapshot.board.tiles);
      const dimensionsChanged =
        nextMap.length !== this.activeMap.length ||
        (nextMap[0]?.length ?? 0) !== (this.activeMap[0]?.length ?? 0);
      this.activeMap = nextMap;
      scene.setTiles(nextMap);

      if (dimensionsChanged) {
        this.mapSize.width = (nextMap[0]?.length ?? 0) * TILE_SIZE;
        this.mapSize.height = nextMap.length * TILE_SIZE;
        this.fitMap();
      }
      const serverEnd = deriveEndScreen(snapshot, hudLocalId);
      endScreen = serverEnd.state;
      winnerName = serverEnd.winnerName;
    } else {
      // Sin snapshot nuevo no hay nada nuevo que derivar.
      endScreen = this.lastEndScreen;
      winnerName = this.lastWinnerName;
    }

    return {
      scenePlayers: snapshot.players,
      sceneBombs: snapshot.bombs,
      elapsedMs: snapshot.elapsedMs,
      matchDurationMs: snapshot.matchDurationMs,
      isOvertime: snapshot.status === 'OVERTIME',
      hudLocalId,
      endScreen,
      winnerName,
    };
  }

  /**
   * Fases de demo de `tick`: pausa previa, cuenta atrás
   * inicial, resultado ya cerrado o partido en curso con bots.
   * Todas devuelven el frame; solo cambia su contenido.
   */
  private tickDemo(scene: GameScene, ticker: Ticker): TickFrame {
    if (this.demoPaused) {
      this.pilot.syncTime(scene.timeMs);

      for (const bot of this.bots) {
        bot.pilot.syncTime(scene.timeMs);
      }

      return {
        sceneBombs: [],
        scenePlayers: this.players,
        elapsedMs: 0,
        matchDurationMs: undefined,
        isOvertime: false,
        hudLocalId: LOCAL_PLAYER_ID,
        endScreen: 'playing',
        winnerName: null,
      };
    }

    if (this.demoCountdownRemainingMs > 0) {
      this.demoCountdownRemainingMs = Math.max(
        0,
        this.demoCountdownRemainingMs - ticker.deltaMS
      );

      if (this.demoCountdownRemainingMs > 0) {
        this.setCountdownStep(
          countdownNumberFromMs(this.demoCountdownRemainingMs) ?? 1
        );
      } else {
        this.goRemainingMs = COUNTDOWN_GO_MS;
        this.setCountdownStep('GO');
      }

      this.pilot.syncTime(scene.timeMs);

      for (const bot of this.bots) {
        bot.pilot.syncTime(scene.timeMs);
      }

      return {
        sceneBombs: [],
        scenePlayers: this.players,
        elapsedMs: 0,
        matchDurationMs: undefined,
        isOvertime: false,
        hudLocalId: LOCAL_PLAYER_ID,
        endScreen: 'playing',
        winnerName: null,
      };
    }

    if (this.demoFinished) {
      this.setCountdownStep(null);

      return {
        sceneBombs: this.pilot.getBombs(),
        scenePlayers: this.players,
        elapsedMs: this.demoElapsedMs,
        matchDurationMs: undefined,
        isOvertime: this.demoOvertime.isOvertime,
        hudLocalId: LOCAL_PLAYER_ID,
        endScreen: this.demoFinished.state,
        winnerName: this.demoFinished.winnerName,
      };
    }

    if (this.goRemainingMs > 0) {
      this.goRemainingMs = Math.max(0, this.goRemainingMs - ticker.deltaMS);
      this.setCountdownStep(this.goRemainingMs > 0 ? 'GO' : null);
    } else {
      this.setCountdownStep(null);
    }

    this.demoElapsedMs += ticker.deltaMS;

    // Bombas ambientales del fixture, desactivadas de momento:
    // solo viven las que colocan Bren y los bots. Para
    // reactivarlas, descomentar el import y la línea `fixture`
    // y borrar este stub (todos los usos de abajo leen de él);
    // además habrá que registrarlas y olvidarlas en el mundo
    // (`registerBomb`/`forgetBomb`) para que bloqueen como
    // las demás.
    // const fixture = demoBombStateAt(scene.timeMs);
    const fixture = {
      bombs: [] as BombSnapshot[],
      explosions: [] as ExplosionSnapshot[],
    };
    // Primero se mueve todo el mundo. Así, igual que en el backend,
    // ningún jugador puede esquivar una explosión por resolverse después
    // de mover a otro piloto.
    this.pilot.move(ticker.deltaMS);

    // Bots: brain → teclas → movimiento. Las explosiones se resolverán
    // después de mover también al último bot.
    const allDemoBombs = [
      ...this.pilot.getBombs(),
      ...this.bots.flatMap((entry) => entry.pilot.getBombs()),
    ];
    const activeExplosions = [
      ...fixture.explosions,
      ...this.pilot.getExplosions(),
      ...this.bots.flatMap((entry) => entry.pilot.getExplosions()),
    ];

    for (const bot of this.bots) {
      const enemies = this.players
        .filter((other) => other.id !== bot.player.id && other.alive)
        .map((other) => other.position);
      const brain = nextBotDecision(bot.state, {
        nowMs: scene.timeMs,
        map: this.activeMap,
        position: bot.player.position,
        alive: bot.player.alive,
        blocked: isMoving(bot.asked) && !bot.movedLast,
        bombs: allDemoBombs,
        explosions: activeExplosions,
        enemies,
        blastRadius: bot.player.blastRadius,
        canPlaceBomb: bot.pilot.getBombs().length < bot.player.bombCapacity,
        allowWallBombing: false,
        rng: Math.random,
      });
      bot.state = brain.state;
      bot.asked = brain.decision.movement;
      bot.pilot.setMovement(brain.decision.movement);

      if (brain.decision.placeBomb && bot.pilot.placeBomb(scene.timeMs)) {
        const placed = bot.pilot.getBombs();
        const newest = placed[placed.length - 1];
        if (newest) allDemoBombs.push(newest);
      }

      bot.pilot.move(ticker.deltaMS);
    }

    // Resolver una única vez las bombas de todos los pilotos (incluidas
    // las cadenas entre propietarios) y después aplicar el daño a todos.
    this.demoWorld.updateBombsAndExplosions(scene.timeMs);
    this.pilot.resolve(scene.timeMs, fixture.explosions);
    for (const bot of this.bots) {
      bot.pilot.resolve(scene.timeMs, fixture.explosions);
    }

    // Repintar jugadores solo cuando algo se movió o murió
    // (el sprite pone DEAD_ALPHA al marcar `alive`).
    const pilotMoved = this.pilot.consumeMoved();
    const pilotChanged = this.pilot.consumeChanged();
    let botsMoved = false;
    let botsChanged = false;

    for (const bot of this.bots) {
      const moved = bot.pilot.consumeMoved();
      bot.movedLast = moved;
      botsMoved = botsMoved || moved;
      botsChanged = botsChanged || bot.pilot.consumeChanged();
    }

    if (pilotMoved || botsMoved) {
      scene.setPlayers(this.players);
    }

    // Repintar bombas/explosiones solo cuando las listas
    // cambian (fases del fixture o bombas de cualquiera); los
    // power-ups y las cajas se repintan abajo, con sus flags.
    const pilotBombs = this.pilot.getBombs();
    const nextDemo = nextDemoGate(this.lastDemoGate, {
      pilotChanged: pilotChanged || botsChanged,
      fixtureBombs: fixture.bombs.length,
      fixtureExplosions: fixture.explosions.length,
    });

    if (nextDemo) {
      this.lastDemoGate = nextDemo;
      const botBombs = this.bots.flatMap((bot) => bot.pilot.getBombs());
      const activeBotExplosions = this.bots.flatMap((bot) =>
        bot.pilot.getExplosions()
      );
      scene.setBombs([...fixture.bombs, ...pilotBombs, ...botBombs]);
      scene.setExplosions([
        ...fixture.explosions,
        ...this.pilot.getExplosions(),
        ...activeBotExplosions,
      ]);
    }

    // Muerte súbita: al superar la duración de la partida
    // cierra muros en espiral igual que `overtime-system` del
    // backend; mata a quien pise una casilla recién cerrada.
    const wallKills = this.demoOvertime.update(
      this.demoElapsedMs,
      this.players
    );

    if (wallKills.length > 0) {
      scene.setPlayers(this.players);
    }

    // Cajas destruidas y power-ups: el mundo ya ha procesado las
    // detonaciones globales; aquí se aplican sus cambios a la escena.
    if (this.demoWorld.consumeMapChanged()) {
      // Copia: `setTiles` compara contra el mapa propio de
      // la escena y el del mundo se muta en el sitio.
      scene.setTiles(this.demoWorld.map.map((row) => [...row]));
    }

    // DemoWorld ya conoce las explosiones de todos sus pilotos; solo
    // añadimos las llamas externas del fixture para evitar duplicados.
    this.demoWorld.collect(this.players, fixture.explosions, scene.timeMs);

    if (this.demoWorld.consumePowerUpsChanged()) {
      scene.setPowerUps(this.demoWorld.getPowerUps());
    }

    // Para el HUD solo cuentan las bombas del piloto (las
    // de los bots y del fixture son de otro propietario).
    const demoEnd = deriveDemoEndScreen(
      this.players,
      LOCAL_PLAYER_ID,
      this.demoFinished ?? undefined
    );

    if (isTerminalEndScreen(demoEnd.state)) {
      this.demoFinished = demoEnd;
      this.setCountdownStep(null);
    }

    return {
      sceneBombs: pilotBombs,
      scenePlayers: this.players,
      elapsedMs: this.demoElapsedMs,
      matchDurationMs: undefined,
      isOvertime: this.demoOvertime.isOvertime,
      hudLocalId: LOCAL_PLAYER_ID,
      endScreen: demoEnd.state,
      winnerName: demoEnd.winnerName,
    };
  }

  /** Envía movimiento por el mismo canal autoritativo que el teclado. */
  private setMovement(movement: MovementPriorityInput): void {
    if (this.currentMode === 'server') {
      this.connection.sendMovement(movement);
    } else if (this.currentMode === 'demo' && !this.demoFinished) {
      this.pilot.setMovement(movement);
    }
  }

  /** Coloca una bomba respetando las mismas reglas que la barra espaciadora. */
  private placeBomb(): void {
    if (this.currentMode === 'server') {
      this.connection.sendBomb();
      return;
    }

    if (
      this.currentMode === 'demo' &&
      this.demoCountdownRemainingMs <= 0 &&
      this.demoFinished === null
    ) {
      const placed = this.pilot.placeBomb(this.scene?.timeMs);

      if (!placed) {
        this.callbacks.onHudFlash?.({ kind: 'bombRejected' });
      }
    }
  }

  /**
   * Un toque/clic en el tablero fija un destino. Si cae sobre el jugador
   * local, coloca una bomba. La transformación de Pixi invierte cámara y
   * zoom para que el destino coincida también al seguir al jugador.
   */
  private readonly handleCanvasPointerDown = (event: PointerEvent): void => {
    if (
      this.destroyed ||
      this.spectatorMode ||
      this.demoPaused ||
      this.currentMode === 'connecting' ||
      this.latestSnapshot?.status === 'FINISHED' ||
      (event.pointerType === 'mouse' && event.button !== 0) ||
      !this.scene
    ) {
      return;
    }

    const localPlayer = this.currentLocalPlayer();

    if (!localPlayer?.alive) {
      return;
    }

    const rect = this.app.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const screenPoint = new Point(
      ((event.clientX - rect.left) / rect.width) *
        this.app.renderer.screen.width,
      ((event.clientY - rect.top) / rect.height) *
        this.app.renderer.screen.height
    );
    const worldPoint = this.scene.toLocal(screenPoint);
    const mapWidth = this.activeMap[0]?.length ?? 0;
    const mapHeight = this.activeMap.length;
    if (mapWidth === 0 || mapHeight === 0) {
      return;
    }

    const targetX = Math.min(
      mapWidth - 0.5,
      Math.max(0.5, worldPoint.x / TILE_SIZE)
    );
    const targetY = Math.min(
      mapHeight - 0.5,
      Math.max(0.5, worldPoint.y / TILE_SIZE)
    );

    // Pulsar sobre el propio personaje equivale a colocar una bomba.
    if (
      Math.abs(targetX - localPlayer.position.x) <= 0.5 &&
      Math.abs(targetY - localPlayer.position.y) <= 0.5
    ) {
      this.clearTapNavigation();
      this.setMovement([]);
      this.placeBomb();
      event.preventDefault();
      return;
    }

    this.clearTapNavigation();
    this.tapTarget = {
      x: Math.floor(targetX),
      y: Math.floor(targetY),
    };
    this.updateTapMovement(
      this.currentMode === 'server'
        ? (this.latestSnapshot?.players ?? [])
        : this.players
    );
    event.preventDefault();
  };

  /** Cancela el destino, la ruta calculada y la dirección táctil activa. */
  private clearTapNavigation(): void {
    this.tapTarget = null;
    this.tapPath = [];
    this.tapPathIndex = 0;
    this.tapPathSignature = '';
    this.tapMovement = [];
  }

  /**
   * Devuelve una firma estable del terreno y las bombas. La ruta solo se
   * recalcula cuando cambia uno de esos obstáculos, no en cada frame.
   */
  private tapNavigationSignature(): string {
    const mapSignature = this.activeMap.map((row) => row.join(',')).join(';');
    const bombs =
      this.currentMode === 'server'
        ? (this.latestSnapshot?.bombs ?? [])
        : this.demoWorld.getCollisionBombs();
    const bombSignature = bombs
      .map((bomb) => `${bomb.position.x},${bomb.position.y}`)
      .sort()
      .join(';');

    return `${mapSignature}|${bombSignature}`;
  }

  /**
   * Sigue la ruta mínima con movimientos cardinales. Si el destino está
   * bloqueado o aislado, BFS selecciona la casilla alcanzable más cercana.
   * El servidor continúa siendo autoritativo para colisiones y movimiento.
   */
  private updateTapMovement(players: readonly GamePlayerSnapshot[]): void {
    const target = this.tapTarget;
    if (!target) {
      return;
    }

    const localId =
      this.currentMode === 'server'
        ? (this.serverLocalId() ?? players[0]?.id)
        : LOCAL_PLAYER_ID;
    const player = players.find((candidate) => candidate.id === localId);

    if (!player?.alive || this.latestSnapshot?.status === 'FINISHED') {
      this.clearTapNavigation();
      this.setMovement([]);
      return;
    }

    const signature = this.tapNavigationSignature();
    if (signature !== this.tapPathSignature) {
      const bombs =
        this.currentMode === 'server'
          ? (this.latestSnapshot?.bombs ?? [])
          : this.demoWorld.getCollisionBombs();
      this.tapPath = findShortestTilePath(
        this.activeMap,
        {
          x: Math.floor(player.position.x),
          y: Math.floor(player.position.y),
        },
        target,
        bombs
      );
      this.tapPathIndex = 0;
      this.tapPathSignature = signature;
    }

    if (this.tapPath.length === 0) {
      this.clearTapNavigation();
      this.setMovement([]);
      return;
    }

    const tolerance = 0.18;

    // Cada punto es el centro de una casilla. El primer punto centra al
    // jugador en su casilla actual antes de seguir los tramos del camino.
    while (this.tapPathIndex < this.tapPath.length) {
      const waypoint = this.tapPath[this.tapPathIndex];
      const dx = waypoint.x + 0.5 - player.position.x;
      const dy = waypoint.y + 0.5 - player.position.y;

      if (Math.abs(dx) <= tolerance && Math.abs(dy) <= tolerance) {
        this.tapPathIndex++;
        continue;
      }

      let direction: MovementPriorityInput = [];

      if (Math.abs(dx) > tolerance && Math.abs(dx) >= Math.abs(dy)) {
        direction = [dx > 0 ? 'right' : 'left'];
      } else if (Math.abs(dy) > tolerance) {
        direction = [dy > 0 ? 'down' : 'up'];
      }

      if (direction.length > 0 && direction[0] !== this.tapMovement[0]) {
        this.tapMovement = direction;
        this.setMovement(direction);
      }

      return;
    }

    // Se han alcanzado todos los puntos de la ruta.
    this.clearTapNavigation();
    this.setMovement([]);
  }

  /**
   * Destaca al jugador seguido por la cámara y suaviza el
   * encuadre hacia su posición.
   */
  private tickCamera(scene: GameScene, ticker: Ticker): void {
    // Destaca el sprite del jugador seguido por la cámara (local
    // cuando se hace zoom, o el jugador elegido por el espectador)
    // con su color de roster.
    scene.setHighlightedPlayer(this.focusedPlayerId);

    // Cámara siguiendo al jugador local con suavizado.
    if (this.viewport.width > 0 && this.viewport.height > 0) {
      const target = this.rig.target(this.cameraAim());

      if (target) {
        this.camera.x = approach(
          this.camera.x,
          target.x,
          CAMERA_FOLLOW,
          ticker.deltaMS
        );
        this.camera.y = approach(
          this.camera.y,
          target.y,
          CAMERA_FOLLOW,
          ticker.deltaMS
        );
        scene.x = this.camera.x;
        scene.y = this.camera.y;
      }
    }
  }

  /**
   * Reconstruye el modelo de HUD solo cuando cambia algo que
   * se muestra (reloj, bombas propias, vivos o stats). El
   * modelo y su comparación dejan de correr a 60 Hz.
   */
  private tickHud(frame: TickFrame): void {
    const {
      scenePlayers,
      sceneBombs,
      hudLocalId,
      elapsedMs,
      matchDurationMs,
      isOvertime,
    } = frame;

    const nextHud = nextHudGate(this.lastHudGate, {
      players: scenePlayers,
      bombs: sceneBombs,
      localId: hudLocalId,
      elapsedMs,
      isOvertime,
    });

    if (nextHud) {
      // Aviso de power-up: solo el stat que subió.
      const prevHud = this.lastHudGate;
      const isFirstGate = prevHud.second === -1;
      const increased = isFirstGate ? [] : increasedHudStats(prevHud, nextHud);

      this.lastHudGate = nextHud;

      if (increased.length > 0) {
        this.callbacks.onHudFlash?.({ kind: 'statUp', stats: increased });
      }

      this.callbacks.onHud(
        buildHudModel(scenePlayers, sceneBombs, hudLocalId, elapsedMs, {
          ...(matchDurationMs !== undefined
            ? { durationMs: matchDurationMs }
            : {}),
          map: this.activeMap,
          gameId: this.gameIdRef.current,
          mapId: this.mapIdRef.current,
          isOvertime,
        })
      );
    }
  }
}
