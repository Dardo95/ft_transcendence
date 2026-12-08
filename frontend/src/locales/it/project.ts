/**
 * Italian project page translations.
 * Category: Translation Resource
 *
 * Contains user-facing strings related to:
 * - Claimed module breakdown and points.
 * - Module requirements.
 *
 * Translation resources must not contain application logic.
 */

export const projectIt = {
  title: 'Informazioni sul Progetto',
  repository: 'Repository',
  repositoryAria: 'Repository GitHub del progetto',
  subtitle:
    'Specifiche tecniche, architettura di sistema e suddivisione dei moduli valutati secondo il regolamento ufficiale di 42 (v21.2).',
  summaryMandatory: 'Obbligatorio',
  summaryBonus: 'Bonus',
  mandatoryHeading: 'Moduli Obbligatori di Base',
  bonusHeading: 'Moduli Bonus (Max 5 pt)',
  extraHeading: 'Funzionalità extra',
  extraDesc:
    'Funzionalità selezionate da altri moduli del subject insieme ad aggiunte personalizzate pensate per arricchire il progetto oltre i punti valutati.',
  extraCountLabel: 'Funzionalità',
  extraOrigins: {
    subject: 'Dal subject',
    custom: 'Propria',
  },
  pointsLabel: 'Punti Dichiarati',
  pts: 'pt',
  minPoints: 'Min 14 pt',
  maxPoints: 'Max 5 pt',
  colModule: 'Modulo',
  colCategory: 'Categoria',
  colType: 'Tipo',
  colPoints: 'Punti',
  categories: {
    web: 'Web',
    userMgmt: 'Gestione utenti',
    gaming: 'Gioco ed esperienza utente',
    a11y: 'Accessibilità e internazionalizzazione',
  },
  types: {
    major: 'Maggiore (2 pt)',
    minor: 'Minore (1 pt)',
  },
  modules: {
    frameworks: {
      title: 'Usare un framework sia per il frontend che per il backend',
      requirements: [
        'Framework frontend (React, Vue, Angular, Svelte, ecc.).',
        'Framework backend (Express, NestJS, Django, Flask, Ruby on Rails, ecc.).',
        'I framework full-stack (Next.js, Nuxt.js, SvelteKit) contano come entrambi se si usano le loro capacità frontend e backend.',
      ],
    },
    websockets: {
      title:
        'Implementare funzionalità in tempo reale tramite WebSocket o una tecnologia simile',
      requirements: [
        'Aggiornamenti in tempo reale tra i client.',
        'Gestire connessione e disconnessione in modo corretto.',
        'Diffusione efficiente dei messaggi.',
      ],
    },
    interaction: {
      title: 'Permettere agli utenti di interagire con altri utenti',
      requirements: [
        'Un sistema di chat di base (invio/ricezione di messaggi tra utenti).',
        'Un sistema di profili (visualizzazione delle informazioni degli utenti).',
        'Un sistema di amici (aggiunta/rimozione di amici, elenco amici).',
      ],
    },
    userMgmt: {
      title: 'Gestione utenti standard e autenticazione',
      requirements: [
        'Gli utenti possono aggiornare le informazioni del proprio profilo.',
        'Gli utenti possono caricare un avatar (con un avatar predefinito se non fornito).',
        'Gli utenti possono aggiungere altri utenti come amici e vederne lo stato in linea.',
        'Gli utenti hanno una pagina profilo che mostra le loro informazioni.',
      ],
    },
    game: {
      title:
        'Implementare un gioco web completo in cui gli utenti possono sfidarsi',
      requirements: [
        'Il gioco può essere multigiocatore in tempo reale (ad es. Pong, scacchi, tris, giochi di carte, ecc.).',
        'I giocatori devono poter disputare partite dal vivo.',
        'Il gioco deve avere regole chiare e condizioni di vittoria/sconfitta.',
        'Il gioco può essere 2D o 3D.',
      ],
    },
    remote: {
      title:
        'Giocatori remoti: consentire a due giocatori su computer separati di giocare la stessa partita in tempo reale',
      requirements: [
        'Gestire latenza di rete e disconnessioni in modo corretto.',
        'Offrire un’esperienza fluida nel gioco remoto.',
        'Implementare la logica di riconnessione.',
      ],
    },
    multiplayer: {
      title: 'Partita multigiocatore (più di due giocatori)',
      requirements: [
        'Supporto per tre o più giocatori contemporaneamente.',
        'Meccaniche di gioco eque per tutti i partecipanti.',
        'Sincronizzazione corretta tra tutti i client.',
      ],
    },
    orm: {
      title: 'Usare un ORM per il database',
      requirements: [
        'Un ORM (Object-Relational Mapping) è una tecnica di programmazione che consente di interagire con un database relazionale tramite codice orientato agli oggetti invece di scrivere SQL direttamente.',
        'PrismaORM è stato scelto per l’implementazione, fornendo uno schema di database pulito, tipi TypeScript automatici e facile integrazione con NestJS e PostgreSQL.',
      ],
    },
    i18n: {
      title: 'Supporto per più lingue (almeno 3 lingue)',
      requirements: [
        'Implementare un sistema di i18n (internazionalizzazione).',
        'Almeno 3 traduzioni complete.',
        'Selettore della lingua nell’interfaccia.',
        'Tutto il testo visibile all’utente deve essere traducibile.',
      ],
    },
    customization: {
      title: 'Opzioni di personalizzazione del gioco',
      requirements: [
        'Potenziamenti, attacchi o abilità speciali.',
        'Mappe o temi diversi.',
        'Impostazioni di gioco personalizzabili.',
        'Le opzioni predefinite devono essere disponibili.',
      ],
    },
    stats: {
      title: 'Statistiche di gioco e cronologia delle partite',
      requirements: [
        'Tenere traccia delle statistiche di gioco (vittorie, sconfitte, classifica, livello, ecc.).',
        'Mostrare la cronologia delle partite (partite 1v1, date, risultati, avversari).',
        'Mostrare obiettivi e progressione.',
        'Integrazione con la classifica.',
      ],
    },
    spectator: {
      title: 'Implementare la modalità spettatore per i giochi',
      requirements: [
        'Permettere agli utenti di guardare le partite in corso.',
        'Aggiornamenti in tempo reale per gli spettatori.',
        'Opzionale: chat degli spettatori.',
      ],
    },
    oauth: {
      title:
        'Implementare l’autenticazione remota con OAuth 2.0 (Google, GitHub, 42, ecc.)',
      requirements: [
        'OAuth 2.0 è un modo sicuro per consentire alle applicazioni di accedere alle tue informazioni su un altro servizio, permettendoti di accedere direttamente con quel servizio invece di fornire la tua password all’applicazione.',
        'È stato scelto di implementare Google OAuth 2.0.',
      ],
    },
  },
  extraFeatures: {
    advancedChat: {
      title: 'Funzionalità avanzate della chat',
      highlights: [
        'Possibilità di bloccare gli utenti dall’inviarti messaggi (parziale: blocco sociale dalla lista amici e dai profili pubblici — annulla amicizie/richieste, nasconde lo stato in linea e impedisce inviti al gruppo; la chat globale resta pubblica).',
        'Accesso ai profili utente dall’interfaccia della chat (nomi utente e avatar cliccabili nella chat globale).',
      ],
    },
    gamification: {
      title:
        'Un sistema di gamification per premiare gli utenti per le loro azioni',
      highlights: [
        'Implementare almeno 3 dei seguenti: obiettivi, badge, classifiche, sistema XP/livelli, sfide giornaliere, ricompense (parziale: sistema XP/livelli).',
        'Il sistema deve essere persistente (salvato nel database) (XP e livelli salvati in PostgreSQL).',
        'Riscontro visivo per gli utenti (notifiche, barre di progresso, ecc.) (barra di progresso del livello sui profili privati e pubblici).',
        'Regole chiare e meccaniche di progressione (XP assegnati al termine delle partite).',
      ],
    },
    gameStats: {
      title: 'Statistiche di gioco e cronologia delle partite',
      highlights: [
        'Tenere traccia delle statistiche di gioco (vittorie, sconfitte, classifica, livello, ecc.) (parziale: vittorie, sconfitte, eliminazioni, partite e livello salvati via API).',
        'Mostrare la cronologia delle partite (partite 1v1, date, risultati, avversari) (parziale: partite concluse, piazzamenti, risultati ed eliminazioni salvati in PostgreSQL via API).',
        'Mostrare obiettivi e progressione (parziale: progressione XP e livello visibile nei profili).',
      ],
    },
    themeTokens: {
      title: 'Tema scuro personalizzato e token di stile',
      highlights: [
        'Tema scuro personalizzato basato su variabili CSS semantiche in RGBA in index.css.',
        'Token Tailwind centralizzati in layoutStyles.ts condivisi tra pagine, finestre modali, livelli sovrapposti e pannello di partita.',
        'Layout adattabile per desktop, tablet e dispositivi mobili.',
      ],
    },
    artDirection: {
      title: 'Sprite originali in Illustrator e grafica assistita da IA',
      highlights: [
        'Personaggi, caselle, bombe e potenziamenti originali realizzati dalla squadra in Adobe Illustrator.',
        'Illustrazioni e risorse grafiche generate con IA direttamente a partire dai nostri sprite originali in Illustrator per mantenere coerenza visiva.',
        'Palco animato dei personaggi nella sala d’attesa con varianti colore per giocatore, ombre e bagliore.',
      ],
    },
    botsAndDemo: {
      title: 'Bot di pratica e demo interattiva nelle Regole',
      highlights: [
        'Bot configurabili lato server (1–3, statici o attivi) per partite di pratica in solitaria senza tempi di attesa.',
        'Demo locale giocabile con bot basilari integrata direttamente nella pagina Regole.',
        'Guida interattiva ai tasti per provare movimento, bombe, raggio e potenziamenti prima delle partite dal vivo.',
      ],
    },
    lobbyChatUx: {
      title: 'Esperienza avanzata di sala e chat globale',
      highlights: [
        'Scheda gruppo animata a 4 posti con ruoli organizzatore/ospite e scelta del colore del personaggio in diretta.',
        'Avviso di recupero partita attiva e opzione "Inizia ora" durante il conto alla rovescia pubblico.',
        'Notifiche di sistema in tempo reale per ingressi/uscite nella chat globale con limitazione della frequenza lato server.',
      ],
    },
    resilience: {
      title: 'Resilienza di sessione e partita',
      highlights: [
        'Gestione della sessione singola tra schede e browser tramite SessionReplacedDialog.',
        'Finestra di conferma all’uscita dalla partita con avviso alla chiusura della pagina del browser.',
        'Finestra di riconnessione di 30 s con avviso di riconnessione in diretta e ErrorBoundary globale per le rotte.',
      ],
    },
  },
} as const;
