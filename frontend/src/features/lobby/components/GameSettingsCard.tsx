import { useState } from 'react';
import { X } from 'lucide-react';
import {
  GAME_SETTINGS_LIMITS,
  PLAYER_COLORS,
  type PlayerColor,
} from '@transcendence/shared';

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
          min={GAME_SETTINGS_LIMITS.initialBombs.min}
          max={GAME_SETTINGS_LIMITS.initialBombs.max}
          current={settings.initialBombs}
          disabled={isSlidersDisabled}
          onChange={(initialBombs) => onChange({ ...settings, initialBombs })}
        />

        <SettingRow
          label={t('app.lobby.initialSpeedLabel') || 'Base speed'}
          value={String(settings.initialSpeed)}
          min={GAME_SETTINGS_LIMITS.initialSpeed.min}
          max={GAME_SETTINGS_LIMITS.initialSpeed.max}
          current={settings.initialSpeed}
          disabled={isSlidersDisabled}
          onChange={(initialSpeed) => onChange({ ...settings, initialSpeed })}
        />

        <SettingRow
          label={t('app.lobby.fuseTimeLabel') || 'Fuse'}
          value={`${settings.fuseTime}s`}
          min={GAME_SETTINGS_LIMITS.fuseTime.min}
          max={GAME_SETTINGS_LIMITS.fuseTime.max}
          current={settings.fuseTime}
          disabled={isSlidersDisabled}
          onChange={(fuseTime) => onChange({ ...settings, fuseTime })}
        />
      </div>

      <div
        className={`${UI.lobbySettings.colorRow} ${
          disabled ? 'opacity-60 select-none' : ''
        }`}
      >
        <span className={UI.lobbySettings.colorLabel}>
          {t('app.lobby.characterColorLabel') || 'Character color'}
        </span>

        <div
          role="radiogroup"
          aria-label={t('app.lobby.characterColorLabel') || 'Character color'}
          className={UI.lobbySettings.colorGroup}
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
                className={`${UI.lobbySettings.swatch} ${
                  PLAYER_COLOR_SWATCH_CLASSES[color]
                } ${
                  isSelected
                    ? UI.lobbySettings.swatchSelected
                    : isOptionDisabled
                      ? UI.lobbySettings.swatchDisabled
                      : UI.lobbySettings.swatchIdle
                }`}
              >
                {takenBy && (
                  <X
                    className={UI.lobbySettings.swatchTakenIcon}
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
