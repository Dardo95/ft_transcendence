/**
 * Spanish application translations.
 * Category: Translation Resource
 *
 * Contains user-facing strings grouped by domain so they can be found and
 * maintained easily, similar to how `auth.ts` organizes authentication texts.
 *
 * Translation resources must not contain application logic.
 */

import { APP_NAME } from '@/lib/brand';

export const appEs = {
  common: {
    retry: 'Reintentar',
    cancel: 'Cancelar',
    backToLobby: 'Volver a la sala',
    dismissNotification: 'Descartar notificación',
    online: 'En línea',
    offline: 'Desconectado',
    connecting: 'Conectando...',
    connectingToMatch: 'Conectando a la partida...',
    bombs: 'Bombas',
    blast: 'Alcance',
    speed: 'Velocidad',
    email: 'Correo electrónico',
    emailPlaceholder: 'Introduce tu correo electrónico',
    password: 'Contraseña',
    username: 'Nombre de usuario',
    networkError: 'No se pudo conectar con el servidor.',
    connectionLostTitle: 'No se pudo conectar al servidor',
    connectionLostSubtitle: 'El servidor no respondió a tiempo.',
    matchUnavailableSubtitle: 'Esta partida no existe o ya terminó.',
  },
  general: {
    battlefield: 'ENTRA EN LA ARENA',
    subTitle:
      'Regístrate o inicia sesión para jugar partidas multijugador, competir con otros jugadores y conectar con tus amigos.',
    userLabel: 'Usuario',
    connectedAs: 'Conectado como',
    termsOfService: 'Términos de servicio',
    privacyPolicy: 'Política de privacidad',
    aboutUs: 'Acerca de Nosotros',
    aboutGame: 'Acerca del Juego',
    aboutProject: 'Acerca del Proyecto',
    stats: 'Estadísticas del Juego',
    profile: 'Perfil de Usuario',
    logout: 'Cerrar sesión',
    login: 'Iniciar sesión',
    connected: 'Conectado al servidor',
    disconnected: 'Desconectado',
    openSession: 'Sesión abierta en otro navegador',
    sessionReplaced:
      'Esta cuenta se ha iniciado en otro navegador o dispositivo. Este navegador ha quedado desconectado.',
    reloadSession: 'Recuperar sesión',
    logoAlt: `Logotipo de ${APP_NAME}`,
    avatarAlt: 'Avatar',
    openMenu: 'Abrir menú de navegación',
    closeMenu: 'Cerrar menú de navegación',
    userMenu: 'Menú de usuario',
    statsSubtitle:
      'Consulta las métricas globales de la arena, la clasificación de jugadores y tu historial de partidas.',
    matchHistory: 'Historial de partidas',
    statsEmpty: 'Todavía no hay partidas registradas.',
  },
  lobby: {
    lobbyTitle: 'Sala de espera',
    yourLobby: 'Tu grupo',
    clickToInvite: 'Pulsa para invitar',
    quickInviteTitle: 'Invitar amigo en línea',
    noOnlineFriendsToInvite: 'No hay amigos en línea disponibles',
    host: 'Anfitrión',
    guest: 'Invitado',
    leaveGroup: 'Abandonar grupo',
    preparingGroup: 'Preparando tu grupo...',
    syncingLobby: 'Estamos sincronizando tu grupo con el servidor.',
    invitesYou: 'te invita a su grupo.',
    leaveBeforeAccept:
      'Abandona tu grupo actual antes de aceptar otra invitación.',
    globalChat: 'Chat Global',
    systemLabel: 'Sistema',
    userConnected: 'se ha conectado',
    userDisconnected: 'se ha desconectado',
    sendMessagePlaceholder: 'Enviar mensaje a todos los jugadores...',
    sendButton: 'Enviar',
    acceptButton: 'Aceptar',

    gameModuleLabel: 'Configuración de partida',
    socialModuleLabel: 'Social',
    modeLabel: 'Modo de Juego',
    modePracticeTitle: 'Práctica',
    modePracticeSub: '1 vs 1–3 Bots',
    modePrivateTitle: 'Partida Privada',
    modePrivateSub: 'Solo miembros del grupo',
    modePublicTitle: 'Partida Pública',
    modePublicSub: 'Emparejamiento abierto',

    mapLabel: 'Mapa Seleccionado',

    settingsLabel: 'Ajustes',
    initialBombsLabel: 'Bombas iniciales',
    initialBlastRadiusLabel: 'Alcance inicial',
    initialSpeedLabel: 'Velocidad base',
    fuseTimeLabel: 'Mecha',
    powerUpDropRateLabel: 'Potenciadores',
    matchDurationLabel: 'Tiempo de partida',
    practiceBotBehaviorLabel: 'Comportamiento del bot',
    practiceBotCountLabel: 'Número de bots',
    botStatic: 'Estático',
    botActive: 'Activo',
    presetClassic: 'Clásico',
    presetChaos: 'Caos',
    presetPure: 'Puro',
    presetQuick: 'Rápida',
    resetSettings: 'Restablecer',
    fixedPublicLabel: 'Valores fijos en público',
    hostOnlyLabel: 'Solo anfitrión',
    characterColorLabel: 'Color del personaje',

    matchmakingPracticeText: 'Empezar Práctica',
    matchmakingPrivateHostText: 'Empezar Partida Privada',
    matchmakingPrivateGuestText: 'Esperando al anfitrión...',
    matchmakingPublicText: 'Buscar jugadores para empezar partida',
    matchmakingPublicHint:
      'Reglas clásicas fijas del servidor con emparejamiento abierto.',
    matchmakingPracticeHint:
      'Partida individual contra 1–3 bots con tus ajustes actuales.',
    matchmakingPrivateReadyHint:
      'Partida privada con los miembros de tu grupo y ajustes personalizados.',
    searchingText: 'Buscando jugadores...',

    // Notices
    notificationBoardTitle: 'Notificaciones',
    noNotifications: 'Sin notificaciones pendientes.',
    noticeLobbyCreated: 'Grupo creado correctamente',
    noticeJoinedLobby: 'Te has unido al grupo',
    noticeLeftLobby: 'Has salido del grupo',
    noticeInvitationSent: 'Invitación enviada a',

    // Error texts
    errorNotConnected: 'No estás conectado al servidor',
    errorEnterUsername: 'Introduce un nombre de usuario',
    lobbyErrorUsernameRequired:
      'Introduce un nombre de usuario para enviar la invitación.',
    lobbyErrorUserNotFound: 'No hemos encontrado a ese jugador.',
    lobbyErrorNotFriends:
      'Solo puedes invitar a jugadores de tu lista de amigos.',
    lobbyErrorOnlyHostCanInvite:
      'Solo el anfitrión del grupo puede invitar jugadores.',
    lobbyErrorCannotInviteSelf: 'No puedes invitarte a ti mismo.',
    lobbyErrorInviteeInGroup: 'Ese jugador ya está en otro grupo.',
    lobbyErrorLobbyFull: 'Este grupo está lleno.',
    lobbyErrorInvitationExists: 'Ya has invitado a ese jugador.',
    lobbyErrorInvitationNotFound: 'Esa invitación ya no está disponible.',
    lobbyErrorLobbyGone: 'Este grupo ya no existe. Hemos actualizado tu grupo.',
    lobbyErrorNotInLobby: 'Ahora mismo no estás en un grupo.',
    lobbyErrorAlreadyInLobby: 'Ya estás en un grupo.',
    lobbyErrorInvitationIdRequired:
      'A la invitación le falta su identificador.',
    lobbyErrorColorTaken:
      'Ese color ya está ocupado por otro jugador del grupo.',
    lobbyErrorInvalidColor: 'El color de personaje seleccionado no es válido.',
    lobbyErrorOnlyHostCanConfigure:
      'Solo el anfitrión del grupo puede cambiar los ajustes de la partida.',
    lobbyErrorInvalidConfig: 'La configuración de la partida no es válida.',
    lobbyErrorGeneric:
      'No se pudo completar la acción del grupo. Inténtalo de nuevo.',
    chatErrorInvalidMessage:
      'Los mensajes deben tener entre 1 y {chatMax} caracteres.',
    chatErrorRateLimit:
      'Estás enviando mensajes demasiado rápido. Espera un momento.',
    chatErrorGeneric: 'No se pudo enviar el mensaje. Inténtalo de nuevo.',

    // Info texts
    needPrivateText:
      'Se necesitan al menos {playerMin} jugadores en el grupo para empezar en modo privado.',
    matchmakingFailed: 'No se pudo iniciar la partida. Inténtalo de nuevo.',
    matchmakingActiveGame:
      'Ya tienes una partida en curso. Termínala antes de empezar otra.',
    matchmakingPrivatePlayers:
      'Una partida privada necesita entre {playerMin} y {playerMax} jugadores.',
    matchmakingDifferentMap:
      'Tu grupo ya está buscando en otro mapa. Cancela esa búsqueda antes de elegir otro.',
    matchmakingNotInLobby:
      'Ya no estás en un grupo. Vuelve a unirte a un grupo e inténtalo de nuevo.',
    matchmakingHostOnly:
      'Solo el anfitrión del grupo puede iniciar una partida privada.',
    matchmakingAlreadyQueued:
      'Un jugador de tu grupo ya está buscando otra partida.',
    matchmakingLobbyChanged:
      'Los miembros del grupo cambiaron durante la búsqueda. Cancela e inténtalo de nuevo.',
    matchmakingTimeout:
      'La partida está tardando demasiado en abrirse. Inténtalo de nuevo.',
    connectingToMatchHint: 'Espera mientras se abre la arena.',
    connectingMatchEyebrow: 'PARTIDA LISTA',
    activeMatchNotice:
      'Ya tienes una partida en curso. Vuelve a ella para seguir jugando.',
    returnToActiveMatch: 'Ir a partida en curso',
    activeMatchCheckFailed:
      'No se pudo comprobar si tienes una partida en curso. Actualiza la sala e inténtalo de nuevo.',
    socketOnline: 'SOCKET CONECTADO',
    socketOffline: 'SOCKET DESCONECTADO',
    enterLobbyPrefix: 'Bienvenido a la sala, ',
    bannerDescription:
      'Juega solo o en grupo, ajusta las reglas de la arena y que empiece la batalla.',

    // Additional UI labels
    playerFallback: 'Jugador',
    cancelSearch: 'Cancelar búsqueda',
    cancelSearchHint: 'Puedes cancelar la búsqueda en cualquier momento.',
    confirmedPlayers: 'jugadores confirmados',
    connectingEngine: 'Conectando con el motor del servidor...',
    creatingMatch: 'Creando partida...',
    hostOnlyStartText: 'Solo el anfitrión puede iniciar la partida privada.',
    mapHint: 'Elige un mapa',
    mapSizeSmall: 'Pequeño',
    mapSizeMedium: 'Mediano',
    mapSizeLarge: 'Grande',
    matchStartingIn: 'La partida comienza en',
    maxPlayers: 'máx. {playerMax}',
    modeHint: 'Elige tu desafío',
    modePracticeShort: 'PRÁCTICA',
    modePrivateShort: 'PRIVADA',
    modePublicShort: 'PÚBLICA',
    playersInGroup: 'jugador(es) en tu grupo',
    openSlot: 'Hueco libre',
    preparingSearch: 'Preparando la búsqueda...',
    searchDoesNotExpire: 'la búsqueda no caduca',
    searchingMatch: 'BUSCANDO PARTIDA',
    searchingPlayers: 'Buscando jugadores...',
    startNow: 'Empezar ya',
    settingsHint: 'Personaliza la partida',
    expandSection: 'Desplegar sección',
    collapseSection: 'Minimizar sección',
    layoutPresetGroupLabel: 'Vista del lobby',
    layoutCompact: 'Compacto',
    layoutBalanced: 'Equilibrado',
    layoutExpanded: 'Expandido',
    unreadMessages: '{count} nuevos',
    onlineCount: '{count} en línea',
  },
  friends: {
    friendList: 'Lista de Amigos',
    addFriendPlaceholder: 'Añadir amigo: introducir nombre de usuario',
    addFriendButton: 'Enviar',
    friendRequestText: 'te envió una solicitud de amistad.',
    noFriendsYet: 'No tienes amigos añadidos aún.',
    deleteFriendTitle: 'Eliminar amigo',
    deleteFriendConfirm: '¿Estás seguro de que deseas eliminar a',
    deleteFriendConfirm2: 'de tu lista de amigos?',
    rejectButton: 'Rechazar',
    removeButton: 'Eliminar',
    spectateTitle: 'Espectar partida',
    inviteToLobby: 'Invitar a tu grupo',
    inGameStatus: 'En partida',
    add: '+ Añadir',
    sent: 'Enviada',
    noResults: 'No se encontraron usuarios.',
    loadingFriends: 'Cargando amigos...',
    loadingBlockedUsers: 'Cargando usuarios bloqueados...',
    noIncomingRequests: 'No hay solicitudes pendientes.',
    errorFriendsLoad: 'No se pudieron cargar tus amigos. Inténtalo de nuevo.',
    errorFriendsPartialLoad:
      'No se pudieron cargar algunos datos de amigos. Inténtalo de nuevo.',
    errorFriendsBlockedLoad:
      'No se pudieron cargar los usuarios bloqueados. Inténtalo de nuevo.',

    // Info texts
    friendSearchError: 'Error buscando usuarios',
    friendRequestSentTo: 'Solicitud enviada a {username}',
    friendAlreadySent: 'Solicitud ya enviada a {username}',
    friendNotFound: 'Usuario {username} no encontrado',
    friendSelfRequest: 'No puedes añadirte a ti mismo como amigo',
    friendBlocked: 'No puedes interactuar con este usuario',
    sendRequestError: 'Error al enviar solicitud',
    acceptRequestError:
      'No se pudo aceptar la solicitud de amistad. Inténtalo de nuevo.',
    rejectRequestError:
      'No se pudo rechazar la solicitud de amistad. Inténtalo de nuevo.',
    removeFriendError: 'No se pudo eliminar a este amigo. Inténtalo de nuevo.',
  },
  aboutUs: {
    title: 'Sobre Nosotros',
    teamBadge: 'Equipo de 42 Madrid',
    subtitle:
      'Cuatro desarrolladores de 42 Madrid creando una experiencia arcade multijugador en tiempo real impulsada por arquitectura de software moderna.',
    contributionsLabel: 'Trabajo Asignado y Logros',
    githubProfileAria: '{name} en GitHub',
    linkedinProfileAria: '{name} en LinkedIn',
    bombermanAccountAria: 'Cuenta de Bomberman de {name}',
    school42ProfileAria: 'Perfil de 42 School de {name}',
    roles: {
      frontendLead:
        'Responsable de Proyecto, Calidad (QA) y Desarrollo Frontend',
      frontendArchitect:
        'Responsable de Producto y Arquitectura/Diseño Frontend',
      backendLead: 'Líder de Backend y Motor en Tiempo Real',
      devopsLead: 'Arquitecto Técnico e Ingeniero DevOps',
    },
    contributions: {
      member1:
        'Arquitectura frontend y sistema de diseño, tema oscuro/naranja/cian, enrutamiento, recuperación de errores y vistas adaptables; rediseño del lobby con reglas configurables, sincronización en vivo del anfitrión, invitaciones rápidas y panel de avisos; modo espectador, notificaciones globales, accesibilidad, motor i18n (EN/ES/IT), interfaz social/chat, perfil y página de proyecto, resiliencia de sesión, gestión y QA.',
      member2:
        'Visión de producto, identidad de marca y arquitectura frontend; sprites e ilustraciones originales (Adobe Illustrator) con animaciones direccionales, bombas, explosiones, potenciadores, bordes de pared, decoración de mesas y vistas previas de mapas; lienzo PixiJS con renderizado interpolado, cámara dinámica, HUD de partida y pantalla completa, página de Reglas con su demo interactiva integrada, i18n y dirección visual.',
      member3:
        'Autenticación de usuarios (cookies JWT HttpOnly y Google OAuth 2.0), pasarelas WebSocket en tiempo real con validación de mensajes, motor multijugador autoritativo (corrección de movimiento, cadenas de bombas, potenciadores, muerte súbita en espiral, abandono y gracia de reconexión), emparejamiento, grupos sincronizados, recuperación de partida activa, chat global, entrada de teclado y arquitectura compartida.',
      member4:
        'Orquestación con Docker Compose, automatización Makefile y seguridad Nginx (HTTPS/WSS, límites de subida y healthchecks); esquema, limpieza y datos iniciales con Prisma ORM y PostgreSQL; arquitectura backend y formato unificado de errores HTTP/WS, seguridad de contraseñas y sesión, registro de presencia de sockets, APIs de usuarios, amistades/bloqueos y avatares, persistencia de historial, eliminaciones y XP, y contrato WS.',
    },
  },
  aboutGame: {
    badge: `Guía para jugar a ${APP_NAME}`,
    title: 'Sobre el Juego',
    subtitle:
      'Recorre laberintos con bloques destructibles, coloca bombas, recoge potenciadores y sobrevive a tus rivales en esta arena multijugador en línea.',
    controlsTitle: 'Controles',
    controlsSpace: 'ESPACIO',
    movementTitle: 'Movimiento',
    movementDescription:
      'Muévete con WASD, las flechas o tocando/clicando una casilla del tablero. No se permite el movimiento diagonal.',
    tapMove: 'Pulsa una casilla',
    arrowKeysLabel: 'Flechas',
    or: 'o',
    moveUp: 'Mover hacia arriba',
    moveDown: 'Mover hacia abajo',
    moveLeft: 'Mover hacia la izquierda',
    moveRight: 'Mover hacia la derecha',
    actionTitle: 'Bomba',
    actionDescription:
      'Pulsa la barra espaciadora o toca/clica sobre tu personaje para colocar una bomba.',
    tapBomb: 'Pulsa al jugador',
    placeBomb: 'Colocar bomba',
    objectiveTitle: 'Objetivo',
    objectiveDescription:
      'Sobrevive y sé el último jugador en pie. Las bombas también pueden eliminarte, así que planea una ruta de escape antes de colocarlas.',
    mechanicsTitle: 'Mecánicas principales',
    mechanics: {
      bombPlacement: {
        label: 'Colocación de bombas',
        description:
          'Coloca bombas para destruir bloques y atrapar a tus rivales en la explosión. Vigila la mecha y aléjate antes de que detone.',
      },
      powerUps: {
        label: 'Potenciadores',
        description:
          'Rompe bloques para encontrar potenciadores de alcance de explosión, cantidad de bombas simultáneas y velocidad de movimiento.',
      },
      multiplayer: {
        label: 'Multijugador',
        description:
          'Compite en línea con amigos u otros jugadores. Elige práctica individual, una partida privada en tu grupo o emparejamiento abierto.',
      },
    },
    matchModesTitle: 'Elige un modo de juego',
    modes: {
      practice: {
        label: 'Práctica',
        description:
          'Juega en solitario contra 1–3 bots estáticos o activos para aprender los controles y probar tu estrategia.',
      },
      private: {
        label: 'Partida privada',
        description:
          'Juega con entre {playerMin} y {playerMax} participantes de tu grupo actual en una partida privada.',
      },
      public: {
        label: 'Emparejamiento público',
        description:
          'Únete a la cola abierta. La partida empieza cuando hay al menos {playerMin} jugadores y admite hasta {playerMax}.',
      },
    },
    demoTitle: 'Prueba la arena',
    demoDescription:
      'Usa la vista interactiva para probar el movimiento, colocar bombas y escapar de las explosiones.',
    startDemo: 'Empezar demo',
  },
  notFound: {
    title: 'Página no encontrada',
    subtitle:
      'La página que buscas no existe, se ha movido o la URL no es correcta.',
    requestedPath: 'Ruta solicitada',
    backHome: 'Ir al inicio de sesión',
    quickLinks: 'Navegación rápida',
    quickLinksHint:
      'Descubre las reglas, el desglose del proyecto o conoce al equipo.',
  },
  errorBoundary: {
    badge: 'ERROR INESPERADO',
    title: 'Algo salió mal',
    subtitle:
      'Se ha producido un error inesperado al mostrar esta página. Puedes reintentar o volver a una pantalla segura.',
  },
  game: {
    viewportLabel: 'Área de juego',
    sidebarLabel: 'Panel lateral de la partida',
    leaveConfirm: {
      title: '¿Abandonar partida?',
      yes: 'Sí',
      no: 'No',
    },
    reconnecting: {
      title: 'Reconectando...',
      subtitle: 'Se perdió la conexión. Intentando retomar la partida...',
    },
    rendererErrorTitle: 'No se pudo iniciar el motor gráfico',
    rendererErrorSubtitle:
      'Comprueba que WebGL o la aceleración por hardware estén activados e inténtalo de nuevo.',
  },

  spectator: {
    spectatorMode: 'Modo espectador',
    liveBadge: 'En directo',
    playersScoreboard: 'Marcador de jugadores en directo',
    matchUnavailable: 'Partida no disponible',
    resultTitle: 'Resultado de la partida',
    focusPlayer: 'Enfocar jugador',
    focusHint: 'Selecciona un jugador para seguir su vista.',
  },

  hud: {
    alive: 'En pie',
    down: 'Fuera',
    finalSeconds: '¡Últimos 20 segundos!',
    suddenDeath: '¡Muerte súbita!',
    suddenDeathSub: 'Los muros se cierran',
    countdownGo: '¡YA!',
  },

  topbar: {
    practiceMatch: 'Partida práctica',
    time: 'Tiempo',
    overtime: 'Tiempo extra',
    survivors: 'Supervivientes',
    map: 'Mapa',
    exitFullscreen: 'Salir de pantalla completa',
    enterFullscreen: 'Entrar en pantalla completa',
    leave: 'Salir',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
  },
  endScreen: {
    deadTitle: 'Has muerto',
    victoryTitle: '¡Ganaste!',
    winnerTitle: 'El ganador es {name}',
    defeatTitle: 'Perdiste',
    drawTitle: 'Empate',
    keepWatching: 'Seguir viendo',
    restart: 'Reiniciar',
  },
  joinFailure: {
    notFoundTitle: 'Partida no encontrada',
  },
  sidebar: {
    players: 'Jugadores',
    yourStats: 'Tus estadísticas',
    you: 'Tú',
  },
  legend: {
    title: 'Información',
    wall: 'Muro',
    table: 'Mesa indestructible',
    crate: 'Caja destructible',
    bomb: 'Bomba',
    powerUps: 'Mejoras',
    powerUpSpeed: '+1 Velocidad',
    powerUpRange: '+1 Alcance',
    powerUpBomb: '+1 Bomba',
  },
  notifications: {
    newFriendRequest: 'Has recibido una nueva solicitud de amistad.',
    viewInLobby: 'Ver en la sala',
  },
  stats: {
    badge: 'ESTADÍSTICAS',
    globalOverview: 'Resumen global',
    leaderboard: 'Clasificación',
    players: 'Jugadores',
    topMap: 'Mapa más jugado',
    rank: 'Puesto',
    player: 'Jugador',
    you: 'Tú',
    leaderboardEmpty: 'Todavía no hay jugadores clasificados.',
    matches: 'Partidas',
    wins: 'Victorias',
    losses: 'Derrotas',
    draws: 'Empates',
    winRate: '% de victorias',
    kills: 'Eliminaciones',
    goToLobby: 'Ir a la sala',
    viewFullStats: 'Ver estadísticas',
    loading: 'Cargando estadísticas...',
    loadErrorTitle: 'No se pudieron cargar las estadísticas',
    loadError: 'No se pudo conectar con el servidor. Inténtalo de nuevo.',
    date: 'Fecha',
    mode: 'Modo',
    map: 'Mapa',
    duration: 'Duración',
    result: 'Resultado',
    position: 'Posición',
    opponents: 'Rivales',
    resultWin: 'Victoria',
    resultDraw: 'Empate',
    resultLoss: 'Derrota',
    previous: 'Anterior',
    next: 'Siguiente',
    pageOf: 'Página {page} de {total}',
    historyLoadError: 'No se pudo cargar tu historial de partidas',
    versus: 'vs',
  },
} as const;
