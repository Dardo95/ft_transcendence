/** Main lobby page orchestrating match config, matchmaking, active-match recovery, and social panels. */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  DEFAULT_GAME_SETTINGS,
  PLAYER_LIMITS,
  TIMING_DEFAULTS,
  type GameMode as SharedGameMode,
} from '@transcendence/shared';
import { useNavigate } from 'react-router-dom';

import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { FriendList } from '@/features/friends/components/FriendListCard';
import { GlobalChat } from '@/features/chat/components/GlobalChat';
import { useLobbyStore } from '@/features/lobby/store/useLobbyStore';
import { gameSocket } from '@/lib/socket';
import { fetchActiveGameId } from '@/features/lobby/activeMatch';
import { useLanguage } from '@/locales/useLanguage';
import {
  countdownSeconds,
  gameRoute,
  readCancelResult,
  readGameFoundId,
  readMatchmakingStatus,
} from '@/features/lobby/matchmakingEvents';
import { resolveMatchmakingErrorKey } from '@/features/lobby/matchmakingErrorMessage';
import { toServerMatchmakingRequest } from '@/features/lobby/matchmakingRequest';

import { LobbyNotificationBoard } from '@/features/lobby/components/LobbyNotificationBoard';
import { LobbyTopBanner } from '@/features/lobby/components/LobbyTopBanner';
import { LobbyWorkspace } from '@/features/lobby/components/LobbyWorkspace';

import { getSavedCharacterColor } from '../features/game/hud/rosterColors';
import {
  type GameMode,
  type GameSettings,
  type MapId,
  type MatchmakingPayload,
  type MatchmakingState,
  type MatchmakingStatus,
} from '@/features/lobby/types';

interface MatchmakingStatusPayload {
  mode?: string;
  status?: MatchmakingStatus;
  playerCount?: number;
  playersInCurrentMatch?: number;
  countdownEndsAt?: number;
}

function toClientGameMode(mode?: SharedGameMode): GameMode {
  if (mode === 'PRIVATE') return 'private';
  if (mode === 'PRACTICE') return 'practice';
  return 'public';
}

function toServerGameMode(mode: GameMode): SharedGameMode {
  if (mode === 'private') return 'PRIVATE';
  if (mode === 'practice') return 'PRACTICE';
  return 'PUBLIC';
}

// The banner reads the socket's own state, so a connection made before the
// lobby subscribed is never missed.
function subscribeToGameSocketStatus(onChange: () => void) {
  gameSocket.on('connect', onChange);
  gameSocket.on('disconnect', onChange);

  return () => {
    gameSocket.off('connect', onChange);
    gameSocket.off('disconnect', onChange);
  };
}

function getGameSocketConnected() {
  return gameSocket.connected;
}

/** Lobby page coordinating socket status, host/guest config sync, and matchmaking. */
export function LobbyPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Lobby state
  const lobby = useLobbyStore((state) => state.lobby);
  const error = useLobbyStore((state) => state.error);
  const notice = useLobbyStore((state) => state.notice);
  const noticeData = useLobbyStore((state) => state.noticeData);
  const clearError = useLobbyStore((state) => state.clearError);
  const clearNotice = useLobbyStore((state) => state.clearNotice);

  const lobbyListeners = useLobbyStore((state) => state.initListeners);
  const setMemberColor = useLobbyStore((state) => state.setMemberColor);
  const setLobbyConfig = useLobbyStore((state) => state.setLobbyConfig);
  const syncedColorLobbyIdRef = useRef<string | null>(null);

  // Matchmaking state
  const isGameConnected = useSyncExternalStore(
    subscribeToGameSocketStatus,
    getGameSocketConnected
  );
  const [matchmaking, setMatchmaking] = useState<MatchmakingState | null>(null);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [gameError, setGameError] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<
    'matchmaking' | 'activeMatch' | null
  >(null);
  const [isConnectingRequested, setIsConnectingRequested] = useState(false);
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const navigatedGameId = useRef<string | null>(null);
  const requestedMap = useRef<MapId>('map3');
  const lastMatchmakingPayload = useRef<MatchmakingPayload | null>(null);
  const activeTransitionRef = useRef(false);

  // Local fallback / guest-practice settings state
  const [localMode, setLocalMode] = useState<GameMode>('public');
  const [localMap, setLocalMap] = useState<MapId>('map3');
  const [localSettings, setLocalSettings] = useState<GameSettings>(
    DEFAULT_GAME_SETTINGS
  );
  const [guestPracticeMode, setGuestPracticeMode] = useState(false);

  // Host and player count in lobby
  const user = useAuthStore((state) => state.user);
  const isHost =
    !!lobby?.hostUserId && !!user?.id && lobby.hostUserId === user.id;
  const isGuest = Boolean(lobby) && !isHost;
  const useGuestPractice = isGuest && guestPracticeMode;
  const playersCount = lobby?.members?.length ?? 1;

  // Derive active configuration from the server-synced lobby snapshot so guests
  // mirror the host live, while still allowing a guest to run local Practice.
  const selectedMode: GameMode = useGuestPractice
    ? 'practice'
    : lobby?.config
      ? toClientGameMode(lobby.config.mode)
      : localMode;
  const selectedMap: MapId = useGuestPractice
    ? localMap
    : (lobby?.config?.mapId ?? localMap);
  const settings: GameSettings = useGuestPractice
    ? localSettings
    : (lobby?.config?.settings ?? localSettings);
  const canEditConfig = !lobby || isHost || useGuestPractice;

  const isSearching = matchmaking !== null;
  const canStartPrivate =
    isHost && playersCount >= PLAYER_LIMITS.minPlayersPerMatch;

  const dismissGameError = useCallback(() => {
    setGameError(null);
    setRetryAction(null);
  }, []);

  useEffect(() => {
    if (!lobby || !user?.id) {
      syncedColorLobbyIdRef.current = null;
      return;
    }
    if (syncedColorLobbyIdRef.current === lobby.id) return;
    syncedColorLobbyIdRef.current = lobby.id;

    const preferred = getSavedCharacterColor();
    const self = lobby.members.find((m) => m.userId === user.id);
    const taken = lobby.members.some(
      (m) => m.userId !== user.id && m.color === preferred
    );
    if (self && self.color !== preferred && !taken) setMemberColor(preferred);
  }, [lobby, setMemberColor, user?.id]);

  const reportActiveGameCheckFailure = useCallback(() => {
    setRetryAction('activeMatch');
    setGameError(
      t('app.lobby.activeMatchCheckFailed') ||
        'Could not check whether you have an active match. Refresh the lobby and try again.'
    );
  }, [t]);

  const refreshActiveGame = useCallback(async () => {
    try {
      const gameId = await fetchActiveGameId();
      setActiveGameId(gameId);
      setRetryAction((current) => (current === 'activeMatch' ? null : current));
    } catch {
      reportActiveGameCheckFailure();
    }
  }, [reportActiveGameCheckFailure]);

  const goToGame = useCallback(
    (gameId?: string) => {
      if (!gameId || navigatedGameId.current === gameId) return;

      navigatedGameId.current = gameId;
      setIsConnectingRequested(true);
      setMatchmaking(null);
      navigate(gameRoute(gameId, requestedMap.current));
    },
    [navigate]
  );

  useEffect(() => {
    const cleanupLobbyListeners = lobbyListeners();

    return () => {
      cleanupLobbyListeners();
    };
  }, [lobbyListeners]);

  // Track whether the player is actively searching or launching a match so a
  // socket drop can surface a translated error without re-subscribing listeners.
  useEffect(() => {
    activeTransitionRef.current = isSearching || isConnectingRequested;
  }, [isSearching, isConnectingRequested]);

  // Keep the game namespace ready while the player configures a match.
  useEffect(() => {
    const handleConnect = () => {
      setGameError(null);
      setRetryAction(null);
      void refreshActiveGame();
    };

    const handleDisconnect = () => {
      setMatchmaking(null);
      // Never leave the player on an infinite connecting screen.
      setIsConnectingRequested(false);
      if (activeTransitionRef.current) {
        setRetryAction(null);
        setGameError(
          t('app.lobby.errorNotConnected') ||
            'You are not connected to the server.'
        );
      }
    };

    gameSocket.on('connect', handleConnect);
    gameSocket.on('disconnect', handleDisconnect);

    if (!gameSocket.connected) {
      gameSocket.connect();
    }

    return () => {
      gameSocket.off('connect', handleConnect);
      gameSocket.off('disconnect', handleDisconnect);

      // GameViewport owns the game socket lifecycle while a match is open.
      if (!window.location.pathname.startsWith('/game')) {
        gameSocket.disconnect();
      }
    };
  }, [refreshActiveGame, t]);

  // Recover an already running match after mounting or reloading the lobby.
  useEffect(() => {
    let cancelled = false;

    void fetchActiveGameId()
      .then((gameId) => {
        if (!cancelled) setActiveGameId(gameId);
      })
      .catch(() => {
        if (!cancelled) reportActiveGameCheckFailure();
      });

    return () => {
      cancelled = true;
    };
  }, [reportActiveGameCheckFailure]);

  // Keep the active match in sync with match lifecycle events.
  useEffect(() => {
    const handleGameFinished = (payload: unknown) => {
      const gameId = readGameFoundId(payload);

      setActiveGameId((current) =>
        !gameId || current === gameId ? null : current
      );
    };

    const handlePlayerRemoved = (payload: unknown) => {
      if (!user) return;

      const data = payload as { gameId?: unknown; userId?: unknown };
      if (Number(data.userId) !== user.id) return;

      const gameId =
        typeof data.gameId === 'string' && data.gameId.trim()
          ? data.gameId
          : null;

      setActiveGameId((current) =>
        !gameId || current === gameId ? null : current
      );
    };

    gameSocket.on('game:finished', handleGameFinished);
    gameSocket.on('game:playerLeft', handlePlayerRemoved);
    gameSocket.on('game:playerAbandoned', handlePlayerRemoved);

    return () => {
      gameSocket.off('game:finished', handleGameFinished);
      gameSocket.off('game:playerLeft', handlePlayerRemoved);
      gameSocket.off('game:playerAbandoned', handlePlayerRemoved);
    };
  }, [user]);

  // The backend confirms the session for every mode. Practice and private
  // matches report CREATED immediately; public matches report SEARCHING until
  // game:found is emitted for the whole lobby.
  useEffect(() => {
    const handleMatchmakingStatus = (payload: unknown) => {
      const nowMs = Date.now();
      const update = readMatchmakingStatus(payload, nowMs);

      if (!update) {
        return;
      }

      if (update.type === 'cancelled') {
        setMatchmaking(null);
        setIsConnectingRequested(false);
        return;
      }

      if (update.type === 'created') {
        setActiveGameId(update.gameId);
        setIsConnectingRequested(true);
        goToGame(update.gameId);
        return;
      }

      const statusPayload = payload as MatchmakingStatusPayload;
      setIsConnectingRequested(false);
      if (update.type === 'countdown') {
        setClockNow(nowMs);
      }

      setMatchmaking({
        mode: statusPayload.mode ?? 'PUBLIC',
        status: update.type === 'countdown' ? 'COUNTDOWN' : 'SEARCHING',
        playerCount: statusPayload.playerCount,
        playersInCurrentMatch: statusPayload.playersInCurrentMatch,
        countdownEndsAt:
          update.type === 'countdown'
            ? update.endsAt
            : statusPayload.countdownEndsAt,
      });
    };

    const handleGameFound = (payload: unknown) => {
      const gameId = readGameFoundId(payload);
      if (gameId) {
        setActiveGameId(gameId);
        setIsConnectingRequested(true);
        goToGame(gameId);
      }
    };

    const handleException = (payload: unknown) => {
      setGameError(t(resolveMatchmakingErrorKey(payload)));
      setRetryAction(lastMatchmakingPayload.current ? 'matchmaking' : null);
      setMatchmaking(null);
      // Recoverable: release the transition state so the player can retry.
      setIsConnectingRequested(false);
    };

    const handleMatchmakingCancelled = (payload: unknown) => {
      if (readCancelResult(payload)) {
        setMatchmaking(null);
        setIsConnectingRequested(false);
      }
    };

    gameSocket.on('game:matchmakingStatus', handleMatchmakingStatus);
    gameSocket.on('game:found', handleGameFound);
    gameSocket.on('exception', handleException);
    gameSocket.on('game:matchmakingCancelled', handleMatchmakingCancelled);

    return () => {
      gameSocket.off('game:matchmakingStatus', handleMatchmakingStatus);
      gameSocket.off('game:found', handleGameFound);
      gameSocket.off('exception', handleException);
      gameSocket.off('game:matchmakingCancelled', handleMatchmakingCancelled);
    };
  }, [goToGame, t]);

  useEffect(() => {
    if (!matchmaking?.countdownEndsAt) return;

    const timer = window.setInterval(() => setClockNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [matchmaking?.countdownEndsAt]);

  const countdown = matchmaking?.countdownEndsAt
    ? countdownSeconds(matchmaking.countdownEndsAt, clockNow)
    : null;

  // A public countdown that reaches zero means the server is about to create
  // the match, so the transition is derived instead of set from an effect.
  const countdownResolved =
    matchmaking?.status === 'COUNTDOWN' && countdown !== null && countdown <= 0;
  const isConnectingToMatch = isConnectingRequested || countdownResolved;

  // Recoverable timeout: if the transition never finishes, release the lobby
  // and offer a retry instead of leaving the controls disabled forever.
  useEffect(() => {
    if (!isConnectingToMatch) return;

    const timer = window.setTimeout(() => {
      setIsConnectingRequested(false);
      setMatchmaking(null);
      setRetryAction(lastMatchmakingPayload.current ? 'matchmaking' : null);
      setGameError(
        t('app.lobby.matchmakingTimeout') ||
          'The match is taking too long to open. Please try again.'
      );
    }, TIMING_DEFAULTS.lobbyConnectingTimeoutMs);

    return () => window.clearTimeout(timer);
  }, [isConnectingToMatch, t]);

  const handleModeChange = (mode: GameMode) => {
    if (isGuest) {
      if (mode === 'practice') {
        if (!guestPracticeMode) {
          setLocalSettings({ ...DEFAULT_GAME_SETTINGS });
        }
        setGuestPracticeMode(true);
      } else {
        setGuestPracticeMode(false);
      }
      return;
    }

    // Public matches always use the server-fixed values. Entering a
    // configurable mode starts with Classic settings; users can choose Quick
    // explicitly from the settings presets. Preserve edits when switching
    // between practice and private.
    const nextSettings =
      mode === 'public'
        ? { ...DEFAULT_GAME_SETTINGS }
        : selectedMode === 'public'
          ? { ...DEFAULT_GAME_SETTINGS }
          : { ...settings };

    setLocalMode(mode);
    setLocalSettings(nextSettings);

    if (isHost && lobby) {
      setLobbyConfig({
        mode: toServerGameMode(mode),
        mapId: selectedMap,
        settings: nextSettings,
      });
    }
  };

  const handleMapChange = (mapId: MapId) => {
    if (!canEditConfig) return;

    setLocalMap(mapId);

    if (isHost && lobby) {
      setLobbyConfig({
        mode: toServerGameMode(selectedMode),
        mapId,
        settings,
      });
    }
  };

  const handleSettingsChange = (nextSettings: GameSettings) => {
    if (!canEditConfig) return;

    setLocalSettings(nextSettings);

    if (isHost && lobby) {
      setLobbyConfig({
        mode: toServerGameMode(selectedMode),
        mapId: selectedMap,
        settings: nextSettings,
      });
    }
  };

  const handleStartMatchmaking = (payload: MatchmakingPayload) => {
    if (isConnectingToMatch) {
      return;
    }

    if (!gameSocket.connected) {
      setRetryAction(null);
      setGameError(
        t('app.lobby.errorNotConnected') ||
          'You are not connected to the server.'
      );
      return;
    }

    if (payload.mode === 'private' && !canStartPrivate) {
      return;
    }

    lastMatchmakingPayload.current = payload;
    setGameError(null);
    setRetryAction(null);
    navigatedGameId.current = null;
    requestedMap.current = payload.mapId;
    setMatchmaking({
      mode: payload.mode.toUpperCase(),
      status: 'REQUESTING',
    });

    // Practice and private matches are created immediately, so the player is
    // already transitioning. Public matches keep searching until the
    // countdown resolves or `game:found` arrives.
    setIsConnectingRequested(payload.mode !== 'public');

    gameSocket.emit('game:matchmaking', toServerMatchmakingRequest(payload));
  };

  const handleCancelSearch = () => {
    setIsConnectingRequested(false);
    setMatchmaking(null);
    gameSocket.emit('game:cancelMatchmaking');
  };

  const handleStartNow = () => {
    setIsConnectingRequested(true);
    gameSocket.emit('game:startMatchmakingNow');
  };

  const handleRetryGameError = () => {
    if (retryAction === 'activeMatch') {
      setGameError(null);
      setRetryAction(null);
      void refreshActiveGame();
      return;
    }

    const payload = lastMatchmakingPayload.current;

    if (payload) {
      handleStartMatchmaking(payload);
    }
  };

  return (
    <div className="text-foreground mx-auto mb-auto w-full max-w-[1440px]">
      {/* Connection status banner */}
      <LobbyTopBanner isGameConnected={isGameConnected} />

      {/* Main lobby workspace */}
      <LobbyWorkspace
        selectedMode={selectedMode}
        onModeChange={handleModeChange}
        selectedMap={selectedMap}
        onMapChange={handleMapChange}
        settings={settings}
        onSettingsChange={handleSettingsChange}
        isHost={isHost}
        canEditConfig={canEditConfig}
        playersCount={playersCount}
        isSearching={isSearching}
        disabled={isConnectingToMatch || isSearching || Boolean(activeGameId)}
        countdown={countdown}
        onStart={handleStartMatchmaking}
        onCancelSearch={handleCancelSearch}
      >
        {/* Matchmaking & lobby notifications */}
        <LobbyNotificationBoard
          error={error}
          gameError={gameError}
          notice={notice}
          noticeData={noticeData}
          onDismissError={clearError}
          onDismissGameError={dismissGameError}
          onDismissNotice={clearNotice}
          onRetryGameError={retryAction ? handleRetryGameError : undefined}
          isConnectingToMatch={isConnectingToMatch}
          matchmaking={matchmaking}
          countdown={countdown}
          onCancelSearch={handleCancelSearch}
          onStartNow={handleStartNow}
          activeGameId={activeGameId}
        />

        {/* Social panels: friends & global chat */}
        <FriendList
          onSpectate={(gameId) => {
            navigate(`/game/${gameId}?mode=spectator`);
          }}
        />

        <GlobalChat />
      </LobbyWorkspace>
    </div>
  );
}
