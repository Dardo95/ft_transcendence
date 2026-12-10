/**
 * API pública del feature: los consumidores de fuera (páginas,
 * espectador) importan solo de aquí y no conocen la distribución
 * interna de carpetas.
 */
export { GameViewport } from './components/GameViewport';
export { EndScreenOverlay } from './overlays/EndScreenOverlay';
export { deriveEndScreen, type EndScreenState } from './overlays/endScreen';
export { GameTopBar } from './hud/GameTopBar';
export { buildHudModel } from './hud/hudModel';
export { PlayerPanel } from './hud/FullscreenHud';
export { assignRosterColors } from './hud/rosterColors';
export { usePlayerAvatars } from './hud/usePlayerAvatars';
export { useFullscreen } from './hooks/useFullscreen';
export type { GameJoinFailure } from './net/gameConnection';
