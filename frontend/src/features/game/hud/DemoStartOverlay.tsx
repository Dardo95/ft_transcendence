import { PlayIcon } from 'lucide-react';

import { Button } from '../../../components/ui/button';
import { useLanguage } from '../../../locales/useLanguage';
import { HUD } from './hudStyles';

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
    <div className="bg-overlay/75 absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 backdrop-blur-[2px]">
      <Button type="button" size="lg" onClick={onStart} className="font-black">
        <PlayIcon className="size-4" aria-hidden="true" />
        <span>{t('app.aboutGame.startDemo') || 'Start demo'}</span>
      </Button>
    </div>
  );
}
