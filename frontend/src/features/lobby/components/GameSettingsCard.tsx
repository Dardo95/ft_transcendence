/** Collapsible match settings card with presets, sliders, and practice bot controls. */
import { useId } from 'react';
import {
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_LIMITS,
  PRACTICE_BOT_BEHAVIORS,
  PRACTICE_BOT_COUNTS,
} from '@transcendence/shared';

import { useLanguage } from '@/locales/useLanguage';
import { useCollapsibleState } from '@/hooks/useCollapsibleState';

import {
  Bomb,
  Bot,
  ChevronDown,
  Clock,
  Flame,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';

import {
  SETTINGS_PRESETS,
  formatDurationSeconds,
  settingsEqual,
  type GameSettings,
} from '../types';

interface Props {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  isHost: boolean;
  isPublicMode: boolean;
  isPracticeMode?: boolean;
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
      <span className="text-tertiary-foreground flex items-center justify-between gap-2 text-[0.68rem] font-bold tracking-wider">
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
        className={UI.lobbySettings.sliderInput}
      />
    </label>
  );
}

export function GameSettingsCard({
  settings,
  onChange,
  isHost,
  isPublicMode,
  isPracticeMode = false,
  disabled = false,
}: Props) {
  const { t } = useLanguage();
  const panelId = useId();
  const [userOpen, setUserOpen] = useCollapsibleState(
    'lobby_panel_settings',
    true
  );

  // Public matches always enforce fixed server rules, so auto-collapse to the summary pill.
  const isExpanded = !isPublicMode && userOpen;
  const isSlidersDisabled = disabled || isPublicMode || !isHost;
  const botBehavior = settings.botBehavior ?? 'static';
  const botCount = settings.botCount ?? 1;
  const isModified =
    !settingsEqual(settings, DEFAULT_GAME_SETTINGS) ||
    (isPracticeMode && (botBehavior !== 'static' || botCount !== 1));

  const bombsLabel = t('app.lobby.initialBombsLabel') || 'Initial bombs';
  const blastLabel = t('app.lobby.initialBlastRadiusLabel') || 'Initial blast';
  const speedLabel = t('app.lobby.initialSpeedLabel') || 'Base speed';
  const fuseLabel = t('app.lobby.fuseTimeLabel') || 'Fuse';
  const dropRateLabel = t('app.lobby.powerUpDropRateLabel') || 'Power-up rate';
  const durationLabel = t('app.lobby.matchDurationLabel') || 'Match time';
  const botBehaviorLabel =
    t('app.lobby.practiceBotBehaviorLabel') || 'Practice bots';
  const botCountLabel = t('app.lobby.practiceBotCountLabel') || 'Bot count';
  const botStaticLabel = t('app.lobby.botStatic') || 'Static';
  const botActiveLabel = t('app.lobby.botActive') || 'Active';
  const fixedPublicLabel =
    t('app.lobby.fixedPublicLabel') || 'Fixed values in public';
  const expandedHint = !isHost
    ? t('app.lobby.hostOnlyLabel') || 'Host only'
    : t('app.lobby.settingsHint') || 'Customize the match';
  const toggleLabel = isExpanded
    ? t('app.lobby.collapseSection') || 'Collapse section'
    : t('app.lobby.expandSection') || 'Expand section';

  const summaryPill = (
    <span
      className={`${UI.lobbySettings.summaryChip} ${
        isPublicMode ? 'opacity-80' : ''
      }`}
    >
      <span className="inline-flex items-center gap-1" title={bombsLabel}>
        <Bomb className="text-primary size-3.5 shrink-0" aria-hidden="true" />
        {settings.initialBombs}
      </span>
      <span className="text-muted-foreground/50" aria-hidden="true">
        ·
      </span>
      <span className="inline-flex items-center gap-1" title={blastLabel}>
        <Flame className="text-primary size-3.5 shrink-0" aria-hidden="true" />
        {settings.initialBlastRadius}
      </span>
      <span className="text-muted-foreground/50" aria-hidden="true">
        ·
      </span>
      <span className="inline-flex items-center gap-1" title={speedLabel}>
        <Zap className="text-primary size-3.5 shrink-0" aria-hidden="true" />
        {settings.initialSpeed}
      </span>
      <span className="text-muted-foreground/50" aria-hidden="true">
        ·
      </span>
      <span className="inline-flex items-center gap-1" title={fuseLabel}>
        <Timer className="text-primary size-3.5 shrink-0" aria-hidden="true" />
        {settings.fuseTime}s
      </span>
      <span className="text-muted-foreground/50" aria-hidden="true">
        ·
      </span>
      <span className="inline-flex items-center gap-1" title={dropRateLabel}>
        <Sparkles
          className="text-primary size-3.5 shrink-0"
          aria-hidden="true"
        />
        {settings.powerUpDropRate}%
      </span>
      <span className="text-muted-foreground/50" aria-hidden="true">
        ·
      </span>
      <span className="inline-flex items-center gap-1" title={durationLabel}>
        <Clock className="text-primary size-3.5 shrink-0" aria-hidden="true" />
        {formatDurationSeconds(settings.matchDurationSeconds)}
      </span>
      {isPracticeMode && (
        <>
          <span className="text-muted-foreground/50" aria-hidden="true">
            ·
          </span>
          <span
            className="inline-flex items-center gap-1 font-sans"
            title={botBehaviorLabel}
          >
            <Bot
              className="text-primary size-3.5 shrink-0"
              aria-hidden="true"
            />
            {botCount} ·{' '}
            {botBehavior === 'active' ? botActiveLabel : botStaticLabel}
          </span>
        </>
      )}
    </span>
  );

  return (
    <Card className="min-w-0 p-3">
      {/* Header & collapsed summary */}
      {isPublicMode ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <span className={UI.row.sectionTitleGroup}>
            <SlidersHorizontal
              className={`${UI.icon.sm} text-primary`}
              aria-hidden="true"
            />
            <span>{t('app.lobby.settingsLabel') || 'Settings'}</span>
          </span>

          <span className="flex min-w-0 items-center gap-2">
            {summaryPill}
            <span
              className="text-muted-foreground/75 inline-flex size-6 shrink-0 items-center justify-center rounded-md"
              title={fixedPublicLabel}
              aria-label={fixedPublicLabel}
            >
              <Lock className={UI.icon.xs} aria-hidden="true" />
            </span>
          </span>
        </div>
      ) : (
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          title={toggleLabel}
          onClick={() => setUserOpen((prev) => !prev)}
          className={`group focus-visible:ring-foreground/50 flex w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-md text-left focus-visible:ring-2 focus-visible:outline-none ${
            isExpanded ? 'mb-3' : ''
          }`}
        >
          <span className={UI.row.sectionTitleGroup}>
            <SlidersHorizontal
              className={`${UI.icon.sm} text-primary`}
              aria-hidden="true"
            />
            <span>{t('app.lobby.settingsLabel') || 'Settings'}</span>
          </span>

          <span className="flex min-w-0 items-center gap-2">
            {isExpanded ? (
              <small className={UI.text.hint}>{expandedHint}</small>
            ) : (
              summaryPill
            )}

            <span
              className="text-muted-foreground group-hover:bg-muted group-hover:text-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md transition-colors"
              aria-hidden="true"
            >
              <ChevronDown
                className={`${UI.icon.sm} transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </span>
          </span>
        </button>
      )}

      {isExpanded && (
        <div
          id={panelId}
          className={`transition-opacity ${
            isSlidersDisabled ? 'opacity-60 select-none' : 'opacity-100'
          }`}
        >
          {/* Presets & reset */}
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
                    onClick={() =>
                      onChange({
                        ...preset.values,
                        ...(settings.botBehavior
                          ? { botBehavior: settings.botBehavior }
                          : {}),
                        ...(settings.botCount
                          ? { botCount: settings.botCount }
                          : {}),
                      })
                    }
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

          {/* Match rule sliders */}
          <div className={UI.lobbySettings.slidersGrid}>
            <SettingRow
              label={bombsLabel}
              value={String(settings.initialBombs)}
              min={GAME_SETTINGS_LIMITS.initialBombs.min}
              max={GAME_SETTINGS_LIMITS.initialBombs.max}
              step={GAME_SETTINGS_LIMITS.initialBombs.step}
              current={settings.initialBombs}
              disabled={isSlidersDisabled}
              onChange={(initialBombs) =>
                onChange({ ...settings, initialBombs })
              }
            />

            <SettingRow
              label={blastLabel}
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
              label={speedLabel}
              value={String(settings.initialSpeed)}
              min={GAME_SETTINGS_LIMITS.initialSpeed.min}
              max={GAME_SETTINGS_LIMITS.initialSpeed.max}
              step={GAME_SETTINGS_LIMITS.initialSpeed.step}
              current={settings.initialSpeed}
              disabled={isSlidersDisabled}
              onChange={(initialSpeed) =>
                onChange({ ...settings, initialSpeed })
              }
            />

            <SettingRow
              label={fuseLabel}
              value={`${settings.fuseTime}s`}
              min={GAME_SETTINGS_LIMITS.fuseTime.min}
              max={GAME_SETTINGS_LIMITS.fuseTime.max}
              step={GAME_SETTINGS_LIMITS.fuseTime.step}
              current={settings.fuseTime}
              disabled={isSlidersDisabled}
              onChange={(fuseTime) => onChange({ ...settings, fuseTime })}
            />

            <SettingRow
              label={dropRateLabel}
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
              label={durationLabel}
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

          {/* Practice bot options */}
          {isPracticeMode && (
            <div className={`mt-2.5 ${UI.shell.grid2Tight}`}>
              <div className={UI.lobbySettings.sliderCard}>
                <span className="text-tertiary-foreground flex items-center justify-between gap-2 text-[0.68rem] font-bold tracking-wider">
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                    <Bot
                      className={`${UI.icon.xs} text-primary shrink-0`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{botCountLabel}</span>
                  </span>
                  <b className="text-primary shrink-0">{botCount}</b>
                </span>

                <div
                  role="radiogroup"
                  aria-label={botCountLabel}
                  className={UI.lobbySettings.segmentedGroup}
                >
                  {PRACTICE_BOT_COUNTS.map((count) => {
                    const isSelected = botCount === count;

                    return (
                      <button
                        key={count}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isSlidersDisabled}
                        onClick={() =>
                          onChange({ ...settings, botCount: count })
                        }
                        className={`${UI.lobbySettings.segmentedOption} ${
                          isSelected
                            ? UI.lobbySettings.segmentedOptionActive
                            : ''
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={UI.lobbySettings.sliderCard}>
                <span className="text-tertiary-foreground flex items-center justify-between gap-2 text-[0.68rem] font-bold tracking-wider">
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                    <Bot
                      className={`${UI.icon.xs} text-primary shrink-0`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{botBehaviorLabel}</span>
                  </span>
                  <b className="text-primary shrink-0">
                    {botBehavior === 'active' ? botActiveLabel : botStaticLabel}
                  </b>
                </span>

                <div
                  role="radiogroup"
                  aria-label={botBehaviorLabel}
                  className={UI.lobbySettings.segmentedGroup}
                >
                  {PRACTICE_BOT_BEHAVIORS.map((behavior) => {
                    const isSelected = botBehavior === behavior;

                    return (
                      <button
                        key={behavior}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isSlidersDisabled}
                        onClick={() =>
                          onChange({ ...settings, botBehavior: behavior })
                        }
                        className={`${UI.lobbySettings.segmentedOption} ${
                          isSelected
                            ? UI.lobbySettings.segmentedOptionActive
                            : ''
                        }`}
                      >
                        {behavior === 'active'
                          ? botActiveLabel
                          : botStaticLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
