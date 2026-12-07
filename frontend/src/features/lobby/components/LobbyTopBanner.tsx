import { useLanguage } from '@/locales/useLanguage';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import bannerArt from '@/assets/ui_lobby_banner.png';

interface Props {
  isGameConnected: boolean;
}

export function LobbyTopBanner({ isGameConnected }: Props) {
  const { t } = useLanguage();
  const user = useAuthStore((state) => state.user);

  return (
    <Card className={UI.lobbyBanner.card}>
      {/* Banner Background */}
      <div className={UI.lobbyBanner.backdrop} aria-hidden="true" />

      {/* Status Indicator */}
      <div className={UI.lobbyBanner.statusWrap}>
        <div className={UI.lobbyBanner.statusPill}>
          <span
            className={`${UI.lobbyBanner.statusDot} ${
              isGameConnected
                ? UI.lobbyBanner.statusOnline
                : UI.lobbyBanner.statusOffline
            }`}
          />
          {isGameConnected
            ? t('app.lobby.socketOnline') || 'SOCKET ONLINE'
            : t('app.lobby.socketOffline') || 'SOCKET OFFLINE'}
        </div>
      </div>

      {/* Main Content */}
      <div className={UI.lobbyBanner.content}>
        <h2 className={UI.lobbyBanner.heading}>
          {t('app.lobby.enterLobbyPrefix') || 'Welcome to the Lobby, '}
          <em className={UI.lobbyBanner.username}>
            <br />
            {user?.username || t('app.lobby.playerFallback') || 'Player'}
          </em>
        </h2>
        <p className={UI.lobbyBanner.description}>
          {t('app.lobby.bannerDescription') ||
            'Configure your match. The server controls movement, bombs, explosions, power-ups, and victory.'}
        </p>
      </div>

      {/* Banner Asset Decoration */}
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
    </Card>
  );
}
