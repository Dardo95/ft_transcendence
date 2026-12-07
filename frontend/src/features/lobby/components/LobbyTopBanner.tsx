import { useId } from 'react';

import {
  setCollapsibleStates,
  useCollapsibleState,
} from '@/lib/useCollapsibleState';
import { useLanguage } from '@/locales/useLanguage';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

import { ChevronDown } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import bannerArt from '@/assets/ui_lobby_banner.png';

import {
  LOBBY_LAYOUT_PRESETS,
  LOBBY_PANEL_KEYS,
  type LobbyLayoutPreset,
} from '../types';

interface Props {
  isGameConnected: boolean;
}

const PRESET_ORDER: readonly LobbyLayoutPreset[] = [
  'compact',
  'balanced',
  'expanded',
];

export function LobbyTopBanner({ isGameConnected }: Props) {
  const { t } = useLanguage();
  const user = useAuthStore((state) => state.user);
  const panelId = useId();

  const [isOpen, setIsOpen] = useCollapsibleState(
    LOBBY_PANEL_KEYS.banner,
    true
  );
  const [modeOpen] = useCollapsibleState(LOBBY_PANEL_KEYS.mode, true);
  const [mapOpen] = useCollapsibleState(LOBBY_PANEL_KEYS.map, true);
  const [settingsOpen] = useCollapsibleState(LOBBY_PANEL_KEYS.settings, true);
  const [notificationsOpen] = useCollapsibleState(
    LOBBY_PANEL_KEYS.notifications,
    true
  );
  const [friendsOpen] = useCollapsibleState(LOBBY_PANEL_KEYS.friends, true);
  const [addFriendOpen] = useCollapsibleState(LOBBY_PANEL_KEYS.addFriend, true);
  const [chatOpen] = useCollapsibleState(LOBBY_PANEL_KEYS.chat, true);

  const currentPanels: Record<string, boolean> = {
    [LOBBY_PANEL_KEYS.mode]: modeOpen,
    [LOBBY_PANEL_KEYS.map]: mapOpen,
    [LOBBY_PANEL_KEYS.settings]: settingsOpen,
    [LOBBY_PANEL_KEYS.notifications]: notificationsOpen,
    [LOBBY_PANEL_KEYS.friends]: friendsOpen,
    [LOBBY_PANEL_KEYS.addFriend]: addFriendOpen,
    [LOBBY_PANEL_KEYS.chat]: chatOpen,
  };

  const activePreset =
    PRESET_ORDER.find((preset) =>
      Object.entries(LOBBY_LAYOUT_PRESETS[preset]).every(
        ([key, expected]) => currentPanels[key] === expected
      )
    ) ?? null;

  const presetLabels: Record<LobbyLayoutPreset, string> = {
    compact: t('app.lobby.layoutCompact') || 'Compact',
    balanced: t('app.lobby.layoutBalanced') || 'Balanced',
    expanded: t('app.lobby.layoutExpanded') || 'Expanded',
  };

  const username = user?.username || t('app.lobby.playerFallback') || 'Player';
  const greetingPrefix =
    t('app.lobby.enterLobbyPrefix') || 'Welcome to the Lobby, ';
  const socketLabel = isGameConnected
    ? t('app.lobby.socketOnline') || 'SOCKET ONLINE'
    : t('app.lobby.socketOffline') || 'SOCKET OFFLINE';
  const toggleLabel = isOpen
    ? t('app.lobby.collapseSection') || 'Collapse section'
    : t('app.lobby.expandSection') || 'Expand section';

  const statusDot = (
    <span
      className={`${UI.lobbyBanner.statusDot} ${
        isGameConnected
          ? UI.lobbyBanner.statusOnline
          : UI.lobbyBanner.statusOffline
      }`}
    />
  );

  const presetSelector = (
    <div
      role="group"
      aria-label={t('app.lobby.layoutPresetGroupLabel') || 'Lobby layout'}
      className={UI.lobbyBanner.presetGroup}
    >
      {PRESET_ORDER.map((preset) => {
        const isActive = activePreset === preset;
        return (
          <button
            key={preset}
            type="button"
            aria-pressed={isActive}
            onClick={() => setCollapsibleStates(LOBBY_LAYOUT_PRESETS[preset])}
            className={`${UI.lobbyBanner.presetBtn} ${
              isActive ? UI.lobbyBanner.presetBtnActive : ''
            }`}
          >
            {presetLabels[preset]}
          </button>
        );
      })}
    </div>
  );

  return (
    <Card
      id={panelId}
      className={`${UI.lobbyBanner.cardBase} ${
        isOpen ? UI.lobbyBanner.cardOpen : UI.lobbyBanner.cardCollapsed
      }`}
    >
      {/* Banner Background */}
      <div className={UI.lobbyBanner.backdrop} aria-hidden="true" />

      {/* Pinned top-right controls: identical node & coordinates on all viewports */}
      <div className={UI.lobbyBanner.topRightControls}>
        <div className={UI.lobbyBanner.statusPill}>
          {statusDot}
          {socketLabel}
        </div>

        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => setIsOpen((prev) => !prev)}
          className={UI.lobbyBanner.toggleBtn}
        >
          <ChevronDown
            className={`${UI.icon.sm} transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {isOpen ? (
        <div className={UI.lobbyBanner.openBody}>
          {/* Left Column: Welcome Copy */}
          <div className={UI.lobbyBanner.content}>
            <h2 className={UI.lobbyBanner.heading}>
              {greetingPrefix}
              <em className={UI.lobbyBanner.username}>
                <br />
                {username}
              </em>
            </h2>
            <p className={UI.lobbyBanner.description}>
              {t('app.lobby.bannerDescription') ||
                'Configure your match. The server controls movement, bombs, explosions, power-ups, and victory.'}
            </p>
          </div>

          {/* Right Column: Art + Bottom-right Layout Presets */}
          <div className={UI.lobbyBanner.rightCol}>
            <div className={UI.lobbyBanner.artWrap} aria-hidden="true">
              <span className={UI.lobbyBanner.artGlow} />
              <img
                src={bannerArt}
                alt=""
                width={1412}
                height={751}
                decoding="async"
                className={UI.lobbyBanner.artImage}
              />
            </div>

            {presetSelector}
          </div>
        </div>
      ) : (
        <div className={UI.lobbyBanner.collapsedBody}>
          {/* Left: clickable greeting */}
          <div className={UI.lobbyBanner.headingCompactWrap}>
            <h2 className={UI.lobbyBanner.headingCompact}>
              <button
                type="button"
                aria-expanded={false}
                aria-controls={panelId}
                onClick={() => setIsOpen(true)}
                className="focus-visible:ring-foreground/50 max-w-full cursor-pointer truncate rounded-md text-left focus-visible:ring-2 focus-visible:outline-none"
              >
                {greetingPrefix}
                <em className={UI.lobbyBanner.username}>{username}</em>
              </button>
            </h2>
          </div>

          {/* Center (lg+) / Row 2 (< lg): layout presets */}
          <div className={UI.lobbyBanner.collapsedPresets}>
            {presetSelector}
          </div>
        </div>
      )}
    </Card>
  );
}
