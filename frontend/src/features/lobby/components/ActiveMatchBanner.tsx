/** Call-to-action banner allowing the user to rejoin an already active match. */
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';
import { useNavigate } from 'react-router-dom';

interface Props {
  gameId: string;
  embedded?: boolean;
}

/**
 * Prominent call-to-action shown while the user already has a match running.
 * Navigation lives here so the banner stays self-contained.
 */
export function ActiveMatchBanner({ gameId, embedded = false }: Props) {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const body = (
    <>
      <p
        className={`text-tertiary-foreground font-semibold ${
          embedded ? 'text-xs' : 'text-sm'
        }`}
      >
        {t('app.lobby.activeMatchNotice') ||
          'You already have a match in progress. Return to it to keep playing.'}
      </p>

      <Button
        type="button"
        size={embedded ? 'xs' : 'default'}
        className={
          embedded ? `${UI.btn.chip} w-full` : `${UI.btn.action} shrink-0`
        }
        onClick={() => navigate(`/game/${encodeURIComponent(gameId)}`)}
      >
        {t('app.lobby.returnToActiveMatch') || 'Return to active match'} →
      </Button>
    </>
  );

  if (embedded) {
    return (
      <div
        className={`${UI.lobbyNotifications.itemPrimary} flex flex-col gap-2`}
      >
        {body}
      </div>
    );
  }

  return (
    <Card className="border-primary/40 bg-primary/10 mb-4 flex flex-col items-center justify-between gap-3 p-4 text-center sm:flex-row sm:text-left">
      {body}
    </Card>
  );
}
