import { PlayIcon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { Button } from '../../../components/ui/button';
import { useLanguage } from '../../../locales/useLanguage';

interface DemoStartOverlayProps {
  onStart: () => void;
}

/**
 * Overlay inicial sobre la demo de RulesPage (GAME-F-29):
 * mantiene el tablero visible en pausa sin arrancar bots ni
 * capturar teclado hasta que el usuario pulsa "Empezar demo".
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
