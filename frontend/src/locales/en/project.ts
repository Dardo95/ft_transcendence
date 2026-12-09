/**
 * English project page translations.
 * Category: Translation Resource
 *
 * Contains user-facing strings related to:
 * - Claimed module breakdown and points.
 * - Module requirements.
 *
 * Translation resources must not contain application logic.
 */

export const projectEn = {
  title: 'About the Project',
  repository: 'Repository',
  repositoryAria: 'Project GitHub repository',
  subtitle:
    'Technical specification, system architecture, and module breakdown evaluated under the official 42 guidelines (v21.2).',
  summaryMandatory: 'Mandatory',
  summaryBonus: 'Bonus',
  mandatoryHeading: 'Mandatory Core Modules',
  bonusHeading: 'Bonus Modules (Max 5 pts)',
  extraHeading: 'Extra Features',
  extraDesc:
    'Cherry-picked features inspired by other subject modules alongside custom additions built to elevate the project beyond the evaluated score.',
  extraCountLabel: 'Features',
  extraOrigins: {
    subject: 'From SUBJECT',
    custom: 'Custom',
    claimableMinor: 'Claimable (1 pt)',
  },
  pointsLabel: 'Points Claimed',
  pts: 'pts',
  minPoints: 'Min 14 pts',
  maxPoints: 'Max 5 pts',
  colModule: 'Module',
  colCategory: 'Category',
  colType: 'Type',
  colPoints: 'Points',
  categories: {
    web: 'Web',
    userMgmt: 'User Management',
    gaming: 'Gaming and user experience',
    a11y: 'Accessibility and Internationalization',
  },
  types: {
    major: 'Major (2 pts)',
    minor: 'Minor (1 pt)',
  },
  modules: {
    frameworks: {
      title: 'Use a framework for both the frontend and backend',
      requirements: [
        'Frontend framework (React, Vue, Angular, Svelte, etc.).',
        'Backend framework (Express, NestJS, Django, Flask, Ruby on Rails, etc.).',
        'Full-stack frameworks (Next.js, Nuxt.js, SvelteKit) count as both if you use both their frontend and backend capabilities.',
      ],
    },
    websockets: {
      title:
        'Implement real-time features using WebSockets or similar technology',
      requirements: [
        'Real-time updates across clients.',
        'Handle connection/disconnection gracefully.',
        'Efficient message broadcasting.',
      ],
    },
    interaction: {
      title: 'Allow users to interact with other users',
      requirements: [
        'A basic chat system (send/receive messages between users).',
        'A profile system (view user information).',
        'A friends system (add/remove friends, see friends list).',
      ],
    },
    userMgmt: {
      title: 'Standard user management and authentication',
      requirements: [
        'Users can update their profile information.',
        'Users can upload an avatar (with a default avatar if none provided).',
        'Users can add other users as friends and see their online status.',
        'Users have a profile page displaying their information.',
      ],
    },
    game: {
      title:
        'Implement a complete web-based game where users can play against each other',
      requirements: [
        'The game can be real-time multiplayer (e.g., Pong, Chess, Tic-Tac-Toe, Card games, etc.).',
        'Players must be able to play live matches.',
        'The game must have clear rules and win/loss conditions.',
        'The game can be 2D or 3D.',
      ],
    },
    remote: {
      title:
        'Remote players — Enable two players on separate computers to play the same game in real-time',
      requirements: [
        'Handle network latency and disconnections gracefully.',
        'Provide a smooth user experience for remote gameplay.',
        'Implement reconnection logic.',
      ],
    },
    multiplayer: {
      title: 'Multiplayer game (more than two players)',
      requirements: [
        'Support for three or more players simultaneously.',
        'Fair gameplay mechanics for all participants.',
        'Proper synchronization across all clients.',
      ],
    },
    orm: {
      title: 'Use an ORM for the database',
      requirements: [
        'An ORM (Object-Relational Mapping) is a programming technique that lets you interact with a relational database using object-oriented code instead of writing raw SQL.',
        'PrismaORM was chosen to be implemented, providing a clean database schema, automatic TypeScript types, and easy integration with NestJS and PostgreSQL',
      ],
    },
    i18n: {
      title: 'Support for multiple languages (at least 3 languages)',
      requirements: [
        'Implement i18n (internationalization) system.',
        'At least 3 complete language translations.',
        'Language switcher in the UI.',
        'All user-facing text must be translatable.',
      ],
    },
    customization: {
      title: 'Game customization options',
      requirements: [
        'Power-ups, attacks, or special abilities.',
        'Different maps or themes.',
        'Customizable game settings.',
        'Default options must be available.',
      ],
    },
    stats: {
      title: 'Game statistics and match history',
      requirements: [
        'Track user game statistics (wins, losses, ranking, level, etc.).',
        'Display match history (1v1 games, dates, results, opponents).',
        'Show achievements and progression.',
        'Leaderboard integration.',
      ],
    },
    spectator: {
      title: 'Implement spectator mode for games',
      requirements: [
        'Allow users to watch ongoing games.',
        'Real-time updates for spectators.',
        'Optional: spectator chat.',
      ],
    },
    oauth: {
      title:
        'Implement remote authentication with OAuth 2.0 (Google, GitHub, 42, etc.)',
      requirements: [
        'OAuth 2.0 is a secure way for apps to access your information on another service by letting you log in directly with that service instead of giving your password to the app.',
        'Google OAuth 2.0 was chosen to be implemented.',
      ],
    },
  },
  extraFeatures: {
    advancedChat: {
      title: 'Advanced chat features',
      highlights: [
        'Ability to block users from messaging you (partial: social blocking from friend list and public profiles — cancels friendships/requests, hides online status, and prevents group invitations; global chat stays public).',
        'Access to user profiles from chat interface (clickable usernames and avatars in Global Chat).',
      ],
    },
    gamification: {
      title: 'A gamification system to reward users for their actions',
      highlights: [
        'Implement at least 3 of the following: achievements, badges, leaderboards, XP/level system, daily challenges, rewards (partial: persistent XP/level system and global Top 10 leaderboard with podium rank badges).',
        'System must be persistent (stored in database) (XP, levels, and match results stored in PostgreSQL).',
        'Visual feedback for users (notifications, progress bars, etc.) (level progress bars on profiles, highlighted self-row on the leaderboard, and toast notifications).',
        'Clear rules and progression mechanics (WIN +40 XP, DRAW +20 XP, LOSS +5 XP awarded automatically upon finishing matches).',
      ],
    },
    gameStats: {
      title: 'Game statistics and match history',
      highlights: [
        'Track user game statistics (wins, losses, ranking, level, etc.) (wins, losses, draws, eliminations, win rate, matches, and level on profiles and /stats; extra: global arena overview with total players, matches, eliminations, and top map).',
        'Display match history (1v1 games, dates, results, opponents) (paginated history on /stats with date, mode, map, duration, result, placement, eliminations, and clickable opponent profiles for 2–4 player matches).',
        'Show achievements and progression (XP/level progress bars on profiles, visual win/draw/loss bar, and leaderboard levels; no separate achievements).',
        'Leaderboard integration (live Top 10 global leaderboard on /stats with podium rank badges and highlighted self-row).',
      ],
    },
    themeTokens: {
      title: 'Custom-made design system with reusable components',
      highlights: [
        'Custom-made design system with reusable components, including a proper color palette, typography, and icons (semantic RGBA dark theme in index.css with duotone orange/cyan accents, heading/body typography, Lucide icons, and centralized layoutStyles.ts tokens; base UI primitives use Radix/shadcn, which is why we kept it unclaimed).',
        'Minimum: 10 reusable components (15+ app-built reusable components across lobby, profiles, stats, modals, overlays, and the in-match HUD, including Keycap, ConfirmDialog, LevelProgress, StatsSummary, Leaderboard, MatchHistory, EndScreenOverlay, GameTopBar, GameSidebar, LobbyGroupCard, GameSettingsCard, and MapSelector).',
        'Extra: equalized two-column layouts in Lobby (with collapsible panel presets) and /game, plus global white keyboard focus rings across desktop, tablet, and mobile.',
      ],
    },
    artDirection: {
      title: 'Original Illustrator Sprites & AI-Assisted Visuals',
      highlights: [
        'Original characters, tiles, bombs, and power-up sprites crafted by the team in Adobe Illustrator.',
        'AI-assisted artwork and UI illustrations generated directly from our own original Illustrator sprites to keep a cohesive visual identity.',
        'Animated lobby character stages with per-player color variants, floor shadows, and glow effects.',
      ],
    },
    botsAndDemo: {
      title: 'Practice Mode Bots & Interactive Rules Demo',
      highlights: [
        'Configurable server-side bots (1–3, static or active) for solo practice matches with zero matchmaking wait.',
        'Shared pure bomb-evading bot AI (shared/src/bot-ai.ts) and unified physics engine (shared/src/physics.ts) powering both Practice matches and the local Rules demo.',
        'Interactive keycap guide and playable demo with frozen end-screen results to test movement, bombs, blast radius, and power-ups before joining live matches.',
      ],
    },
    lobbyChatUx: {
      title: 'Enhanced Lobby & Global Chat Experience',
      highlights: [
        '4-slot animated group card with host/guest roles, live character color selection, quick online-friend invites, and live online / in-game / offline presence.',
        '6 live-synced match settings with 4 presets + Reset, collapsible workspace presets (Compact / Balanced / Expanded), fixed notification board, active-match recovery, and instant "Start now" override.',
        'Live join/leave system notices in Global Chat paired with server-side message rate limiting.',
      ],
    },
    resilience: {
      title: 'Session & Match Resilience',
      highlights: [
        'Single-session enforcement across tabs and browsers via SessionReplacedDialog.',
        'Leave-match confirmation dialog paired with a beforeunload browser guard.',
        '30-second reconnect grace window with a live ReconnectingOverlay and a global route ErrorBoundary.',
      ],
    },
  },
} as const;
