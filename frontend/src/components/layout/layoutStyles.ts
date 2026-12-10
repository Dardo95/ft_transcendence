/**
 * Theme-bound UI design tokens wired to the rgba() CSS variables in src/index.css.
 * Plain Tailwind strings only: no wrapper components, no stylesheets.
 * Every visual surface resolves through the semantic tokens mapped in @theme inline
 * so pages, primitives, and the in-match HUD share one source of truth.
 *
 * Only genuinely reused base primitives live as top-level `const`s;
 * single-use tokens are written directly inside `UI`.
 * Category: UI Design Tokens
 */

/* Shared base primitives (reused across multiple tokens) */
const APP_FRAME =
  'flex min-h-screen flex-col justify-between overflow-x-clip bg-app-tiles font-sans text-foreground';
const MAIN_FRAME =
  'flex w-full grow flex-col items-center px-4 py-3 md:px-8 md:py-5';
const DRAWER_PANEL =
  'relative z-10 flex w-72 max-w-[80vw] flex-col justify-between border-r border-border bg-background p-6 shadow-2xl';
const NAV_LINK =
  'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-tertiary-foreground transition-colors hover:bg-muted hover:text-foreground';
const NAV_ICON_BTN =
  'text-muted-foreground hover:bg-muted hover:text-foreground';
const OVERLAY_BACKDROP =
  'fixed inset-0 bg-overlay backdrop-blur-sm transition-opacity';

const CARD_BASE =
  'rounded-2xl border border-border bg-card/90 text-card-foreground shadow-lg backdrop-blur-sm';
const HEADER_CARD_BASE = `relative ${CARD_BASE} [background:var(--header-card-bg)] text-center shadow-xl`;
const SECTION_CARD = `${CARD_BASE} p-4 transition-colors hover:border-input sm:p-6`;
const INNER_BOX = 'rounded-xl border border-border/80 bg-background/60';

const PILL_BADGE =
  'inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wider text-primary uppercase';
const PILL_SECONDARY_BADGE =
  'inline-flex w-fit items-center gap-2 rounded-full border border-secondary/35 bg-secondary/10 px-3 py-1 text-xs font-semibold tracking-wider text-secondary uppercase';
const META_PILL =
  'rounded-lg border border-input bg-tertiary/80 px-3 py-1.5 font-medium text-tertiary-foreground';

const SECTION_TITLE = 'mb-2.5 font-heading text-lg font-bold text-foreground';
const SECTION_SUBLABEL =
  'text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';
const SUBLABEL_ROW = `flex items-center gap-2 ${SECTION_SUBLABEL}`;
const LOBBY_CARD_TITLE =
  'text-foreground inline-flex items-center gap-2 text-xs font-black tracking-wider uppercase';
const NOTIF_ITEM_BASE =
  'rounded-lg border border-border/80 border-l-[3px] bg-background/70 px-3 py-2.5 text-xs';
const FORM_LABEL = `block ${SECTION_SUBLABEL}`;
const HINT_TEXT =
  'text-muted-foreground text-[0.68rem] font-medium tracking-normal';
const MUTED_TEXT = 'text-muted-foreground text-sm';

const INLINE_ERROR = 'text-destructive text-xs font-medium';
const STATUS_DOT = 'inline-block size-2 shrink-0 rounded-full';

const TABLE_CELL = 'px-4 py-3';
const TABLE_DIVIDER_LIST = 'divide-border/60 divide-y';

const AVATAR_BASE =
  'shrink-0 rounded-full border border-input bg-tertiary object-cover';

const FOCUS_RING =
  'focus-visible:ring-ring/50 focus-visible:ring-2 focus-visible:outline-none';
const BTN_PRIMARY = 'bg-primary text-primary-foreground hover:bg-primary/80';
const BTN_OPTION = `text-foreground hover:border-foreground/45 min-w-0 cursor-pointer rounded-xl border text-left transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 ${FOCUS_RING}`;
const LINK_HOVER = 'transition-opacity hover:opacity-80';

const ICON_XS = 'size-3.5';
const ICON_SM = 'size-4';
const ICON_MD = 'size-5';
const ICON_BOX_BASE =
  'flex size-9 shrink-0 items-center justify-center rounded-lg border';
const MEMBER_AVATAR_BASE =
  'bg-tertiary relative size-13 shrink-0 overflow-hidden rounded-full border-2 p-0.5';
const MEMBER_ROLE_BASE =
  'border-input bg-tertiary inline-block rounded-md border px-2 py-0.5 text-xs font-medium';
const FRIEND_ACTION_BTN =
  'border-input bg-card h-7 w-7 cursor-pointer p-0 text-xs';

const UI_BUBBLE_GROUP = 'flex min-w-0 flex-col gap-2';
const KEYCAP_BASE =
  'inline-flex select-none items-center justify-center rounded-lg border border-b-4 font-mono text-xs font-bold tracking-wider shadow-sm transition-transform active:translate-y-0.5 active:border-b-2';

const GAME_VIEWPORT_COMPACT_LAYOUT = 'flex w-full flex-col gap-3';
const GAME_VIEWPORT_COMPACT_SIDEBAR = 'w-full shrink-0';
const GAME_VIEWPORT_COMPACT =
  'rounded-xl border-2 border-primary/50 shadow-[var(--game-viewport-shadow)] h-[70vh] min-h-[320px]';
const GAME_COUNTDOWN_TEXT_BASE =
  'font-heading font-black tracking-wider uppercase select-none';
const GAME_SIDEBAR_GRID =
  'grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4';
const LOBBY_STATUS_SLOT_BASE =
  'flex min-h-20 min-w-0 items-center gap-2.5 rounded-xl px-3 py-1.5';

const HUD_PANEL = 'rounded-lg border border-border bg-card/90 shadow-lg';
const GAME_TOPBAR_BASE =
  'shrink-0 rounded-xl border px-3 py-2.5 text-foreground shadow-xl sm:px-4 sm:py-3';
const HUD_PLAYER_CARD_BASE = `px-3 py-2 text-foreground ${HUD_PANEL}`;
const HUD_BUTTON =
  'h-9 gap-2 rounded-md border-1 border-border bg-card px-3 font-black text-muted-foreground transition-none hover:border-border hover:bg-muted hover:text-foreground focus:ring-0 focus-visible:ring-0 sm:px-4';
const HUD_VALUE = 'font-mono font-bold text-foreground uppercase';

/**
 * Single grouped token object. Import once per file: `import { UI } from ...`.
 */
export const UI = {
  shell: {
    page: 'flex w-full justify-center sm:px-4',
    centeredPage:
      'flex min-h-screen w-full items-center justify-center bg-app-tiles px-4 py-8 font-sans text-foreground',
    container: 'w-full max-w-5xl space-y-8',
    containerMedium: 'w-full max-w-5xl space-y-5',
    containerTight: 'w-full max-w-5xl space-y-4',
    containerCompact: 'w-full max-w-4xl space-y-8',
    bootScreen: 'bg-background fixed inset-0',
    stack: 'grid min-w-0 content-start gap-3',
    lobbyGrid:
      'grid items-start gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(310px,0.8fr)] lg:items-stretch',
    lobbySocialColumn: 'relative flex min-w-0 flex-col gap-3 lg:min-h-[540px]',
    lobbySocialInner: 'flex min-w-0 flex-col gap-3 lg:absolute lg:inset-0',
    grid2: 'grid grid-cols-1 gap-6 sm:grid-cols-2',
    grid2Medium: 'grid grid-cols-1 gap-4 sm:grid-cols-2',
    grid2Tight: 'grid grid-cols-1 gap-3 sm:grid-cols-2',
    grid3: 'grid grid-cols-1 gap-4 sm:grid-cols-3',
    grid3Tight: 'grid grid-cols-1 gap-2.5 sm:grid-cols-3',
    detailGrid: 'mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3',
    detailGridFull: 'col-span-full',
    // Three compact columns on phones; tablets and desktops keep detailGrid.
    statsGrid:
      'mt-4 grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3',
  },
  chrome: {
    appFrame: APP_FRAME,
    publicFrame: `relative ${APP_FRAME} overflow-x-hidden`,
    header:
      'sticky top-0 z-40 flex w-full items-center justify-between gap-2 border-b border-border bg-background/90 px-3 py-2 backdrop-blur-md md:px-4',
    headerPublic:
      'relative z-10 flex w-full items-center justify-between gap-4 bg-transparent px-4 py-2 sm:px-6 md:px-8',
    headerPublicFloating:
      'pointer-events-none absolute top-0 right-0 left-0 z-20 flex w-full items-center justify-end bg-transparent px-4 py-3 [&>*]:pointer-events-auto',
    headerPublicLogoWrap: 'flex min-w-0 items-center',
    headerLogoWrap:
      'flex min-w-0 flex-1 items-center justify-center sm:pointer-events-none sm:absolute sm:inset-0 sm:flex-none',
    headerLogoButton:
      'inline-flex max-w-full cursor-pointer items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:pointer-events-auto',
    headerLogoLine:
      'block h-auto max-h-6 w-auto max-w-full object-contain sm:h-[28.8px] sm:max-h-none md:h-[33.6px]',
    drawerHeader:
      'border-border flex items-center justify-center border-b pt-5 pb-4',
    drawerCloseBtn: `absolute top-3 right-3 ${NAV_ICON_BTN}`,
    drawerLogoLine: 'block h-[28.8px] w-auto max-w-full object-contain',
    appMain: MAIN_FRAME,
    publicMain: MAIN_FRAME,
    publicMainFullBleed:
      'relative flex w-full grow flex-col items-center justify-center',
    footer:
      'z-10 w-full border-t border-border bg-background/80 px-4 py-2.5 text-center text-sm text-muted-foreground backdrop-blur-sm',
    footerNav:
      'flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6',
    footerSepPrimary: 'text-primary',
    footerSepSecondary: 'text-secondary',
    drawer: DRAWER_PANEL,
    navLink: NAV_LINK,
    dropdown:
      'w-48 rounded-xl border border-border bg-surface-elevated p-0 py-1.5 shadow-2xl',
    dropdownItem:
      'flex w-full cursor-pointer items-center gap-2 rounded-none px-4 py-2 text-left text-sm text-tertiary-foreground transition-colors hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground',
    dropdownDangerItem:
      'flex w-full cursor-pointer items-center gap-2 rounded-none px-4 py-2 text-left text-sm font-bold text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive',
    langTrigger:
      'border-border bg-card text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground data-[state=open]:border-secondary data-[state=open]:bg-secondary data-[state=open]:text-secondary-foreground gap-1.5 px-2.5 font-black sm:gap-2 sm:px-4',
    langIcon: `text-secondary group-data-[state=open]/button:text-secondary-foreground ${ICON_SM}`,
    langMenu:
      'border-border bg-card flex min-w-0 flex-row items-center gap-1 px-1',
    langOption:
      'cursor-pointer justify-center rounded-md px-3 py-1.5 text-xs font-bold tracking-widest uppercase transition-colors focus:bg-muted focus:text-foreground',
    langOptionActive:
      'cursor-pointer justify-center rounded-md bg-secondary px-3 py-1.5 text-xs font-bold tracking-widest text-secondary-foreground uppercase transition-colors hover:bg-secondary/90 focus:bg-secondary/90 focus:text-secondary-foreground',
  },
  nav: {
    link: NAV_LINK,
    linkActive: 'bg-muted text-foreground',
    drawerLink: NAV_LINK,
    iconBtn: NAV_ICON_BTN,
    footerLink: 'hover:text-foreground transition-colors',
  },
  overlay: {
    backdrop: OVERLAY_BACKDROP,
    drawerPanel: DRAWER_PANEL,
  },
  card: {
    base: CARD_BASE,
    header: `${HEADER_CARD_BASE} p-5 sm:p-8`,
    headerCompact: `${HEADER_CARD_BASE} px-5 py-3 sm:px-6 sm:py-3.5`,
    headerCornerAction:
      'mt-3 gap-2 self-center sm:absolute sm:right-4 sm:bottom-4 sm:mt-0 hover:border-secondary/60 hover:bg-secondary/10 dark:hover:border-secondary/60 dark:hover:bg-secondary/10 hover:[&_svg]:text-secondary [&_svg]:transition-colors',
    section: SECTION_CARD,
    sectionCompact: `${CARD_BASE} p-3.5 transition-colors hover:border-input`,
    sectionLarge: `${SECTION_CARD} md:p-8`,
    highlight: `${CARD_BASE} p-5`,
    inner: INNER_BOX,
    innerPadded: `${INNER_BOX} p-3.5`,
    statTile: `${INNER_BOX} min-w-0 p-2.5 sm:p-3.5`,
    interactive: `${CARD_BASE} transition-colors hover:border-input hover:bg-card`,
    profileRow: `${INNER_BOX} p-3.5`,
    lobbyRow: 'rounded-xl border border-input bg-background/40 p-2.5',
    incoming: `${NOTIF_ITEM_BASE} border-l-primary space-y-2 text-foreground`,
    incomingSecondary: `${NOTIF_ITEM_BASE} border-l-secondary space-y-2 text-foreground`,
    incomingProfile: `space-y-2 border-l-[3px] border-l-primary p-3.5 text-foreground ${INNER_BOX}`,
    incomingProfileSecondary: `space-y-2 border-l-[3px] border-l-secondary p-3.5 text-foreground ${INNER_BOX}`,
    friendLobby: 'flex flex-col gap-2.5 p-3',
    friendProfile: 'flex flex-col gap-4 p-4 sm:p-6 md:p-8',
    feature: `${INNER_BOX} flex flex-col gap-2 p-3.5 sm:p-4`,
  },
  badge: {
    pill: PILL_BADGE,
    pillSecondary: PILL_SECONDARY_BADGE,
    header: `mb-2 self-center ${PILL_BADGE}`,
    headerSecondary: `mb-2 self-center ${PILL_SECONDARY_BADGE}`,
    metaRow: 'mt-5 flex flex-wrap items-center justify-center gap-3 text-xs',
    metaPill: META_PILL,
    metaPillMono: `${META_PILL} max-w-full font-mono break-all`,
    metaLink:
      'inline-flex items-center gap-1.5 rounded-lg border border-input bg-tertiary/80 px-3 py-1.5 font-semibold text-primary transition-colors hover:border-primary/45 hover:bg-tertiary',
    metaLinkSecondary:
      'inline-flex items-center gap-1.5 rounded-lg border border-input bg-tertiary/80 px-3 py-1.5 font-semibold text-secondary transition-colors hover:border-secondary/45 hover:bg-tertiary',
    tag: 'inline-flex items-center rounded-full border border-input bg-tertiary px-3 py-1 text-xs font-semibold text-tertiary-foreground',
    type: 'inline-block rounded border px-2 py-0.5 text-xs font-semibold',
    typePrimary: 'border-primary/30 bg-primary/10 text-primary',
    typeSecondary: 'border-secondary/30 bg-secondary/10 text-secondary',
    typeAccent: 'border-accent/30 bg-accent/10 text-accent',
    typeMuted: 'border-input bg-tertiary text-tertiary-foreground',
    typeSuccess: 'border-success/30 bg-success/10 text-success-foreground',
    typeDanger:
      'border-destructive/30 bg-destructive/10 text-destructive-foreground',
    status:
      'inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs leading-none font-semibold',
    statusOnline: 'border-success/40 bg-success/15 text-success-foreground',
    statusInGame: 'border-accent/40 bg-accent/15 text-accent',
    statusOffline: 'border-input bg-tertiary text-muted-foreground',
    statusBlocked:
      'border-destructive/40 bg-destructive/15 text-destructive-foreground',
    iconBoxPrimary: `${ICON_BOX_BASE} border-primary/30 bg-primary/10 text-primary`,
    iconBoxSecondary: `${ICON_BOX_BASE} border-secondary/35 bg-secondary/10 text-secondary`,
    rolePrimary: `${MEMBER_ROLE_BASE} text-primary`,
    roleSecondary: `${MEMBER_ROLE_BASE} text-secondary`,
  },
  text: {
    pageTitle:
      'mb-3 font-heading text-3xl font-extrabold text-foreground md:text-4xl',
    pageSubtitle:
      'mx-auto max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base',
    sectionTitle: SECTION_TITLE,
    sublabel: SECTION_SUBLABEL,
    fieldLabel: FORM_LABEL,
    microLabel: HINT_TEXT,
    body: 'text-xs leading-relaxed text-tertiary-foreground sm:text-sm',
    formTitle: 'text-foreground text-xl font-bold sm:text-2xl',
    formSubtitle: 'text-muted-foreground mt-1 text-sm',
    hint: HINT_TEXT,
    optionHint:
      'text-muted-foreground mt-1.5 block min-h-[2.1rem] text-[0.66rem] leading-snug',
    eyebrow:
      'text-muted-foreground block text-[0.65rem] font-extrabold tracking-[0.19em]',
    center: 'text-center text-sm',
    muted: MUTED_TEXT,
    small: 'text-muted-foreground text-xs',
    value: 'mt-1 text-sm font-semibold break-all',
    statLabel:
      'text-[10px] font-semibold tracking-wide break-words text-muted-foreground uppercase sm:text-[11px] sm:tracking-wider',
    statValue: 'mt-1 font-heading text-xl font-extrabold sm:text-2xl',
    friendTitleLobby: LOBBY_CARD_TITLE,
    friendTitleProfile: `flex items-center gap-2 ${SECTION_TITLE}`,
    friendName: 'text-foreground truncate font-semibold',
    friendMeta: 'text-muted-foreground truncate',
    sublabelRow: SUBLABEL_ROW,
  },
  list: {
    ul: 'mt-4 space-y-2 border-t border-border/80 pt-4',
    li: 'flex items-start gap-2.5 text-xs leading-relaxed text-tertiary-foreground sm:text-sm',
    icon: 'mt-0.5 size-4 shrink-0 text-primary',
    iconSecondary: 'mt-0.5 size-4 shrink-0 text-secondary',
    highlightHeader: 'mb-2.5 flex items-center gap-2 text-primary',
    highlightHeaderSecondary: 'mb-2.5 flex items-center gap-2 text-secondary',
    highlightTitle:
      'text-xs font-bold tracking-wider text-foreground uppercase',
    friendsScroll: 'flex flex-col gap-2 overflow-y-auto pr-1',
    profileEmpty: 'text-muted-foreground py-4 text-center text-xs',
    friendsScrollShort: 'max-h-48 lg:min-h-0 lg:flex-1 lg:max-h-none',
    friendsScrollTall: 'max-h-96',
    socialGrid:
      'border-border/80 grid grid-cols-1 gap-1.5 border-t pt-2.5 sm:grid-cols-2',
    compactDisc:
      'mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground',
  },
  form: {
    stack: 'space-y-3',
    fieldGroup: 'flex w-full flex-col gap-5',
    container: 'mx-auto w-full max-w-sm',
    label: FORM_LABEL,
    inputIcon:
      'text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2',
    inputWithIcon: 'h-10 pl-9',
    inputWithIcons: 'h-10 pr-10 pl-9',
    divider: 'relative my-5 flex items-center',
    dividerLine: 'border-border grow border-t',
    dividerLabel:
      'text-muted-foreground mx-3 shrink text-center text-xs uppercase sm:text-sm',
  },
  feedback: {
    error:
      'rounded-xl border border-destructive/35 bg-destructive/15 px-3.5 py-3 text-[0.78rem] text-destructive-foreground',
    success:
      'rounded-xl border border-success/35 bg-success/15 px-3.5 py-3 text-[0.78rem] text-success-foreground',
    banner: 'flex w-full items-center justify-center text-center font-semibold',
    dot: STATUS_DOT,
    inlineError: INLINE_ERROR,
    inlineSuccess:
      'text-success-foreground inline-flex items-center gap-1 text-xs font-medium',
    toastBase: 'border-border bg-card text-foreground shadow-2xl',
    toastHighlight:
      '!border-secondary/70 !bg-card !text-foreground !shadow-2xl ring-1 ring-secondary/35',
    toastAction:
      '!bg-secondary !text-secondary-foreground hover:!bg-secondary/85 !font-bold',
    toastClose:
      '!border-border !bg-tertiary !text-muted-foreground hover:!bg-muted hover:!text-foreground',
  },
  table: {
    wrapper: 'overflow-x-auto',
    base: 'w-full text-left text-sm',
    head: 'border-b border-border bg-background/60 text-xs tracking-wider text-muted-foreground uppercase',
    row: 'align-top transition-colors hover:bg-muted/40',
    cell: TABLE_CELL,
    cellRight: `${TABLE_CELL} text-right`,
    cellCompact: 'px-2.5 py-3 lg:px-3',
    cellCompactRight: 'px-2.5 py-3 text-right lg:px-3',
    colPrimary: 'w-full px-3 py-3.5 sm:px-4 sm:py-4',
    colSecondary:
      'hidden px-2.5 py-3.5 align-top text-xs leading-snug text-muted-foreground md:table-cell md:w-36 lg:w-44 lg:px-3',
    colCompact:
      'hidden w-px px-2.5 py-3.5 align-top whitespace-nowrap md:table-cell lg:px-3',
    colCompactRight:
      'hidden w-px px-2.5 py-3.5 text-right align-top text-xs font-bold whitespace-nowrap text-foreground md:table-cell lg:px-3',
    mobileMetaRow: 'mt-2 flex flex-wrap items-center gap-1.5 md:hidden',
    mobileMetaPill:
      'inline-flex items-center rounded border border-border/80 bg-background/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground',
    mobileMetaPoints:
      'inline-flex items-center rounded border border-border/80 bg-background/60 px-2 py-0.5 text-[11px] font-bold text-foreground',
    dividerList: TABLE_DIVIDER_LIST,
  },
  avatar: {
    sm: `${AVATAR_BASE} h-7 w-7`,
    md: `${AVATAR_BASE} h-8 w-8`,
    lg: `${AVATAR_BASE} size-10`,
    full: 'size-full object-cover',
    chat: 'size-8 rounded-full object-cover',
    statusDot: 'border-background absolute rounded-full border-2',
    uploader: 'flex flex-col items-center gap-2',
    uploadFrame: 'group relative size-44 shrink-0 sm:size-58',
    uploadImage:
      'border-primary/50 bg-tertiary size-44 overflow-hidden rounded-2xl border-2 shadow-lg sm:size-58',
    uploadButton: 'absolute right-0 bottom-0 shadow-md active:scale-95',
    uploadError: `max-w-55 text-center ${INLINE_ERROR}`,
    fallback:
      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-input bg-tertiary text-xs font-bold text-muted-foreground',
    memberPrimary: `${MEMBER_AVATAR_BASE} border-primary/40`,
    memberSecondary: `${MEMBER_AVATAR_BASE} border-secondary/45`,
  },
  row: {
    item: 'flex items-center justify-between gap-2 rounded-lg p-2 transition-colors',
    itemRoomy:
      'flex items-center justify-between gap-3 rounded-lg px-3 py-2 transition-colors',
    interactive: 'transition-colors hover:bg-muted/40',
    header:
      'flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between',
    actions: 'flex gap-2',
    friendItem: 'flex items-center justify-between gap-2',
    friendActions: 'flex shrink-0 items-center gap-1 sm:gap-1.5',
    sectionLabel:
      'mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1',
    sectionTitleGroup: LOBBY_CARD_TITLE,
    dividerList: TABLE_DIVIDER_LIST,
    friendHeaderLobby:
      'flex items-center justify-between border-b border-border pb-2',
    friendHeaderProfile:
      'flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-4',
  },
  btn: {
    primary: BTN_PRIMARY,
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/85',
    tertiary: 'bg-muted text-muted-foreground',
    ghost: 'text-muted-foreground hover:text-foreground',
    danger: 'text-destructive hover:bg-destructive/10 hover:text-destructive',
    success: 'bg-success text-success-foreground hover:bg-success/80',
    chip: 'h-7 shrink-0 px-3 text-[11px] font-semibold transition-colors',
    chipActive: BTN_PRIMARY,
    chipSecondary:
      'bg-secondary text-secondary-foreground hover:bg-secondary/85',
    submit: 'h-10 w-full cursor-pointer',
    oauth: 'h-10 w-full gap-2.5 text-sm font-semibold',
    link: 'h-auto p-0 font-semibold',
    tab: 'relative flex-1 cursor-pointer pb-3 text-xs font-bold transition-all sm:text-sm',
    tabActive:
      'text-primary after:bg-primary after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full',
    tabActiveSecondary:
      'text-secondary after:bg-secondary after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full',
    tabInactive: 'text-muted-foreground hover:text-tertiary-foreground',
    action: 'px-4 py-3 text-[0.68rem] font-black tracking-wider',
    smSave: 'gap-1.5 text-xs font-semibold',
    smGhost: 'gap-1.5 text-xs',
    iconGhost: 'text-muted-foreground hover:text-primary',
    iconGhostSecondary: 'text-muted-foreground hover:text-secondary',
    friendSpectate: `${FRIEND_ACTION_BTN} text-secondary hover:border-secondary/50 hover:bg-secondary/15`,
    friendInvite: `${FRIEND_ACTION_BTN} text-tertiary-foreground font-bold hover:border-secondary hover:bg-secondary hover:text-secondary-foreground`,
    iconDanger:
      'text-muted-foreground hover:text-destructive h-7 w-7 cursor-pointer p-0 text-xs',
    block:
      'shrink-0 gap-2 text-xs font-semibold text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive',
    unblock: 'shrink-0 gap-2 text-xs font-semibold',
    option: BTN_OPTION,
    optionActive:
      'border-foreground/45 bg-tertiary/85 opacity-100 shadow-[var(--lobby-mode-active-shadow)]',
    social:
      'flex min-w-0 items-center gap-2 rounded-lg border border-input bg-tertiary px-3 py-1.5 text-xs font-semibold text-tertiary-foreground transition-colors hover:border-secondary/60 hover:bg-secondary/10 hover:text-foreground [&_svg]:transition-colors hover:[&_svg]:text-secondary',
  },
  icon: {
    xs: ICON_XS,
    sm: ICON_SM,
    md: ICON_MD,
    lg: 'size-8',
    spinner: 'animate-spin',
    spinnerSecondary:
      'animate-spin border-secondary/30 border-t-secondary size-6 shrink-0 rounded-full border-2',
  },
  keycap: {
    base: KEYCAP_BASE,
    standard: 'size-10 border-input bg-tertiary text-foreground',
    wide: 'h-10 min-w-36 px-5',
    accent: 'border-primary/50 bg-primary/15 text-primary',
    secondary: 'border-secondary/50 bg-secondary/15 text-secondary',
  },
  game: {
    viewportCompactLayout: GAME_VIEWPORT_COMPACT_LAYOUT,
    viewportLayout: `${GAME_VIEWPORT_COMPACT_LAYOUT} p-0 sm:p-3 lg:min-h-0 lg:flex-1 lg:flex-row lg:items-stretch lg:overflow-hidden`,
    viewportColumn: 'flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0',
    viewportSidebar: `${GAME_VIEWPORT_COMPACT_SIDEBAR} lg:relative lg:w-72 lg:self-stretch`,
    viewportCompactSidebar: GAME_VIEWPORT_COMPACT_SIDEBAR,
    viewportFullscreenLayout:
      'fixed inset-0 z-50 flex h-dvh w-screen flex-col gap-3 overflow-auto bg-background p-3 lg:flex-row lg:overflow-hidden',
    viewportFullscreenColumn: 'flex min-h-0 min-w-0 flex-1 flex-col gap-3',
    viewportFullscreenSidebar: 'w-full shrink-0 lg:w-72 lg:overflow-y-auto',
    viewportFrame: 'relative overflow-hidden bg-background',
    viewportCompact: GAME_VIEWPORT_COMPACT,
    viewportMatch: `${GAME_VIEWPORT_COMPACT} lg:h-auto lg:min-h-[520px] lg:flex-1`,
    viewportSpectator:
      'rounded-xl border-2 border-secondary/50 shadow-[var(--game-viewport-spectator-shadow)] h-[70vh] min-h-[320px] lg:h-auto lg:min-h-0 lg:flex-1',
    viewportFullscreen: 'min-h-0 min-w-0 flex-1 rounded-none border-0',
    overlayBackdrop:
      'absolute inset-0 z-20 flex flex-col items-center justify-center bg-overlay px-4 text-center backdrop-blur-[2px]',
    overlayCard: `${CARD_BASE} flex w-full max-w-sm flex-col items-center gap-3.5 px-6 py-5 text-center shadow-2xl`,
    overlayCardWide: `${CARD_BASE} flex w-full max-w-md flex-col items-center gap-5 px-6 py-6 text-center shadow-2xl`,
    overlayIconWrap:
      'flex size-11 items-center justify-center rounded-full border border-primary/40 bg-primary/15 text-primary',
    overlayTitleRow:
      'inline-flex items-center justify-center gap-2.5 leading-none',
    overlayTitle:
      'font-heading text-xl font-extrabold text-foreground sm:text-2xl',
    overlayHeroTitle:
      'font-heading text-2xl font-extrabold leading-none text-foreground sm:text-3xl md:text-4xl',
    overlayEyebrow:
      'text-[11px] font-semibold tracking-wider text-muted-foreground uppercase',
    overlayDescription: 'text-sm text-muted-foreground',
    overlaySpinner: `${ICON_MD} text-primary motion-safe:animate-spin`,
    overlaySpinnerSm: `${ICON_SM} text-primary motion-safe:animate-spin`,
    overlayActions: 'flex flex-wrap justify-center gap-3',
    matchAlertOverlay:
      'pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4',
    alertBannerCard: `${CARD_BASE} flex max-w-full flex-col items-center gap-1.5 px-5 py-3 text-center shadow-2xl sm:px-8 sm:py-4`,
    alertBannerIcon: 'size-7 shrink-0 text-primary',
    debugBadge:
      'absolute right-2 bottom-2 z-10 rounded border border-border bg-background/80 px-2 py-1 font-mono text-xs text-primary',
    countdownOverlay:
      'pointer-events-none absolute inset-0 z-10 flex items-center justify-center',
    countdownBadge: `${CARD_BASE} flex min-w-32 items-center justify-center px-8 py-5 shadow-2xl motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-200`,
    countdownNumber: `${GAME_COUNTDOWN_TEXT_BASE} text-7xl text-primary [text-shadow:var(--countdown-number-glow)] sm:text-8xl`,
    countdownGo: `${GAME_COUNTDOWN_TEXT_BASE} text-6xl text-success-foreground [text-shadow:var(--countdown-go-glow)] sm:text-7xl`,
    sidebarStack: 'flex min-w-0 flex-col gap-3',
    sidebarPanel: `${CARD_BASE} p-3`,
    sidebarGrid: GAME_SIDEBAR_GRID,
    sidebarResponsiveGrid: `${GAME_SIDEBAR_GRID} lg:absolute lg:inset-0 lg:flex lg:flex-col lg:gap-3 lg:overflow-y-auto`,
    sidebarGridPanel: `${CARD_BASE} flex min-w-0 flex-col overflow-hidden p-3 sm:p-4`,
    sidebarResponsivePanel: `${CARD_BASE} min-w-0 overflow-hidden p-3 sm:p-4 lg:shrink-0 lg:p-3.5`,
    sidebarResponsiveLegendPanel: `${CARD_BASE} min-w-0 overflow-hidden p-3 sm:p-4 lg:flex lg:flex-1 lg:flex-col lg:p-3.5`,
    sidebarHeader: 'flex items-center justify-between',
    sidebarHeading: `flex items-center gap-2 ${SECTION_SUBLABEL}`,
    sidebarGridHeading:
      'flex min-w-0 items-center gap-1 text-[9px] font-semibold tracking-wider text-muted-foreground uppercase',
    sidebarResponsiveHeading:
      'flex min-w-0 items-center gap-1 text-[9px] font-semibold tracking-wider text-muted-foreground uppercase lg:gap-2 lg:text-xs',
    sidebarCount: 'font-mono text-sm font-bold text-primary',
    sidebarGridCount: 'font-mono text-[10px] font-bold text-primary',
    sidebarResponsiveCount:
      'font-mono text-[10px] font-bold text-primary lg:text-sm',
    rosterRow: `${INNER_BOX} flex items-center gap-2.5 px-2.5 py-2`,
    sidebarGridRosterRow: `${INNER_BOX} flex min-w-0 items-center gap-1 px-1 py-1`,
    sidebarResponsiveRosterRow: `${INNER_BOX} flex min-w-0 items-center gap-1 px-1 py-1 lg:gap-2.5 lg:px-2.5 lg:py-1.5`,
    playerName: 'block truncate text-xs font-semibold',
    sidebarGridPlayerAvatar:
      'size-7 shrink-0 overflow-hidden rounded-full border-4',
    sidebarResponsivePlayerAvatar:
      'size-7 shrink-0 overflow-hidden rounded-full border-4 lg:size-8',
    localPlayer:
      'text-primary text-[10px] font-semibold tracking-wider uppercase',
    statsGrid: 'mt-2 grid grid-cols-3 gap-2',
    sidebarGridStats: 'mt-2 grid flex-1 grid-cols-1 gap-2',
    sidebarResponsiveStats: 'mt-2 grid grid-cols-1 gap-2 lg:grid-cols-3',
    statCard: `${INNER_BOX} px-1 py-2 text-center`,
    sidebarGridStatCard: `${INNER_BOX} flex flex-col items-center justify-center gap-0.5 px-2 py-2 text-center`,
    statFlash: 'ring-2 ring-primary',
    statValue: 'font-mono text-lg leading-tight font-bold text-primary',
    sidebarGridStatValue:
      'font-mono text-sm leading-tight font-bold text-primary',
    sidebarResponsiveStatValue:
      'font-mono text-sm leading-tight font-bold text-primary lg:text-lg',
    statLabel:
      'text-muted-foreground text-[9px] font-semibold tracking-wider uppercase',
    sidebarGridStatLabel:
      'text-muted-foreground text-[8px] font-semibold tracking-wider uppercase',
    sidebarResponsiveStatLabel:
      'text-muted-foreground text-[8px] font-semibold tracking-wider uppercase lg:text-[9px]',
    legendItem: 'flex items-center gap-2.5 text-xs',
    sidebarGridLegendItem: 'flex min-w-0 items-center gap-1.5 text-[10px]',
    sidebarResponsiveLegendItem:
      'flex min-w-0 items-center gap-1.5 text-[10px] lg:gap-2.5 lg:text-xs',
    legendIcon: 'h-5 w-5 shrink-0 rounded-sm border border-input object-cover',
    sidebarGridLegendIcon:
      'h-4 w-4 shrink-0 rounded-sm border border-input object-cover',
    sidebarResponsiveLegendIcon:
      'h-4 w-4 shrink-0 rounded-sm border border-input object-cover lg:h-5 lg:w-5',
    sidebarControlsBlock: 'mt-auto border-t border-border/80 pt-3',
    sidebarKeycap:
      'inline-flex items-center rounded border border-input bg-tertiary px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground',
  },
  hud: {
    surface: {
      topbar: `${GAME_TOPBAR_BASE} border-primary/25 [background:var(--game-topbar-bg)]`,
      topbarSpectator: `${GAME_TOPBAR_BASE} border-secondary/30 [background:var(--game-topbar-spectator-bg)]`,
      playerCard: `w-40 sm:w-56 ${HUD_PLAYER_CARD_BASE}`,
      /** Fluid variant for grid layouts (spectator scoreboard). */
      playerCardFluid: `w-full min-w-0 ${HUD_PLAYER_CARD_BASE}`,
      timerBox: `px-4 py-1.5 text-center sm:px-6 sm:py-2 ${HUD_PANEL}`,
      statBoxTight:
        'min-w-0 rounded-md border border-border bg-background/70 px-1 py-1 text-center',
      statGridTight: 'mt-2 grid grid-cols-3 gap-1.5',
      divider:
        'mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-foreground/25 pt-3 sm:gap-x-8',
    },
    button: {
      base: HUD_BUTTON,
      active: `${HUD_BUTTON} aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground`,
      activeSecondary: `${HUD_BUTTON} aria-pressed:border-secondary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground`,
      zoomActive:
        'h-9 gap-2 rounded-md border-1 border-primary bg-primary/10 px-3 font-black text-primary-foreground ring-2 ring-primary/30 transition-none hover:border-primary/80 hover:bg-primary/15 hover:text-primary-foreground focus:ring-0 focus-visible:ring-0 sm:px-4',
      zoomActiveSecondary:
        'h-9 gap-2 rounded-md border-1 border-secondary bg-secondary/15 px-3 font-black text-foreground ring-2 ring-secondary/35 transition-none hover:border-secondary/80 hover:bg-secondary/20 hover:text-foreground focus:ring-0 focus-visible:ring-0 sm:px-4',
    },
    text: {
      eyebrow:
        'text-[11px] font-semibold tracking-normal text-muted-foreground uppercase',
      statLabelIcon:
        'flex items-center gap-1.5 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase',
      // Compact fullscreen label: no extra tracking so "VELOCIDAD" fits in its column.
      statLabelCompact:
        'truncate text-[8px] font-semibold tracking-normal text-muted-foreground uppercase',
      valueTimer: `text-2xl leading-none sm:text-4xl ${HUD_VALUE}`,
      valueTopbar: `mt-0.5 text-xl leading-tight ${HUD_VALUE}`,
      valueSmall: `text-sm leading-tight ${HUD_VALUE}`,
      meta: 'mt-1 font-mono text-xs font-semibold break-all sm:text-sm',
      metaAccent: 'text-primary',
      metaSecondary: 'text-secondary',
    },
    icon: {
      xs: ICON_XS,
      topbarAccent: `${ICON_SM} text-primary`,
      topbarSecondary: `${ICON_SM} text-secondary`,
      topbarActive: `${ICON_SM} text-primary-foreground`,
      topbarActiveSecondary: `${ICON_SM} text-secondary-foreground`,
    },
  },
  spectator: {
    pageLayout: 'flex w-full flex-col gap-3 p-0 sm:p-3 lg:min-h-0 lg:flex-1',
    headerCard:
      'flex-row flex-wrap items-center justify-between gap-3 border-secondary/30 [background:var(--header-card-bg)] px-4 py-3 shadow-xl',
    headerTitle:
      'flex items-center gap-2 font-heading text-base font-bold text-foreground sm:text-lg',
    bodyLayout: 'flex min-h-0 flex-1 flex-col gap-3 lg:flex-row',
    arenaColumn: 'flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0',
    scoreboardPanel: `${CARD_BASE} w-full shrink-0 p-3 lg:w-80 lg:overflow-y-auto xl:w-[28rem]`,
    scoreboardCount: 'font-mono text-sm font-bold text-secondary',
    scoreboardGrid: 'mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1',
    scoreboardFooter: 'mt-3 flex items-center justify-between gap-2',
    scoreboardLoading:
      'mt-3 flex items-center gap-2 text-sm text-muted-foreground',
    scoreboardSpinner: `${ICON_SM} shrink-0 text-secondary motion-safe:animate-spin`,
    liveBadge: 'border-secondary/40 bg-secondary/15 text-secondary',
    liveText: 'font-mono text-[10px] font-bold tracking-wider',
    errorCard: `${CARD_BASE} flex flex-col items-center gap-4 p-6 text-center`,
    errorActions: 'flex flex-wrap justify-center gap-3',
  },
  landing: {
    backdrop:
      'pointer-events-none absolute inset-0 z-0 overflow-hidden select-none',
    backdropImage: 'h-full w-full object-cover object-center',
    scrimOverlay: 'absolute inset-0 [background:var(--landing-scrim-overlay)]',
    content:
      'relative z-10 flex w-full flex-1 items-center justify-center px-4 pt-16 pb-8 md:px-8 md:py-8',
    grid: 'grid w-full max-w-4xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8',
    brandCol:
      'flex flex-col items-center text-center select-none lg:col-span-6 lg:items-start lg:text-left',
    logoWrap:
      'relative mb-4 flex w-full items-center justify-center lg:justify-start',
    logo: 'h-[145.6px] max-w-full w-auto object-contain [filter:var(--landing-logo-shadow)] sm:h-[197.6px] lg:h-[239.2px]',
    badge:
      'border-primary/45 bg-background/70 text-primary mb-3 inline-flex w-fit max-w-full items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wider uppercase shadow-md backdrop-blur-sm',
    subtitle:
      'text-foreground/95 max-w-md text-sm leading-relaxed [text-shadow:var(--landing-text-shadow)] sm:text-base',
    authCol: 'w-full min-w-0 lg:col-span-6',
    authCard: 'mx-auto w-full max-w-[26rem] p-5 sm:p-7',
    tabList: 'mb-6 flex pb-1',
    switchRow: 'text-muted-foreground mt-5 text-center text-sm',
  },
  lobbyBanner: {
    cardBase: 'relative mt-0 mb-3 px-5 py-3.5 sm:px-7 sm:py-4',
    backdrop:
      'pointer-events-none absolute inset-0 [background:var(--banner-bg)]',
    backdropCollapsed:
      'pointer-events-none absolute inset-0 [background:var(--banner-bg-collapsed)]',
    topRightControls:
      'absolute top-3.5 right-5 z-30 flex h-7 items-center gap-2 sm:top-4 sm:right-7',
    openBody:
      'relative z-10 grid items-stretch gap-4 pt-9 lg:grid-cols-[minmax(0,1.08fr)_minmax(280px,0.92fr)] lg:gap-6 lg:pt-0',
    rightCol:
      'relative z-20 flex flex-col items-end justify-between gap-2.5 lg:pt-9',
    collapsedBody:
      'relative z-10 grid grid-cols-1 items-center gap-y-2.5 lg:grid-cols-[1fr_auto_1fr] lg:gap-x-3',
    presetGroup: `${INNER_BOX} inline-flex h-7 items-center gap-0.5 px-0.5 backdrop-blur-sm`,
    presetBtn: `text-muted-foreground hover:text-foreground inline-flex h-5.5 cursor-pointer items-center rounded-lg px-2.5 text-[0.65rem] leading-none font-bold tracking-wider uppercase transition-colors ${FOCUS_RING}`,
    presetBtnActive:
      'bg-tertiary text-foreground border border-foreground/35 shadow-sm',
    statusPill: `${INNER_BOX} text-tertiary-foreground inline-flex h-7 items-center gap-2 px-2.5 text-[0.65rem] font-extrabold tracking-wider whitespace-nowrap backdrop-blur-sm`,
    toggleBtn: `${INNER_BOX} text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-7 shrink-0 cursor-pointer items-center justify-center backdrop-blur-sm transition-colors ${FOCUS_RING}`,
    statusDot: `${STATUS_DOT} h-[0.48rem] w-[0.48rem] shadow-[var(--status-dot-glow)]`,
    statusOnline: 'bg-success text-success',
    statusOffline: 'bg-destructive text-destructive',
    content: 'relative z-10 flex min-w-0 flex-col justify-center',
    heading:
      'mb-2.5 text-3xl leading-tight tracking-normal break-words sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]',
    headingCompactWrap:
      'flex h-7 min-w-0 items-center justify-self-start pr-44 lg:pr-0',
    headingCompact:
      'min-w-0 truncate text-sm font-extrabold tracking-normal sm:text-base',
    collapsedPresets: 'justify-self-center',
    username: 'text-primary not-italic',
    description: `${MUTED_TEXT} max-w-[500px] leading-relaxed`,
    artWrap: 'relative w-[min(100%,300px)] self-center select-none',
    artGlow:
      'pointer-events-none absolute inset-[8%] rounded-full [background:var(--banner-art-glow)] blur-[64px]',
    artImage:
      'relative h-auto max-h-40 w-full object-contain [filter:var(--banner-art-shadow)]',
  },
  matchmaking: {
    card: 'flex flex-col items-center gap-2 p-3',
    button: `${KEYCAP_BASE} h-auto min-h-11 w-full px-4 py-2.5 text-center text-xs font-black tracking-wider whitespace-normal uppercase sm:px-5 sm:text-sm disabled:active:translate-y-0 disabled:active:border-b-4`,
    buttonReady:
      'border-primary-keycap-edge bg-primary text-primary-foreground hover:bg-primary/90',
    buttonSearching:
      'border-destructive-keycap-edge bg-destructive text-primary-foreground hover:bg-destructive/90',
    spinner:
      'border-primary-foreground/35 border-t-primary-foreground mr-2 inline-block size-3.5 animate-spin rounded-full border-2 align-middle',
    noticeWarning: 'text-warning min-h-4 text-center text-xs font-medium',
    noticeHint: 'text-primary min-h-4 text-center text-xs font-medium',
    noticeMuted:
      'text-muted-foreground min-h-4 text-center text-xs font-medium',
  },
  lobbyStatus: {
    card: 'p-3',
    stack: 'space-y-2.5',
    header: 'flex flex-wrap items-center justify-between gap-2',
    titleGroup: LOBBY_CARD_TITLE,
    count: 'text-muted-foreground font-mono text-xs font-bold',
    slotsGrid: 'grid grid-cols-1 gap-2 sm:grid-cols-2',
    slotOccupied: `${LOBBY_STATUS_SLOT_BASE} ${INNER_BOX} border-b-2`,
    slotEmpty: `${LOBBY_STATUS_SLOT_BASE} border-border/80 bg-background/30 border border-dashed`,
    slotEmptyInteractive: `group ${LOBBY_STATUS_SLOT_BASE} border-border/80 bg-background/30 hover:border-secondary/55 hover:bg-secondary/[0.06] w-full cursor-pointer border border-dashed text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`,
    avatarFrame: 'size-10 shrink-0 overflow-hidden rounded-full border-4',
    avatarEmpty:
      'border-border text-muted-foreground/60 group-hover:border-secondary/50 group-hover:text-secondary flex size-10 shrink-0 items-center justify-center rounded-full border border-dashed transition-colors',
    memberInfo: 'min-w-0 flex-1',
    memberName: 'text-foreground block truncate text-sm font-semibold',
    memberRole: 'text-muted-foreground flex items-center gap-1.5 text-[11px]',
    emptyLabel: 'text-muted-foreground/75 block truncate text-xs font-semibold',
    emptyHint: 'text-muted-foreground/60 block truncate text-[10px]',
    charStage:
      'relative flex w-16 shrink-0 items-center justify-center pt-1.5 pb-2.5',
    charGlow:
      'pointer-events-none absolute inset-x-0 top-3 bottom-0 z-0 rounded-full blur-md',
    charFloorShadow:
      'pointer-events-none absolute inset-x-1.5 bottom-0 z-[5] h-3 rounded-full [background:var(--lobby-char-floor-shadow)] motion-safe:animate-[lobby-char-shadow-pulse_2.2s_ease-in-out_infinite]',
    charSprite:
      'relative z-10 size-16 object-contain [filter:var(--lobby-char-shadow)] motion-safe:animate-[lobby-char-hop_2.2s_ease-in-out_infinite]',
    charSpriteEmpty:
      'relative z-10 size-16 object-contain opacity-20 grayscale',
    quickInviteMenu:
      'w-56 rounded-xl border border-border bg-surface-elevated p-1.5 shadow-2xl',
    quickInviteHeader:
      'text-muted-foreground px-2.5 py-1.5 text-[10px] font-bold tracking-wider uppercase',
    quickInviteItem:
      'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-tertiary-foreground transition-colors hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground',
    quickInviteEmpty: 'text-muted-foreground px-2.5 py-2 text-center text-xs',
    loading:
      'flex min-h-44 flex-col items-center justify-center gap-3 text-center',
  },
  lobbyMode: {
    option: `group text-foreground relative flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border border-b-2 px-2.5 py-2.5 text-center transition-all disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 ${FOCUS_RING}`,
    optionActive:
      'border-foreground/45 bg-tertiary/85 -translate-y-0.5 opacity-100 shadow-[var(--lobby-mode-active-shadow)]',
    optionIdle: `${INNER_BOX} opacity-65 hover:border-foreground/30 hover:bg-background/80 hover:opacity-100 hover:-translate-y-0.5`,
    activeBadge:
      'bg-foreground/90 text-background absolute top-2 right-2 flex size-4 items-center justify-center rounded-full shadow-sm',
    iconPill:
      'mb-1.5 flex size-8 items-center justify-center rounded-lg border transition-colors',
    iconPillActive: 'border-foreground/30 bg-background/80 text-foreground',
    iconPillIdle:
      'border-border/80 bg-tertiary/80 text-muted-foreground group-hover:text-foreground',
    title: 'block text-xs font-black tracking-wider uppercase',
    subtitle: 'text-muted-foreground mt-1 block text-[0.68rem] leading-snug',
  },
  lobbyMap: {
    option: `relative flex h-full items-center gap-3 p-2.5 sm:flex-col sm:items-stretch sm:gap-0 ${BTN_OPTION}`,
    artFrame:
      'bg-tertiary relative aspect-[3/2] h-16 w-24 shrink-0 overflow-hidden rounded-[0.4rem] sm:mb-2 sm:block sm:h-auto sm:w-full',
    artImage: 'absolute inset-0 block h-full w-full object-cover object-center',
    artScrim:
      'from-background/55 via-background/5 absolute inset-0 bg-gradient-to-t to-transparent',
    info: 'min-w-0 flex-1',
    title:
      'block truncate pr-6 text-[0.72rem] font-black tracking-wider sm:pr-0',
    subtitle:
      'text-muted-foreground mt-0.5 block truncate text-[0.66rem] leading-snug',
  },
  lobbyNotifications: {
    boardCard: 'flex h-48 shrink-0 flex-col p-3 transition-colors',
    boardCardCollapsed: 'flex shrink-0 flex-col p-3 transition-colors',
    boardActive: 'border-secondary/45',
    boardHeader:
      'border-border mb-2 flex shrink-0 items-center justify-between gap-2 border-b pb-2',
    boardHeaderCollapsed: 'flex shrink-0 items-center justify-between gap-2',
    boardTitle: LOBBY_CARD_TITLE,
    boardCountActive:
      'border-secondary/40 bg-secondary/15 text-secondary inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold',
    boardViewport: 'min-h-0 flex-1 overflow-y-auto pr-1',
    boardStack: 'flex flex-col gap-2',
    boardEmpty:
      'flex h-full flex-col items-center justify-center gap-1.5 text-center',
    itemSecondary: `${NOTIF_ITEM_BASE} border-l-secondary`,
    itemPrimary: `${NOTIF_ITEM_BASE} border-l-primary`,
    itemError: `${NOTIF_ITEM_BASE} border-l-destructive text-destructive-foreground`,
    itemSuccess: `${NOTIF_ITEM_BASE} border-l-success text-success-foreground`,
    countdownPill:
      'bg-secondary/15 text-secondary shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold',
  },
  lobbySettings: {
    presetsRow: 'mb-2.5 flex flex-wrap items-center justify-between gap-2',
    summaryChip:
      'border-border/80 bg-background/60 text-tertiary-foreground inline-flex min-h-7 flex-wrap items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-semibold',
    collapseToggle: `text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors ${FOCUS_RING}`,
    presetsGroup: 'flex flex-wrap items-center gap-1.5',
    presetButton: `border-border bg-background/50 text-muted-foreground hover:border-foreground/30 hover:text-foreground cursor-pointer rounded-md border px-2.5 py-1 text-[0.68rem] font-bold tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`,
    presetButtonActive:
      'border-foreground/45 bg-tertiary text-foreground shadow-sm',
    slidersGrid: 'grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3',
    sliderCard: `block px-3 py-2.5 ${INNER_BOX}`,
    sliderInput: `accent-primary mt-2 w-full rounded-sm disabled:cursor-not-allowed ${FOCUS_RING}`,
    segmentedGroup:
      'mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-border/80 bg-background/50 p-1',
    segmentedOption: `text-muted-foreground hover:text-foreground cursor-pointer rounded-md border border-transparent px-2 py-1 text-center text-[0.68rem] font-bold tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`,
    segmentedOptionActive:
      'border-foreground/40 bg-tertiary text-foreground shadow-sm',
    colorRow: `mt-2.5 flex flex-wrap items-center justify-between gap-3 px-3 py-2 ${INNER_BOX}`,
    colorLabel:
      'text-tertiary-foreground text-[0.68rem] font-bold tracking-wider',
    colorGroup: 'flex items-center gap-2.5',
    swatch:
      'focus-visible:ring-ring/75 focus-visible:ring-offset-background flex size-6 items-center justify-center rounded-full border-2 transition-transform focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
    swatchSelected:
      'ring-foreground ring-offset-background scale-110 ring-2 ring-offset-2',
    swatchIdle: 'cursor-pointer opacity-85 hover:scale-110 hover:opacity-100',
    swatchDisabled: 'cursor-not-allowed opacity-25',
    swatchTakenIcon: `text-background ${ICON_XS} stroke-[3]`,
  },
  link: {
    profileRow: `flex min-w-0 flex-1 items-center gap-2.5 rounded-lg ${LINK_HOVER}`,
    profileName: 'truncate font-semibold hover:underline',
    chatName: `font-semibold underline-offset-2 hover:underline ${LINK_HOVER}`,
    chatAvatar: `block shrink-0 rounded-full ${LINK_HOVER}`,
    inline: `font-semibold underline-offset-2 hover:underline ${LINK_HOVER}`,
  },
  stats: {
    overviewGrid: 'mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4',
    breakdownTrack:
      'mt-4 flex h-2 w-full overflow-hidden rounded-full bg-tertiary',
    breakdownWin: 'h-full bg-success transition-all duration-300',
    breakdownDraw: 'h-full bg-secondary transition-all duration-300',
    breakdownLoss: 'h-full bg-destructive transition-all duration-300',
    emptyState: `${INNER_BOX} mt-4 flex flex-col items-center gap-3 p-6 text-center`,
    leaderboardRowMe: 'bg-primary/10',
  },
  ui: {
    card: `group/card flex flex-col overflow-hidden ${CARD_BASE} text-sm`,
    input:
      'h-9 w-full min-w-0 rounded-lg border border-input bg-background/60 px-2.5 py-1 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
    inputSecondary:
      'focus-visible:border-secondary focus-visible:ring-secondary/40',
    textarea:
      'flex min-h-16 w-full field-sizing-content rounded-lg border border-input bg-background/60 px-2.5 py-2 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
    bubble:
      'w-fit max-w-[85%] rounded-2xl px-3.5 py-1 text-xs break-words shadow-sm transition-all',
    bubbleGroup: UI_BUBBLE_GROUP,
    messageGroup: UI_BUBBLE_GROUP,
    messageMeta:
      'text-muted-foreground flex max-w-full min-w-0 items-center px-3 text-xs font-medium group-has-data-[variant=ghost]/message:px-0',
    bubbleContent: 'leading-relaxed',
    dialogOverlay: `${OVERLAY_BACKDROP} z-50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 duration-100`,
    dialogContent:
      'fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 duration-100',
    dialogHeader: 'flex flex-col gap-1.5 text-center sm:text-left',
    dialogTitle: 'font-heading text-lg font-semibold text-foreground',
    dialogDescription: 'text-sm text-muted-foreground',
    dialogFooter:
      'border-border bg-muted/50 -mx-5 -mb-5 flex flex-col-reverse gap-2 rounded-b-2xl border-t p-4 sm:flex-row sm:items-center sm:justify-end',
    label:
      'flex items-center gap-2 text-sm leading-none font-medium text-foreground select-none',
  },
} as const;
