import {
  levelFromXp,
  XP_PER_LEVEL,
  xpProgressInLevel,
} from '@transcendence/shared';
import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '@/components/layout/layoutStyles';

interface LevelProgressProps {
  xp: number;
  variant?: 'primary' | 'secondary';
}

/**
 * Shared XP/level bar used by both the private and the public profile.
 * Every 100 XP grants a new level.
 */
export function LevelProgress({ xp, variant = 'primary' }: LevelProgressProps) {
  const { t } = useLanguage();
  const level = levelFromXp(xp);
  const progress = xpProgressInLevel(xp);
  const remaining = XP_PER_LEVEL - progress;
  const progressPercent = Math.round((progress / XP_PER_LEVEL) * 100);
  const levelTextClass =
    variant === 'secondary' ? 'text-secondary' : 'text-primary';
  const barFillClass = variant === 'secondary' ? 'bg-secondary' : 'bg-primary';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={UI.text.sublabel}>
          {t('profile.level') || 'Level'}{' '}
          <span className={`${levelTextClass} font-extrabold`}>{level}</span>
        </span>
        <span className="text-tertiary-foreground text-xs font-semibold">
          {xp} {t('profile.totalXp') || 'XP'}
        </span>
      </div>

      <div
        className="bg-tertiary h-2.5 w-full overflow-hidden rounded-full"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={XP_PER_LEVEL}
        aria-valuenow={progress}
        aria-label={`${t('profile.level') || 'Level'} ${level}`}
      >
        <div
          className={`${barFillClass} h-full rounded-full transition-all duration-300`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <p className="text-muted-foreground text-[11px]">
        {(t('profile.xpToNextLevel') || '{xp} XP to next level').replace(
          '{xp}',
          String(remaining)
        )}
      </p>
    </div>
  );
}
