import { useState } from 'react';
import { X } from 'lucide-react';
import { PLAYER_COLORS, type PlayerColor } from '@transcendence/shared';

import { useLanguage } from '@/locales/useLanguage';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLobbyStore } from '@/features/chat/store/useLobbyStore';
import {
  getSavedCharacterColor,
  PLAYER_COLOR_SWATCH_CLASSES,
} from '@/features/game/hud/rosterColors';

import { type GameSettings } from '../types';

interface Props {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  isHost: boolean;
  isPublicMode: boolean;
  disabled?: boolean;
}

interface SettingRowProps {
  label: string;
  value: string;
  min: number;
  max: number;
  current: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

function SettingRow({
  label,
  value,
  min,
  max,
  current,
  disabled,
  onChange,
}: SettingRowProps) {
  return (
    <label className={`block px-3 py-3 ${UI.card.inner}`}>
      <span className="text-secondary-foreground flex items-center justify-between gap-3 text-[0.68rem] font-bold tracking-wider">
        {label}
        <b className="text-primary">{value}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        disabled={disabled}
        value={current}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-primary mt-2 w-full disabled:cursor-not-allowed"
      />
    </label>
  );
}

export function GameSettingsCard({
  settings,
  onChange,
  isHost,
  isPublicMode,
  disabled = false,
}: Props) {
  const { t } = useLanguage();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const lobby = useLobbyStore((state) => state.lobby);
  const setMemberColor = useLobbyStore((state) => state.setMemberColor);
  const [savedColor, setSavedColor] = useState<PlayerColor>(
    getSavedCharacterColor
  );

  const isSlidersDisabled = disabled || isPublicMode || !isHost;
  const activeColor =
    lobby?.members.find((m) => m.userId === userId)?.color ?? savedColor;

  const handleSelectColor = (color: PlayerColor) => {
    localStorage.setItem('character_color', color);
    setSavedColor(color);
    if (lobby) setMemberColor(color);
  };

  return (
    <Card className="min-w-0 p-4">
      <div className={UI.row.sectionLabel}>
        <span>03 / {t('app.lobby.settingsLabel') || 'SETTINGS'}</span>
        <small className={UI.text.hint}>
          {isPublicMode
            ? t('app.lobby.fixedPublicLabel') || 'Fixed values in public'
            : !isHost
              ? t('app.lobby.hostOnlyLabel') || 'Host only'
              : t('app.lobby.settingsHint') || 'Customize the match'}
        </small>
      </div>

      <div
        className={`${UI.shell.grid3Tight} transition-opacity ${
          isSlidersDisabled ? 'opacity-60 select-none' : 'opacity-100'
        }`}
      >
        <SettingRow
          label={t('app.lobby.initialBombsLabel') || 'Initial bombs'}
          value={String(settings.initialBombs)}
          min={1}
          max={3}
          current={settings.initialBombs}
          disabled={isSlidersDisabled}
          onChange={(initialBombs) => onChange({ ...settings, initialBombs })}
        />

        <SettingRow
          label={t('app.lobby.initialSpeedLabel') || 'Base speed'}
          value={String(settings.initialSpeed)}
          min={1}
          max={3}
          current={settings.initialSpeed}
          disabled={isSlidersDisabled}
          onChange={(initialSpeed) => onChange({ ...settings, initialSpeed })}
        />

        <SettingRow
          label={t('app.lobby.fuseTimeLabel') || 'Fuse'}
          value={`${settings.fuseTime}s`}
          min={2}
          max={5}
          current={settings.fuseTime}
          disabled={isSlidersDisabled}
          onChange={(fuseTime) => onChange({ ...settings, fuseTime })}
        />
      </div>

      <div
        className={`mt-2.5 flex items-center justify-between gap-3 px-3 py-2.5 ${UI.card.inner} ${
          disabled ? 'opacity-60 select-none' : ''
        }`}
      >
        <span className="text-secondary-foreground text-[0.68rem] font-bold tracking-wider">
          {t('app.lobby.characterColorLabel') || 'Character color'}
        </span>

        <div
          role="radiogroup"
          aria-label={t('app.lobby.characterColorLabel') || 'Character color'}
          className="flex items-center gap-2.5"
        >
          {PLAYER_COLORS.map((color) => {
            const takenBy = lobby?.members.find(
              (m) => m.userId !== userId && m.color === color
            );
            const isSelected = activeColor === color;
            const isOptionDisabled = disabled || Boolean(takenBy);

            return (
              <button
                key={color}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={takenBy ? `${color} (${takenBy.username})` : color}
                title={takenBy ? `${color} (${takenBy.username})` : color}
                disabled={isOptionDisabled}
                onClick={() => handleSelectColor(color)}
                className={`focus-visible:ring-primary flex size-6 items-center justify-center rounded-full border-2 transition-transform focus-visible:ring-2 focus-visible:outline-none ${
                  PLAYER_COLOR_SWATCH_CLASSES[color]
                } ${
                  isSelected
                    ? 'ring-foreground ring-offset-background scale-110 ring-2 ring-offset-2'
                    : isOptionDisabled
                      ? 'cursor-not-allowed opacity-25'
                      : 'cursor-pointer opacity-85 hover:scale-110 hover:opacity-100'
                }`}
              >
                {takenBy && (
                  <X
                    className="text-background size-3.5 stroke-[3]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
