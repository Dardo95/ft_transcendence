/** Auto-dismissing error and info notice alerts for lobby and matchmaking events. */
import { TIMING_DEFAULTS } from '@transcendence/shared';

import { Button } from '@/components/ui/button';
import { useLanguage } from '@/locales/useLanguage';
import { UI } from '@/components/layout/layoutStyles';
import { useAutoDismiss } from '@/hooks/useAutoDismiss';
import { resolveLobbyErrorKey } from '@/features/lobby/lobbyErrorMessage';

interface Props {
  error: string | null;
  gameError: string | null;
  notice: string | null;
  noticeData: string | null;
  onDismissError: () => void;
  onDismissGameError: () => void;
  onDismissNotice: () => void;
  onRetryGameError?: () => void;
  embedded?: boolean;
}

function localizeLobbyError(error: string, t: (key: string) => string): string {
  return t(`app.lobby.${error}`) || t(resolveLobbyErrorKey(error)) || error;
}

export function LobbyNotifications({
  error,
  gameError,
  notice,
  noticeData,
  onDismissError,
  onDismissGameError,
  onDismissNotice,
  onRetryGameError,
  embedded = false,
}: Props) {
  const { t } = useLanguage();

  useAutoDismiss(
    error,
    onDismissError,
    TIMING_DEFAULTS.lobbyNotificationAutoDismissMs
  );
  useAutoDismiss(
    gameError,
    onDismissGameError,
    TIMING_DEFAULTS.lobbyNotificationAutoDismissMs
  );
  useAutoDismiss(
    notice,
    onDismissNotice,
    TIMING_DEFAULTS.lobbyNotificationAutoDismissMs
  );

  const dismissLabel = t('app.common.dismissNotification') || 'Dismiss';
  const retryLabel = t('app.common.retry') || 'Retry';

  if (!error && !gameError && !notice) {
    return null;
  }

  const errorClass = embedded
    ? UI.lobbyNotifications.itemError
    : UI.feedback.error;
  const successClass = embedded
    ? UI.lobbyNotifications.itemSuccess
    : UI.feedback.success;

  return (
    <div
      className={embedded ? 'grid gap-2' : 'mb-4 grid gap-2'}
      aria-live={embedded ? undefined : 'polite'}
    >
      {gameError && (
        <div
          role="alert"
          className={`${errorClass} flex flex-wrap items-start justify-between gap-2.5`}
        >
          <span className="min-w-0 flex-1 break-words">{gameError}</span>
          <div className="flex items-center gap-1">
            {onRetryGameError && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                className={UI.btn.chip}
                onClick={onRetryGameError}
              >
                {retryLabel}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className={UI.btn.iconDanger}
              aria-label={dismissLabel}
              onClick={onDismissGameError}
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className={`${errorClass} flex items-start justify-between gap-2.5`}
        >
          <span className="min-w-0 flex-1 break-words">
            {localizeLobbyError(error, t)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className={UI.btn.iconDanger}
            aria-label={dismissLabel}
            onClick={onDismissError}
          >
            ×
          </Button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`${successClass} flex items-center justify-between gap-2`}
        >
          <span className="min-w-0 flex-1 break-words">
            {t(`app.lobby.${notice}`) || notice}
            {notice === 'noticeInvitationSent' && noticeData && (
              <span className="ms-2 font-semibold">{noticeData}</span>
            )}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-success/80 hover:text-success h-6 w-6 shrink-0 cursor-pointer p-0 text-xs"
            aria-label={dismissLabel}
            onClick={onDismissNotice}
          >
            ×
          </Button>
        </div>
      )}
    </div>
  );
}
