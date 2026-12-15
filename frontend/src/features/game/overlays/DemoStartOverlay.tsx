/**
 * Initial start overlay shown over the paused RulesPage demo board (GAME-F-29).
 */
import { PlayIcon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { Button } from '../../../components/ui/button';
import { useLanguage } from '../../../locales/useLanguage';

interface DemoStartOverlayProps {
  onStart: () => void;
}

/**
 * Keeps the RulesPage demo visible and paused until the user clicks "Start demo" (GAME-F-29).
 */
export function DemoStartOverlay({ onStart }: DemoStartOverlayProps) {
  const { t } = useLanguage();

  return (
    <div className={UI.game.overlayBackdrop}>
      <Button type="button" size="lg" onClick={onStart} className="font-black">
        <PlayIcon className={UI.icon.sm} aria-hidden="true" />
        <span>{t('app.aboutGame.startDemo') || 'Start demo'}</span>
      </Button>
    </div>
  );
}
