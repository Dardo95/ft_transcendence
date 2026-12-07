import { Check, Map as MapIcon } from 'lucide-react';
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
      name: 'Classic Arena',
      subtitle: `13 × 11 · ${t('app.lobby.mapSizeSmall') || 'Small'}`,
      art: map1Url,
    },
    {
      id: 'map2',
      name: 'Maze Arena',
      subtitle: `17 × 13 · ${t('app.lobby.mapSizeMedium') || 'Medium'}`,
      art: map2Url,
    },
    {
      id: 'map3',
      name: 'Four Sections Arena',
      subtitle: `25 × 17 · ${t('app.lobby.mapSizeLarge') || 'Large'}`,
      art: map3Url,
    },
  ];

  return (
    <Card className="min-w-0 p-4">
      <div className={UI.row.sectionLabel}>
        <span className={UI.row.sectionTitleGroup}>
          <MapIcon
            className={`${UI.icon.sm} text-primary`}
            aria-hidden="true"
          />
          <span>{t('app.lobby.mapLabel') || 'Selected Map'}</span>
        </span>
        <small className={UI.text.hint}>
          {t('app.lobby.mapHint') || 'Choose a map'}
        </small>
      </div>

      <div
        role="radiogroup"
        aria-label={t('app.lobby.mapLabel') || 'Selected Map'}
        className={UI.shell.grid3Tight}
      >
        {maps.map((map) => {
          const isSelected = selectedMap === map.id;

          return (
            <button
              key={map.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(map.id)}
              className={`${UI.lobbyMap.option} ${
                isSelected
                  ? UI.btn.optionActive
                  : `${UI.card.inner} opacity-65 hover:opacity-100`
              }`}
            >
              {isSelected && (
                <span
                  className={`${UI.lobbyMode.activeBadge} z-10`}
                  aria-hidden="true"
                >
                  <Check className="size-2.5 stroke-[3]" />
                </span>
              )}
              <span className={UI.lobbyMap.artFrame}>
                <img
                  src={map.art}
                  alt={map.name}
                  className={UI.lobbyMap.artImage}
                />
                <span className={UI.lobbyMap.artScrim} aria-hidden="true" />
              </span>
              <span className={UI.lobbyMap.info}>
                <strong className={UI.lobbyMap.title}>{map.name}</strong>
                <small className={UI.lobbyMap.subtitle}>{map.subtitle}</small>
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
