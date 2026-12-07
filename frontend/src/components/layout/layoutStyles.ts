/**
 * Theme-bound UI design tokens wired to the rgba() CSS variables in src/index.css.
 * Plain Tailwind strings only: no wrapper components, no stylesheets.
 * Every visual surface resolves through the semantic tokens mapped in @theme inline
 * so pages and primitives share one source of truth.
 * Category: UI Design Tokens
 */

/* Application chrome */
const APP_FRAME =
  'flex min-h-screen flex-col justify-between overflow-x-clip bg-app-tiles font-sans text-foreground';
const PUBLIC_FRAME = `relative ${APP_FRAME} overflow-x-hidden`;
const HEADER_CHROME =
  'sticky top-0 z-40 flex w-full items-center justify-between gap-2 border-b border-border bg-background/90 px-3 py-3 backdrop-blur-md md:px-4';
const HEADER_PUBLIC =
  'relative z-10 flex w-full items-center justify-between gap-4 bg-transparent px-4 py-3 sm:px-6 md:px-8';
const HEADER_PUBLIC_FLOATING =
  'pointer-events-none absolute top-0 right-0 left-0 z-20 flex w-full items-center justify-end bg-transparent px-4 py-3 [&>*]:pointer-events-auto';
const HEADER_PUBLIC_LOGO_WRAP = 'flex min-w-0 items-center';
const HEADER_LOGO_WRAP =
  'flex min-w-0 flex-1 items-center justify-center sm:pointer-events-none sm:absolute sm:inset-0 sm:flex-none';
const HEADER_LOGO_BUTTON =
  'inline-flex max-w-full cursor-pointer items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:pointer-events-auto';
const HEADER_LOGO_LINE =
  'block h-auto max-h-5 w-auto max-w-full object-contain sm:h-6 sm:max-h-none md:h-7';
const DRAWER_HEADER =
  'border-border flex items-center justify-center border-b pt-5 pb-4';
const DRAWER_LOGO_LINE = 'block h-6 w-auto max-w-full object-contain';
const PUBLIC_MAIN =
  'flex w-full grow flex-col items-center justify-center p-4 md:p-8';
const PUBLIC_MAIN_FULL_BLEED =
  'relative flex w-full grow flex-col items-center justify-center';
const FOOTER_CHROME =
  'z-10 w-full border-t border-border bg-background/80 px-4 py-4 text-center text-sm text-muted-foreground backdrop-blur-sm';
const FOOTER_NAV =
  'flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6';
const DRAWER_PANEL =
  'relative z-10 flex w-72 max-w-[80vw] flex-col justify-between border-r border-border bg-background p-6 shadow-2xl';
const NAV_LINK =
  'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted hover:text-foreground';
const NAV_LINK_ACTIVE = 'bg-muted text-foreground';
const NAV_ICON_BTN =
  'text-muted-foreground hover:bg-muted hover:text-foreground';
const DRAWER_CLOSE_BTN = `absolute top-3 right-3 ${NAV_ICON_BTN}`;
const FOOTER_LINK = 'hover:text-foreground transition-colors';

/* Surfaces */
const CARD_BASE =
  'rounded-2xl border border-border bg-card/90 text-card-foreground shadow-lg backdrop-blur-sm';
const HEADER_CARD = `relative ${CARD_BASE} p-5 text-center shadow-xl sm:p-8`;
const HEADER_CORNER_ACTION =
  'mt-3 gap-2 self-center sm:absolute sm:right-4 sm:bottom-4 sm:mt-0';
const SECTION_CARD = `${CARD_BASE} p-4 transition-colors hover:border-input sm:p-6`;
const SECTION_CARD_LARGE = `${SECTION_CARD} md:p-8`;
const HIGHLIGHT_CARD = `${CARD_BASE} p-5`;
const INNER_BOX = 'rounded-xl border border-border/80 bg-background/60';
const INNER_BOX_PADDED = `${INNER_BOX} p-3.5`;
const INTERACTIVE_CARD = `${CARD_BASE} transition-colors hover:border-input hover:bg-card`;
const PROFILE_ROW = 'rounded-xl border border-border/80 bg-background/60 p-3.5';
const LOBBY_ROW = 'rounded-xl border border-input bg-background/40 p-2.5';
const INCOMING_CARD =
  'space-y-2 rounded-lg border border-input bg-background/40 p-3 text-foreground shadow-xl';
const INCOMING_CARD_PROFILE = `space-y-2 p-3.5 text-foreground ${INNER_BOX}`;

/* Badges & pills */
const PILL_BADGE =
  'inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wider text-primary uppercase';
const HEADER_BADGE = `mb-2 self-center ${PILL_BADGE}`;
const META_ROW =
  'mt-5 flex flex-wrap items-center justify-center gap-3 text-xs';
const META_PILL =
  'rounded-lg border border-input bg-secondary/80 px-3 py-1.5 font-medium text-secondary-foreground';
const META_PILL_MONO = `${META_PILL} max-w-full font-mono break-all`;
const META_LINK =
  'inline-flex items-center gap-1.5 rounded-lg border border-input bg-secondary/80 px-3 py-1.5 font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-secondary';
const TAG_CHIP =
  'inline-flex items-center rounded-full border border-input bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground';
const TYPE_BADGE =
  'inline-block rounded border px-2 py-0.5 text-xs font-semibold';
const STATUS_PILL =
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold';
const STATUS_ONLINE = 'border-success/40 bg-success/15 text-success-foreground';
const STATUS_OFFLINE = 'border-input bg-secondary text-muted-foreground';
const STATUS_BLOCKED =
  'border-destructive/40 bg-destructive/15 text-destructive-foreground';

/* Typography */
const PAGE_TITLE =
  'mb-3 font-heading text-3xl font-extrabold text-foreground md:text-4xl';
const PAGE_SUBTITLE =
  'mx-auto max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base';
const SECTION_TITLE = 'mb-2.5 font-heading text-lg font-bold text-foreground';
const SECTION_SUBLABEL =
  'text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';
const SECTION_TEXT =
  'text-xs leading-relaxed text-secondary-foreground sm:text-sm';
const FORM_TITLE = 'text-foreground text-xl font-bold sm:text-2xl';
const FORM_SUBTITLE = 'text-muted-foreground mt-1 text-sm';
const HINT_TEXT =
  'text-muted-foreground text-[0.68rem] font-medium tracking-normal';
const OPTION_HINT =
  'text-muted-foreground mt-1.5 block min-h-[2.1rem] text-[0.66rem] leading-snug';
const EYEBROW_TEXT =
  'text-muted-foreground block text-[0.65rem] font-extrabold tracking-[0.19em]';
const CENTER_TEXT = 'text-center text-sm';
const MUTED_TEXT = 'text-muted-foreground text-sm';
const SMALL_MUTED_TEXT = 'text-muted-foreground text-xs';
const VALUE_TEXT = 'mt-1 text-sm font-semibold break-all';

/* Lists & highlights */
const BULLET_LIST = 'mt-4 space-y-2 border-t border-border/80 pt-4';
const BULLET_ITEM =
  'flex items-start gap-2.5 text-xs leading-relaxed text-secondary-foreground sm:text-sm';
const BULLET_ICON = 'mt-0.5 size-4 shrink-0 text-primary';
const HIGHLIGHT_HEADER = 'mb-2.5 flex items-center gap-2 text-primary';
const HIGHLIGHT_TITLE =
  'text-xs font-bold tracking-wider text-foreground uppercase';
const FRIEND_LIST_SCROLL = 'flex flex-col gap-2 overflow-y-auto pr-1';
const PROFILE_LIST_EMPTY = 'text-muted-foreground py-4 text-center text-xs';
const SUBLABEL_ROW = `flex items-center gap-2 ${SECTION_SUBLABEL}`;
const FRIEND_TITLE_LOBBY = SUBLABEL_ROW;
const FRIEND_TITLE_PROFILE = `flex items-center gap-2 ${SECTION_TITLE}`;
const FRIEND_NAME = 'text-foreground truncate font-semibold';
const FRIEND_META = 'text-muted-foreground truncate';
const SOCIAL_GRID =
  'border-border/80 grid grid-cols-1 gap-2.5 border-t pt-4 sm:grid-cols-2 sm:gap-3';

/* Feedback */
const ALERT_ERROR =
  'rounded-xl border border-destructive/35 bg-destructive/15 px-3.5 py-3 text-[0.78rem] text-destructive-foreground';
const ALERT_SUCCESS =
  'rounded-xl border border-success/35 bg-success/15 px-3.5 py-3 text-[0.78rem] text-success-foreground';
const ALERT_BANNER =
  'flex w-full items-center justify-center text-center font-semibold';
const INLINE_ERROR = 'text-destructive text-xs font-medium';
const INLINE_SUCCESS =
  'text-success-foreground inline-flex items-center gap-1 text-xs font-medium';
const STATUS_DOT = 'inline-block size-2 shrink-0 rounded-full';

/* Avatar upload */
const AVATAR_UPLOADER = 'flex flex-col items-center gap-2';
const AVATAR_UPLOAD_FRAME = 'group relative size-44 shrink-0 sm:size-58';
const AVATAR_UPLOAD_IMAGE =
  'border-primary/50 bg-secondary size-44 overflow-hidden rounded-2xl border-2 shadow-lg sm:size-58';
const AVATAR_UPLOAD_BUTTON =
  'absolute right-0 bottom-0 shadow-md active:scale-95';
const AVATAR_UPLOAD_ERROR = `max-w-55 text-center ${INLINE_ERROR}`;

/* Tables */
const TABLE_WRAPPER = 'overflow-x-auto';
const TABLE_BASE = 'w-full text-left text-sm';
const TABLE_HEAD =
  'border-b border-border bg-background/60 text-xs tracking-wider text-muted-foreground uppercase';
const TABLE_ROW = 'align-top transition-colors hover:bg-muted/40';
const TABLE_CELL = 'px-4 py-3';
const TABLE_CELL_RIGHT = `${TABLE_CELL} text-right`;
const TABLE_DIVIDER_LIST = 'divide-border/60 divide-y';

/* Avatars & media */
const AVATAR_BASE =
  'shrink-0 rounded-full border border-input bg-secondary object-cover';
const AVATAR_SM = `${AVATAR_BASE} h-7 w-7`;
const AVATAR_MD = `${AVATAR_BASE} h-8 w-8`;
const AVATAR_LG = `${AVATAR_BASE} size-10`;
const AVATAR_FULL = 'size-full object-cover';
const AVATAR_CHAT = 'size-8 rounded-full object-cover';
const AVATAR_STATUS_DOT = 'border-background absolute rounded-full border-2';

/* Navigation, overlays, rows, actions */
const OVERLAY_BACKDROP =
  'fixed inset-0 bg-overlay backdrop-blur-sm transition-opacity';
const ROW_ITEM =
  'flex items-center justify-between gap-2 rounded-lg p-2 transition-colors';
const ROW_ITEM_ROOMY =
  'flex items-center justify-between gap-3 rounded-lg px-3 py-2 transition-colors';
const ROW_INTERACTIVE = 'transition-colors hover:bg-muted/40';
const ROW_HEADER =
  'flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between';
const ROW_ACTIONS = 'flex gap-2';
const ROW_FRIEND_ITEM = 'flex items-center justify-between gap-2';
const ROW_FRIEND_ACTIONS = 'flex shrink-0 items-center gap-1 sm:gap-1.5';
const ROW_SECTION_LABEL =
  'text-primary mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[0.68rem] font-black tracking-wider';
const STACK = 'grid min-w-0 content-start gap-4';
const GRID_THREE_TIGHT = 'grid grid-cols-1 gap-2.5 sm:grid-cols-3';
const DETAIL_GRID = 'mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';

/* Buttons, chips & interactive option tiles */
const BTN_PRIMARY = 'bg-primary text-primary-foreground hover:bg-primary/80';
const BTN_SECONDARY = 'bg-muted text-muted-foreground';
const BTN_GHOST = 'text-muted-foreground hover:text-foreground';
const BTN_DANGER =
  'text-destructive hover:bg-destructive/10 hover:text-destructive';
const BTN_SUCCESS = 'bg-success text-success-foreground hover:bg-success/80';
const BTN_CHIP =
  'h-7 shrink-0 px-3 text-[11px] font-semibold transition-colors';
const BTN_SUBMIT = 'h-10 w-full cursor-pointer';
const BTN_OAUTH = 'h-10 w-full gap-2.5 text-sm font-semibold';
const BTN_LINK = 'h-auto p-0 font-semibold';
const BTN_TAB =
  'relative flex-1 cursor-pointer pb-3 text-xs font-bold transition-all sm:text-sm';
const BTN_TAB_ACTIVE =
  'text-primary after:bg-primary after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full';
const BTN_TAB_INACTIVE =
  'text-muted-foreground hover:text-secondary-foreground';
const BTN_ACTION = 'px-4 py-3 text-[0.68rem] font-black tracking-wider';
const BTN_SM_SAVE = 'gap-1.5 text-xs font-semibold';
const BTN_SM_GHOST = 'gap-1.5 text-xs';
const BTN_ICON_GHOST = 'text-muted-foreground hover:text-primary';
const BTN_ICON_DANGER =
  'text-muted-foreground hover:text-destructive h-7 w-7 cursor-pointer p-0 text-xs';
const BTN_BLOCK =
  'shrink-0 gap-2 text-xs font-semibold text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive';
const BTN_UNBLOCK = 'shrink-0 gap-2 text-xs font-semibold';
const BTN_OPTION =
  'text-foreground hover:border-primary/50 min-w-0 cursor-pointer rounded-xl border text-left transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0';
const BTN_OPTION_ACTIVE =
  'border-primary bg-primary/10 shadow-[inset_0_0_0_1px_var(--primary)]';
const SOCIAL_LINK =
  'flex min-w-0 items-center gap-2 rounded-lg border border-input bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-foreground';

/* Content links (profile navigation) */
const LINK_HOVER = 'transition-opacity hover:opacity-80';
const LINK_PROFILE_ROW = `flex min-w-0 flex-1 items-center gap-2.5 rounded-lg ${LINK_HOVER}`;
const LINK_PROFILE_NAME = 'truncate font-semibold hover:underline';
const LINK_CHAT_NAME = `font-semibold underline-offset-2 hover:underline ${LINK_HOVER}`;
const LINK_CHAT_AVATAR = `block shrink-0 rounded-full ${LINK_HOVER}`;
const LINK_INLINE = `font-semibold underline-offset-2 hover:underline ${LINK_HOVER}`;

/* Forms */
const FORM_CONTAINER = 'mx-auto w-full max-w-sm';
const INPUT_ICON =
  'text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2';
const INPUT_WITH_ICON = 'h-10 pl-9';
const INPUT_WITH_ICONS = 'h-10 pr-10 pl-9';
const FORM_DIVIDER = 'relative my-5 flex items-center';
const FORM_DIVIDER_LINE = 'border-border grow border-t';
const FORM_DIVIDER_LABEL =
  'text-muted-foreground mx-3 shrink text-center text-xs uppercase sm:text-sm';
const FORM_LABEL = `block ${SECTION_SUBLABEL}`;

/* Icon sizing */
const ICON_XS = 'size-3.5';
const ICON_SM = 'size-4';
const ICON_MD = 'size-5';
const ICON_LG = 'size-8';
const ICON_SPINNER = 'animate-spin';

/* Language switcher */
const LANG_TRIGGER =
  'border-border bg-card text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground data-[state=open]:border-primary data-[state=open]:bg-primary data-[state=open]:text-primary-foreground gap-1.5 px-2.5 font-black sm:gap-2 sm:px-4';
const LANG_ICON = `text-primary group-data-[state=open]/button:text-primary-foreground ${ICON_SM}`;
const LANG_MENU =
  'border-border bg-card flex min-w-0 flex-row items-center gap-1 px-1';
const LANG_OPTION = 'px-3 tracking-widest uppercase';

/* components/ui primitives */
const UI_CARD = `group/card flex flex-col overflow-hidden ${CARD_BASE} text-sm`;
const UI_INPUT =
  'h-9 w-full min-w-0 rounded-lg border border-input bg-background/60 px-2.5 py-1 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
const UI_TEXTAREA =
  'flex min-h-16 w-full field-sizing-content rounded-lg border border-input bg-background/60 px-2.5 py-2 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
const UI_BUBBLE =
  'w-fit max-w-[85%] rounded-2xl px-3.5 py-1 text-xs break-words shadow-sm transition-all';
const UI_BUBBLE_GROUP = 'flex min-w-0 flex-col gap-2';
const UI_MESSAGE_GROUP = UI_BUBBLE_GROUP;
const UI_MESSAGE_META =
  'text-muted-foreground flex max-w-full min-w-0 items-center px-3 text-xs font-medium group-has-data-[variant=ghost]/message:px-0';
const UI_BUBBLE_CONTENT = 'leading-relaxed';
const UI_DIALOG_OVERLAY = `${OVERLAY_BACKDROP} z-50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 duration-100`;
const UI_DIALOG_CONTENT =
  'fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 duration-100';
const UI_DIALOG_HEADER = 'flex flex-col gap-1.5 text-center sm:text-left';
const UI_DIALOG_TITLE = 'font-heading text-lg font-semibold text-foreground';
const UI_DIALOG_DESCRIPTION = 'text-sm text-muted-foreground';
const UI_DIALOG_FOOTER =
  'border-border bg-muted/50 -mx-5 -mb-5 flex flex-col-reverse gap-2 rounded-b-2xl border-t p-4 sm:flex-row sm:items-center sm:justify-end';
const UI_LABEL =
  'flex items-center gap-2 text-sm leading-none font-medium text-foreground select-none';

/*Keycap */
const KEYCAP_BASE =
  'inline-flex select-none items-center justify-center rounded-lg border border-b-4 font-mono text-xs font-bold tracking-wider shadow-sm transition-transform active:translate-y-0.5 active:border-b-2';
const KEYCAP_STANDARD = 'size-10 border-input bg-secondary text-foreground';
const KEYCAP_WIDE = 'h-10 min-w-36 px-5';
const KEYCAP_ACCENT = 'border-primary/50 bg-primary/15 text-primary';

/* Game viewport & sidebar */
const GAME_VIEWPORT_COMPACT_LAYOUT = 'flex w-full flex-col gap-3';
const GAME_VIEWPORT_LAYOUT = `${GAME_VIEWPORT_COMPACT_LAYOUT} p-0 sm:p-3 lg:min-h-0 lg:flex-1 lg:flex-row lg:overflow-hidden`;
const GAME_VIEWPORT_COLUMN = 'flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0';
const GAME_VIEWPORT_COMPACT_SIDEBAR = 'w-full shrink-0';
const GAME_VIEWPORT_SIDEBAR = `${GAME_VIEWPORT_COMPACT_SIDEBAR} lg:h-full lg:w-72 lg:overflow-y-auto`;
const GAME_VIEWPORT_FULLSCREEN_LAYOUT =
  'fixed inset-0 z-50 flex h-dvh w-screen flex-col gap-3 overflow-auto bg-background p-3 lg:flex-row lg:overflow-hidden';
const GAME_VIEWPORT_FULLSCREEN_COLUMN =
  'flex min-h-0 min-w-0 flex-1 flex-col gap-3';
const GAME_VIEWPORT_FULLSCREEN_SIDEBAR =
  'w-full shrink-0 lg:w-72 lg:overflow-y-auto';
const GAME_VIEWPORT_FRAME = 'relative overflow-hidden bg-background';
const GAME_VIEWPORT_WINDOWED =
  'rounded-xl border-2 border-primary/50 shadow-[var(--game-viewport-shadow)]';
const GAME_VIEWPORT_COMPACT = `${GAME_VIEWPORT_WINDOWED} h-[70vh] min-h-[320px]`;
const GAME_VIEWPORT_MATCH = `${GAME_VIEWPORT_COMPACT} lg:h-auto lg:min-h-0 lg:flex-1`;
const GAME_VIEWPORT_FULLSCREEN = 'min-h-0 min-w-0 flex-1 rounded-none border-0';
const GAME_LOADING_OVERLAY =
  'absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/70 px-4 text-center';
const GAME_LOADING_SPINNER = `${ICON_MD} text-primary motion-safe:animate-spin`;
const GAME_LOADING_TEXT = 'text-sm text-muted-foreground';
const GAME_FAILURE_OVERLAY =
  'absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-background/90 px-4 text-center';
const GAME_FAILURE_TITLE = 'text-foreground text-lg font-black';
const GAME_FAILURE_DESCRIPTION = 'text-muted-foreground text-sm';
const GAME_OVERLAY_ACTIONS = 'flex flex-wrap justify-center gap-3';
const GAME_END_OVERLAY =
  'bg-overlay absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 px-4';
const GAME_MATCH_ALERT_OVERLAY =
  'pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4';
const GAME_RECONNECTING_OVERLAY =
  'absolute inset-0 z-20 flex items-center justify-center bg-overlay px-4 backdrop-blur-[2px]';
const GAME_RECONNECTING_CARD = `${CARD_BASE} flex max-w-sm flex-col items-center gap-3 px-6 py-5 text-center shadow-2xl`;
const GAME_RECONNECTING_ICON_WRAP =
  'flex size-11 items-center justify-center rounded-full border border-primary/40 bg-primary/15 text-primary';
const GAME_RECONNECTING_TITLE_ROW =
  'inline-flex items-center justify-center gap-2';
const GAME_RECONNECTING_SPINNER = `${ICON_SM} text-primary motion-safe:animate-spin`;
const GAME_RECONNECTING_TITLE =
  'font-heading text-xl font-extrabold text-foreground sm:text-2xl';
const GAME_RECONNECTING_SUBTITLE = 'text-sm text-muted-foreground';
const GAME_DEBUG_BADGE =
  'absolute right-2 bottom-2 z-10 rounded border border-border bg-background/80 px-2 py-1 font-mono text-xs text-primary';
const GAME_COUNTDOWN_OVERLAY =
  'pointer-events-none absolute inset-0 z-10 flex items-center justify-center';
const GAME_COUNTDOWN_BADGE =
  'flex min-w-32 items-center justify-center rounded-2xl border border-border/80 bg-overlay px-8 py-5 shadow-2xl backdrop-blur-xs motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-200';
const GAME_COUNTDOWN_TEXT_BASE =
  'font-heading font-black tracking-wider uppercase select-none';
const GAME_COUNTDOWN_NUMBER = `${GAME_COUNTDOWN_TEXT_BASE} text-7xl text-primary [text-shadow:var(--countdown-number-glow)] sm:text-8xl`;
const GAME_COUNTDOWN_GO = `${GAME_COUNTDOWN_TEXT_BASE} text-6xl text-success-foreground [text-shadow:var(--countdown-go-glow)] sm:text-7xl`;
const GAME_SIDEBAR_STACK = 'flex min-w-0 flex-col gap-3';
const GAME_SIDEBAR_PANEL = `${CARD_BASE} p-3`;
const GAME_SIDEBAR_GRID =
  'grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4';
const GAME_SIDEBAR_RESPONSIVE_GRID = `${GAME_SIDEBAR_GRID} lg:flex lg:flex-col lg:gap-3`;
const GAME_SIDEBAR_GRID_PANEL = `${CARD_BASE} min-w-0 overflow-hidden p-3 sm:p-4`;
const GAME_SIDEBAR_HEADER = 'flex items-center justify-between';
const GAME_SIDEBAR_HEADING = `flex items-center gap-2 ${SECTION_SUBLABEL}`;
const GAME_SIDEBAR_GRID_HEADING =
  'flex min-w-0 items-center gap-1 text-[9px] font-semibold tracking-wider text-muted-foreground uppercase';
const GAME_SIDEBAR_COUNT = 'font-mono text-sm font-bold text-primary';
const GAME_ROSTER_ROW = `${INNER_BOX} flex items-center gap-2.5 px-2.5 py-2`;
const GAME_SIDEBAR_GRID_ROSTER_ROW = `${INNER_BOX} flex min-w-0 items-center gap-1 px-1 py-1`;
const GAME_SIDEBAR_GRID_COUNT = 'font-mono text-[10px] font-bold text-primary';
const GAME_PLAYER_NAME = 'block truncate text-xs font-semibold';
const GAME_SIDEBAR_GRID_PLAYER_AVATAR =
  'size-7 shrink-0 overflow-hidden rounded-full border-4';
const GAME_LOCAL_PLAYER =
  'text-primary text-[10px] font-semibold tracking-wider uppercase';
const GAME_STATS_GRID = 'mt-2 grid grid-cols-3 gap-2';
const GAME_SIDEBAR_GRID_STATS = 'mt-2 grid grid-cols-1 gap-2';
const GAME_STAT_CARD = `${INNER_BOX} px-1 py-2 text-center`;
const GAME_SIDEBAR_GRID_STAT_CARD = `${INNER_BOX} flex flex-col items-center gap-0.5 px-2 py-2 text-center`;
const GAME_STAT_FLASH = 'ring-2 ring-primary';
const GAME_STAT_VALUE =
  'font-mono text-lg leading-tight font-bold text-primary';
const GAME_SIDEBAR_GRID_STAT_VALUE =
  'font-mono text-sm leading-tight font-bold text-primary';
const GAME_STAT_LABEL =
  'text-muted-foreground text-[9px] font-semibold tracking-wider uppercase';
const GAME_SIDEBAR_GRID_STAT_LABEL =
  'text-muted-foreground text-[8px] font-semibold tracking-wider uppercase';
const GAME_LEGEND_ITEM = 'flex items-center gap-2.5 text-xs';
const GAME_SIDEBAR_GRID_LEGEND_ITEM =
  'flex min-w-0 items-center gap-1.5 text-[10px]';
const GAME_LEGEND_ICON =
  'h-5 w-5 shrink-0 rounded-sm border border-input object-cover';
const GAME_SIDEBAR_GRID_LEGEND_ICON =
  'h-4 w-4 shrink-0 rounded-sm border border-input object-cover';

/* Spectator mode */
const SPECTATOR_PAGE_LAYOUT =
  'flex w-full flex-col gap-3 p-0 sm:p-3 lg:min-h-0 lg:flex-1';
const SPECTATOR_HEADER_CARD =
  'flex-row flex-wrap items-center justify-between gap-3 px-4 py-3';
const SPECTATOR_HEADER_TITLE =
  'flex items-center gap-2 font-heading text-base font-bold text-foreground sm:text-lg';
const SPECTATOR_BODY_LAYOUT = 'flex min-h-0 flex-1 flex-col gap-3 lg:flex-row';
const SPECTATOR_ARENA_COLUMN = 'flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0';
const SPECTATOR_SCOREBOARD_PANEL = `${CARD_BASE} w-full shrink-0 p-3 lg:w-80 lg:overflow-y-auto xl:w-[28rem]`;
const SPECTATOR_SCOREBOARD_GRID =
  'mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1';
const SPECTATOR_SCOREBOARD_FOOTER =
  'mt-3 flex items-center justify-between gap-2';
const SPECTATOR_SCOREBOARD_LOADING =
  'mt-3 flex items-center gap-2 text-sm text-muted-foreground';
const SPECTATOR_SCOREBOARD_SPINNER = `${ICON_SM} shrink-0 text-primary motion-safe:animate-spin`;
const SPECTATOR_LIVE_BADGE =
  'border-destructive/40 bg-destructive/15 text-destructive-foreground';
const SPECTATOR_LIVE_TEXT = 'font-mono text-[10px] font-bold tracking-wider';
const SPECTATOR_ERROR_CARD = `${CARD_BASE} flex flex-col items-center gap-4 p-6 text-center`;
const SPECTATOR_ERROR_ACTIONS = 'flex flex-wrap justify-center gap-3';

/* Landing page */
const LANDING_BACKDROP =
  'pointer-events-none absolute inset-0 z-0 overflow-hidden select-none';
const LANDING_BACKDROP_IMAGE = 'h-full w-full object-cover object-center';
const LANDING_SCRIM_OVERLAY =
  'absolute inset-0 [background:var(--landing-scrim-overlay)]';
const LANDING_CONTENT =
  'relative z-10 flex w-full flex-1 items-center justify-center px-4 pt-16 pb-8 md:px-8 md:py-8';
const LANDING_GRID =
  'grid w-full max-w-4xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8';
const LANDING_BRAND_COL =
  'flex flex-col items-center text-center select-none lg:col-span-6 lg:items-start lg:text-left';
const LANDING_LOGO_WRAP =
  'relative mb-4 flex w-full items-center justify-center lg:justify-start';
const LANDING_LOGO =
  'h-28 max-w-full w-auto object-contain [filter:var(--landing-logo-shadow)] sm:h-38 lg:h-46';
const LANDING_BADGE =
  'border-primary/45 bg-background/70 text-primary mb-3 inline-flex w-fit max-w-full items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wider uppercase shadow-md backdrop-blur-sm';
const LANDING_SUBTITLE =
  'text-foreground/95 max-w-md text-sm leading-relaxed [text-shadow:var(--landing-text-shadow)] sm:text-base';
const LANDING_AUTH_COL = 'w-full min-w-0 lg:col-span-6';
const LANDING_AUTH_CARD = 'mx-auto w-full max-w-[26rem] p-5 sm:p-7';
const LANDING_TAB_LIST = 'mb-6 flex pb-1';
const LANDING_SWITCH_ROW = 'text-muted-foreground mt-5 text-center text-sm';

/* Lobby top banner */
const LOBBY_BANNER_CARD =
  'relative my-4 grid min-h-[220px] items-center gap-5 p-[clamp(1.1rem,4vw,2.5rem)] sm:my-6 sm:min-h-[250px] sm:gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(220px,0.9fr)]';
const LOBBY_BANNER_BACKDROP =
  'pointer-events-none absolute inset-0 [background:var(--banner-bg)]';
const LOBBY_BANNER_STATUS_WRAP =
  'relative z-20 flex justify-end sm:absolute sm:top-6 sm:right-6';
const LOBBY_BANNER_STATUS_PILL = `${INNER_BOX} text-secondary-foreground inline-flex items-center gap-2 px-3 py-2 text-[0.65rem] font-extrabold tracking-wider backdrop-blur-sm`;
const LOBBY_BANNER_STATUS_DOT = `${STATUS_DOT} h-[0.48rem] w-[0.48rem] shadow-[var(--status-dot-glow)]`;
const LOBBY_BANNER_STATUS_ONLINE = 'bg-success text-success';
const LOBBY_BANNER_STATUS_OFFLINE = 'bg-destructive text-destructive';
const LOBBY_BANNER_CONTENT = 'relative z-10 min-w-0';
const LOBBY_BANNER_HEADING =
  'mt-2 mb-3 text-3xl leading-tight tracking-normal break-words sm:text-4xl lg:text-5xl lg:leading-[1.08]';
const LOBBY_BANNER_USERNAME = 'text-primary not-italic';
const LOBBY_BANNER_DESCRIPTION = `${MUTED_TEXT} max-w-[520px] leading-relaxed`;
const LOBBY_BANNER_ART_WRAP =
  'relative w-[min(100%,370px)] justify-self-center select-none';
const LOBBY_BANNER_ART_GLOW =
  'bg-banner-art-glow pointer-events-none absolute inset-[12%] rounded-full blur-[100px]';
const LOBBY_BANNER_ART_IMAGE =
  'relative h-auto w-full object-contain [filter:var(--banner-art-shadow)]';

/* Matchmaking CTA card (Keycap style) */
const MATCHMAKING_CARD = 'flex flex-col items-center gap-2.5 p-4';
const MATCHMAKING_BUTTON = `${KEYCAP_BASE} h-auto min-h-12 w-full px-4 py-3 text-center text-xs font-black tracking-wider whitespace-normal uppercase sm:px-5 sm:text-sm disabled:active:translate-y-0 disabled:active:border-b-4`;
const MATCHMAKING_BUTTON_READY =
  'border-primary-keycap-edge bg-primary text-primary-foreground hover:bg-primary/90';
const MATCHMAKING_BUTTON_SEARCHING =
  'border-destructive-keycap-edge bg-destructive text-primary-foreground hover:bg-destructive/90';
const MATCHMAKING_SPINNER =
  'border-primary-foreground/35 border-t-primary-foreground mr-2 inline-block size-3.5 animate-spin rounded-full border-2 align-middle';
const MATCHMAKING_NOTICE_WARNING =
  'text-warning text-center text-xs font-medium';
const MATCHMAKING_NOTICE_HINT = 'text-primary text-center text-xs font-medium';

/* Lobby status card (4 fixed player slots) */
const LOBBY_STATUS_CARD = 'p-4 sm:p-5';
const LOBBY_STATUS_STACK = 'space-y-4';
const LOBBY_STATUS_HEADER = 'flex flex-wrap items-center justify-between gap-2';
const LOBBY_STATUS_TITLE_GROUP =
  'text-primary flex items-center gap-2 text-xs font-black tracking-wider uppercase';
const LOBBY_STATUS_COUNT = 'text-muted-foreground font-mono text-xs font-bold';
const LOBBY_STATUS_SLOTS_GRID = 'grid grid-cols-1 gap-2.5 sm:grid-cols-2';
const LOBBY_STATUS_SLOT_BASE =
  'flex min-h-24 min-w-0 items-center gap-2.5 rounded-xl px-3 py-2';
const LOBBY_STATUS_SLOT_OCCUPIED = `${LOBBY_STATUS_SLOT_BASE} ${INNER_BOX} border-b-2`;
const LOBBY_STATUS_SLOT_EMPTY = `${LOBBY_STATUS_SLOT_BASE} border-border/80 bg-background/30 border border-dashed`;
const LOBBY_STATUS_AVATAR_FRAME =
  'size-10 shrink-0 overflow-hidden rounded-full border-4';
const LOBBY_STATUS_AVATAR_EMPTY =
  'border-border text-muted-foreground/50 flex size-10 shrink-0 items-center justify-center rounded-full border border-dashed';
const LOBBY_STATUS_MEMBER_INFO = 'min-w-0 flex-1';
const LOBBY_STATUS_MEMBER_NAME =
  'text-foreground block truncate text-sm font-semibold';
const LOBBY_STATUS_MEMBER_META =
  'text-muted-foreground flex items-center gap-1.5 text-[11px]';
const LOBBY_STATUS_EMPTY_LABEL =
  'text-muted-foreground/60 block truncate text-xs font-medium';
const LOBBY_STATUS_CHAR_STAGE =
  'relative flex w-16 shrink-0 items-center justify-center pt-1.5 pb-2.5';
const LOBBY_STATUS_CHAR_GLOW =
  'pointer-events-none absolute inset-x-0 top-3 bottom-0 z-0 rounded-full blur-md';
const LOBBY_STATUS_CHAR_FLOOR_SHADOW =
  'pointer-events-none absolute inset-x-1.5 bottom-0 z-[5] h-3 rounded-full [background:var(--lobby-char-floor-shadow)] motion-safe:animate-[lobby-char-shadow-pulse_2.2s_ease-in-out_infinite]';
const LOBBY_STATUS_CHAR_SPRITE =
  'relative z-10 size-16 object-contain [filter:var(--lobby-char-shadow)] motion-safe:animate-[lobby-char-hop_2.2s_ease-in-out_infinite]';
const LOBBY_STATUS_CHAR_SPRITE_EMPTY =
  'relative z-10 size-16 object-contain opacity-20 grayscale';
const LOBBY_STATUS_LOADING =
  'flex min-h-56 flex-col items-center justify-center gap-4 text-center';

/* Lobby mode selector & settings color picker */
const LOBBY_MODE_OPTION =
  'group text-foreground relative flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border border-b-2 px-3 py-4 text-center transition-all disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0';
const LOBBY_MODE_OPTION_ACTIVE =
  'border-primary bg-primary/10 -translate-y-0.5 shadow-[var(--lobby-mode-active-shadow)]';
const LOBBY_MODE_OPTION_IDLE = `${INNER_BOX} hover:border-primary/45 hover:bg-background/80 hover:-translate-y-0.5`;
const LOBBY_MODE_ACTIVE_BADGE =
  'bg-primary/90 text-primary-foreground absolute top-2 right-2 rounded px-1.5 py-0.5 text-[0.52rem] font-black tracking-wider uppercase';
const LOBBY_MODE_ICON_PILL =
  'mb-2.5 flex size-10 items-center justify-center rounded-xl border transition-colors';
const LOBBY_MODE_ICON_PILL_ACTIVE =
  'border-primary/40 bg-primary/20 text-primary';
const LOBBY_MODE_ICON_PILL_IDLE =
  'border-border/80 bg-secondary/80 text-muted-foreground group-hover:text-foreground';
const LOBBY_MODE_TITLE = 'block text-xs font-black tracking-wider uppercase';
const LOBBY_MODE_SUBTITLE =
  'text-muted-foreground mt-1 block text-[0.68rem] leading-snug';
const LOBBY_MAP_OPTION = `relative flex items-center gap-3 p-2.5 sm:block ${BTN_OPTION}`;
const LOBBY_MAP_ART_FRAME =
  'bg-secondary relative h-16 w-24 shrink-0 overflow-hidden rounded-[0.4rem] sm:mb-2 sm:block sm:aspect-[1.5] sm:h-auto sm:w-full';
const LOBBY_MAP_ART_IMAGE = 'absolute inset-0 h-full w-full object-cover';
const LOBBY_MAP_ART_SCRIM =
  'from-background/55 via-background/5 absolute inset-0 bg-gradient-to-t to-transparent';
const LOBBY_MAP_INFO = 'min-w-0 flex-1';
const LOBBY_MAP_TITLE =
  'block truncate pr-14 text-[0.72rem] font-black tracking-wider sm:pr-0 sm:whitespace-normal';
const LOBBY_MAP_SUBTITLE =
  'text-muted-foreground mt-1 block text-[0.66rem] leading-snug sm:min-h-[2.1rem]';

const LOBBY_SETTINGS_COLOR_ROW = `mt-2.5 flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 ${INNER_BOX}`;
const LOBBY_SETTINGS_COLOR_LABEL =
  'text-secondary-foreground text-[0.68rem] font-bold tracking-wider';
const LOBBY_SETTINGS_COLOR_GROUP = 'flex items-center gap-2.5';
const LOBBY_SETTINGS_SWATCH =
  'focus-visible:ring-primary flex size-6 items-center justify-center rounded-full border-2 transition-transform focus-visible:ring-2 focus-visible:outline-none';
const LOBBY_SETTINGS_SWATCH_SELECTED =
  'ring-foreground ring-offset-background scale-110 ring-2 ring-offset-2';
const LOBBY_SETTINGS_SWATCH_IDLE =
  'cursor-pointer opacity-85 hover:scale-110 hover:opacity-100';
const LOBBY_SETTINGS_SWATCH_DISABLED = 'cursor-not-allowed opacity-25';
const LOBBY_SETTINGS_SWATCH_TAKEN_ICON = `text-background ${ICON_XS} stroke-[3]`;

/**
 * Single grouped token object. Import once per file: `import { UI } from ...`.
 */
export const UI = {
  shell: {
    page: 'flex w-full justify-center py-2 sm:px-4 sm:py-4',
    centeredPage:
      'flex min-h-screen w-full items-center justify-center bg-app-tiles px-4 py-8 font-sans text-foreground',
    container: 'w-full max-w-5xl space-y-8',
    containerCompact: 'w-full max-w-4xl space-y-8',
    bootScreen: 'bg-background fixed inset-0',
    stack: STACK,
    grid2: 'grid grid-cols-1 gap-6 sm:grid-cols-2',
    grid3: 'grid grid-cols-1 gap-4 sm:grid-cols-3',
    grid3Tight: GRID_THREE_TIGHT,
    detailGrid: DETAIL_GRID,
    detailGridFull: 'col-span-full',
  },
  chrome: {
    appFrame: APP_FRAME,
    publicFrame: PUBLIC_FRAME,
    header: HEADER_CHROME,
    headerPublic: HEADER_PUBLIC,
    headerPublicFloating: HEADER_PUBLIC_FLOATING,
    headerPublicLogoWrap: HEADER_PUBLIC_LOGO_WRAP,
    headerLogoWrap: HEADER_LOGO_WRAP,
    headerLogoButton: HEADER_LOGO_BUTTON,
    headerLogoLine: HEADER_LOGO_LINE,
    drawerHeader: DRAWER_HEADER,
    drawerCloseBtn: DRAWER_CLOSE_BTN,
    drawerLogoLine: DRAWER_LOGO_LINE,
    publicMain: PUBLIC_MAIN,
    publicMainFullBleed: PUBLIC_MAIN_FULL_BLEED,
    footer: FOOTER_CHROME,
    footerNav: FOOTER_NAV,
    drawer: DRAWER_PANEL,
    navLink: NAV_LINK,
    dropdown:
      'animate-in fade-in absolute right-0 z-50 mt-2 w-48 rounded-xl border border-border bg-surface-elevated py-1.5 shadow-2xl duration-150',
    dropdownItem:
      'flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-secondary-foreground transition-colors hover:bg-muted hover:text-foreground',
    langTrigger: LANG_TRIGGER,
    langIcon: LANG_ICON,
    langMenu: LANG_MENU,
    langOption: LANG_OPTION,
  },
  nav: {
    link: NAV_LINK,
    linkActive: NAV_LINK_ACTIVE,
    drawerLink: NAV_LINK,
    iconBtn: NAV_ICON_BTN,
    footerLink: FOOTER_LINK,
  },
  overlay: {
    backdrop: OVERLAY_BACKDROP,
    drawerPanel: DRAWER_PANEL,
  },
  card: {
    base: CARD_BASE,
    header: HEADER_CARD,
    headerCornerAction: HEADER_CORNER_ACTION,
    section: SECTION_CARD,
    sectionLarge: SECTION_CARD_LARGE,
    highlight: HIGHLIGHT_CARD,
    inner: INNER_BOX,
    innerPadded: INNER_BOX_PADDED,
    interactive: INTERACTIVE_CARD,
    profileRow: PROFILE_ROW,
    lobbyRow: LOBBY_ROW,
    incoming: INCOMING_CARD,
    incomingProfile: INCOMING_CARD_PROFILE,
    friendLobby: 'flex flex-col gap-3 p-4 sm:p-5',
    friendProfile: 'flex flex-col gap-4 p-4 sm:p-6 md:p-8',
  },
  badge: {
    pill: PILL_BADGE,
    header: HEADER_BADGE,
    metaRow: META_ROW,
    metaPill: META_PILL,
    metaPillMono: META_PILL_MONO,
    metaLink: META_LINK,
    tag: TAG_CHIP,
    type: TYPE_BADGE,
    status: STATUS_PILL,
    statusOnline: STATUS_ONLINE,
    statusOffline: STATUS_OFFLINE,
    statusBlocked: STATUS_BLOCKED,
  },
  text: {
    pageTitle: PAGE_TITLE,
    pageSubtitle: PAGE_SUBTITLE,
    sectionTitle: SECTION_TITLE,
    sublabel: SECTION_SUBLABEL,
    fieldLabel: FORM_LABEL,
    microLabel: HINT_TEXT,
    body: SECTION_TEXT,
    formTitle: FORM_TITLE,
    formSubtitle: FORM_SUBTITLE,
    hint: HINT_TEXT,
    optionHint: OPTION_HINT,
    eyebrow: EYEBROW_TEXT,
    center: CENTER_TEXT,
    muted: MUTED_TEXT,
    small: SMALL_MUTED_TEXT,
    value: VALUE_TEXT,
    friendTitleLobby: FRIEND_TITLE_LOBBY,
    friendTitleProfile: FRIEND_TITLE_PROFILE,
    friendName: FRIEND_NAME,
    friendMeta: FRIEND_META,
    sublabelRow: SUBLABEL_ROW,
  },
  list: {
    ul: BULLET_LIST,
    li: BULLET_ITEM,
    icon: BULLET_ICON,
    highlightHeader: HIGHLIGHT_HEADER,
    highlightTitle: HIGHLIGHT_TITLE,
    friendsScroll: FRIEND_LIST_SCROLL,
    profileEmpty: PROFILE_LIST_EMPTY,
    friendsScrollShort: 'max-h-64',
    friendsScrollTall: 'max-h-96',
    socialGrid: SOCIAL_GRID,
  },
  form: {
    stack: 'space-y-3',
    fieldGroup: 'flex w-full flex-col gap-5',
    container: FORM_CONTAINER,
    label: FORM_LABEL,
    inputIcon: INPUT_ICON,
    inputWithIcon: INPUT_WITH_ICON,
    inputWithIcons: INPUT_WITH_ICONS,
    divider: FORM_DIVIDER,
    dividerLine: FORM_DIVIDER_LINE,
    dividerLabel: FORM_DIVIDER_LABEL,
  },
  feedback: {
    error: ALERT_ERROR,
    success: ALERT_SUCCESS,
    banner: ALERT_BANNER,
    dot: STATUS_DOT,
    inlineError: INLINE_ERROR,
    inlineSuccess: INLINE_SUCCESS,
  },
  table: {
    wrapper: TABLE_WRAPPER,
    base: TABLE_BASE,
    head: TABLE_HEAD,
    row: TABLE_ROW,
    cell: TABLE_CELL,
    cellRight: TABLE_CELL_RIGHT,
    dividerList: TABLE_DIVIDER_LIST,
  },
  avatar: {
    sm: AVATAR_SM,
    md: AVATAR_MD,
    lg: AVATAR_LG,
    full: AVATAR_FULL,
    chat: AVATAR_CHAT,
    statusDot: AVATAR_STATUS_DOT,
    uploader: AVATAR_UPLOADER,
    uploadFrame: AVATAR_UPLOAD_FRAME,
    uploadImage: AVATAR_UPLOAD_IMAGE,
    uploadButton: AVATAR_UPLOAD_BUTTON,
    uploadError: AVATAR_UPLOAD_ERROR,
    fallback:
      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-input bg-secondary text-xs font-bold text-muted-foreground',
  },
  row: {
    item: ROW_ITEM,
    itemRoomy: ROW_ITEM_ROOMY,
    interactive: ROW_INTERACTIVE,
    header: ROW_HEADER,
    actions: ROW_ACTIONS,
    friendItem: ROW_FRIEND_ITEM,
    friendActions: ROW_FRIEND_ACTIONS,
    sectionLabel: ROW_SECTION_LABEL,
    dividerList: TABLE_DIVIDER_LIST,
    friendHeaderLobby:
      'flex items-center justify-between border-b border-border pb-2',
    friendHeaderProfile:
      'flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-4',
  },
  btn: {
    primary: BTN_PRIMARY,
    secondary: BTN_SECONDARY,
    ghost: BTN_GHOST,
    danger: BTN_DANGER,
    success: BTN_SUCCESS,
    chip: BTN_CHIP,
    chipActive: BTN_PRIMARY,
    submit: BTN_SUBMIT,
    oauth: BTN_OAUTH,
    link: BTN_LINK,
    tab: BTN_TAB,
    tabActive: BTN_TAB_ACTIVE,
    tabInactive: BTN_TAB_INACTIVE,
    action: BTN_ACTION,
    smSave: BTN_SM_SAVE,
    smGhost: BTN_SM_GHOST,
    iconGhost: BTN_ICON_GHOST,
    iconDanger: BTN_ICON_DANGER,
    block: BTN_BLOCK,
    unblock: BTN_UNBLOCK,
    option: BTN_OPTION,
    optionActive: BTN_OPTION_ACTIVE,
    social: SOCIAL_LINK,
  },
  icon: {
    xs: ICON_XS,
    sm: ICON_SM,
    md: ICON_MD,
    lg: ICON_LG,
    spinner: ICON_SPINNER,
  },
  keycap: {
    base: KEYCAP_BASE,
    standard: KEYCAP_STANDARD,
    wide: KEYCAP_WIDE,
    accent: KEYCAP_ACCENT,
  },
  game: {
    viewportCompactLayout: GAME_VIEWPORT_COMPACT_LAYOUT,
    viewportLayout: GAME_VIEWPORT_LAYOUT,
    viewportColumn: GAME_VIEWPORT_COLUMN,
    viewportSidebar: GAME_VIEWPORT_SIDEBAR,
    viewportCompactSidebar: GAME_VIEWPORT_COMPACT_SIDEBAR,
    viewportFullscreenLayout: GAME_VIEWPORT_FULLSCREEN_LAYOUT,
    viewportFullscreenColumn: GAME_VIEWPORT_FULLSCREEN_COLUMN,
    viewportFullscreenSidebar: GAME_VIEWPORT_FULLSCREEN_SIDEBAR,
    viewportFrame: GAME_VIEWPORT_FRAME,
    viewportCompact: GAME_VIEWPORT_COMPACT,
    viewportMatch: GAME_VIEWPORT_MATCH,
    viewportFullscreen: GAME_VIEWPORT_FULLSCREEN,
    loadingOverlay: GAME_LOADING_OVERLAY,
    loadingSpinner: GAME_LOADING_SPINNER,
    loadingText: GAME_LOADING_TEXT,
    failureOverlay: GAME_FAILURE_OVERLAY,
    failureTitle: GAME_FAILURE_TITLE,
    failureDescription: GAME_FAILURE_DESCRIPTION,
    overlayActions: GAME_OVERLAY_ACTIONS,
    endOverlay: GAME_END_OVERLAY,
    matchAlertOverlay: GAME_MATCH_ALERT_OVERLAY,
    reconnectingOverlay: GAME_RECONNECTING_OVERLAY,
    reconnectingCard: GAME_RECONNECTING_CARD,
    reconnectingIconWrap: GAME_RECONNECTING_ICON_WRAP,
    reconnectingTitleRow: GAME_RECONNECTING_TITLE_ROW,
    reconnectingSpinner: GAME_RECONNECTING_SPINNER,
    reconnectingTitle: GAME_RECONNECTING_TITLE,
    reconnectingSubtitle: GAME_RECONNECTING_SUBTITLE,
    debugBadge: GAME_DEBUG_BADGE,
    countdownOverlay: GAME_COUNTDOWN_OVERLAY,
    countdownBadge: GAME_COUNTDOWN_BADGE,
    countdownNumber: GAME_COUNTDOWN_NUMBER,
    countdownGo: GAME_COUNTDOWN_GO,
    sidebarStack: GAME_SIDEBAR_STACK,
    sidebarPanel: GAME_SIDEBAR_PANEL,
    sidebarGrid: GAME_SIDEBAR_GRID,
    sidebarResponsiveGrid: GAME_SIDEBAR_RESPONSIVE_GRID,
    sidebarGridPanel: GAME_SIDEBAR_GRID_PANEL,
    sidebarHeader: GAME_SIDEBAR_HEADER,
    sidebarHeading: GAME_SIDEBAR_HEADING,
    sidebarGridHeading: GAME_SIDEBAR_GRID_HEADING,
    sidebarCount: GAME_SIDEBAR_COUNT,
    sidebarGridCount: GAME_SIDEBAR_GRID_COUNT,
    rosterRow: GAME_ROSTER_ROW,
    sidebarGridRosterRow: GAME_SIDEBAR_GRID_ROSTER_ROW,
    playerName: GAME_PLAYER_NAME,
    sidebarGridPlayerAvatar: GAME_SIDEBAR_GRID_PLAYER_AVATAR,
    localPlayer: GAME_LOCAL_PLAYER,
    statsGrid: GAME_STATS_GRID,
    sidebarGridStats: GAME_SIDEBAR_GRID_STATS,
    statCard: GAME_STAT_CARD,
    sidebarGridStatCard: GAME_SIDEBAR_GRID_STAT_CARD,
    statFlash: GAME_STAT_FLASH,
    statValue: GAME_STAT_VALUE,
    sidebarGridStatValue: GAME_SIDEBAR_GRID_STAT_VALUE,
    statLabel: GAME_STAT_LABEL,
    sidebarGridStatLabel: GAME_SIDEBAR_GRID_STAT_LABEL,
    legendItem: GAME_LEGEND_ITEM,
    sidebarGridLegendItem: GAME_SIDEBAR_GRID_LEGEND_ITEM,
    legendIcon: GAME_LEGEND_ICON,
    sidebarGridLegendIcon: GAME_SIDEBAR_GRID_LEGEND_ICON,
  },
  spectator: {
    pageLayout: SPECTATOR_PAGE_LAYOUT,
    headerCard: SPECTATOR_HEADER_CARD,
    headerTitle: SPECTATOR_HEADER_TITLE,
    bodyLayout: SPECTATOR_BODY_LAYOUT,
    arenaColumn: SPECTATOR_ARENA_COLUMN,
    scoreboardPanel: SPECTATOR_SCOREBOARD_PANEL,
    scoreboardGrid: SPECTATOR_SCOREBOARD_GRID,
    scoreboardFooter: SPECTATOR_SCOREBOARD_FOOTER,
    scoreboardLoading: SPECTATOR_SCOREBOARD_LOADING,
    scoreboardSpinner: SPECTATOR_SCOREBOARD_SPINNER,
    liveBadge: SPECTATOR_LIVE_BADGE,
    liveText: SPECTATOR_LIVE_TEXT,
    errorCard: SPECTATOR_ERROR_CARD,
    errorActions: SPECTATOR_ERROR_ACTIONS,
  },
  landing: {
    backdrop: LANDING_BACKDROP,
    backdropImage: LANDING_BACKDROP_IMAGE,
    scrimOverlay: LANDING_SCRIM_OVERLAY,
    content: LANDING_CONTENT,
    grid: LANDING_GRID,
    brandCol: LANDING_BRAND_COL,
    logoWrap: LANDING_LOGO_WRAP,
    logo: LANDING_LOGO,
    badge: LANDING_BADGE,
    subtitle: LANDING_SUBTITLE,
    authCol: LANDING_AUTH_COL,
    authCard: LANDING_AUTH_CARD,
    tabList: LANDING_TAB_LIST,
    switchRow: LANDING_SWITCH_ROW,
  },
  lobbyBanner: {
    card: LOBBY_BANNER_CARD,
    backdrop: LOBBY_BANNER_BACKDROP,
    statusWrap: LOBBY_BANNER_STATUS_WRAP,
    statusPill: LOBBY_BANNER_STATUS_PILL,
    statusDot: LOBBY_BANNER_STATUS_DOT,
    statusOnline: LOBBY_BANNER_STATUS_ONLINE,
    statusOffline: LOBBY_BANNER_STATUS_OFFLINE,
    content: LOBBY_BANNER_CONTENT,
    heading: LOBBY_BANNER_HEADING,
    username: LOBBY_BANNER_USERNAME,
    description: LOBBY_BANNER_DESCRIPTION,
    artWrap: LOBBY_BANNER_ART_WRAP,
    artGlow: LOBBY_BANNER_ART_GLOW,
    artImage: LOBBY_BANNER_ART_IMAGE,
  },
  matchmaking: {
    card: MATCHMAKING_CARD,
    button: MATCHMAKING_BUTTON,
    buttonReady: MATCHMAKING_BUTTON_READY,
    buttonSearching: MATCHMAKING_BUTTON_SEARCHING,
    spinner: MATCHMAKING_SPINNER,
    noticeWarning: MATCHMAKING_NOTICE_WARNING,
    noticeHint: MATCHMAKING_NOTICE_HINT,
  },
  lobbyStatus: {
    card: LOBBY_STATUS_CARD,
    stack: LOBBY_STATUS_STACK,
    header: LOBBY_STATUS_HEADER,
    titleGroup: LOBBY_STATUS_TITLE_GROUP,
    count: LOBBY_STATUS_COUNT,
    slotsGrid: LOBBY_STATUS_SLOTS_GRID,
    slotOccupied: LOBBY_STATUS_SLOT_OCCUPIED,
    slotEmpty: LOBBY_STATUS_SLOT_EMPTY,
    avatarFrame: LOBBY_STATUS_AVATAR_FRAME,
    avatarEmpty: LOBBY_STATUS_AVATAR_EMPTY,
    memberInfo: LOBBY_STATUS_MEMBER_INFO,
    memberName: LOBBY_STATUS_MEMBER_NAME,
    memberRole: LOBBY_STATUS_MEMBER_META,
    emptyLabel: LOBBY_STATUS_EMPTY_LABEL,
    charStage: LOBBY_STATUS_CHAR_STAGE,
    charGlow: LOBBY_STATUS_CHAR_GLOW,
    charFloorShadow: LOBBY_STATUS_CHAR_FLOOR_SHADOW,
    charSprite: LOBBY_STATUS_CHAR_SPRITE,
    charSpriteEmpty: LOBBY_STATUS_CHAR_SPRITE_EMPTY,
    loading: LOBBY_STATUS_LOADING,
  },
  lobbyMode: {
    option: LOBBY_MODE_OPTION,
    optionActive: LOBBY_MODE_OPTION_ACTIVE,
    optionIdle: LOBBY_MODE_OPTION_IDLE,
    activeBadge: LOBBY_MODE_ACTIVE_BADGE,
    iconPill: LOBBY_MODE_ICON_PILL,
    iconPillActive: LOBBY_MODE_ICON_PILL_ACTIVE,
    iconPillIdle: LOBBY_MODE_ICON_PILL_IDLE,
    title: LOBBY_MODE_TITLE,
    subtitle: LOBBY_MODE_SUBTITLE,
  },
  lobbyMap: {
    option: LOBBY_MAP_OPTION,
    artFrame: LOBBY_MAP_ART_FRAME,
    artImage: LOBBY_MAP_ART_IMAGE,
    artScrim: LOBBY_MAP_ART_SCRIM,
    info: LOBBY_MAP_INFO,
    title: LOBBY_MAP_TITLE,
    subtitle: LOBBY_MAP_SUBTITLE,
  },
  lobbySettings: {
    colorRow: LOBBY_SETTINGS_COLOR_ROW,
    colorLabel: LOBBY_SETTINGS_COLOR_LABEL,
    colorGroup: LOBBY_SETTINGS_COLOR_GROUP,
    swatch: LOBBY_SETTINGS_SWATCH,
    swatchSelected: LOBBY_SETTINGS_SWATCH_SELECTED,
    swatchIdle: LOBBY_SETTINGS_SWATCH_IDLE,
    swatchDisabled: LOBBY_SETTINGS_SWATCH_DISABLED,
    swatchTakenIcon: LOBBY_SETTINGS_SWATCH_TAKEN_ICON,
  },
  link: {
    profileRow: LINK_PROFILE_ROW,
    profileName: LINK_PROFILE_NAME,
    chatName: LINK_CHAT_NAME,
    chatAvatar: LINK_CHAT_AVATAR,
    inline: LINK_INLINE,
  },
  ui: {
    card: UI_CARD,
    input: UI_INPUT,
    textarea: UI_TEXTAREA,
    bubble: UI_BUBBLE,
    bubbleGroup: UI_BUBBLE_GROUP,
    messageGroup: UI_MESSAGE_GROUP,
    messageMeta: UI_MESSAGE_META,
    bubbleContent: UI_BUBBLE_CONTENT,
    dialogOverlay: UI_DIALOG_OVERLAY,
    dialogContent: UI_DIALOG_CONTENT,
    dialogHeader: UI_DIALOG_HEADER,
    dialogTitle: UI_DIALOG_TITLE,
    dialogDescription: UI_DIALOG_DESCRIPTION,
    dialogFooter: UI_DIALOG_FOOTER,
    label: UI_LABEL,
  },
} as const;
