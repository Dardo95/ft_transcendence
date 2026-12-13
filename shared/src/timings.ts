/**
 * Tiempos compartidos por backend y frontend.
 * Mantener aquí los valores para evitar diferencias entre clientes y servidor.
 */
export const TIMING_DEFAULTS = {
  // Matchmaking y conexión
  lobbyCountdownMs: 15_000,
  lobbyConnectingTimeoutMs: 15_000,
  lobbyInviteTtlMs: 5 * 60 * 1000,
  gameJoinTimeoutMs: 3_000,

  // Presencia y reconexión
  disconnectGraceMs: 30_000,
  presenceDisconnectGraceMs: 3_000,

  // Chat y feedback de interfaz
  chatCooldownMs: 500,
  lobbyNotificationAutoDismissMs: 5_000,
  chatErrorAutoDismissMs: 5_000,
  feedbackAutoDismissMs: 5_000,
  toastDurationMs: 4_000,
  notificationToastDurationMs: 15_000,

  // Búsqueda y avisos breves
  friendSearchDebounceMs: 300,
  hudFlashMs: 600,
  gameWarningWindowMs: 5_000,
} as const;
