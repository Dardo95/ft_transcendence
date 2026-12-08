import { UI } from '../../../components/layout/layoutStyles';
import type { HudFlash, HudModel } from './hudModel';
import { GsbLegend } from './GsbLegend';
import { GsbPlayers } from './GsbPlayers';
import { GsbStats } from './GsbStats';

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
      <GsbPlayers
        local={model.local}
        rivals={model.rivals}
        playersRemaining={model.playersRemaining}
        demo={demo}
        gridLayout={gridLayout}
        responsive={responsive}
      />

      <GsbStats
        local={model.local}
        flash={flash}
        gridLayout={gridLayout}
        responsive={responsive}
      />

      <GsbLegend gridLayout={gridLayout} responsive={responsive} demo={demo} />
    </div>
  );
}
