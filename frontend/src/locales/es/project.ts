/**
 * Spanish project page translations.
 * Category: Translation Resource
 *
 * Contains user-facing strings related to:
 * - Claimed module breakdown and points.
 * - Module requirements.
 *
 * Translation resources must not contain application logic.
 */

export const projectEs = {
  title: 'Sobre el Proyecto',
  repository: 'Repositorio',
  repositoryAria: 'Repositorio de GitHub del proyecto',
  subtitle:
    'Especificación técnica, arquitectura del sistema y desglose de módulos evaluados según la normativa oficial (v21.2).',
  summaryMandatory: 'Obligatorio',
  summaryBonus: 'Bonus',
  mandatoryHeading: 'Módulos Obligatorios de Base',
  bonusHeading: 'Módulos Bonus (Máx 5 pts)',
  extraHeading: 'Funcionalidades extra',
  extraDesc:
    'Funcionalidades seleccionadas de otros módulos del subject junto con mejoras propias pensadas para elevar el proyecto más allá de los puntos evaluados.',
  extraCountLabel: 'Funcionalidades',
  extraOrigins: {
    subject: 'Del subject',
    custom: 'Propia',
  },
  pointsLabel: 'Puntos Declarados',
  pts: 'pts',
  minPoints: 'Mín 14 pts',
  maxPoints: 'Máx 5 pts',
  colModule: 'Módulo',
  colCategory: 'Categoría',
  colType: 'Tipo',
  colPoints: 'Puntos',
  categories: {
    web: 'Web',
    userMgmt: 'Gestión de usuarios',
    gaming: 'Juego y experiencia de usuario',
    a11y: 'Accesibilidad e internacionalización',
  },
  types: {
    major: 'Mayor (2 pts)',
    minor: 'Menor (1 pt)',
  },
  modules: {
    frameworks: {
      title: 'Usar un framework tanto para el frontend como para el backend',
      requirements: [
        'Framework de frontend (React, Vue, Angular, Svelte, etc.).',
        'Framework de backend (Express, NestJS, Django, Flask, Ruby on Rails, etc.).',
        'Los frameworks full-stack (Next.js, Nuxt.js, SvelteKit) cuentan como ambos si se usan sus capacidades de frontend y backend.',
      ],
    },
    websockets: {
      title:
        'Implementar funcionalidades en tiempo real mediante WebSockets o una tecnología similar',
      requirements: [
        'Actualizaciones en tiempo real entre clientes.',
        'Gestionar la conexión y la desconexión de forma correcta.',
        'Difusión eficiente de mensajes.',
      ],
    },
    interaction: {
      title: 'Permitir que los usuarios interactúen con otros usuarios',
      requirements: [
        'Un sistema de chat básico (enviar/recibir mensajes entre usuarios).',
        'Un sistema de perfiles (ver la información de los usuarios).',
        'Un sistema de amigos (añadir/eliminar amigos, ver la lista de amigos).',
      ],
    },
    userMgmt: {
      title: 'Gestión de usuarios estándar y autenticación',
      requirements: [
        'Los usuarios pueden actualizar la información de su perfil.',
        'Los usuarios pueden subir un avatar (con un avatar por defecto si no se proporciona).',
        'Los usuarios pueden añadir a otros usuarios como amigos y ver su estado en línea.',
        'Los usuarios disponen de una página de perfil que muestra su información.',
      ],
    },
    game: {
      title:
        'Implementar un juego web completo en el que los usuarios puedan jugar entre ellos',
      requirements: [
        'El juego puede ser multijugador en tiempo real (p. ej., Pong, ajedrez, tres en raya, juegos de cartas, etc.).',
        'Los jugadores deben poder disputar partidas en vivo.',
        'El juego debe tener reglas claras y condiciones de victoria/derrota.',
        'El juego puede ser en 2D o en 3D.',
      ],
    },
    remote: {
      title:
        'Jugadores remotos: permitir que dos jugadores en ordenadores separados jueguen la misma partida en tiempo real',
      requirements: [
        'Gestionar la latencia de red y las desconexiones de forma correcta.',
        'Ofrecer una experiencia fluida en el juego remoto.',
        'Implementar la lógica de reconexión.',
      ],
    },
    multiplayer: {
      title: 'Juego multijugador (más de dos jugadores)',
      requirements: [
        'Soporte para tres o más jugadores simultáneamente.',
        'Mecánicas de juego justas para todos los participantes.',
        'Sincronización correcta entre todos los clientes.',
      ],
    },
    orm: {
      title: 'Usar un ORM para la base de datos',
      requirements: [
        'Un ORM (Object-Relational Mapping) es una técnica de programación que permite interactuar con una base de datos relacional mediante código orientado a objetos en lugar de escribir SQL directamente.',
        'PrismaORM fue elegido para su implementación, proporcionando un esquema de base de datos limpio, tipos automáticos de TypeScript y una fácil integración con NestJS y PostgreSQL.',
      ],
    },
    i18n: {
      title: 'Soporte para varios idiomas (al menos 3 idiomas)',
      requirements: [
        'Implementar un sistema de i18n (internacionalización).',
        'Al menos 3 traducciones completas de idiomas.',
        'Selector de idioma en la interfaz.',
        'Todo el texto visible para el usuario debe ser traducible.',
      ],
    },
    customization: {
      title: 'Opciones de personalización del juego',
      requirements: [
        'Potenciadores, ataques o habilidades especiales.',
        'Mapas o temas diferentes.',
        'Ajustes del juego personalizables.',
        'Deben estar disponibles las opciones por defecto.',
      ],
    },
    stats: {
      title: 'Estadísticas del juego e historial de partidas',
      requirements: [
        'Registrar las estadísticas del usuario (victorias, derrotas, clasificación, nivel, etc.).',
        'Mostrar el historial de partidas (partidas 1v1, fechas, resultados, rivales).',
        'Mostrar logros y progresión.',
        'Integración con la tabla de clasificación.',
      ],
    },
    spectator: {
      title: 'Implementar el modo espectador para los juegos',
      requirements: [
        'Permitir a los usuarios ver partidas en curso.',
        'Actualizaciones en tiempo real para los espectadores.',
        'Opcional: chat de espectadores.',
      ],
    },
    oauth: {
      title:
        'Implementar autenticación remota con OAuth 2.0 (Google, GitHub, 42, etc.)',
      requirements: [
        'OAuth 2.0 es una forma segura de que las aplicaciones accedan a tu información en otro servicio, permitiéndote iniciar sesión directamente con ese servicio en lugar de darle tu contraseña a la aplicación.',
        'Se ha elegido implementar Google OAuth 2.0.',
      ],
    },
  },
  extraFeatures: {
    advancedChat: {
      title: 'Funcionalidades avanzadas de chat',
      highlights: [
        'Capacidad de bloquear usuarios para que no te envíen mensajes (parcial: bloqueo social desde la lista de amigos y perfiles públicos — cancela amistades/solicitudes, oculta el estado en línea e impide invitaciones de grupo; el chat global sigue siendo público).',
        'Acceso a perfiles de usuario desde la interfaz de chat (nombres de usuario y avatares clicables en el chat global).',
      ],
    },
    gamification: {
      title:
        'Un sistema de gamificación para recompensar a los usuarios por sus acciones',
      highlights: [
        'Implementar al menos 3 de los siguientes: logros, insignias, tablas de clasificación, sistema de XP/niveles, retos diarios, recompensas (parcial: sistema de XP/niveles).',
        'El sistema debe ser persistente (guardado en base de datos) (XP y niveles guardados en PostgreSQL).',
        'Respuesta visual para los usuarios (notificaciones, barras de progreso, etc.) (barra de progreso de nivel en perfiles privados y públicos).',
        'Reglas claras y mecánicas de progresión (XP otorgada al finalizar partidas).',
      ],
    },
    gameStats: {
      title: 'Estadísticas del juego e historial de partidas',
      highlights: [
        'Registrar las estadísticas del usuario (victorias, derrotas, clasificación, nivel, etc.) (parcial: victorias, derrotas, bajas, partidas y nivel persistidos vía API).',
        'Mostrar el historial de partidas (partidas 1v1, fechas, resultados, rivales) (parcial: partidas finalizadas, posiciones, resultados y bajas guardados en PostgreSQL vía API).',
        'Mostrar logros y progresión (parcial: progresión de XP y nivel visible en perfiles).',
      ],
    },
    themeTokens: {
      title: 'Tema oscuro propio y tokens de diseño',
      highlights: [
        'Tema oscuro propio basado en variables CSS semánticas en RGBA en index.css.',
        'Tokens Tailwind centralizados en layoutStyles.ts compartidos entre páginas, modales, capas superpuestas y el panel de partida.',
        'Diseño adaptable a escritorio, tablet y móvil.',
      ],
    },
    artDirection: {
      title: 'Sprites originales en Illustrator y arte asistido por IA',
      highlights: [
        'Personajes, casillas, bombas y potenciadores originales creados por el equipo en Adobe Illustrator.',
        'Arte e ilustraciones de interfaz generados con IA directamente a partir de nuestros propios sprites originales de Illustrator para mantener coherencia visual.',
        'Escenarios animados de personajes en la sala de espera con variantes de color por jugador, sombras y brillo.',
      ],
    },
    botsAndDemo: {
      title: 'Bots de práctica y demo interactiva en Reglas',
      highlights: [
        'Bots configurables en servidor (1–3, estáticos o activos) para partidas individuales de práctica sin espera de emparejamiento.',
        'Demo local jugable con bots básicos integrada directamente en la página de Reglas.',
        'Guía interactiva de teclas para probar movimiento, bombas, alcance y potenciadores antes de jugar en vivo.',
      ],
    },
    lobbyChatUx: {
      title: 'Experiencia mejorada de sala y chat global',
      highlights: [
        'Tarjeta de grupo animada de 4 plazas con roles de anfitrión/invitado y selector de color en vivo.',
        'Aviso de recuperación de partida activa y botón "Empezar ya" durante la cuenta atrás pública.',
        'Avisos de sistema en tiempo real al entrar/salir en el chat global con limitación de frecuencia en el servidor.',
      ],
    },
    resilience: {
      title: 'Resiliencia de sesión y partida',
      highlights: [
        'Control de sesión única entre pestañas y navegadores mediante SessionReplacedDialog.',
        'Diálogo de confirmación al abandonar partida con aviso al cerrar la página del navegador.',
        'Ventana de reconexión de 30 s con aviso de reconexión en directo y un ErrorBoundary global de rutas.',
      ],
    },
  },
} as const;
