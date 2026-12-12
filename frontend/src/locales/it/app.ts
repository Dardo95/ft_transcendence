/**
 * Italian application translations.
 * Category: Translation Resource
 *
 * Contains user-facing strings grouped by domain so they can be found and
 * maintained easily, similar to how `auth.ts` organizes authentication texts.
 *
 * Translation resources must not contain application logic.
 */

import { APP_NAME } from '@/lib/brand';

export const appIt = {
  common: {
    retry: 'Riprova',
    cancel: 'Annulla',
    backToLobby: 'Torna alla sala',
    dismissNotification: 'Chiudi notifica',
    online: 'In linea',
    offline: 'Disconnesso',
    connecting: 'Connessione in corso...',
    connectingToMatch: 'Connessione alla partita...',
    bombs: 'Bombe',
    blast: 'Raggio',
    speed: 'Velocità',
    email: 'Email',
    emailPlaceholder: 'Inserisci il tuo indirizzo email',
    password: 'Password',
    username: 'Nome utente',
    networkError: 'Impossibile connettersi al server.',
    connectionLostTitle: 'Impossibile connettersi al server',
    connectionLostSubtitle: 'Il server non ha risposto in tempo.',
    matchUnavailableSubtitle: 'Questa partita non esiste o è già terminata.',
  },
  general: {
    battlefield: 'ENTRA NELL’ARENA',
    subTitle:
      'Registrati o accedi per partecipare a partite multigiocatore, sfidare altri giocatori e connetterti con gli amici.',
    userLabel: 'Utente',
    connectedAs: 'Connesso come',
    termsOfService: 'Termini di servizio',
    privacyPolicy: 'Informativa sulla privacy',
    aboutUs: 'Informazioni su di noi',
    aboutGame: 'Informazioni sul gioco',
    aboutProject: 'Informazioni sul progetto',
    stats: 'Statistiche del gioco',
    profile: 'Profilo utente',
    logout: 'Disconnetti',
    login: 'Accedi',
    connected: 'Connesso al server',
    disconnected: 'Disconnesso',
    openSession: 'Sessione aperta in un altro browser',
    sessionReplaced:
      'Questo account è stato aperto in un altro browser o dispositivo. Questo browser è stato disconnesso.',
    reloadSession: 'Recupera sessione',
    logoAlt: `Logo di ${APP_NAME}`,
    avatarAlt: 'Avatar',
    openMenu: 'Apri menu di navigazione',
    closeMenu: 'Chiudi menu di navigazione',
    userMenu: 'Menu utente',
    statsSubtitle:
      'Esplora le metriche globali dell’arena, la classifica dei giocatori e la tua cronologia partite.',
    matchHistory: 'Cronologia partite',
    statsEmpty: 'Nessuna partita registrata finora.',
  },
  lobby: {
    lobbyTitle: 'Sala d’attesa',
    yourLobby: 'Il tuo gruppo',
    clickToInvite: 'Clicca per invitare',
    quickInviteTitle: 'Invita amico online',
    noOnlineFriendsToInvite: 'Nessun amico online disponibile',
    host: 'Organizzatore',
    guest: 'Ospite',
    leaveGroup: 'Abbandona gruppo',
    preparingGroup: 'Preparando il tuo gruppo...',
    syncingLobby: 'Stiamo sincronizzando il tuo gruppo con il server.',
    invitesYou: 'ti invita nel suo gruppo.',
    leaveBeforeAccept:
      'Abbandona il tuo gruppo attuale prima di accettare un altro invito.',
    globalChat: 'Chat Globale',
    systemLabel: 'Sistema',
    userConnected: 'si è connesso',
    userDisconnected: 'si è disconnesso',
    sendMessagePlaceholder: 'Invia un messaggio a tutti i giocatori...',
    sendButton: 'Invia',
    acceptButton: 'Accetta',

    gameModuleLabel: 'Configurazione partita',
    socialModuleLabel: 'Sociale',
    modeLabel: 'Modalità di Gioco',
    modePracticeTitle: 'Pratica',
    modePracticeSub: '1 vs 1–3 Bot',
    modePrivateTitle: 'Partita Privata',
    modePrivateSub: 'Solo membri del gruppo',
    modePublicTitle: 'Partita Pubblica',
    modePublicSub: 'Abbinamento aperto',

    mapLabel: 'Mappa Selezionata',

    settingsLabel: 'Impostazioni',
    initialBombsLabel: 'Bombe iniziali',
    initialBlastRadiusLabel: 'Portata iniziale',
    initialSpeedLabel: 'Velocità base',
    fuseTimeLabel: 'Miccia',
    powerUpDropRateLabel: 'Potenziamenti',
    matchDurationLabel: 'Durata partita',
    practiceBotBehaviorLabel: 'Comportamento del bot',
    practiceBotCountLabel: 'Numero di bot',
    botStatic: 'Statico',
    botActive: 'Attivo',
    presetClassic: 'Classica',
    presetChaos: 'Caos',
    presetPure: 'Pura',
    presetQuick: 'Veloce',
    resetSettings: 'Ripristina',
    fixedPublicLabel: 'Valori fissi in pubblico',
    hostOnlyLabel: 'Solo organizzatore',
    characterColorLabel: 'Colore personaggio',

    matchmakingPracticeText: 'Inizia Pratica',
    matchmakingPrivateHostText: 'Inizia Partita Privata',
    matchmakingPrivateGuestText: "In attesa dell'organizzatore...",
    matchmakingPublicText: 'Cerca giocatori per iniziare la partita',
    matchmakingPublicHint:
      'Regole classiche fisse del server con abbinamento aperto.',
    matchmakingPracticeHint:
      'Partita singola contro 1–3 bot con le tue impostazioni attuali.',
    matchmakingPrivateReadyHint:
      'Partita privata con i membri del tuo gruppo e impostazioni personalizzate.',
    searchingText: 'Ricerca giocatori...',

    // Notices
    notificationBoardTitle: 'Notifiche',
    noNotifications: 'Nessuna notifica in sospeso.',
    noticeLobbyCreated: 'Gruppo creato correttamente',
    noticeJoinedLobby: 'Ti sei unito al gruppo',
    noticeLeftLobby: 'Hai lasciato il gruppo',
    noticeInvitationSent: 'Invito inviato a',

    // Error texts
    errorNotConnected: 'Non sei connesso al server',
    errorEnterUsername: 'Inserisci un nome utente',
    lobbyErrorUsernameRequired:
      "Inserisci un nome utente per inviare l'invito.",
    lobbyErrorUserNotFound: 'Non abbiamo trovato quel giocatore.',
    lobbyErrorNotFriends:
      'Puoi invitare solo i giocatori della tua lista amici.',
    lobbyErrorOnlyHostCanInvite:
      "Solo l'organizzatore del gruppo può invitare i giocatori.",
    lobbyErrorCannotInviteSelf: 'Non puoi invitare te stesso.',
    lobbyErrorInviteeInGroup: 'Quel giocatore è già in un altro gruppo.',
    lobbyErrorLobbyFull: 'Questo gruppo è pieno.',
    lobbyErrorInvitationExists: 'Hai già invitato quel giocatore.',
    lobbyErrorInvitationNotFound: "Quell'invito non è più disponibile.",
    lobbyErrorLobbyGone:
      'Questo gruppo non esiste più. Abbiamo aggiornato il tuo gruppo.',
    lobbyErrorNotInLobby: 'Al momento non sei in un gruppo.',
    lobbyErrorAlreadyInLobby: 'Sei già in un gruppo.',
    lobbyErrorInvitationIdRequired: "All'invito manca il suo identificatore.",
    lobbyErrorColorTaken:
      'Questo colore è già scelto da un altro giocatore nel gruppo.',
    lobbyErrorInvalidColor:
      'Il colore del personaggio selezionato non è valido.',
    lobbyErrorOnlyHostCanConfigure:
      "Solo l'organizzatore del gruppo può cambiare le impostazioni della partita.",
    lobbyErrorInvalidConfig: 'La configurazione della partita non è valida.',
    lobbyErrorGeneric: "Impossibile completare l'azione del gruppo. Riprova.",
    chatErrorInvalidMessage:
      'I messaggi devono contenere tra 1 e {chatMax} caratteri.',
    chatErrorRateLimit:
      'Stai inviando messaggi troppo velocemente. Attendi un momento.',
    chatErrorGeneric: 'Impossibile inviare il messaggio. Riprova.',

    // Info texts
    needPrivateText:
      'Sono necessari almeno {playerMin} giocatori nel gruppo per iniziare in privato.',
    matchmakingFailed: 'Impossibile avviare la partita. Riprova.',
    matchmakingActiveGame:
      'Hai già una partita in corso. Falla terminare prima di iniziarne una nuova.',
    matchmakingPrivatePlayers:
      'Una partita privata richiede tra {playerMin} e {playerMax} giocatori.',
    matchmakingDifferentMap:
      'Il tuo gruppo sta già cercando su un’altra mappa. Annulla quella ricerca prima di sceglierne un’altra.',
    matchmakingNotInLobby:
      'Non sei più in un gruppo. Unisciti di nuovo a un gruppo e riprova.',
    matchmakingHostOnly:
      "Solo l'organizzatore del gruppo può avviare una partita privata.",
    matchmakingAlreadyQueued:
      "Un giocatore del tuo gruppo è già in coda per un'altra partita.",
    matchmakingLobbyChanged:
      'I membri del gruppo sono cambiati durante la ricerca. Annulla e riprova.',
    matchmakingTimeout:
      'La partita sta impiegando troppo tempo ad aprirsi. Riprova.',
    connectingToMatchHint: "Attendi mentre l'arena si apre.",
    connectingMatchEyebrow: 'PARTITA PRONTA',
    activeMatchNotice:
      'Hai già una partita in corso. Torna a giocarla per continuare.',
    returnToActiveMatch: 'Torna alla partita in corso',
    activeMatchCheckFailed:
      'Impossibile verificare se hai una partita in corso. Aggiorna la sala e riprova.',
    socketOnline: 'SOCKET CONNESSO',
    socketOffline: 'SOCKET DISCONNESSO',
    enterLobbyPrefix: 'Benvenuto nella sala, ',
    bannerDescription:
      "Gioca da solo o in gruppo, imposta le regole dell'arena e dai il via alla battaglia.",

    // Additional UI labels
    playerFallback: 'Giocatore',
    cancelSearch: 'Annulla ricerca',
    cancelSearchHint: 'Puoi annullare la ricerca in qualsiasi momento.',
    confirmedPlayers: 'giocatori confermati',
    connectingEngine: 'Connessione al motore di gioco...',
    creatingMatch: 'Creazione partita...',
    hostOnlyStartText: "Solo l'organizzatore può avviare la partita privata.",
    mapHint: 'Scegli una mappa',
    mapSizeSmall: 'Piccola',
    mapSizeMedium: 'Media',
    mapSizeLarge: 'Grande',
    matchStartingIn: 'La partita inizia tra',
    maxPlayers: 'max {playerMax}',
    modeHint: 'Scegli la tua sfida',
    modePracticeShort: 'PRATICA',
    modePrivateShort: 'PRIVATA',
    modePublicShort: 'PUBBLICA',
    playersInGroup: 'giocatore/i nel tuo gruppo',
    openSlot: 'Posto libero',
    preparingSearch: 'Preparazione della ricerca...',
    searchDoesNotExpire: 'la ricerca non scade',
    searchingMatch: 'RICERCA PARTITA',
    searchingPlayers: 'Ricerca giocatori...',
    startNow: 'Inizia ora',
    settingsHint: 'Personalizza la partita',
    expandSection: 'Espandi sezione',
    collapseSection: 'Comprimi sezione',
    layoutPresetGroupLabel: 'Vista della lobby',
    layoutCompact: 'Compatto',
    layoutBalanced: 'Bilanciato',
    layoutExpanded: 'Espanso',
    unreadMessages: '{count} nuovi',
    onlineCount: '{count} in linea',
  },
  friends: {
    friendList: 'Lista amici',
    addFriendPlaceholder: 'Aggiungi amico: Inserisci il nome utente esatto',
    addFriendButton: 'Invia',
    friendRequestText: 'ti ha inviato una richiesta di amicizia.',
    noFriendsYet: 'Non hai ancora amici aggiunti.',
    deleteFriendTitle: 'Elimina amico',
    deleteFriendConfirm: 'Sei sicuro di voler rimuovere',
    deleteFriendConfirm2: 'dalla tua lista amici?',
    rejectButton: 'Rifiuta',
    removeButton: 'Rimuovi',
    spectateTitle: 'Guarda la partita',
    inviteToLobby: 'Invita nel tuo gruppo',
    inGameStatus: 'In partita',
    add: '+ Aggiungi',
    sent: 'Inviata',
    noResults: 'Nessun risultato trovato.',
    loadingFriends: 'Caricamento amici...',
    loadingBlockedUsers: 'Caricamento utenti bloccati...',
    noIncomingRequests: 'Nessuna richiesta in sospeso.',
    errorFriendsLoad: 'Impossibile caricare gli amici. Riprova.',
    errorFriendsPartialLoad:
      'Impossibile caricare alcuni dati degli amici. Riprova.',
    errorFriendsBlockedLoad:
      'Impossibile caricare gli utenti bloccati. Riprova.',

    // Info texts
    friendSearchError: 'Errore nella ricerca di utenti',
    friendRequestSentTo: 'Richiesta inviata a {username}',
    friendAlreadySent: 'Richiesta già inviata a {username}',
    friendNotFound: 'Utente {username} non trovato',
    friendSelfRequest: 'Non puoi aggiungere te stesso come amico',
    friendBlocked: 'Non puoi interagire con questo utente',
    sendRequestError: "Errore nell'invio della richiesta",
    acceptRequestError:
      'Impossibile accettare la richiesta di amicizia. Riprova.',
    rejectRequestError:
      'Impossibile rifiutare la richiesta di amicizia. Riprova.',
    removeFriendError: 'Impossibile rimuovere questo amico. Riprova.',
  },
  aboutUs: {
    title: 'Informazioni su di noi',
    teamBadge: 'Squadra di 42 Madrid',
    subtitle:
      "Quattro sviluppatori di 42 Madrid che costruiscono un'esperienza arcade multigiocatore in tempo reale guidata da un'architettura software moderna.",
    contributionsLabel: 'Lavoro Assegnato e Punti Salienti',
    githubProfileAria: '{name} su GitHub',
    linkedinProfileAria: '{name} su LinkedIn',
    bombermanAccountAria: 'Account Bomberman di {name}',
    school42ProfileAria: 'Profilo 42 School di {name}',
    roles: {
      frontendLead:
        'Responsabile di Progetto, Qualità (QA) e Sviluppo Frontend',
      frontendArchitect:
        'Responsabile di Prodotto e Architettura/Design Frontend',
      backendLead: 'Responsabile Backend e Motore in Tempo Reale',
      devopsLead: 'Architetto Tecnico e Ingegnere DevOps',
    },
    contributions: {
      member1:
        'Architettura frontend e sistema di stile, tema scuro/arancione/ciano, routing, gestione errori e viste adattabili; sala riprogettata con regole configurabili, sincronizzazione live dell’host, inviti rapidi e bacheca avvisi; modalità spettatore, notifiche globali, accessibilità, motore i18n (EN/ES/IT), interfaccia sociale/chat, profilo e pagina del progetto, resilienza di sessione, gestione progetto e QA.',
      member2:
        'Visione di prodotto, identità visiva e architettura frontend; sprite e illustrazioni originali (Adobe Illustrator) con animazioni direzionali, bombe, esplosioni, potenziamenti, bordi muro, decorazioni dei tavoli e anteprime delle mappe; area di gioco PixiJS con rendering interpolato, camera dinamica, HUD di partita e a schermo intero, pagina Regole con la sua demo interattiva integrata, i18n e direzione visiva.',
      member3:
        'Autenticazione utente (cookie JWT HttpOnly e Google OAuth 2.0), gateway WebSocket in tempo reale con validazione dei messaggi, motore multigiocatore autoritativo (correzione del movimento, catene di bombe, potenziamenti, morte improvvisa a spirale, abbandono e riconnessione), abbinamento, gruppi sincronizzati, recupero partita attiva, chat globale, input da tastiera e architettura condivisa di tipi e limiti.',
      member4:
        'Orchestrazione Docker Compose, automazione Makefile e sicurezza Nginx (HTTPS/WSS, limiti di caricamento e healthcheck); schema, pulizia e dati iniziali con Prisma ORM e PostgreSQL; architettura backend e formato unificato errori HTTP/WS, sicurezza password e sessione, registro presenza socket, API utenti, amicizie/blocchi e avatar, persistenza cronologia, eliminazioni e XP, e contratto eventi WS.',
    },
  },
  aboutGame: {
    badge: `Guida al gioco ${APP_NAME}`,
    title: 'Informazioni sul gioco',
    subtitle:
      'Attraversa labirinti con blocchi distruttibili, piazza bombe, raccogli potenziamenti e sopravvivi agli avversari in questa arena multigiocatore in rete.',
    controlsTitle: 'Comandi',
    controlsSpace: 'SPAZIO',
    movementTitle: 'Movimento',
    movementDescription:
      'Muoviti con WASD, le frecce o toccando/cliccando una casella della mappa. Non è possibile muoversi in diagonale.',
    tapMove: 'Clicca casella',
    arrowKeysLabel: 'Frecce',
    or: 'oppure',
    moveUp: 'Muovi verso l’alto',
    moveDown: 'Muovi verso il basso',
    moveLeft: 'Muovi a sinistra',
    moveRight: 'Muovi a destra',
    actionTitle: 'Bomba',
    actionDescription:
      'Premi la barra spaziatrice o tocca/clicca sul tuo personaggio per piazzare una bomba.',
    tapBomb: 'Clicca giocatore',
    placeBomb: 'Piazza una bomba',
    objectiveTitle: 'Obiettivo',
    objectiveDescription:
      'Sopravvivi e diventa l’ultimo giocatore rimasto. Le bombe possono eliminare anche te: pianifica una via di fuga prima di piazzarle.',
    mechanicsTitle: 'Meccaniche principali',
    mechanics: {
      bombPlacement: {
        label: 'Posizionamento delle bombe',
        description:
          'Piazza bombe per distruggere i blocchi e intrappolare gli avversari nell’esplosione. Controlla la miccia e allontanati prima della detonazione.',
      },
      powerUps: {
        label: 'Potenziamenti',
        description:
          'Distruggi i blocchi per trovare potenziamenti per il raggio delle esplosioni, il numero di bombe piazzabili e la velocità di movimento.',
      },
      multiplayer: {
        label: 'Multigiocatore',
        description:
          'Sfida amici o altri giocatori in rete. Scegli una partita di pratica in solitaria, una partita privata nel tuo gruppo o l’abbinamento aperto.',
      },
    },
    matchModesTitle: 'Scegli una modalità di gioco',
    modes: {
      practice: {
        label: 'Pratica',
        description:
          'Gioca da solo contro 1–3 bot statici o attivi per imparare i comandi e mettere alla prova la tua strategia.',
      },
      private: {
        label: 'Partita privata',
        description:
          'Gioca con {playerMin}–{playerMax} partecipanti del tuo gruppo attuale in una partita privata.',
      },
      public: {
        label: 'Abbinamento pubblico',
        description:
          'Entra nella coda aperta. La partita inizia con almeno {playerMin} giocatori e può ospitarne fino a {playerMax}.',
      },
    },
    demoTitle: 'Prova l’arena',
    demoDescription:
      'Usa l’anteprima interattiva per provare a muoverti, piazzare bombe e sfuggire alle esplosioni.',
    startDemo: 'Avvia demo',
  },
  notFound: {
    title: 'Pagina non trovata',
    subtitle:
      'La pagina che cerchi non esiste, è stata spostata o l’URL non è corretto.',
    requestedPath: 'Percorso richiesto',
    backHome: 'Vai all’accesso',
    quickLinks: 'Navigazione rapida',
    quickLinksHint:
      'Scopri le regole, la suddivisione del progetto o conosci la squadra.',
  },
  errorBoundary: {
    badge: 'ERRORE IMPREVISTO',
    title: 'Qualcosa è andato storto',
    subtitle:
      'Si è verificato un errore imprevisto durante il caricamento della pagina. Puoi riprovare o tornare a una schermata sicura.',
  },
  game: {
    viewportLabel: 'Area di gioco',
    sidebarLabel: 'Pannello laterale della partita',
    leaveConfirm: {
      title: 'Abbandonare la partita?',
      yes: 'Sì',
      no: 'No',
    },
    reconnecting: {
      title: 'Riconnessione in corso...',
      subtitle: 'Connessione persa. Tentativo di riprendere la partita...',
    },
    rendererErrorTitle: 'Impossibile avviare il motore grafico',
    rendererErrorSubtitle:
      "Verifica che WebGL o l'accelerazione hardware siano attivi e riprova.",
  },

  spectator: {
    spectatorMode: 'Modalità spettatore',
    liveBadge: 'In diretta',
    playersScoreboard: 'Classifica giocatori in diretta',
    matchUnavailable: 'Partita non disponibile',
    resultTitle: 'Risultato della partita',
    focusPlayer: 'Metti a fuoco il giocatore',
    focusHint: 'Seleziona un giocatore per seguirne la visuale.',
  },

  hud: {
    alive: 'In piedi',
    down: 'Fuori',
    finalSeconds: 'Ultimi 20 secondi!',
    suddenDeath: 'Morte improvvisa!',
    suddenDeathSub: 'I muri si stanno chiudendo',
    countdownGo: 'VIA!',
  },

  topbar: {
    practiceMatch: 'Partita pratica',
    time: 'Tempo',
    overtime: 'Tempo supplementare',
    survivors: 'Sopravvissuti',
    map: 'Mappa',
    exitFullscreen: 'Esci da schermo intero',
    enterFullscreen: 'Entra in schermo intero',
    leave: 'Esci',
    zoomIn: 'Avvicina',
    zoomOut: 'Allontana',
  },
  endScreen: {
    deadTitle: 'Sei morto',
    victoryTitle: 'Hai vinto!',
    winnerTitle: 'Il vincitore è {name}',
    defeatTitle: 'Hai perso',
    drawTitle: 'Pareggio',
    keepWatching: 'Continua a guardare',
    restart: 'Ricomincia',
  },
  joinFailure: {
    notFoundTitle: 'Partita non trovata',
  },
  sidebar: {
    players: 'Giocatori',
    yourStats: 'Le tue statistiche',
    you: 'Tu',
  },
  legend: {
    title: 'Informazioni',
    wall: 'Muro',
    table: 'Tavolo indistruttibile',
    crate: 'Cassa distruttibile',
    bomb: 'Bomba',
    powerUps: 'Potenziamenti',
    powerUpSpeed: '+1 Velocità',
    powerUpRange: '+1 Raggio',
    powerUpBomb: '+1 Bomba',
  },
  notifications: {
    newFriendRequest: 'Hai ricevuto una nuova richiesta di amicizia.',
    viewInLobby: 'Vedi in sala',
  },
  stats: {
    badge: 'STATISTICHE',
    globalOverview: 'Panoramica globale',
    leaderboard: 'Classifica',
    players: 'Giocatori',
    topMap: 'Mappa più giocata',
    rank: 'Pos.',
    player: 'Giocatore',
    you: 'Tu',
    leaderboardEmpty: 'Nessun giocatore in classifica al momento.',
    matches: 'Partite',
    wins: 'Vittorie',
    losses: 'Sconfitte',
    draws: 'Pareggi',
    winRate: '% di vittorie',
    kills: 'Eliminazioni',
    goToLobby: 'Vai alla sala',
    viewFullStats: 'Vedi statistiche',
    loading: 'Caricamento statistiche...',
    loadErrorTitle: 'Impossibile caricare le statistiche',
    loadError: 'Impossibile raggiungere il server. Riprova.',
    date: 'Data',
    mode: 'Modalità',
    map: 'Mappa',
    duration: 'Durata',
    result: 'Risultato',
    position: 'Posizione',
    opponents: 'Avversari',
    resultWin: 'Vittoria',
    resultDraw: 'Pareggio',
    resultLoss: 'Sconfitta',
    previous: 'Precedente',
    next: 'Successiva',
    pageOf: 'Pagina {page} di {total}',
    historyLoadError: 'Impossibile caricare la cronologia delle partite',
    versus: 'vs',
  },
} as const;
