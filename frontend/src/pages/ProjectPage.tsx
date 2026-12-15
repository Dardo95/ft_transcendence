/** Project overview page detailing mandatory modules, bonus modules, and extra features. */
import {
  Bot,
  Database,
  type LucideIcon,
  MessageSquare,
  Palette,
  PenTool,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../locales/useLanguage';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { PROJECT_VERSION_BADGE } from '@/lib/brand';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/ui/icons';

interface ModuleItem {
  id: string;
  categoryKey: string;
  defaultCategory: string;
  nameKey: string;
  defaultName: string;
  typeKey: string;
  defaultType: string;
  points: number;
  requirementsKey: string;
}

const MANDATORY_MODULES: ModuleItem[] = [
  {
    id: 'm-web-frameworks',
    categoryKey: 'project.categories.web',
    defaultCategory: 'Web',
    nameKey: 'project.modules.frameworks.title',
    defaultName: 'Use a framework for both the frontend and backend',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.frameworks.requirements',
  },
  {
    id: 'm-web-sockets',
    categoryKey: 'project.categories.web',
    defaultCategory: 'Web',
    nameKey: 'project.modules.websockets.title',
    defaultName:
      'Implement real-time features using WebSockets or similar technology',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.websockets.requirements',
  },
  {
    id: 'm-user-interaction',
    categoryKey: 'project.categories.web',
    defaultCategory: 'Web',
    nameKey: 'project.modules.interaction.title',
    defaultName: 'Allow users to interact with other users',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.interaction.requirements',
  },
  {
    id: 'm-user-management',
    categoryKey: 'project.categories.userMgmt',
    defaultCategory: 'User Management',
    nameKey: 'project.modules.userMgmt.title',
    defaultName: 'Standard user management and authentication',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.userMgmt.requirements',
  },
  {
    id: 'm-gaming-game',
    categoryKey: 'project.categories.gaming',
    defaultCategory: 'Gaming and user experience',
    nameKey: 'project.modules.game.title',
    defaultName:
      'Implement a complete web-based game where users can play against each other',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.game.requirements',
  },
  {
    id: 'm-gaming-remote',
    categoryKey: 'project.categories.gaming',
    defaultCategory: 'Gaming and user experience',
    nameKey: 'project.modules.remote.title',
    defaultName:
      'Remote players — Enable two players on separate computers to play the same game in real-time',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.remote.requirements',
  },
  {
    id: 'm-gaming-multiplayer',
    categoryKey: 'project.categories.gaming',
    defaultCategory: 'Gaming and user experience',
    nameKey: 'project.modules.multiplayer.title',
    defaultName: 'Multiplayer game (more than two players)',
    typeKey: 'project.types.major',
    defaultType: 'Major',
    points: 2,
    requirementsKey: 'project.modules.multiplayer.requirements',
  },
];

const BONUS_MODULES: ModuleItem[] = [
  {
    id: 'b-i18n',
    categoryKey: 'project.categories.a11y',
    defaultCategory: 'Accessibility and Internationalization',
    nameKey: 'project.modules.i18n.title',
    defaultName: 'Support for multiple languages (at least 3 languages)',
    typeKey: 'project.types.minor',
    defaultType: 'Minor',
    points: 1,
    requirementsKey: 'project.modules.i18n.requirements',
  },
  {
    id: 'b-customization',
    categoryKey: 'project.categories.gaming',
    defaultCategory: 'Gaming and user experience',
    nameKey: 'project.modules.customization.title',
    defaultName: 'Game customization options',
    typeKey: 'project.types.minor',
    defaultType: 'Minor',
    points: 1,
    requirementsKey: 'project.modules.customization.requirements',
  },
  // Kept for reference in case the module is used again.
  // {
  //   id: 'b-stats',
  //   categoryKey: 'project.categories.userMgmt',
  //   defaultCategory: 'User Management',
  //   nameKey: 'project.modules.stats.title',
  //   defaultName: 'Game statistics and match history',
  //   typeKey: 'project.types.minor',
  //   defaultType: 'Minor',
  //   points: 1,
  //   requirementsKey: 'project.modules.stats.requirements',
  // },
  {
    id: 'b-spectator',
    categoryKey: 'project.categories.gaming',
    defaultCategory: 'Gaming and user experience',
    nameKey: 'project.modules.spectator.title',
    defaultName: 'Implement spectator mode for games',
    typeKey: 'project.types.minor',
    defaultType: 'Minor',
    points: 1,
    requirementsKey: 'project.modules.spectator.requirements',
  },
  {
    id: 'b-orm',
    categoryKey: 'project.categories.web',
    defaultCategory: 'Web',
    nameKey: 'project.modules.orm.title',
    defaultName: 'Use an ORM for the database',
    typeKey: 'project.types.minor',
    defaultType: 'Minor',
    points: 1,
    requirementsKey: 'project.modules.orm.requirements',
  },
  {
    id: 'b-oauth',
    categoryKey: 'project.categories.userMgmt',
    defaultCategory: 'User Management',
    nameKey: 'project.modules.oauth.title',
    defaultName:
      'Implement remote authentication with OAuth 2.0 (Google, GitHub, 42, etc.)',
    typeKey: 'project.types.minor',
    defaultType: 'Minor',
    points: 1,
    requirementsKey: 'project.modules.oauth.requirements',
  },
];

type FeatureOrigin = 'subject' | 'custom';

interface ExtraFeatureItem {
  id: string;
  origin: FeatureOrigin;
  icon: LucideIcon;
  titleKey: string;
  defaultTitle: string;
  highlightsKey: string;
  claimableMinor?: boolean;
}

const EXTRA_FEATURES: ExtraFeatureItem[] = [
  {
    id: 'ef-game-stats',
    origin: 'subject',
    icon: Database,
    titleKey: 'project.extraFeatures.gameStats.title',
    defaultTitle: 'Game statistics and match history',
    highlightsKey: 'project.extraFeatures.gameStats.highlights',
    claimableMinor: true,
  },
  {
    id: 'ef-theme-tokens',
    origin: 'subject',
    icon: Palette,
    titleKey: 'project.extraFeatures.themeTokens.title',
    defaultTitle: 'Custom-made design system with reusable components',
    highlightsKey: 'project.extraFeatures.themeTokens.highlights',
    claimableMinor: true,
  },
  {
    id: 'ef-advanced-chat',
    origin: 'subject',
    icon: MessageSquare,
    titleKey: 'project.extraFeatures.advancedChat.title',
    defaultTitle: 'Advanced chat features',
    highlightsKey: 'project.extraFeatures.advancedChat.highlights',
  },
  {
    id: 'ef-gamification',
    origin: 'subject',
    icon: Sparkles,
    titleKey: 'project.extraFeatures.gamification.title',
    defaultTitle: 'A gamification system to reward users for their actions',
    highlightsKey: 'project.extraFeatures.gamification.highlights',
  },
  {
    id: 'ef-art-direction',
    origin: 'custom',
    icon: PenTool,
    titleKey: 'project.extraFeatures.artDirection.title',
    defaultTitle: 'Original Illustrator Sprites & AI-Assisted Visuals',
    highlightsKey: 'project.extraFeatures.artDirection.highlights',
  },
  {
    id: 'ef-bots-demo',
    origin: 'custom',
    icon: Bot,
    titleKey: 'project.extraFeatures.botsAndDemo.title',
    defaultTitle: 'Practice Mode Bots & Interactive Rules Demo',
    highlightsKey: 'project.extraFeatures.botsAndDemo.highlights',
  },
  {
    id: 'ef-lobby-chat-ux',
    origin: 'custom',
    icon: Users,
    titleKey: 'project.extraFeatures.lobbyChatUx.title',
    defaultTitle: 'Enhanced Lobby & Global Chat Experience',
    highlightsKey: 'project.extraFeatures.lobbyChatUx.highlights',
  },
  {
    id: 'ef-resilience',
    origin: 'custom',
    icon: ShieldCheck,
    titleKey: 'project.extraFeatures.resilience.title',
    defaultTitle: 'Session & Match Resilience',
    highlightsKey: 'project.extraFeatures.resilience.highlights',
  },
];

type ModuleAccent = 'orange' | 'amber';

const ACCENT_CLASSES: Record<ModuleAccent, string> = {
  orange: UI.badge.typePrimary,
  amber: UI.badge.typeAccent,
};

const ORIGIN_BADGE_CLASSES: Record<FeatureOrigin, string> = {
  subject: UI.badge.typeAccent,
  custom: UI.badge.typeSecondary,
};

interface ModuleTableProps {
  modules: ModuleItem[];
  accent: ModuleAccent;
}

function ModuleTable({ modules, accent }: ModuleTableProps) {
  const { t, tList } = useLanguage();

  return (
    <div className={UI.table.wrapper}>
      <table className={UI.table.base}>
        <thead className={UI.table.head}>
          <tr>
            <th className={`${UI.table.cell} w-full`}>
              {t('project.colModule') || 'Module'}
            </th>
            <th
              className={`hidden md:table-cell md:w-36 lg:w-44 ${UI.table.cellCompact}`}
            >
              {t('project.colCategory') || 'Category'}
            </th>
            <th
              className={`hidden w-px whitespace-nowrap md:table-cell ${UI.table.cellCompact}`}
            >
              {t('project.colType') || 'Type'}
            </th>
            <th
              className={`hidden w-px whitespace-nowrap md:table-cell ${UI.table.cellCompactRight}`}
            >
              {t('project.colPoints') || 'Points'}
            </th>
          </tr>
        </thead>
        <tbody className={`text-tertiary-foreground ${UI.table.dividerList}`}>
          {modules.map((item) => {
            const requirements = tList(item.requirementsKey);
            const categoryLabel = t(item.categoryKey) || item.defaultCategory;
            const typeLabel = t(item.typeKey) || item.defaultType;
            const pointsLabel = `${item.points} ${t('project.pts') || 'pts'}`;

            return (
              <tr key={item.id} className={UI.table.row}>
                <td className={UI.table.colPrimary}>
                  <div className="text-foreground text-sm font-semibold">
                    {t(item.nameKey) || item.defaultName}
                  </div>
                  <div className={UI.table.mobileMetaRow}>
                    <span
                      className={`${UI.badge.type} ${ACCENT_CLASSES[accent]}`}
                    >
                      {typeLabel}
                    </span>
                    <span className={UI.table.mobileMetaPill}>
                      {categoryLabel}
                    </span>
                    <span className={UI.table.mobileMetaPoints}>
                      {pointsLabel}
                    </span>
                  </div>
                  {requirements.length > 0 && (
                    <ul className={UI.list.compactDisc}>
                      {requirements.map((requirement) => (
                        <li key={requirement}>{requirement}</li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className={UI.table.colSecondary}>{categoryLabel}</td>
                <td className={UI.table.colCompact}>
                  <span
                    className={`${UI.badge.type} ${ACCENT_CLASSES[accent]}`}
                  >
                    {typeLabel}
                  </span>
                </td>
                <td className={UI.table.colCompactRight}>{pointsLabel}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ExtraFeaturesGrid() {
  const { t, tList } = useLanguage();

  return (
    <div className={`mt-5 ${UI.shell.grid2}`}>
      {EXTRA_FEATURES.map((feature) => {
        const Icon = feature.icon;
        const highlights = tList(feature.highlightsKey);
        const originLabel =
          feature.origin === 'subject'
            ? t('project.extraOrigins.subject') || 'From SUBJECT'
            : t('project.extraOrigins.custom') || 'Custom';

        return (
          <article key={feature.id} className={UI.card.feature}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <Icon
                  className={`${UI.icon.sm} ${
                    feature.origin === 'custom'
                      ? 'text-secondary'
                      : 'text-accent'
                  } mt-0.5 shrink-0`}
                  aria-hidden="true"
                />
                <h3 className="text-foreground min-w-0 text-sm leading-snug font-bold">
                  {t(feature.titleKey) || feature.defaultTitle}
                </h3>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {feature.claimableMinor && (
                  <span className={`${UI.badge.type} ${UI.badge.typeSuccess}`}>
                    {t('project.extraOrigins.claimableMinor') ||
                      'Claimable · Minor (1 pt)'}
                  </span>
                )}
                <span
                  className={`${UI.badge.type} ${ORIGIN_BADGE_CLASSES[feature.origin]}`}
                >
                  {originLabel}
                </span>
              </div>
            </div>

            {highlights.length > 0 && (
              <ul className={UI.list.compactDisc}>
                {highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function ProjectPage() {
  const { t } = useLanguage();

  const mandatoryTotal = MANDATORY_MODULES.reduce(
    (sum, item) => sum + item.points,
    0
  );
  const bonusTotal = BONUS_MODULES.reduce((sum, item) => sum + item.points, 0);

  return (
    <div className={UI.shell.page}>
      <div className={UI.shell.container}>
        {/* Page header & points summary */}
        <Card className={UI.card.header}>
          <div className={UI.badge.header}>
            <span>{PROJECT_VERSION_BADGE}</span>
          </div>

          <h1 className={UI.text.pageTitle}>
            {t('project.title') || 'About the Project'}
          </h1>
          <p className={UI.text.pageSubtitle}>
            {t('project.subtitle') ||
              'Technical specification, system architecture, and module breakdown evaluated under the official 42 guidelines (v21.2).'}
          </p>

          <div className={`${UI.badge.metaRow} mb-2 font-semibold sm:mb-6`}>
            <div className={UI.badge.metaPill}>
              <span className="text-muted-foreground">
                {t('project.summaryMandatory') || 'Mandatory'}:{' '}
              </span>
              <span className="text-primary">
                {mandatoryTotal} {t('project.pts') || 'pts'}
              </span>{' '}
              <span className="text-muted-foreground/70">
                ({t('project.minPoints') || 'Min 14 pts'})
              </span>
            </div>
            <div className={UI.badge.metaPill}>
              <span className="text-muted-foreground">
                {t('project.summaryBonus') || 'Bonus'}:{' '}
              </span>
              <span className="text-accent">
                +{bonusTotal} {t('project.pts') || 'pts'}
              </span>{' '}
              <span className="text-muted-foreground/70">
                ({t('project.maxPoints') || 'Max 5 pts'})
              </span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            className={UI.card.headerCornerAction}
            asChild
          >
            <a
              href="https://github.com/Dardo95/ft_transcendence"
              target="_blank"
              rel="noreferrer noopener"
              aria-label={
                t('project.repositoryAria') || 'Project GitHub repository'
              }
            >
              <Icons.gitHub className={`${UI.icon.sm} shrink-0 fill-current`} />
              {t('project.repository') || 'Repository'}
            </a>
          </Button>
        </Card>

        {/* Mandatory modules table */}
        <Card className={UI.card.section}>
          <div className={`mb-4 ${UI.row.header}`}>
            <h2 className={UI.text.sectionTitle}>
              {t('project.mandatoryHeading') || 'Mandatory Core Modules'}
            </h2>
            <span className="text-primary text-xs font-semibold">
              {mandatoryTotal} {t('project.pointsLabel') || 'Points Claimed'}
            </span>
          </div>

          <ModuleTable modules={MANDATORY_MODULES} accent="orange" />
        </Card>

        {/* Bonus modules table */}
        <Card className={UI.card.section}>
          <div className={`mb-4 ${UI.row.header}`}>
            <h2 className={UI.text.sectionTitle}>
              {t('project.bonusHeading') || 'Bonus Modules (Max 5 pts)'}
            </h2>
            <span className="text-accent text-xs font-semibold">
              {bonusTotal} {t('project.pointsLabel') || 'Points Claimed'}
            </span>
          </div>

          <ModuleTable modules={BONUS_MODULES} accent="amber" />
        </Card>

        {/* Extra features grid */}
        <Card className={UI.card.section}>
          <div className={`mb-2 ${UI.row.header}`}>
            <h2 className={UI.text.sectionTitle}>
              {t('project.extraHeading') || 'Extra Features'}
            </h2>
            <span className="text-secondary text-xs font-semibold">
              {EXTRA_FEATURES.length}{' '}
              {t('project.extraCountLabel') || 'Features'}
            </span>
          </div>
          <p className={UI.text.muted}>
            {t('project.extraDesc') ||
              'Cherry-picked features inspired by other subject modules alongside custom additions built to elevate the project beyond the evaluated score.'}
          </p>

          <ExtraFeaturesGrid />
        </Card>
      </div>
    </div>
  );
}
