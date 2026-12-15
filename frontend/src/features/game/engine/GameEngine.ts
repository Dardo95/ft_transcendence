/**
 * Imperative game engine coordinating the shared Pixi WebGL host, game scene,
 * server connection, input controllers, demo mode, camera rig, and tick loop.
 */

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
import {
  BufferImageSource,
  Container,
  Point,
  Texture,
  Ticker,
  UPDATE_PRIORITY,
  WebGLRenderer,
} from 'pixi.js';
import type { RefObject } from 'react';

import { useAuthStore } from '../../auth/store/useAuthStore';
import { gameSocket } from '../../../lib/socket';

import { nextDemoGate, type DemoGateState } from '../bombs/demoGate';
// Ambient fixture bombs, disabled for now. Uncomment to re-enable.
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
// Exponential camera smoothing (same model as player interpolation): frame-rate independent.
const CAMERA_FOLLOW = 8;
// Sampling cadence for the ?debug=1 FPS overlay.
const FPS_SAMPLE_MS = 1000;

/**
 * View lifecycle modes:
 * - `connecting`: waiting for the initial server snapshot.
 * - `server`: live match driven by backend snapshots (20 Hz).
 * - `demo`: local offline demo without a server connection.
 */
export type ViewMode = 'connecting' | 'server' | 'demo';

/** Local demo bot pairing a physics pilot with its AI brain state. */
interface DemoBot {
  player: GamePlayerSnapshot;
  pilot: DemoPilot;
  state: BotBrainState;
  /** Movement keys requested on the previous tick (used to detect walls). */
  asked: MovementInput;
  /** Whether the bot moved on the previous tick (false means blocked). */
  movedLast: boolean;
}

/** Per-tick frame data shared across server and demo branches. */
interface TickFrame {
  scenePlayers: readonly GamePlayerSnapshot[];
  sceneBombs: readonly BombSnapshot[];
  elapsedMs: number;
  matchDurationMs: number | undefined;
  isOvertime: boolean;
  /** Local player ID for the HUD (`null` in spectator mode). */
  hudLocalId: string | null;
  endScreen: EndScreenState;
  winnerName: string | null;
}

export interface GameEngineCallbacks {
  /** Rebuilt HUD model (emitted only when visible fields change). */
  onHud: (model: HudModel) => void;
  /** Match end state transition (death, victory, or defeat). */
  onEndScreen: (state: EndScreenState, winnerName: string | null) => void;
  /** View mode transition. */
  onMode: (mode: ViewMode) => void;
  /** FPS sample for the ?debug=1 overlay. */
  onFps: (fps: number) => void;
  /** Initial join or rejoin failed (`rejected` or `timeout`). */
  onJoinFailed: (reason: GameJoinFailure) => void;
  /** Temporary socket or network drop during an active match. */
  onReconnecting?: (reconnecting: boolean) => void;
  /** WebGL/Pixi renderer initialization failure. */
  onRendererFailed?: () => void;
  /** Brief HUD flash (power-up picked up or bomb rejected). */
  onHudFlash?: (flash: HudFlash) => void;
  /** Current initial countdown step (`3, 2, 1, GO`, or `null`). */
  onCountdown?: (step: CountdownStep | null) => void;
  /** Latest server snapshot (used by the spectator HUD). */
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
}

export interface GameEngineOptions {
  container: HTMLElement;
  /** Match ID from `/game/:id`, passed as a ref for the tick loop. */
  gameIdRef: RefObject<string>;
  /** Uppercase map ID from `?map=`, passed as a ref for the tick loop. */
  mapIdRef: RefObject<string>;
  /**
   * When false, starts directly in local demo mode without a socket join
   * (e.g. embedded Rules demo). Defaults to true.
   */
  server?: boolean;
  /**
   * In demo mode (`server: false`), keeps the board visible and paused
   * (no bots, countdown, or keyboard) until `startDemo()` is called.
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
 * Single SPA-wide Pixi host (WebGL renderer, root stage, and ticker) shared
 * across all `GameEngine` instances.
 *
 * `WebGLRenderer` is instantiated directly instead of `Application`: Pixi's
 * auto-detect probes WebGL on a temporary canvas (`isWebGLSupported`) and
 * releases it via `WEBGL_lose_context.loseContext()`, causing Firefox to log
 * "WebGL context was lost." on every mount.
 *
 * The host is never destroyed during the SPA's lifetime: engines only attach
 * and detach their scene, ticker callback, and canvas so WebGL contexts do not
 * accumulate or trigger context-loss warnings.
 */
interface PixiHost {
  renderer: WebGLRenderer;
  stage: Container;
  ticker: Ticker;
}

let sharedPixiHost: PixiHost | null = null;
let sharedPixiHostReady: Promise<PixiHost> | null = null;

function getSharedPixiHost(): PixiHost {
  if (!sharedPixiHost) {
    const renderer = new WebGLRenderer();
    const stage = new Container();
    const ticker = new Ticker();

    // Same ordering as Application's TickerPlugin: engine tick runs at normal
    // priority, then the renderer draws at LOW priority.
    ticker.add(
      () => renderer.render({ container: stage }),
      undefined,
      UPDATE_PRIORITY.LOW
    );

    sharedPixiHost = { renderer, stage, ticker };
  }

  return sharedPixiHost;
}

function initSharedPixiHost(): Promise<PixiHost> {
  sharedPixiHostReady ??= (async (): Promise<PixiHost> => {
    const host = getSharedPixiHost();

    // Firefox warns "Alpha-premult and y-flip are deprecated for non-DOM-Element
    // uploads" when uploading raw pixel arrays like Texture.WHITE. Premultiply
    // is a no-op for opaque white, so disabling it silences the warning cleanly.
    Texture.WHITE.source.alphaMode = 'no-premultiply-alpha';

    // `Texture.EMPTY` allocates a null GPU texture via `texImage2D(..., null)`.
    // Sampling it in a draw triggers Firefox's "Tex image TEXTURE_2D level 0 is
    // incurring lazy initialization" warning. Backing it with a real 1x1
    // transparent texel uploads it eagerly with identical visual output.
    Texture.EMPTY.source = new BufferImageSource({
      resource: new Uint8Array([0, 0, 0, 0]),
      width: 1,
      height: 1,
      alphaMode: 'no-premultiply-alpha',
    });

    await host.renderer.init({
      background: '#0f1026',
      antialias: false,
      // Prefer the discrete GPU: zooming fills a large pixel area.
      powerPreference: 'high-performance',
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    return host;
  })().catch((error: unknown) => {
    // Discard failed host state so a subsequent retry starts cleanly.
    sharedPixiHost = null;
    sharedPixiHostReady = null;
    throw error;
  });

  return sharedPixiHostReady;
}

/**
 * Imperative match engine owning the scene, connection, keyboard/tap input,
 * demo pilot/bots, camera rig, and tick loop on top of the shared Pixi host.
 *
 * Safe under React StrictMode: `start()` is guarded and `destroy()` handles
 * teardown even if renderer initialization is still in flight.
 */
export class GameEngine {
  private readonly container: HTMLElement;
  private readonly gameIdRef: RefObject<string>;
  private readonly mapIdRef: RefObject<string>;
  private readonly callbacks: GameEngineCallbacks;
  private readonly serverMode: boolean;

  private readonly host = getSharedPixiHost();
  private connection!: GameConnection;
  private keyboard!: KeyboardController;
  /** Pointer tap destination in tile coordinates. */
  private tapTarget: GridPosition | null = null;
  /** Shortest tile path including the starting tile. */
  private tapPath: GridPosition[] = [];
  private tapPathIndex = 0;
  /** Board and bomb signature for which `tapPath` was computed. */
  private tapPathSignature = '';
  private tapMovement: MovementPriorityInput = [];
  private resizeObserver: ResizeObserver | null = null;

  private scene: GameScene | null = null;
  private destroyed = false;
  // True once this engine has attached the shared canvas and ticker;
  // `destroy()` only detaches them if `initialized` is true.
  private initialized = false;

  private currentMode: ViewMode = 'connecting';
  private socketDisconnected = false;
  private browserOffline = false;
  private reconnecting = false;

  // Local copy of the fixture so DemoPilot does not mutate shared `demoPlayers`.
  private readonly players = demoPlayers.map((player) => ({
    ...player,
    position: { ...player.position },
  }));
  private readonly pilot: DemoPilot;
  private readonly bots: DemoBot[];
  private readonly demoWorld: DemoWorld;
  private readonly demoOvertime: DemoOvertime;

  // Server state: latest received snapshot and last snapshot applied to the scene.
  private latestSnapshot: GameSnapshot | null = null;
  private appliedSnapshot: GameSnapshot | null = null;
  // Offset converting server monotonic timestamps to the scene clock (see `sceneClock.ts`).
  private serverSceneOffsetMs: number | null = null;

  private activeMap: readonly number[][];
  private readonly mapSize = {
    width: demoMap.width * TILE_SIZE,
    height: demoMap.height * TILE_SIZE,
  };

  private resolveAppReady: () => void = () => undefined;
  private readonly appReady: Promise<void>;

  private debugFpsEnabled!: boolean;
  private spectatorMode!: boolean;
  private lastFpsAt = 0;

  // Gate state so the HUD model is only rebuilt when visible values change, not at 60 Hz.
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
  private lastEndScreen: EndScreenState = 'playing';

  private lastWinnerName: string | null = null;
  private lastDemoGate: DemoGateState = { bombs: -1, explosions: -1 };

  private readonly viewport: CameraViewport = { width: 0, height: 0 };
  private readonly camera = { x: 0, y: 0 };
  private readonly rig: CameraRig;
  private fitWholeMap = false;

  // Player followed by the camera (null = zoomed out to full map).
  private focusedPlayerId: string | null = null;

  // Initial countdown state: 3 -> 2 -> 1 -> GO! -> null.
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

    // CameraRig shares camera/viewport/mapSize by reference with this engine.
    this.rig = new CameraRig({
      container: this.container,
      renderer: this.host.renderer,
      camera: this.camera,
      viewport: this.viewport,
      mapSize: this.mapSize,
      getScene: () => this.scene,
      isDestroyed: () => this.destroyed,
    });

    // Live copy of `demoMap` shared by the local pilot, bots, and scene without mutating the fixture.
    this.demoWorld = new DemoWorld(boardToTileMap(demoMap.tiles));
    this.activeMap = this.demoWorld.map;
    this.demoOvertime = new DemoOvertime(this.demoWorld, this.mapIdRef.current);

    this.pilot = new DemoPilot(this.demoWorld, this.players, LOCAL_PLAYER_ID);

    // Each bot gets its own DemoPilot (same physics as local player) driven by its brain each tick.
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

  private applyOptions(options: GameEngineOptions): void {
    // Set initial mode directly (without `setMode`) to avoid synchronous setState during mount effect.
    this.currentMode = this.serverMode ? 'connecting' : 'demo';
    this.demoPaused = !this.serverMode && options.demoPaused === true;
    this.demoCountdownRemainingMs =
      this.serverMode || this.demoPaused ? 0 : GAME_DEFAULTS.countdownMs;

    this.debugFpsEnabled =
      new URLSearchParams(window.location.search).get('debug') === '1';
    this.spectatorMode =
      options.spectator ??
      new URLSearchParams(window.location.search).get('mode') === 'spectator';
  }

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
        // Initial join or rejoin failed (e.g. grace window expired or match ended); no demo fallback.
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

        // Only bomb rejections trigger a HUD flash.
        if (rejected.action === 'place-bomb') {
          this.callbacks.onHudFlash?.({ kind: 'bombRejected' });
        }
      },
    });

    this.keyboard = new KeyboardController({
      onMovement: (movement) => {
        // Keyboard input takes over and cancels any active tap navigation.
        this.clearTapNavigation();
        this.setMovement(movement);
      },
      onPlaceBomb: () => {
        if (this.tapTarget !== null) {
          this.clearTapNavigation();
          this.setMovement([]);
        }
        this.placeBomb();
      },
    });
  }

  /** Starts the engine: input, Pixi init, server join or demo scene, and resize observer. */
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
      // Join asynchronously so `onFailed` never triggers synchronous setState inside the mount effect.
      this.connection.join(this.gameIdRef.current, {
        spectator: this.spectatorMode,
      });
    } else {
      void this.ensureScene(this.demoWorld.map, this.players);
    }

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });
    this.resizeObserver.observe(this.container);
  }

  /** Resizes the renderer to fit the container and refits the map framing. */
  resize(): void {
    if (this.destroyed || !this.initialized) {
      return;
    }
    const { clientWidth, clientHeight } = this.container;
    if (clientWidth === 0 || clientHeight === 0) {
      return;
    }
    this.host.renderer.resize(clientWidth, clientHeight);
    this.fitMap();
  }

  /** Starts a paused local demo, attaching keyboard input and starting the countdown. */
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

  /** Voluntarily leaves the active match and tears down keyboard input. */
  abandon(): void {
    this.keyboard.destroy();
    this.connection.abandon();
  }

  /** Toggles whole-map camera framing. */
  setFitWholeMap(enabled: boolean): void {
    if (this.fitWholeMap === enabled) {
      return;
    }

    this.fitWholeMap = enabled;
    this.fitMap();
  }

  /** Sets the player followed by the camera (`null` for whole-map view) and snaps immediately. */
  setFocusedPlayerId(playerId: string | null): void {
    if (this.focusedPlayerId === playerId) {
      return;
    }

    this.focusedPlayerId = playerId;
    this.rig.snap(this.cameraAim());
  }

  /** Tears down listeners, scene, and shared host attachment; safe while init is in flight. */
  destroy(): void {
    this.destroyed = true;
    if (this.serverMode) {
      window.removeEventListener('offline', this.handleBrowserOffline);
      window.removeEventListener('online', this.handleBrowserOnline);
    }
    this.connection.destroy();
    this.host.renderer.canvas?.removeEventListener(
      'pointerdown',
      this.handleCanvasPointerDown
    );
    this.clearTapNavigation();
    this.resizeObserver?.disconnect();

    // Shared ticker always exists, though this engine may not have registered yet.
    try {
      this.host.ticker.remove(this.tick);
    } catch {
      // Nothing to remove.
    }

    this.keyboard.destroy();

    if (this.scene) {
      this.scene.destroy({ children: true });
      this.scene = null;
    }

    // The Pixi host is shared across the SPA (see `getSharedPixiHost`) and is
    // never destroyed per mount. Only stop its ticker and detach the canvas if
    // this engine finished `init()` before `destroy()`.
    if (this.initialized) {
      this.initialized = false;

      try {
        this.host.ticker.stop();
      } catch {
        // Ticker already stopped.
      }

      this.host.renderer.canvas.remove();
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

  // Read on demand because `checkAuth` is async and `user` may still be null at engine startup.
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

  private cameraAim(): CameraAim {
    return {
      focused: this.focusedPlayer(),
      local: this.currentLocalPlayer(),
      fitWholeMap: this.fitWholeMap,
    };
  }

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

    if (this.destroyed || this.scene) {
      return;
    }

    const scene = new GameScene(map, initialPlayers);
    this.scene = scene;
    this.activeMap = map;
    this.mapSize.width = map[0].length * TILE_SIZE;
    this.mapSize.height = map.length * TILE_SIZE;
    this.host.stage.addChild(scene);
    this.fitMap();
  }

  private readonly init = async (): Promise<void> => {
    try {
      // Single initialization for the SPA-wide host; later mounts reuse it.
      const host = await initSharedPixiHost();

      if (this.destroyed) {
        // `destroy()` ran while init was in flight: skip attaching canvas/ticker.
        this.resolveAppReady();
        return;
      }

      host.renderer.resize(
        this.container.clientWidth,
        this.container.clientHeight
      );
      // Take canvas out of layout flow so Pixi's inline `autoDensity` size does
      // not prevent the container from shrinking when exiting fullscreen.
      const canvas = host.renderer.canvas;

      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.display = 'block';
      // Allow pointerdown events from both mouse and touch screens.
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
      this.container.appendChild(canvas);
      host.ticker.add(this.tick);
      host.ticker.start();
      this.initialized = true;
      this.resolveAppReady();
    } catch (error) {
      console.error('[GameEngine] Failed to initialize Pixi renderer:', error);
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
        this.callbacks.onFps(Math.round(this.host.ticker.FPS));
      }
    }

    const scene = this.scene;

    if (!scene) {
      return;
    }

    scene.update(ticker.deltaMS);

    const frame =
      this.currentMode === 'server'
        ? this.tickServer(scene, ticker)
        : this.tickDemo(scene, ticker);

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

  private tickServer(scene: GameScene, ticker: Ticker): TickFrame | null {
    const snapshot = this.latestSnapshot;

    if (!snapshot) {
      return null;
    }

    this.updateServerCountdown(snapshot, ticker.deltaMS);

    const isNewSnapshot = snapshot !== this.appliedSnapshot;
    // Same fallback as camera: if local identity is not ready yet, use the first player.
    const hudLocalId = this.spectatorMode
      ? null
      : (this.serverLocalId() ?? snapshot.players[0]?.id ?? null);

    let endScreen: EndScreenState;
    let winnerName: string | null;

    // Only apply state when a new snapshot arrives; interpolation handles frames in between.
    if (isNewSnapshot) {
      this.appliedSnapshot = snapshot;
      this.callbacks.onSnapshotUpdate?.(snapshot);

      // Anchor server `detonateAt`/`expiresAt` timestamps to the scene clock.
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
      // Scene diffs tiles internally and only redraws when cells actually change.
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

    // Ambient fixture bombs are disabled; only bombs placed by Bren and bots are active.
    // To re-enable, uncomment `demoBombStateAt` above and register/forget them in `demoWorld`.
    // const fixture = demoBombStateAt(scene.timeMs);
    const fixture = {
      bombs: [] as BombSnapshot[],
      explosions: [] as ExplosionSnapshot[],
    };
    // Move all players before resolving explosions so movement order cannot dodge blasts.
    this.pilot.move(ticker.deltaMS);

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

    // Resolve all bombs once (including cross-owner chains), then apply blast damage to every pilot.
    this.demoWorld.updateBombsAndExplosions(scene.timeMs);
    this.pilot.resolve(scene.timeMs, fixture.explosions);
    for (const bot of this.bots) {
      bot.pilot.resolve(scene.timeMs, fixture.explosions);
    }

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

    // Sudden death: closes walls in a spiral like the backend overtime system.
    const wallKills = this.demoOvertime.update(
      this.demoElapsedMs,
      this.players
    );

    if (wallKills.length > 0) {
      scene.setPlayers(this.players);
    }

    if (this.demoWorld.consumeMapChanged()) {
      // Clone rows because `demoWorld.map` mutates in place while `setTiles` diffs against its own copy.
      scene.setTiles(this.demoWorld.map.map((row) => [...row]));
    }

    // Only pass external fixture explosions; `demoWorld` already tracks pilot explosions.
    this.demoWorld.collect(this.players, fixture.explosions, scene.timeMs);

    if (this.demoWorld.consumePowerUpsChanged()) {
      scene.setPowerUps(this.demoWorld.getPowerUps());
    }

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

  private setMovement(movement: MovementPriorityInput): void {
    if (this.currentMode === 'server') {
      this.connection.sendMovement(movement);
    } else if (this.currentMode === 'demo' && !this.demoFinished) {
      this.pilot.setMovement(movement);
    }
  }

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
   * Handles pointer tap/click on the board: tapping the local player places a
   * bomb; tapping elsewhere sets a BFS destination using Pixi's inverse transform.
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

    const rect = this.host.renderer.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const screenPoint = new Point(
      ((event.clientX - rect.left) / rect.width) *
        this.host.renderer.screen.width,
      ((event.clientY - rect.top) / rect.height) *
        this.host.renderer.screen.height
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

    // Tapping on the local player places a bomb; touch uses a slightly wider hit radius.
    const selfTapRadius = event.pointerType === 'touch' ? 0.75 : 0.5;
    if (
      Math.abs(targetX - localPlayer.position.x) <= selfTapRadius &&
      Math.abs(targetY - localPlayer.position.y) <= selfTapRadius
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

  private clearTapNavigation(): void {
    this.tapTarget = null;
    this.tapPath = [];
    this.tapPathIndex = 0;
    this.tapPathSignature = '';
    this.tapMovement = [];
  }

  /** Stable terrain + bomb signature so BFS only recomputes when obstacles change. */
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
   * Steers along the BFS tile path using cardinal inputs; the server remains
   * authoritative for collisions and movement.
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

    // Each waypoint is a tile center; the first aligns the player on their current tile.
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

    this.clearTapNavigation();
    this.setMovement([]);
  }

  private tickCamera(scene: GameScene, ticker: Ticker): void {
    scene.setHighlightedPlayer(this.focusedPlayerId);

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
