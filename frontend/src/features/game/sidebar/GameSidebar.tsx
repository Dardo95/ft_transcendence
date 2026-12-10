import { UI } from '../../../components/layout/layoutStyles';
import type { HudFlash, HudModel } from '../hud/hudModel';
import { SidebarLegend } from './SidebarLegend';
import { SidebarPlayers } from './SidebarPlayers';
import { SidebarStats } from './SidebarStats';

/**
 * Panel lateral de la partida: jugadores, estadísticas del jugador
 * local y leyenda del tablero.
 */
export function GameSidebar({
  model,
  demo = false,
  threeColumn = false,
  responsive = false,
  flash = null,
}: {
  model: HudModel;
  demo?: boolean;
  threeColumn?: boolean;
  responsive?: boolean;
  flash?: HudFlash | null;
}) {
  if (!model.local) {
    return null;
  }

  const gridLayout = threeColumn;

  return (
    <div
      className={
        responsive
          ? UI.game.sidebarResponsiveGrid
          : gridLayout
            ? UI.game.sidebarGrid
            : UI.game.sidebarStack
      }
    >
      <SidebarPlayers
        local={model.local}
        rivals={model.rivals}
        playersRemaining={model.playersRemaining}
        demo={demo}
        gridLayout={gridLayout}
        responsive={responsive}
      />

      <SidebarStats
        local={model.local}
        flash={flash}
        gridLayout={gridLayout}
        responsive={responsive}
      />

      <SidebarLegend
        gridLayout={gridLayout}
        responsive={responsive}
        demo={demo}
      />
    </div>
  );
}
