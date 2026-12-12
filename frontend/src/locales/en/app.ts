/**
 * English application translations.
 * Category: Translation Resource
 */

import { APP_NAME } from '@/lib/brand';

export const appEn = {
  common: {
    retry: 'Retry',
    cancel: 'Cancel',
    backToLobby: 'Back to lobby',
    dismissNotification: 'Dismiss notification',
    online: 'Online',
    offline: 'Offline',
    connecting: 'Connecting...',
    connectingToMatch: 'Connecting to match...',
    bombs: 'Bombs',
    blast: 'Blast',
    speed: 'Speed',
    email: 'Email',
    emailPlaceholder: 'Enter your email',
    password: 'Password',
    username: 'Username',
    networkError: 'Could not connect to the server.',
    connectionLostTitle: 'Could not connect to the server',
    connectionLostSubtitle: 'The server did not respond in time.',
    matchUnavailableSubtitle: 'This match does not exist or has already ended.',
  },
  general: {
    battlefield: 'ENTER THE ARENA',
    subTitle:
      'Register or log in to join multiplayer matches, compete with other players, and connect with friends.',
    userLabel: 'User',
    connectedAs: 'Logged in as',
    termsOfService: 'Terms of Service',
    privacyPolicy: 'Privacy Policy',
    aboutUs: 'About Us',
    aboutGame: 'About the Game',
    aboutProject: 'About the Project',
    stats: 'Game Statistics',
    profile: 'User Profile',
    logout: 'Logout',
    login: 'Login',
    connected: 'Connected to server',
    disconnected: 'Disconnected',
    openSession: 'Session opened in another browser',
    sessionReplaced:
      'This account was signed in on another browser or device. This browser has been disconnected.',
    reloadSession: 'Recover session',
    logoAlt: `${APP_NAME} logo`,
    avatarAlt: 'Avatar',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    userMenu: 'User menu',
    statsSubtitle:
      'Explore global arena metrics, the player leaderboard and your match history.',
    matchHistory: 'Match history',
    statsEmpty: 'No matches recorded yet.',
  },
  lobby: {
    lobbyTitle: 'Lobby',
    yourLobby: 'Your group',
    clickToInvite: 'Click to invite',
    quickInviteTitle: 'Invite online friend',
    noOnlineFriendsToInvite: 'No online friends available',
    host: 'Host',
    guest: 'Guest',
    leaveGroup: 'Leave group',
    preparingGroup: 'Preparing your group...',
    syncingLobby: 'We are syncing your group with the server.',
    invitesYou: 'invites you to their group.',
    leaveBeforeAccept:
      'Leave your current group before accepting another invitation.',
    globalChat: 'Global Chat',
    systemLabel: 'System',
    userConnected: 'has connected',
    userDisconnected: 'has disconnected',
    sendMessagePlaceholder: 'Send a message to all players...',
    sendButton: 'Send',
    acceptButton: 'Accept',

    // Mode selector
    gameModuleLabel: 'Game setup',
    socialModuleLabel: 'Social',
    modeLabel: 'Game Mode',
    modePracticeTitle: 'Practice',
    modePracticeSub: '1 vs 1–3 Bots',
    modePrivateTitle: 'Private Match',
    modePrivateSub: 'Group members only',
    modePublicTitle: 'Public Match',
    modePublicSub: 'Open matchmaking',

    // Map selector
    mapLabel: 'Selected Map',

    // Settings card
    settingsLabel: 'Settings',
    initialBombsLabel: 'Initial bombs',
    initialBlastRadiusLabel: 'Initial blast',
    initialSpeedLabel: 'Base speed',
    fuseTimeLabel: 'Fuse',
    powerUpDropRateLabel: 'Power-up rate',
    matchDurationLabel: 'Match time',
    practiceBotBehaviorLabel: 'Bot behavior',
    practiceBotCountLabel: 'Number of bots',
    botStatic: 'Static',
    botActive: 'Active',
    presetClassic: 'Classic',
    presetChaos: 'Chaos',
    presetPure: 'Pure',
    presetQuick: 'Quick',
    resetSettings: 'Reset',
    fixedPublicLabel: 'Fixed values in public',
    hostOnlyLabel: 'Host only',
    characterColorLabel: 'Character color',

    // Matchmaking button
    matchmakingPracticeText: 'Start Practice',
    matchmakingPrivateHostText: 'Start Private Match',
    matchmakingPrivateGuestText: 'Waiting for host...',
    matchmakingPublicText: 'Search Players for Match Start',
    matchmakingPublicHint: 'Fixed classic server rules with open matchmaking.',
    matchmakingPracticeHint:
      'Solo match against 1–3 bots using your current settings.',
    matchmakingPrivateReadyHint:
      'Private match with your group members and custom settings.',
    searchingText: 'Searching players...',

    // Notices
    notificationBoardTitle: 'Notifications',
    noNotifications: 'No pending notifications.',
    noticeLobbyCreated: 'Group created successfully',
    noticeJoinedLobby: 'You joined the group',
    noticeLeftLobby: 'You left the group',
    noticeInvitationSent: 'Invitation sent to',

    // Error texts
    errorNotConnected: 'You are not connected to the server',
    errorEnterUsername: 'Enter a username',
    lobbyErrorUsernameRequired: 'Enter a username to send an invitation.',
    lobbyErrorUserNotFound: 'We could not find that player.',
    lobbyErrorNotFriends: 'You can only invite players on your friends list.',
    lobbyErrorOnlyHostCanInvite: 'Only the group host can invite players.',
    lobbyErrorCannotInviteSelf: 'You cannot invite yourself.',
    lobbyErrorInviteeInGroup: 'That player is already in another group.',
    lobbyErrorLobbyFull: 'This group is full.',
    lobbyErrorInvitationExists: 'You already invited that player.',
    lobbyErrorInvitationNotFound: 'That invitation is no longer available.',
    lobbyErrorLobbyGone:
      'This group no longer exists. We refreshed your group.',
    lobbyErrorNotInLobby: 'You are not in a group right now.',
    lobbyErrorAlreadyInLobby: 'You are already in a group.',
    lobbyErrorInvitationIdRequired: 'The invitation is missing its identifier.',
    lobbyErrorColorTaken:
      'That color is already taken by another player in the group.',
    lobbyErrorInvalidColor: 'Invalid character color selected.',
    lobbyErrorOnlyHostCanConfigure:
      'Only the group host can change match settings.',
    lobbyErrorInvalidConfig: 'Invalid match configuration.',
    lobbyErrorGeneric:
      'The group action could not be completed. Please try again.',
    chatErrorInvalidMessage:
      'Messages must contain between 1 and {chatMax} characters.',
    chatErrorRateLimit:
      'You are sending messages too fast. Please wait a moment.',
    chatErrorGeneric: 'Could not send the message. Please try again.',

    // Info texts
    needPrivateText:
      'At least {playerMin} players are needed in the group to start a private match.',
    matchmakingFailed: 'The match could not be started. Try again.',
    matchmakingActiveGame:
      'You already have a match in progress. Finish it before starting another one.',
    matchmakingPrivatePlayers:
      'A private match needs between {playerMin} and {playerMax} players.',
    matchmakingDifferentMap:
      'Your group is already searching on another map. Cancel that search before choosing a new one.',
    matchmakingNotInLobby:
      'You are no longer in a group. Rejoin a group and try again.',
    matchmakingHostOnly: 'Only the group host can start a private match.',
    matchmakingAlreadyQueued:
      'A player in your group is already queued for another match.',
    matchmakingLobbyChanged:
      'The group members changed during matchmaking. Cancel and try again.',
    matchmakingTimeout:
      'The match is taking too long to open. Please try again.',
    connectingToMatchHint: 'Hold on while the arena opens.',
    connectingMatchEyebrow: 'MATCH READY',
    activeMatchNotice:
      'You already have a match in progress. Return to it to keep playing.',
    returnToActiveMatch: 'Return to active match',
    activeMatchCheckFailed:
      'Could not check whether you have an active match. Refresh the lobby and try again.',
    socketOnline: 'SOCKET ONLINE',
    socketOffline: 'SOCKET OFFLINE',
    enterLobbyPrefix: 'Welcome to the Lobby, ',
    bannerDescription:
      'Play solo or with a group, tune the arena rules, and let the battle begin.',

    // Additional UI labels
    playerFallback: 'Player',
    cancelSearch: 'Cancel search',
    cancelSearchHint: 'You can cancel the search at any time.',
    confirmedPlayers: 'players confirmed',
    connectingEngine: 'Connecting to the game engine...',
    creatingMatch: 'Creating match...',
    hostOnlyStartText: 'Only the host can start the private match.',
    mapHint: 'Choose a map',
    mapSizeSmall: 'Small',
    mapSizeMedium: 'Medium',
    mapSizeLarge: 'Large',
    matchStartingIn: 'Match starting in',
    maxPlayers: 'max. {playerMax}',
    modeHint: 'Choose your challenge',
    modePracticeShort: 'PRACTICE',
    modePrivateShort: 'PRIVATE',
    modePublicShort: 'PUBLIC',
    playersInGroup: 'player(s) in your group',
    openSlot: 'Open slot',
    preparingSearch: 'Preparing matchmaking...',
    searchDoesNotExpire: 'the search does not expire',
    searchingMatch: 'SEARCHING FOR A MATCH',
    searchingPlayers: 'Searching for players...',
    startNow: 'Start now',
    settingsHint: 'Customize the match',
    expandSection: 'Expand section',
    collapseSection: 'Collapse section',
    layoutPresetGroupLabel: 'Lobby layout',
    layoutCompact: 'Compact',
    layoutBalanced: 'Balanced',
    layoutExpanded: 'Expanded',
    unreadMessages: '{count} new',
    onlineCount: '{count} online',
  },
  friends: {
    friendList: 'Friend List',
    addFriendPlaceholder: 'Add friend: enter the username',
    addFriendButton: 'Send',
    friendRequestText: 'sent you a friend request.',
    noFriendsYet: 'You have no friends added yet.',
    deleteFriendTitle: 'Delete friend',
    deleteFriendConfirm: 'Are you sure you want to remove',
    deleteFriendConfirm2: 'from your friend list?',
    rejectButton: 'Reject',
    removeButton: 'Remove',
    spectateTitle: 'Spectate game',
    inviteToLobby: 'Invite to your group',
    inGameStatus: 'In game',
    sent: 'Sent',
    add: '+ Add',
    noResults: 'No results found.',
    loadingFriends: 'Loading friends...',
    loadingBlockedUsers: 'Loading blocked users...',
    noIncomingRequests: 'No pending requests.',
    errorFriendsLoad: 'Could not load your friends. Please try again.',
    errorFriendsPartialLoad:
      'Some friend data could not be loaded. Please try again.',
    errorFriendsBlockedLoad:
      'Could not load your blocked users. Please try again.',

    // Info texts
    friendSearchError: 'Error searching users',
    friendRequestSentTo: 'Request sent to {username}',
    friendAlreadySent: 'Friend request already sent to {username}',
    friendNotFound: 'User {username} not found',
    friendSelfRequest: 'You cannot add yourself as a friend',
    friendBlocked: 'You cannot interact with this user',
    sendRequestError: 'Error sending request',
    acceptRequestError: 'Could not accept the friend request. Try again.',
    rejectRequestError: 'Could not reject the friend request. Try again.',
    removeFriendError: 'Could not remove this friend. Try again.',
  },
  aboutUs: {
    title: 'About Us',
    teamBadge: '42 Madrid Team',
    subtitle:
      'Four 42 Madrid developers building a real-time multiplayer arcade experience driven by modern software architecture.',
    contributionsLabel: 'Assigned Work & Highlights',
    githubProfileAria: '{name} on GitHub',
    linkedinProfileAria: '{name} on LinkedIn',
    bombermanAccountAria: '{name} Bomberman account',
    school42ProfileAria: '{name} 42 School profile',
    roles: {
      frontendLead: 'Project Manager QA & Frontend Lead Developer',
      frontendArchitect: 'Product Owner & Frontend Architect/Designer',
      backendLead: 'Backend Lead Developer & Real-time/Game Engine',
      devopsLead: 'Technical Architect & DevOps Engineer',
    },
    contributions: {
      member1:
        'Frontend architecture & design system, dark/orange/cyan theme tokens, routing, error recovery and responsive views; lobby redesign with configurable match settings, live host sync, quick invites & notification board; spectator UX, global toast notifications, accessibility, multi-language i18n engine (EN/ES/IT), social/chat, profile & project pages, session resilience, and project management & QA.',
      member2:
        'Product vision, branding & frontend architecture; original sprites and illustrations (Adobe Illustrator) with directional character animations, bombs, directional explosions, power-ups, wall borders, table decor and map previews; PixiJS game viewport with interpolated rendering, dynamic camera, in-match & fullscreen HUD, Rules page and its integrated interactive demo, i18n support, and visual art direction.',
      member3:
        'User authentication (JWT HttpOnly cookies & Google OAuth 2.0), WebSocket real-time gateways with payload validation, authoritative multiplayer game engine (movement correction, bomb chains, power-ups, spiral sudden-death overtime, abandon & disconnect grace), live matchmaking, synced lobby groups, active-match recovery, global chat, last-key keyboard input, and shared types & limits architecture.',
      member4:
        'Docker Compose orchestration, Makefile automation & Nginx security hardening (HTTPS/WSS, upload limits & healthchecks); Prisma ORM & PostgreSQL schema, cleanup and seeding; backend domain architecture & unified HTTP/WS error handling, password & session security, live socket presence registry, users, friendship/blocking & avatar APIs, match history, kills & XP persistence, and WebSocket event docs.',
    },
  },
  aboutGame: {
    badge: `Guide to play ${APP_NAME}`,
    title: 'About the Game',
    subtitle:
      'Move through destructible mazes, place bombs, collect upgrades, and outlast your opponents in this online multiplayer arena.',
    controlsTitle: 'Controls',
    controlsSpace: 'SPACE',
    movementTitle: 'Movement',
    movementDescription:
      'Move using WASD, Arrow keys, or by tapping/clicking a tile on the board. Diagonal movement is not available.',
    tapMove: 'Click tile',
    arrowKeysLabel: 'Arrow keys',
    or: 'or',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    actionTitle: 'Bomb',
    actionDescription:
      'Press the Space bar or tap/click your character to place a bomb.',
    tapBomb: 'Click player',
    placeBomb: 'Place bomb',
    objectiveTitle: 'Objective',
    objectiveDescription:
      'Stay alive and be the last player remaining. Bombs can eliminate you too, so plan an escape route before placing one.',
    mechanicsTitle: 'Core mechanics',
    mechanics: {
      bombPlacement: {
        label: 'Bomb placement',
        description:
          'Place bombs to break destructible blocks and catch rivals in their blast. Watch the fuse and move to safety before detonation.',
      },
      powerUps: {
        label: 'Power-ups',
        description:
          'Destroy blocks to find upgrades for blast range, the number of bombs you can place at once, and movement speed.',
      },
      multiplayer: {
        label: 'Multiplayer',
        description:
          'Compete online with friends or other players. Choose a solo practice match, a private group match, or open matchmaking.',
      },
    },
    matchModesTitle: 'Choose a game mode',
    modes: {
      practice: {
        label: 'Practice',
        description:
          'Play solo against 1–3 static or active bots to learn the controls and test your strategy.',
      },
      private: {
        label: 'Private match',
        description:
          'Play with {playerMin}–{playerMax} players from your current group in a private match.',
      },
      public: {
        label: 'Public matchmaking',
        description:
          'Join the open queue. A match starts when at least {playerMin} players are ready and supports up to {playerMax} players.',
      },
    },
    demoTitle: 'Try the arena',
    demoDescription:
      'Use the interactive preview to try moving, placing bombs, and escaping explosions.',
    startDemo: 'Start demo',
  },
  notFound: {
    title: 'Page Not Found',
    subtitle:
      'The page you are looking for does not exist, has been moved, or the URL is incorrect.',
    requestedPath: 'Requested path',
    backHome: 'Go to Login',
    quickLinks: 'Quick Navigation',
    quickLinksHint:
      'Explore the game rules, the project breakdown, or meet the team.',
  },
  errorBoundary: {
    badge: 'UNEXPECTED ERROR',
    title: 'Something went wrong',
    subtitle:
      'An unexpected error occurred while rendering this page. You can try again or return to a safe page.',
  },

  game: {
    viewportLabel: 'Game viewport',
    sidebarLabel: 'Game sidebar',
    leaveConfirm: {
      title: 'Abandon the match?',
      yes: 'Yes',
      no: 'No',
    },
    reconnecting: {
      title: 'Reconnecting...',
      subtitle: 'Connection lost. Trying to resume the match...',
    },
    rendererErrorTitle: 'Could not start the game renderer',
    rendererErrorSubtitle:
      'Check that WebGL or hardware acceleration is enabled and try again.',
  },

  spectator: {
    spectatorMode: 'Spectator mode',
    liveBadge: 'Live',
    playersScoreboard: 'Live players scoreboard',
    matchUnavailable: 'Match unavailable',
    resultTitle: 'Match result',
    focusPlayer: 'Focus player',
    focusHint: 'Select a player to follow their view.',
  },

  hud: {
    alive: 'Up',
    down: 'Out',
    finalSeconds: 'Last 20 seconds!',
    suddenDeath: 'Sudden death!',
    suddenDeathSub: 'Walls are closing in',
    countdownGo: 'GO!',
  },

  topbar: {
    practiceMatch: 'Practice match',
    time: 'Time',
    overtime: 'Overtime',
    survivors: 'Survivors',
    map: 'Map',
    exitFullscreen: 'Exit fullscreen',
    enterFullscreen: 'Enter fullscreen',
    leave: 'Leave',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
  },
  endScreen: {
    deadTitle: 'You are dead',
    victoryTitle: 'You win',
    winnerTitle: 'The winner is {name}',
    defeatTitle: 'You lose',
    drawTitle: 'Draw',
    keepWatching: 'Keep watching',
    restart: 'Restart',
  },
  joinFailure: {
    notFoundTitle: 'Match not found',
  },
  sidebar: {
    players: 'Players',
    yourStats: 'Your stats',
    you: 'You',
  },
  legend: {
    title: 'Information',
    wall: 'Wall',
    table: 'Indestructible table',
    crate: 'Destructible crate',
    bomb: 'Bomb',
    powerUps: 'Power-ups',
    powerUpSpeed: '+1 Speed',
    powerUpRange: '+1 Range',
    powerUpBomb: '+1 Bomb',
  },
  notifications: {
    newFriendRequest: 'You received a new friend request.',
    viewInLobby: 'View in lobby',
  },
  stats: {
    badge: 'ARENA STATS',
    globalOverview: 'Arena overview',
    leaderboard: 'Leaderboard',
    players: 'Players',
    topMap: 'Most played map',
    rank: 'Rank',
    player: 'Player',
    you: 'You',
    leaderboardEmpty: 'No ranked players yet.',
    matches: 'Matches',
    wins: 'Wins',
    losses: 'Losses',
    draws: 'Draws',
    winRate: 'Win rate',
    kills: 'Kills',
    goToLobby: 'Go to lobby',
    viewFullStats: 'View full stats',
    loading: 'Loading statistics...',
    loadErrorTitle: 'Could not load statistics',
    loadError: 'We could not reach the server. Please try again.',
    date: 'Date',
    mode: 'Mode',
    map: 'Map',
    duration: 'Duration',
    result: 'Result',
    position: 'Position',
    opponents: 'Opponents',
    resultWin: 'Win',
    resultDraw: 'Draw',
    resultLoss: 'Loss',
    previous: 'Previous',
    next: 'Next',
    pageOf: 'Page {page} of {total}',
    historyLoadError: 'Could not load your match history',
    versus: 'vs',
  },
} as const;
