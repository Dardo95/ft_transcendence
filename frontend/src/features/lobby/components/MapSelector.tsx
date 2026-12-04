import { useLanguage } from '@/locales/useLanguage';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';

import map1Url from '@/assets/map1_lobby.png';
import map2Url from '@/assets/map2_lobby.png';
import map3Url from '@/assets/map3_lobby.png';

import type { MapId } from '../types';

interface Props {
  selectedMap: MapId;
  onChange: (map: MapId) => void;
  disabled?: boolean;
}

interface MapOption {
  id: MapId;
  name: string;
  subtitle: string;
  art: string;
}

export function MapSelector({ selectedMap, onChange, disabled }: Props) {
  const { t } = useLanguage();

  // Cada arena muestra su propio arte. El id que se envía al backend
  // sigue siendo map1, map2 o map3 y determina el .txt cargado.
  const maps: MapOption[] = [
    {
      id: 'map1',
      name: t('app.lobby.map1Name') || 'Classic Arena',
      subtitle: t('app.lobby.map1Hint') || '14 × 11 · Small',
      art: map1Url,
    },
    {
      id: 'map2',
      name: t('app.lobby.map2Name') || 'Maze Arena',
      subtitle: t('app.lobby.map2Hint') || '18 × 13 · Medium',
      art: map2Url,
    },
    {
      id: 'map3',
      name: t('app.lobby.map3Name') || 'Four Sections Arena',
      subtitle: t('app.lobby.map3Hint') || '26 × 17 · Large',
      art: map3Url,
    },
  ];

  return (
    <Card className="min-w-0 p-4">
      <div className={UI.row.sectionLabel}>
        <span>02 / {t('app.lobby.mapLabel') || 'MAP'}</span>
        <small className={UI.text.hint}>
          {t('app.lobby.mapHint') || 'Choose a map'}
        </small>
      </div>

      <div className={UI.shell.grid3Tight}>
        {maps.map((map) => {
          const isSelected = selectedMap === map.id;

          return (
            <button
              key={map.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(map.id)}
              className={`${UI.btn.option} p-2.5 ${
                isSelected ? UI.btn.optionActive : UI.card.inner
              }`}
            >
              <span className="bg-secondary relative mb-2 block aspect-[1.5] overflow-hidden rounded-[0.4rem]">
                <img
                  src={map.art}
                  alt={map.name}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="from-background/55 via-background/5 absolute inset-0 bg-gradient-to-t to-transparent" />
                {isSelected && (
                  <span className="bg-primary/90 text-primary-foreground absolute top-1.5 right-1.5 rounded px-1.5 py-0.5 text-[0.52rem] font-black tracking-wider">
                    {t('app.lobby.activeLabel') || 'ACTIVE'}
                  </span>
                )}
              </span>
              <strong className="block text-[0.72rem] font-black tracking-wider">
                {map.name}
              </strong>
              <small className={UI.text.optionHint}>{map.subtitle}</small>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
