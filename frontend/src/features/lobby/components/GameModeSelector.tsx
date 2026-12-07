import {
  Bot,
  Check,
  Gamepad2,
  Globe,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { useLanguage } from '@/locales/useLanguage';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';

import type { GameMode } from '../types';

interface Props {
  selectedMode: GameMode;
  onChange: (mode: GameMode) => void;
  disabled?: boolean;
}

interface ModeOption {
  id: GameMode;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export function GameModeSelector({ selectedMode, onChange, disabled }: Props) {
  const { t } = useLanguage();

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

  return (
    <Card className="min-w-0 p-4">
      <div className={UI.row.sectionLabel}>
        <span className={UI.row.sectionTitleGroup}>
          <Gamepad2
            className={`${UI.icon.sm} text-primary`}
            aria-hidden="true"
          />
          <span>{t('app.lobby.modeLabel') || 'Game Mode'}</span>
        </span>
        <small className={UI.text.hint}>
          {t('app.lobby.modeHint') || 'Choose your challenge'}
        </small>
      </div>

      <div
        role="radiogroup"
        aria-label={t('app.lobby.modeLabel') || 'GAME MODE'}
        className={UI.shell.grid3Tight}
      >
        {modes.map((mode) => {
          const isSelected = selectedMode === mode.id;
          const Icon = mode.icon;

          return (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(mode.id)}
              className={`${UI.lobbyMode.option} ${
                isSelected ? UI.lobbyMode.optionActive : UI.lobbyMode.optionIdle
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
                <Icon className={UI.icon.md} aria-hidden="true" />
              </span>

              <strong className={UI.lobbyMode.title}>{mode.title}</strong>
              <small className={UI.lobbyMode.subtitle}>{mode.subtitle}</small>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
