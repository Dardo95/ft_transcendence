/**
 * Shared timeouts, grace periods, and UI feedback durations (all values in ms).
 * Used by: backend game/lobby/chat/presence gateways and frontend lobby, chat, HUD, and toasts.
 */

/** Centralized timers and cooldowns shared between client and server. */
export const TIMING_DEFAULTS = {
  // Matchmaking and connection
  lobbyCountdownMs: 15_000, // Public matchmaking countdown before launching with available players (ms).
  lobbyConnectingTimeoutMs: 15_000, // Frontend timeout while waiting for a match room to start (ms).
  lobbyInviteTtlMs: 5 * 60 * 1000, // Time-to-live before a pending lobby invite expires (ms, 5 min).
  gameJoinTimeoutMs: 3_000, // Client wait limit for initial match join confirmation (ms).

  // Presence and reconnection
  disconnectGraceMs: 30_000, // Time a disconnected player has to rejoin before elimination (ms).
  presenceDisconnectGraceMs: 3_000, // Delay before marking a disconnected user offline (ms).

  // Chat and UI feedback
  chatCooldownMs: 500, // Minimum interval between chat messages per user (ms).
  lobbyNotificationAutoDismissMs: 5_000, // Auto-dismiss delay for transient lobby notices (ms).
  chatErrorAutoDismissMs: 5_000, // Auto-dismiss delay for inline chat error banners (ms).
  feedbackAutoDismissMs: 5_000, // Auto-dismiss delay for form/profile feedback alerts (ms).
  toastDurationMs: 4_000, // Default toast display duration (ms).
  notificationToastDurationMs: 15_000, // Extended toast duration for actionable invites/requests (ms).

  // Search debounce and HUD alerts
  friendSearchDebounceMs: 300, // Input debounce before querying friend search API (ms).
  hudFlashMs: 600, // Highlight duration on HUD stat boxes after a power-up or rejected bomb (ms).
  gameWarningWindowMs: 5_000, // Final-seconds countdown overlay window before overtime (ms).
} as const;
