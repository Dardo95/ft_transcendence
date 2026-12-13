/** Two-column lobby layout composing game setup controls alongside the social sidebar. */
import type { ReactNode } from 'react';

import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';
import { GameModeSelector } from './GameModeSelector';
import { GameSettingsCard } from './GameSettingsCard';
import { LobbyGroupCard } from './LobbyGroupCard';
import { MapSelector } from './MapSelector';
import { MatchmakingButton } from './MatchmakingButton';

import type {
  GameMode,
  GameSettings,
  MapId,
  MatchmakingPayload,
} from '../types';

interface Props {
  selectedMode: GameMode;
  onModeChange: (mode: GameMode) => void;
  selectedMap: MapId;
  onMapChange: (map: MapId) => void;
  settings: GameSettings;
  onSettingsChange: (settings: GameSettings) => void;
  isHost: boolean;
  canEditConfig?: boolean;
  playersCount: number;
  isSearching: boolean;
  disabled?: boolean;
  countdown: number | null;
  onStart: (payload: MatchmakingPayload) => void;
  onCancelSearch: () => void;
  children?: ReactNode;
}

export function LobbyWorkspace({
  selectedMode,
  onModeChange,
  selectedMap,
  onMapChange,
  settings,
  onSettingsChange,
  isHost,
  canEditConfig = isHost,
  playersCount,
  isSearching,
  disabled = false,
  countdown,
  onStart,
  onCancelSearch,
  children,
}: Props) {
  const { t } = useLanguage();
  const payload: MatchmakingPayload = {
    mode: selectedMode,
    mapId: selectedMap,
    settings,
  };

  // In local practice mode, the player configures their own match even if not the group host.
  const canEditSettings = canEditConfig;
  const controlsDisabled = disabled || isSearching;

  return (
    <div className={UI.shell.lobbyGrid}>
      {/* Left column: group, mode, map, settings & start */}
      <section
        aria-label={t('app.lobby.gameModuleLabel') || 'Game setup'}
        className={UI.shell.stack}
      >
        <LobbyGroupCard disabled={controlsDisabled} />

        <GameModeSelector
          selectedMode={selectedMode}
          onChange={onModeChange}
          isHost={isHost}
          disabled={controlsDisabled}
        />

        <MapSelector
          selectedMap={selectedMap}
          onChange={onMapChange}
          isHost={canEditSettings}
          disabled={controlsDisabled}
        />

        <GameSettingsCard
          settings={settings}
          onChange={onSettingsChange}
          isHost={canEditSettings}
          isPublicMode={selectedMode === 'public'}
          isPracticeMode={selectedMode === 'practice'}
          disabled={controlsDisabled}
        />

        <MatchmakingButton
          mode={selectedMode}
          payload={payload}
          playersCount={playersCount}
          isHost={isHost}
          isSearching={isSearching}
          disabled={disabled}
          countdown={countdown}
          onStart={onStart}
          onCancelSearch={onCancelSearch}
        />
      </section>

      {/* Right column: social sidebar (notifications, friends, chat) */}
      <aside
        aria-label={t('app.lobby.socialModuleLabel') || 'Social'}
        className={UI.shell.lobbySocialColumn}
      >
        <div className={UI.shell.lobbySocialInner}>{children}</div>
      </aside>
    </div>
  );
}
