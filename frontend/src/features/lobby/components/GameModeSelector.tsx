/** Collapsible selector card for choosing Practice, Private, or Public game mode. */
import { useId } from 'react';
import {
  Bot,
  Check,
  ChevronDown,
  Gamepad2,
  Globe,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { useLanguage } from '@/locales/useLanguage';
import { useCollapsibleState } from '@/hooks/useCollapsibleState';

import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';

import type { GameMode } from '../types';

interface Props {
  selectedMode: GameMode;
  onChange: (mode: GameMode) => void;
  isHost?: boolean;
  disabled?: boolean;
}

interface ModeOption {
  id: GameMode;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export function GameModeSelector({
  selectedMode,
  onChange,
  isHost = true,
  disabled,
}: Props) {
  const { t } = useLanguage();
  const panelId = useId();
  const [isOpen, setIsOpen] = useCollapsibleState('lobby_panel_mode', true);

  const modes: ModeOption[] = [
    {
      id: 'practice',
      icon: Bot,
      title: t('app.lobby.modePracticeTitle') || 'Practice',
      subtitle: t('app.lobby.modePracticeSub') || '1 vs Bot',
    },
    {
      id: 'private',
      icon: Users,
      title: t('app.lobby.modePrivateTitle') || 'Private Match',
      subtitle: t('app.lobby.modePrivateSub') || 'Room members only',
    },
    {
      id: 'public',
      icon: Globe,
      title: t('app.lobby.modePublicTitle') || 'Public Match',
      subtitle: t('app.lobby.modePublicSub') || 'Open matchmaking',
    },
  ];

  const activeMode =
    modes.find((mode) => mode.id === selectedMode) ?? modes[modes.length - 1];
  const ActiveIcon = activeMode.icon;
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
          <Gamepad2
            className={`${UI.icon.sm} text-primary`}
            aria-hidden="true"
          />
          <span>{t('app.lobby.modeLabel') || 'Game Mode'}</span>
        </span>

        <span className="flex min-w-0 items-center gap-2">
          {isOpen ? (
            <small className={UI.text.hint}>
              {!isHost && selectedMode !== 'practice'
                ? t('app.lobby.hostOnlyLabel') || 'Host only'
                : t('app.lobby.modeHint') || 'Choose your challenge'}
            </small>
          ) : (
            <span className={`${UI.lobbySettings.summaryChip} font-sans`}>
              <ActiveIcon
                className="text-primary size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="text-foreground truncate text-xs font-bold">
                {activeMode.title}
              </span>
              <span
                className="text-muted-foreground hidden sm:inline"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="text-muted-foreground hidden truncate text-[11px] font-medium sm:inline">
                {activeMode.subtitle}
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
          aria-label={t('app.lobby.modeLabel') || 'GAME MODE'}
          className={UI.shell.grid3Tight}
        >
          {modes.map((mode) => {
            const isSelected = selectedMode === mode.id;
            const Icon = mode.icon;
            const isOptionDisabled =
              disabled ||
              (!isHost &&
                selectedMode !== 'practice' &&
                mode.id !== 'practice' &&
                !isSelected);

            return (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isOptionDisabled}
                onClick={() => onChange(mode.id)}
                className={`${UI.lobbyMode.option} ${
                  isSelected
                    ? UI.lobbyMode.optionActive
                    : UI.lobbyMode.optionIdle
                }`}
              >
                {isSelected && (
                  <span className={UI.lobbyMode.activeBadge} aria-hidden="true">
                    <Check className="size-2.5 stroke-[3]" />
                  </span>
                )}

                <span
                  className={`${UI.lobbyMode.iconPill} ${
                    isSelected
                      ? UI.lobbyMode.iconPillActive
                      : UI.lobbyMode.iconPillIdle
                  }`}
                >
                  <Icon className={UI.icon.sm} aria-hidden="true" />
                </span>

                <strong className={UI.lobbyMode.title}>{mode.title}</strong>
                <small className={UI.lobbyMode.subtitle}>{mode.subtitle}</small>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
