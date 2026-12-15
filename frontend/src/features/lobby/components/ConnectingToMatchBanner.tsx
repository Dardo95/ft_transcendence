/** Transition status banner displayed while a launched match is opening. */
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

interface Props {
  embedded?: boolean;
}

/**
 * Transition state shown after the player launches a match and before the
 * game route finishes loading. The parent clears it on socket errors,
 * disconnects or a timeout so the lobby never stays frozen here.
 */
export function ConnectingToMatchBanner({ embedded = false }: Props) {
  const { t } = useLanguage();

  const body = (
    <>
      <span
        className={`${UI.icon.spinner} border-secondary/25 border-t-secondary shrink-0 rounded-full border-[3px] ${
          embedded ? 'h-6 w-6' : 'h-8 w-8'
        }`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <span className={UI.text.eyebrow}>
          {t('app.lobby.connectingMatchEyebrow') || 'MATCH READY'}
        </span>
        <strong className="text-foreground mt-0.5 block text-sm">
          {t('app.common.connectingToMatch') || 'Connecting to match...'}
        </strong>
        <span className="text-muted-foreground mt-0.5 block text-[0.7rem]">
          {t('app.lobby.connectingToMatchHint') ||
            'Hold on while the arena opens.'}
        </span>
      </div>
    </>
  );

  if (embedded) {
    return (
      <div
        role="status"
        aria-busy="true"
        className={`${UI.lobbyNotifications.itemSecondary} flex items-center gap-2.5`}
      >
        <span
          className={`${UI.icon.spinner} border-secondary/25 border-t-secondary size-4 shrink-0 rounded-full border-2`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <span className="text-secondary text-[0.62rem] font-extrabold tracking-wider uppercase">
            {t('app.lobby.connectingMatchEyebrow') || 'MATCH READY'}
          </span>
          <strong className="text-foreground mt-0.5 block text-xs font-bold">
            {t('app.common.connectingToMatch') || 'Connecting to match...'}
          </strong>
          <span className="text-muted-foreground block text-[11px]">
            {t('app.lobby.connectingToMatchHint') ||
              'Hold on while the arena opens.'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <Card
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="border-secondary/30 bg-secondary/10 my-4 flex items-center gap-4 p-4"
    >
      {body}
    </Card>
  );
}
