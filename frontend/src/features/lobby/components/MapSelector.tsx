/** Collapsible arena map selector card with artwork previews and size labels. */
import { useId } from 'react';
import { Check, ChevronDown, Map as MapIcon } from 'lucide-react';
import { useLanguage } from '@/locales/useLanguage';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useCollapsibleState } from '@/hooks/useCollapsibleState';

import map1Url from '@/assets/map1_lobby.png';
import map2Url from '@/assets/map2_lobby.png';
import map3Url from '@/assets/map3_lobby.png';

import type { MapId } from '../types';
import { MAP_NAMES } from '@/features/game/map/mapNames';

interface Props {
  selectedMap: MapId;
  onChange: (map: MapId) => void;
  isHost?: boolean;
  disabled?: boolean;
}

interface MapOption {
  id: MapId;
  name: string;
  dimensions: string;
  sizeCode: 'S' | 'M' | 'L';
  sizeLabel: string;
  art: string;
}

export function MapSelector({
  selectedMap,
  onChange,
  isHost = true,
  disabled,
}: Props) {
  const { t } = useLanguage();
  const panelId = useId();
  const [isOpen, setIsOpen] = useCollapsibleState('lobby_panel_map', true);

  // Each arena shows its own artwork; the ID sent to the backend remains map1/map2/map3 to load its .txt layout.
  const maps: MapOption[] = [
    {
      id: 'map1',
      name: MAP_NAMES.map1,
      dimensions: '13 × 11',
      sizeCode: 'S',
      sizeLabel: t('app.lobby.mapSizeSmall') || 'Small',
      art: map1Url,
    },
    {
      id: 'map2',
      name: MAP_NAMES.map2,
      dimensions: '17 × 13',
      sizeCode: 'M',
      sizeLabel: t('app.lobby.mapSizeMedium') || 'Medium',
      art: map2Url,
    },
    {
      id: 'map3',
      name: MAP_NAMES.map3,
      dimensions: '25 × 17',
      sizeCode: 'L',
      sizeLabel: t('app.lobby.mapSizeLarge') || 'Large',
      art: map3Url,
    },
  ];

  const activeMap = maps.find((map) => map.id === selectedMap) ?? maps[2];
  const toggleLabel = isOpen
    ? t('app.lobby.collapseSection') || 'Collapse section'
    : t('app.lobby.expandSection') || 'Expand section';

  return (
    <Card className="min-w-0 p-3">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        title={toggleLabel}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`group focus-visible:ring-foreground/50 flex w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-md text-left focus-visible:ring-2 focus-visible:outline-none ${
          isOpen ? 'mb-2.5' : ''
        }`}
      >
        <span className={UI.row.sectionTitleGroup}>
          <MapIcon
            className={`${UI.icon.sm} text-primary`}
            aria-hidden="true"
          />
          <span>{t('app.lobby.mapLabel') || 'Selected Map'}</span>
        </span>

        <span className="flex min-w-0 items-center gap-2">
          {isOpen ? (
            <small className={UI.text.hint}>
              {!isHost
                ? t('app.lobby.hostOnlyLabel') || 'Host only'
                : t('app.lobby.mapHint') || 'Choose a map'}
            </small>
          ) : (
            <span className={`${UI.lobbySettings.summaryChip} font-sans`}>
              <span
                className="bg-primary/15 text-primary border-primary/40 inline-flex size-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none font-black"
                title={activeMap.sizeLabel}
                aria-label={activeMap.sizeLabel}
              >
                {activeMap.sizeCode}
              </span>
              <span className="text-foreground truncate text-xs font-bold">
                {activeMap.name}
              </span>
              <span
                className="text-muted-foreground hidden sm:inline"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="text-muted-foreground hidden font-mono text-[11px] font-medium sm:inline">
                {activeMap.dimensions}
              </span>
            </span>
          )}

          <span
            className="text-muted-foreground group-hover:bg-muted group-hover:text-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md transition-colors"
            aria-hidden="true"
          >
            <ChevronDown
              className={`${UI.icon.sm} transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </span>
      </button>

      {isOpen && (
        <div
          id={panelId}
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
                disabled={disabled || !isHost}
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
                    decoding="async"
                    draggable={false}
                    className={UI.lobbyMap.artImage}
                  />
                  <span className={UI.lobbyMap.artScrim} aria-hidden="true" />
                </span>
                <span className={UI.lobbyMap.info}>
                  <strong className={UI.lobbyMap.title}>{map.name}</strong>
                  <small className={UI.lobbyMap.subtitle}>
                    {`${map.dimensions} · ${map.sizeLabel}`}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
