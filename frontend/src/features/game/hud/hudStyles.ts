/**
 * Design tokens del HUD de partida (topbar y overlay de
 * pantalla completa), con el mismo patrón que
 * components/layout/layoutStyles.ts: strings Tailwind planos,
 * sin componentes wrapper ni hojas de estilos. El sidebar de
 * partida usa los tokens UI.game del tema; estos tokens cubren
 * lo que se pinta sobre el canvas, con paleta propia.
 * Category: Game HUD Design Tokens
 */

/* Superficies */
const PANEL = 'rounded-lg border border-zinc-800 bg-zinc-900/90 shadow-lg';
const PLAYER_CARD_BASE = `px-3 py-2 text-zinc-100 ${PANEL}`;
const ROW = 'rounded-md border border-zinc-800 bg-zinc-950/70';

/* Controles del topbar */
const BUTTON =
  'h-9 gap-2 rounded-md border-1 border-zinc-800 bg-zinc-900 px-3 font-black text-zinc-400 transition-none hover:border-zinc-800 hover:bg-zinc-800 hover:text-white focus:ring-0 focus-visible:ring-0 sm:px-4';
const BUTTON_ZOOM_ACTIVE =
  'h-9 gap-2 rounded-md border-1 border-orange-500 bg-orange-500/10 px-3 font-black text-white ring-2 ring-orange-500/30 transition-none hover:border-orange-400 hover:bg-orange-500/15 hover:text-white focus:ring-0 focus-visible:ring-0 sm:px-4';

/* Tipografía */
const STAT_LABEL =
  'text-[10px] font-semibold tracking-widest text-zinc-400 uppercase';
const VALUE = 'font-mono font-bold text-zinc-100 uppercase';

export const HUD = {
  surface: {
    topbar: `shrink-0 px-3 py-2.5 text-zinc-100 sm:px-4 sm:py-3 ${PANEL}`,
    playerCard: `w-40 sm:w-56 ${PLAYER_CARD_BASE}`,
    /** Fluid variant for grid layouts (spectator scoreboard). */
    playerCardFluid: `w-full min-w-0 ${PLAYER_CARD_BASE}`,
    timerBox: `px-4 py-1.5 text-center sm:px-6 sm:py-2 ${PANEL}`,
    alert:
      'flex max-w-full flex-col items-center rounded-xl bg-zinc-950/90 px-5 py-3 text-center shadow-xl sm:px-8 sm:py-4',
    statBoxTight: `min-w-0 px-1 py-1 text-center ${ROW}`,
    statGridTight: 'mt-2 grid grid-cols-3 gap-1.5',
    divider:
      'mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-zinc-800 pt-3 sm:gap-x-8',
  },
  button: {
    base: BUTTON,
    active: `${BUTTON} aria-pressed:border-orange-500 aria-pressed:bg-orange-500 aria-pressed:text-white`,
    zoomActive: BUTTON_ZOOM_ACTIVE,
  },
  text: {
    eyebrow:
      'text-[11px] font-semibold tracking-normal text-zinc-400 uppercase',
    /* End-screen heading: same scale as page titles without the
       bottom margin that broke icon/text vertical alignment. */
    alertTitleRow: 'inline-flex items-center justify-center gap-2 leading-none',
    alertTitle:
      'font-heading text-2xl font-extrabold leading-none text-foreground sm:text-3xl md:text-4xl',
    statLabelIcon: `flex items-center gap-1.5 ${STAT_LABEL}`,
    // Etiqueta compacta de la tarjeta fullscreen: sin tracking
    // extra para que "VELOCIDAD" quepa en su columna.
    statLabelCompact:
      'truncate text-[8px] font-semibold tracking-normal text-zinc-400 uppercase',
    valueTimer: `text-2xl leading-none sm:text-4xl ${VALUE}`,
    valueTopbar: `mt-0.5 text-xl leading-tight ${VALUE}`,
    valueSmall: `text-sm leading-tight ${VALUE}`,
    meta: 'mt-1 font-mono text-xs font-semibold break-all sm:text-sm',
    metaAccent: 'text-orange-500',
  },
  icon: {
    alert: 'h-7 w-7 shrink-0 text-orange-500',
    xs: 'h-3.5 w-3.5',
    topbarAccent: 'h-4 w-4 text-orange-500',
    topbarActive: 'h-4 w-4 text-white',
  },
} as const;
