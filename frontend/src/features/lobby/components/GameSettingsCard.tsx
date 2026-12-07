import { useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_LIMITS,
  PLAYER_COLORS,
  type PlayerColor,
} from '@transcendence/shared';

import { useLanguage } from '@/locales/useLanguage';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLobbyStore } from '@/features/chat/store/useLobbyStore';
import {
  getSavedCharacterColor,
  PLAYER_COLOR_SWATCH_CLASSES,
} from '@/features/game/hud/rosterColors';

import { formatDurationSeconds, type GameSettings } from '../types';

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
  step?: number;
  current: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

interface SettingsPreset {
  id: string;
  labelKey: string;
  fallback: string;
  values: GameSettings;
}

const SETTINGS_PRESETS: readonly SettingsPreset[] = [
  {
    id: 'classic',
    labelKey: 'app.lobby.presetClassic',
    fallback: 'Classic',
    values: DEFAULT_GAME_SETTINGS,
  },
  {
    id: 'chaos',
    labelKey: 'app.lobby.presetChaos',
    fallback: 'Chaos',
    values: {
      initialBombs: GAME_SETTINGS_LIMITS.initialBombs.max,
      initialSpeed: 6,
      initialBlastRadius: 6,
      fuseTime: 2,
      powerUpDropRate: 100,
      matchDurationSeconds: 90,
    },
  },
  {
    id: 'pure',
    labelKey: 'app.lobby.presetPure',
    fallback: 'Pure',
    values: {
      initialBombs: 1,
      initialSpeed: 1,
      initialBlastRadius: 1,
      fuseTime: 3,
      powerUpDropRate: 0,
      matchDurationSeconds: DEFAULT_GAME_SETTINGS.matchDurationSeconds,
    },
  },
  {
    id: 'quick',
    labelKey: 'app.lobby.presetQuick',
    fallback: 'Quick',
    values: {
      initialBombs: 2,
      initialSpeed: 4,
      initialBlastRadius: 3,
      fuseTime: 2,
      powerUpDropRate: 80,
      matchDurationSeconds: 60,
    },
  },
];

function settingsEqual(a: GameSettings, b: GameSettings): boolean {
  return (
    a.initialBombs === b.initialBombs &&
    a.initialSpeed === b.initialSpeed &&
    a.initialBlastRadius === b.initialBlastRadius &&
    a.fuseTime === b.fuseTime &&
    a.powerUpDropRate === b.powerUpDropRate &&
    a.matchDurationSeconds === b.matchDurationSeconds
  );
}

function SettingRow({
  label,
  value,
  min,
  max,
  step = 1,
  current,
  disabled,
  onChange,
}: SettingRowProps) {
  return (
    <label className={UI.lobbySettings.sliderCard}>
      <span className="text-secondary-foreground flex items-center justify-between gap-2 text-[0.68rem] font-bold tracking-wider">
        <span className="truncate">{label}</span>
        <b className="text-primary shrink-0">{value}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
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
  const isModified = !settingsEqual(settings, DEFAULT_GAME_SETTINGS);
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
        <span className={UI.row.sectionTitleGroup}>
          <SlidersHorizontal className={UI.icon.sm} aria-hidden="true" />
          <span>{t('app.lobby.settingsLabel') || 'Settings'}</span>
        </span>
        <small className={UI.text.hint}>
          {isPublicMode
            ? t('app.lobby.fixedPublicLabel') || 'Fixed values in public'
            : !isHost
              ? t('app.lobby.hostOnlyLabel') || 'Host only'
              : t('app.lobby.settingsHint') || 'Customize the match'}
        </small>
      </div>

      <div
        className={`transition-opacity ${
          isSlidersDisabled ? 'opacity-60 select-none' : 'opacity-100'
        }`}
      >
        <div className={UI.lobbySettings.presetsRow}>
          <div className={UI.lobbySettings.presetsGroup}>
            {SETTINGS_PRESETS.map((preset) => {
              const isActive = settingsEqual(settings, preset.values);

              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isSlidersDisabled}
                  aria-pressed={isActive}
                  onClick={() => onChange({ ...preset.values })}
                  className={`${UI.lobbySettings.presetButton} ${
                    isActive ? UI.lobbySettings.presetButtonActive : ''
                  }`}
                >
                  {t(preset.labelKey) || preset.fallback}
                </button>
              );
            })}
          </div>

          {isModified && !isSlidersDisabled && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-muted-foreground hover:text-foreground h-6 gap-1 px-2 text-[0.68rem]"
              onClick={() => onChange({ ...DEFAULT_GAME_SETTINGS })}
            >
              <RotateCcw className={UI.icon.xs} aria-hidden="true" />
              {t('app.lobby.resetSettings') || 'Reset'}
            </Button>
          )}
        </div>

        <div className={UI.lobbySettings.slidersGrid}>
          <SettingRow
            label={t('app.lobby.initialBombsLabel') || 'Initial bombs'}
            value={String(settings.initialBombs)}
            min={GAME_SETTINGS_LIMITS.initialBombs.min}
            max={GAME_SETTINGS_LIMITS.initialBombs.max}
            step={GAME_SETTINGS_LIMITS.initialBombs.step}
            current={settings.initialBombs}
            disabled={isSlidersDisabled}
            onChange={(initialBombs) => onChange({ ...settings, initialBombs })}
          />

          <SettingRow
            label={t('app.lobby.initialBlastRadiusLabel') || 'Initial blast'}
            value={String(settings.initialBlastRadius)}
            min={GAME_SETTINGS_LIMITS.initialBlastRadius.min}
            max={GAME_SETTINGS_LIMITS.initialBlastRadius.max}
            step={GAME_SETTINGS_LIMITS.initialBlastRadius.step}
            current={settings.initialBlastRadius}
            disabled={isSlidersDisabled}
            onChange={(initialBlastRadius) =>
              onChange({ ...settings, initialBlastRadius })
            }
          />

          <SettingRow
            label={t('app.lobby.initialSpeedLabel') || 'Base speed'}
            value={String(settings.initialSpeed)}
            min={GAME_SETTINGS_LIMITS.initialSpeed.min}
            max={GAME_SETTINGS_LIMITS.initialSpeed.max}
            step={GAME_SETTINGS_LIMITS.initialSpeed.step}
            current={settings.initialSpeed}
            disabled={isSlidersDisabled}
            onChange={(initialSpeed) => onChange({ ...settings, initialSpeed })}
          />

          <SettingRow
            label={t('app.lobby.fuseTimeLabel') || 'Fuse'}
            value={`${settings.fuseTime}s`}
            min={GAME_SETTINGS_LIMITS.fuseTime.min}
            max={GAME_SETTINGS_LIMITS.fuseTime.max}
            step={GAME_SETTINGS_LIMITS.fuseTime.step}
            current={settings.fuseTime}
            disabled={isSlidersDisabled}
            onChange={(fuseTime) => onChange({ ...settings, fuseTime })}
          />

          <SettingRow
            label={t('app.lobby.powerUpDropRateLabel') || 'Power-up rate'}
            value={`${settings.powerUpDropRate}%`}
            min={GAME_SETTINGS_LIMITS.powerUpDropRate.min}
            max={GAME_SETTINGS_LIMITS.powerUpDropRate.max}
            step={GAME_SETTINGS_LIMITS.powerUpDropRate.step}
            current={settings.powerUpDropRate}
            disabled={isSlidersDisabled}
            onChange={(powerUpDropRate) =>
              onChange({ ...settings, powerUpDropRate })
            }
          />

          <SettingRow
            label={t('app.lobby.matchDurationLabel') || 'Match time'}
            value={formatDurationSeconds(settings.matchDurationSeconds)}
            min={GAME_SETTINGS_LIMITS.matchDurationSeconds.min}
            max={GAME_SETTINGS_LIMITS.matchDurationSeconds.max}
            step={GAME_SETTINGS_LIMITS.matchDurationSeconds.step}
            current={settings.matchDurationSeconds}
            disabled={isSlidersDisabled}
            onChange={(matchDurationSeconds) =>
              onChange({ ...settings, matchDurationSeconds })
            }
          />
        </div>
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
