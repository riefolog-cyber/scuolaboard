// AppProvider.jsx · ScuolaBoard · Provider combinato per tutti i Context
import { lazy, Suspense, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import AuthContext from './AuthContext.tsx';
import CardsContext from './CardsContext.tsx';
import ModalsContext from './ModalsContext.tsx';
import AIContext from './AIContext.tsx';
import UIContext from './UIContext.tsx';
import FormContext from './FormContext.tsx';
import useToast from '../hooks/useToast.ts';
import useQuiz from '../hooks/useQuiz.ts';
import useAmmonizioni from '../hooks/useAmmonizioni.ts';
import useClassi from '../hooks/useClassi.ts';
import useNotifiche from '../hooks/useNotifiche.ts';
import useTheme from '../hooks/useTheme.ts';
import useCardDraft from '../hooks/useCardDraft.ts';
import useCardMedia from '../hooks/useCardMedia.ts';
import useCardAIActions from '../hooks/useCardAIActions.ts';
import useUndoDelete from '../hooks/useUndoDelete.ts';
import useAvvisiClasse from '../hooks/useAvvisiClasse.ts';
import useCardLifecycle from '../hooks/useCardLifecycle.ts';
import { segnaApertura } from '../utils/apertura-card.ts';
import useDragDrop from '../hooks/useDragDrop.ts';
import { useAuth } from '../auth.ts';
import { segna } from '../diagnostica.ts';
import { leggiConsensoEntro } from '../consensi-servizio.ts';
import { useCards } from '../cards.ts';
import { useModals } from '../modals.ts';

// Code-splitting on-demand di ai-services.ts (+ quiz-import.ts): gli studenti
// non scaricano mai questi moduli nel chunk iniziale.
var LazyProfAIBridge = lazy(function () {
  return import('./ProfAIBridge.tsx');
});
var AI_NOOP = function () {};
var AI_EMPTY_AQG0 = {
  testo: '',
  loading: false,
  err: '',
  numDom: 4,
  tipo: 'multipla',
  anteprima: null,
  regenIdx: null,
  scartate: [] as any[],
};
var AI_EMPTY_FALLBACK: any = {
  aiRunning: false,
  aiResult: null,
  setAiResult: AI_NOOP,
  aiErr: '',
  setAiErr: AI_NOOP,
  aiTarget: 'tutte',
  setAiTarget: AI_NOOP,
  aiMap: {},
  setAiMap: AI_NOOP,
  AQG0: AI_EMPTY_AQG0,
  aqg: AI_EMPTY_AQG0,
  setAqg: AI_NOOP,
  showAiQuizGen: false,
  setShowAiQuizGen: AI_NOOP,
  cardAiLoad: null,
  cardAiOpen: null,
  setCardAiOpen: AI_NOOP,
  cardAiErr: null,
  cardQ: '',
  setCardQ: AI_NOOP,
  cardQLoad: false,
  cardQErr: '',
  cardQOpen: {},
  setCardQOpen: AI_NOOP,
  showSommario: null,
  setShowSommario: AI_NOOP,
  sommarioResult: {},
  sommarioLoading: null,
  sondaggioAiResult: {},
  sondaggioAiLoading: null,
  runAI: AI_NOOP,
  runCardAI: AI_NOOP,
  runCardQ: AI_NOOP,
  aiGenerateQuiz: AI_NOOP,
  aiRigenDomanda: AI_NOOP,
  aiConfirmaQuiz: AI_NOOP,
  riassuntiCommentiRun: AI_NOOP,
  aiAnalisiSondaggio: AI_NOOP,
};
import { createAppHandlers } from '../app-handlers.ts';
import { visibileAClasse } from '../card-classi.ts';
import { listaCommenti } from '../commenti-classe.ts';
import {
  fbSave,
  fbDel,
  fbClassiSave,
  fbNascosteSave,
  fbFavSave,
  fmt,
  fmtDT,
  timeAgo,
  badgeBg,
  tipoIcon,
  normalizeLinks,
  renderLinks,
  CLASSI_DEFAULT,
  classeColor,
  buildWordCloud,
  collectCloudStats,
  FORM0,
} from '../app-utils.tsx';
import '../notifiche-service.ts';
import { salvaAllegati, eliminaAllegati, metadati } from '../allegati-card-servizio.ts';
import { conAnnuncioInCoda } from '../avvisi-classe.ts';
import {
  playAlarm,
  classeCorrenteOf,
  ANNO_LEGACY,
  buildOpzioni,
  buildQuizDomande,
  cleanLinks,
  cleanImmagini,
  buildEditCard,
  buildNewCard,
  countCommenti,
  getProposte,
  cardJsonSize,
  CARD_SIZE_LIMIT,
} from '../app-provider-helpers.ts';

var SB = window.SB || {};

// Globali ancora su window (mockati dai test); le utility sicure sono importate
// da app-utils (migrazione UMD→ES).
var db = window.db;
var ValutazioneApertaAI = window.ValutazioneApertaAI;
var ANNI_DISPONIBILI = window.ANNI_DISPONIBILI;

// Anno scolastico "ufficiale" dell'app (CFG.ANNO_DEFAULT, es. '2026/2027'):
// è l'UNICO anno per cui la scelta della classe è obbligatoria. Per gli anni
// diversi da questo la modale resta facoltativa/chiusurabile (si apre dal chip
// "⚠️ Scegli classe" nell'header): un cambio anno non deve intrappolare lo
// studente in una scelta che le rules rendono IRREVERSIBILE per lui.
var ANNO_CORRENTE = (window.SB_CONFIG && window.SB_CONFIG.ANNO_DEFAULT) || '2026/2027';

// Confronto risposta/corretta robusto: per le domande a scelta multipla
// `corretta` è l'INDICE (stringa) dell'opzione giusta, per vero/falso è il
// TESTO dell'opzione ('Vero'/'Falso'). Le risposte interattive salvano sempre
// l'indice dell'opzione cliccata → confrontare con String() e, se non
// combacia, provare il testo dell'opzione.
function AppProvider({ children }: any) {
  // ── ANNO SCOLASTICO ──
  var annoDefault = (function () {
    try {
      return SB.LS.anno.get();
    } catch (e) {
      return '2026/2027';
    }
  })();
  var [annoScolastico, setAnnoScolastico] = useState(annoDefault);
  var [showAnnoMenu, setShowAnnoMenu] = useState(false);

  // ── HOOKS ──
  var auth = useAuth(annoScolastico);
  var cardsHook = useCards(auth.user, annoScolastico);
  // Code-splitting docente: il modulo AI si carica in lazy tramite ProfAIBridge
  // solo quando l'utente autenticato ha ruolo `prof`. Per gli studenti il
  // toggle di apertura del pannello `aiAnalisi` già salvato sulla card resta
  // comunque funzionante via stato locale leggero.
  var [profAi, setProfAi] = useState<any>(null);
  var [studentCardAiOpen, setStudentCardAiOpen] = useState<any>(null);
  var isProfAuth = !!(auth.user && auth.user.role === 'prof');
  useEffect(
    function () {
      if (!isProfAuth) setProfAi(null);
    },
    [isProfAuth]
  );
  var ai =
    (isProfAuth && profAi) ||
    Object.assign({}, AI_EMPTY_FALLBACK, {
      cardAiOpen: studentCardAiOpen,
      setCardAiOpen: setStudentCardAiOpen,
    });
  var modals = useModals();

  var isProf = auth.isProf;
  var user = auth.user;
  // Espone l'utente autenticato per consentire ad altri moduli di leggere il ruolo.
  // In un EFFECT (mai durante il render): nessun codice legge window.SB.user nel
  // primo render (ai-services usa la prop reattiva user, con fallback 'studente').
  useEffect(
    function () {
      if (window.SB) window.SB.user = user;
      // Tappa diagnostica: primo momento in cui l'utente è davvero loggato.
      // `segna` è idempotente (vince la prima occorrenza), quindi i re-login
      // non sovrascrivono la tappa iniziale.
      if (user) {
        try {
          segna('auth');
        } catch (e) {}
      }
    },
    [user]
  );

  var simulaSt = isProf && cardsHook.previewSt;

  // Classe corrente dello studente per l'anno selezionato: fonte di verità è la
  // mappa classiPerAnno[anno] (per-anno), con fallback sul campo piatto SOLO per
  // l'anno legacy. Unica funzione condivisa con cards.ts (filtro card) e
  // loadStudenti (elenco studenti del prof).
  var classeCorrente = classeCorrenteOf(user, annoScolastico, ANNO_LEGACY);

  // ── STATI LOCALI RESIDUI ──
  var [form, setForm] = useState(Object.assign({}, FORM0));
  var [editMode, setEditMode] = useState<any>(null);
  var [nc, setNc] = useState({ testo: '' });
  var [editingCm, setEditingCm] = useState<any>(null);
  var [replyTo, setReplyTo] = useState(null);
  var [replyTesto, setReplyTesto] = useState('');
  var [classeInput, setClasseInput] = useState('');
  // true quando l'ULTIMO salvataggio della classe è fallito: ClasseModal lo usa
  // per mostrare un'uscita ("Esci") quando la modale è obbligatoria.
  var [classeSaveErr, setClasseSaveErr] = useState(false);
  var [rinominaClasse, setRinominaClasse] = useState(null);
  var [rinominaInput, setRinominaInput] = useState('');
  var [rinominaConferma, setRinominaConferma] = useState(false);

  var [likeHoverCard, setLikeHoverCard] = useState(null);
  var [likeAnimCard, setLikeAnimCard] = useState(null);

  var [duplicaClassi, setDuplicaClassi] = useState<string[]>([]);
  var [copiaAnnoTarget, setCopiaAnnoTarget] = useState('');
  var [rifiutaInput, setRifiutaInput] = useState('');
  var [allegatiUploading, setAllegatiUploading] = useState(false);
  var [timerInput, setTimerInput] = useState('');

  var [showCard, setShowCard] = useState<any>(null);

  // Toast ed eliminazioni revocabili (Undo)
  var toastHook = useToast();
  var toasts = toastHook.toasts;
  var setToasts = toastHook.setToasts;
  var showToast = toastHook.showToast;
  var [undoDelete, setUndoDelete] = useState<any>(null);
  var [bulkMode, setBulkMode] = useState(false);
  var [bulkSelected, setBulkSelected] = useState<any>([]);

  // ── REFS ──
  var myLikes = useRef(new Set());
  var deepLinkDone = useRef(false);
  var alarmFiredRef = useRef(new Set());
  var prevProposteCount = useRef(0);
  // Esito della lettura del consenso su Firestore, per uid: senza questa memoria
  // la lettura ripartirebbe a ogni cambio dell'effetto privacy (deps: utente,
  // anno, aperture delle modali).
  var consensoFsRef = useRef<any>(null);

  // Drag & drop per il riordinamento card (estratto in useDragDrop)
  // Il 3° argomento azzera la memoria delle aperture: dopo un trascinamento
  // vince l'ordine manuale scelto dal prof (priorità: fissate > trascinamento >
  // aperture recenti).
  var { dragId, onDragStart, onDragEnd, onDragOver, onDragLeave, onDrop, onGridDragOver, onGridDrop } = useDragDrop(
    cardsHook.cards,
    fbSave,
    cardsHook.clearAperti
  );

  // ── HOOKS DI DOMINIO (estratti per ridurre la mole del provider) ──
  var quiz = useQuiz({
    user: user,
    myName: myName,
    cards: cardsHook.cards,
    showToast: showToast,
    showCard: showCard,
    // Consegna automatica a tempo scaduto: vive qui perché il timer (nel hook) deve
    // poterla chiamare senza conoscere il provider. Mostra un avviso: lo studente
    // deve sapere che il tempo è finito, non trovarsi il quiz già spedito.
    inviaRisposteQuizAuto: function (cardId: any) {
      showToast('⏱ Tempo scaduto: risposte inviate automaticamente', 'warn');
      quiz.inviaRisposteQuiz(cardId);
    },
  });
  var qRisposte = quiz.qRisposte,
    setQRisposte = quiz.setQRisposte,
    qInviato = quiz.qInviato,
    setQInviato = quiz.setQInviato,
    qInviati = quiz.qInviati,
    qSecondi = quiz.qSecondi,
    qBozzaRipristinata = quiz.qBozzaRipristinata,
    qLoading = quiz.qLoading,
    setQLoading = quiz.setQLoading,
    quizRisposte = quiz.quizRisposte,
    setQuizRisposte = quiz.setQuizRisposte,
    quizUnsubRef = quiz.quizUnsubRef,
    quizTimerRef = quiz.quizTimerRef,
    inviaRisposteQuiz = quiz.inviaRisposteQuiz,
    valutaAperteProfAI = quiz.valutaAperteProfAI,
    resetRisposte = quiz.resetRisposte;

  var amm = useAmmonizioni({ user: user, myName: myName });
  var ammonizioni = amm.ammonizioni,
    setAmmonizioni = amm.setAmmonizioni,
    ammonizioniMap = amm.ammonizioniMap,
    setAmmonizioniMap = amm.setAmmonizioniMap,
    modificaAmm = amm.modificaAmm,
    eliminaAmm = amm.eliminaAmm;

  var classi = useClassi({
    classeInput: classeInput,
    user: user,
    annoScolastico: annoScolastico,
    // Anno del vecchio sistema (fallback legacy): costante esplicita, NON
    // ANNI_DISPONIBILI[0] (che cambierebbe da solo al rollover della lista).
    annoLegacy: ANNO_LEGACY,
    setUser: auth.setUser,
    setShowClasseModal: modals.setShowClasseModal,
    setStudenti: cardsHook.setStudenti,
    showToast: showToast,
    setClasseSaveErr: setClasseSaveErr,
  });
  var saveClasse = classi.saveClasse,
    loadStudenti = classi.loadStudenti,
    aggiornaClasseStudente = classi.aggiornaClasseStudente,
    rimuoviStudente = classi.rimuoviStudente;

  var notificheHook = useNotifiche({ user: user });
  var [showNotifiche, setShowNotifiche] = useState(false);

  var themeHook = useTheme();
  var theme = themeHook.theme;
  var isLight = themeHook.isLight;
  var toggleTheme = themeHook.toggleTheme;

  var seenRef = cardsHook.seenRef;
  // Registra l'apertura di una card: tiene in cima alla griglia le card aperte
  // di recente (memoria locale per utente, vedi compareCards in cards.ts).
  var markAperto = cardsHook.markAperto;
  function markSeen(id: any) {
    if (!seenRef.current.has(String(id))) {
      seenRef.current.add(String(id));
      try {
        SB.LS.seen.set(seenRef.current);
      } catch (e) {}
    }
  }

  function myName(u: any) {
    return SB.myName(u);
  }

  var closeCard = useCallback(function () {
    setShowCard(null);
    setQRisposte({});
    setQInviato(false);
    setQLoading(false);
    setEditingCm(null);
    setReplyTo(null);
    try {
      var url = new URL(location.href);
      url.searchParams.delete('card');
      history.replaceState(null, '', url.toString());
    } catch (e) {}
  }, []);

  var openCard = useCallback(function (c: any) {
    // L'utente ha aperto la card dalla UI: il deep-link (?card=) è di fatto già
    // consumato. Senza questo, l'effetto deep-link (deps: cardsHook.cards) alla
    // PRIMA modifica del dataset dopo l'apertura riapriva la CardDetail anche
    // dopo che editCard l'aveva chiusa (es. modale Modifica con card riaperta
    // sotto, stato incoerente alla chiusura della modale).
    // La misura dell'apertura parte QUI, non nel call-site: griglia, lista,
    // ricerca e proposte aprono tutte di qui, e un punto solo non può
    // dimenticarsi una via. Il deep-link (?card=) invece NON passa di qui —
    // non è un click e non deve entrare nella media (vedi l'effetto sotto).
    segnaApertura();
    deepLinkDone.current = true;
    setShowCard(c);
    markSeen(c.id);
    markAperto(c.id);
    try {
      history.replaceState(null, '', '?card=' + encodeURIComponent(c.id));
    } catch (e) {}
  }, []);

  // ── CLASSI_LIST (memoized, ordine crescente) ──
  // Home / FilterBar / modale classe: elenco sempre A→Z (locale 'it').
  // Prima l'ordine era quello di CLASSI_DEFAULT + inserimento custom
  // (es. 1AO prima di 1AI) → elenco disordinato in home.
  var CLASSI_LIST = useMemo(
    function () {
      var nascoste = cardsHook.classiNascoste || [];
      var lista = CLASSI_DEFAULT.filter(function (c: any) {
        return nascoste.indexOf(c) < 0;
      }).concat(
        cardsHook.classiCustom.filter(function (c: any) {
          return CLASSI_DEFAULT.indexOf(c) < 0;
        })
      );
      return lista.sort(function (a: any, b: any) {
        return String(a).localeCompare(String(b), 'it');
      });
    },
    [cardsHook.classiCustom, cardsHook.classiNascoste]
  );

  // ── HANDLERS (app-handlers.js) ──
  // Ref live verso l'ultimo oggetto hook: i getter di appHandlerCtx leggono
  // cardsHookRef.current (sempre l'ULTIMA render) invece dell'oggetto hook
  // catturato dalla closure della useMemo. Senza questo, gli handler creati
  // una volta (es. addClasseCustom, trattenuto da uiValue) continuerebbero a
  // leggere i valori di una render vecchia → "+ nuovo classe non salva" perché
  // ctx.newClasseInput restava '' anche dopo aver digitato.
  // ⚠️ INVARIANTE: ogni getter di appHandlerCtx su uno stato NON incluso nelle
  // deps della useMemo DEVE leggere da un ref live (cardsHookRef.current o un
  // ref equivalente aggiornato a ogni render), mai da una variabile locale.
  var cardsHookRef = useRef(cardsHook);
  cardsHookRef.current = cardsHook;
  // Ref live UNICO per tutti i valori letti dagli handler: aggiornato a ogni
  // render. appHandlerCtx è memoizzato su [] → __handlers (like/voto/reazione…)
  // NON viene più ricreato quando cambiano le card: prima deps ridondanti
  // (cardsHook.cards, classiCustom, preferiti…) — lette comunque via ref dai
  // getter — ricreavano tutti gli handler a ogni update, facendo girare
  // UIContext/CardItem anche quando nulla di rilevante era cambiato.
  var liveRef = useRef<any>(null);
  liveRef.current = {
    cards: cardsHook.cards,
    user: user,
    showCard: showCard,
    nc: nc,
    replyTesto: replyTesto,
    myLikes: myLikes,
    SB: SB,
    myName: myName,
    CLASSI_LIST: CLASSI_LIST,
    classiCustom: cardsHook.classiCustom,
    classiNascoste: cardsHook.classiNascoste,
    newClasseInput: cardsHook.newClasseInput,
    preferiti: cardsHook.preferiti,
    showToast: showToast,
    rinominaClasse: rinominaClasse,
    rinominaInput: rinominaInput,
    rinominaConferma: rinominaConferma,
    isProf: isProf,
    annoScolastico: annoScolastico,
    // Contesto per i commenti per-classe (vedi src/commenti-classe.ts): gli
    // handler addCom/addReply leggono questi via ctx per marcare ogni nuovo
    // commento con la classe di chi scrive. Lettura via ref (come gli altri
    // campi) così gli handler restano memoizzati su [].
    classeCorrente: classeCorrente,
    simulaSt: simulaSt,
    filterClasse: cardsHook.filterClasse,
    previewClasse: cardsHook.previewClasse,
    applyOptimistic: cardsHook.applyOptimistic,
    fbClassiSave: fbClassiSave,
    fbNascosteSave: fbNascosteSave,
    fbSave: fbSave,
    fbFavSave: fbFavSave,
    db: db,
    setClassiCustom: cardsHook.setClassiCustom,
    setClassiNascoste: cardsHook.setClassiNascoste,
    setAddingClasse: cardsHook.setAddingClasse,
    setNewClasseInput: cardsHook.setNewClasseInput,
    setRinominaClasse: setRinominaClasse,
    setRinominaInput: setRinominaInput,
    setRinominaConferma: setRinominaConferma,
    setPreferiti: cardsHook.setPreferiti,
    setShowCard: setShowCard,
    setLikeAnimCard: setLikeAnimCard,
    setNc: setNc,
    setReplyTo: setReplyTo,
    setReplyTesto: setReplyTesto,
    setShowAmm: modals.setShowAmm,
    seenRef: seenRef,
  };
  var appHandlerCtx = useMemo(
    function () {
      return {
        get cards() {
          return liveRef.current.cards;
        },
        get user() {
          return liveRef.current.user;
        },
        get showCard() {
          return liveRef.current.showCard;
        },
        get nc() {
          return liveRef.current.nc;
        },
        get replyTesto() {
          return liveRef.current.replyTesto;
        },
        get myLikes() {
          return liveRef.current.myLikes;
        },
        get SB() {
          return liveRef.current.SB;
        },
        get myName() {
          return liveRef.current.myName;
        },
        get CLASSI_LIST() {
          return liveRef.current.CLASSI_LIST;
        },
        get classiCustom() {
          return liveRef.current.classiCustom;
        },
        get classiNascoste() {
          return liveRef.current.classiNascoste;
        },
        get newClasseInput() {
          return liveRef.current.newClasseInput;
        },
        get preferiti() {
          return liveRef.current.preferiti;
        },
        get showToast() {
          return liveRef.current.showToast;
        },
        get rinominaClasse() {
          return liveRef.current.rinominaClasse;
        },
        get rinominaInput() {
          return liveRef.current.rinominaInput;
        },
        get rinominaConferma() {
          return liveRef.current.rinominaConferma;
        },
        get isProf() {
          return liveRef.current.isProf;
        },
        get simulaSt() {
          return liveRef.current.simulaSt;
        },
        get classeCorrente() {
          return liveRef.current.classeCorrente;
        },
        get filterClasse() {
          return liveRef.current.filterClasse;
        },
        get previewClasse() {
          return liveRef.current.previewClasse;
        },
        get annoScolastico() {
          return liveRef.current.annoScolastico;
        },
        get onOptimistic() {
          return liveRef.current.applyOptimistic;
        },
        fbClassiSave: function (arr: any) {
          return liveRef.current.fbClassiSave(arr, liveRef.current.annoScolastico);
        },
        fbNascosteSave: function (arr: any) {
          return liveRef.current.fbNascosteSave(arr, liveRef.current.annoScolastico);
        },
        fbSave: fbSave,
        fbFavSave: fbFavSave,
        db: db,
        setClassiCustom: cardsHook.setClassiCustom,
        setClassiNascoste: cardsHook.setClassiNascoste,
        setAddingClasse: cardsHook.setAddingClasse,
        setNewClasseInput: cardsHook.setNewClasseInput,
        setRinominaClasse: setRinominaClasse,
        setRinominaInput: setRinominaInput,
        setRinominaConferma: setRinominaConferma,
        setPreferiti: cardsHook.setPreferiti,
        setShowCard: setShowCard,
        setLikeAnimCard: setLikeAnimCard,
        setNc: setNc,
        setReplyTo: setReplyTo,
        setReplyTesto: setReplyTesto,
        setShowAmm: modals.setShowAmm,
        seenRef: seenRef,
      };
    },
    []
  );

  // Handlers memoized per evitare ricreazione a ogni render
  var __handlers: any = useMemo(
    function () {
      try {
        return createAppHandlers(appHandlerCtx);
      } catch (e) {
        console.error('[ScuolaBoard] createAppHandlers:', e);
      }
      return {};
    },
    [appHandlerCtx]
  );

  // Destruttura handlers con fallback sicuri
  function safeFn(fn: any) {
    return typeof fn === 'function' ? fn : function () {};
  }
  var toggleLike = safeFn(__handlers.toggleLike);
  var toggleReazione = safeFn(__handlers.toggleReazione);
  var vote = safeFn(__handlers.vote);
  var addCom = safeFn(__handlers.addCom);
  var addReply = safeFn(__handlers.addReply);
  var executeDelReply = safeFn(__handlers.executeDelReply);
  var executeDelCom = safeFn(__handlers.executeDelCom);
  var ammonisci = safeFn(__handlers.ammonisci);
  var handleAllegatiUpload = safeFn(__handlers.handleAllegatiUpload);
  var handleRimuoviAllegato = safeFn(__handlers.handleRimuoviAllegato);
  var togglePreferito = safeFn(__handlers.togglePreferito);
  var apriRinomina = safeFn(__handlers.apriRinomina);
  var eseguiRinomina = safeFn(__handlers.eseguiRinomina);
  var addClasseCustom = safeFn(__handlers.addClasseCustom);
  var removeClasseCustom = safeFn(__handlers.removeClasseCustom);
  // `toggleVisibile`/`togglePin` scrivono su Firestore e sono OTTIMISTICHE: stanno
  // in app-handlers.ts accanto a `esitoOttimistico`, perché il `try/catch` sincrono
  // che c'era qui non prende una rejection — la promise restava senza gestore
  // (vitest esce con 1) e la card restava fissata in cima anche quando Firestore
  // aveva negato la scrittura, dato che l'overlay ottimistico si pota solo alla
  // convergenza con lo snapshot (che per un patch rifiutato non arriva mai).
  var toggleVisibile = safeFn(__handlers.toggleVisibile);
  var togglePin = safeFn(__handlers.togglePin);

  // ── AVVISI DI CLASSE (estratto in hooks/useAvvisiClasse.ts) ──────────────
  var avvisiHook = useAvvisiClasse({
    isProf: isProf,
    user: user,
    annoScolastico: annoScolastico,
    cards: cardsHook.cards,
    cardsHookRef: cardsHookRef,
    liveRef: liveRef,
    showToast: showToast,
  });
  var mostraEsitoAnnuncio = avvisiHook.mostraEsitoAnnuncio;
  var riprovaAnnuncio = avvisiHook.riprovaAnnuncio;
  var riprovaTuttiAnnunci = avvisiHook.riprovaTuttiAnnunci;
  var ritentativi = { esegui: avvisiHook.eseguiAnnuncio };
  var annunciSospesiDaRiprovare = avvisiHook.annunciSospesiDaRiprovare;
  var segnaleAnnunci = avvisiHook.segnaleAnnunci;

  // ── CICLO DI VITA CARD E IMPORT BACKUP (hooks/useCardLifecycle.ts) ───────
  var lifecycleHook = useCardLifecycle({
    db: db,
    cards: cardsHook.cards,
    nextOrd: cardsHook.nextOrd,
    annoScolastico: annoScolastico,
    user: user,
    isProf: isProf,
    myName: myName,
    modals: modals,
    duplicaClassi: duplicaClassi,
    setDuplicaClassi: setDuplicaClassi,
    copiaAnnoTarget: copiaAnnoTarget,
    setCopiaAnnoTarget: setCopiaAnnoTarget,
    showCard: showCard,
    setShowCard: setShowCard,
    setEditMode: setEditMode,
    setForm: setForm,
    setRifiutaInput: setRifiutaInput,
    normalizeLinks: normalizeLinks,
    fbSave: fbSave,
    showToast: showToast,
    eseguiAnnuncio: avvisiHook.eseguiAnnuncio,
    mostraEsitoAnnuncio: mostraEsitoAnnuncio,
  });
  var apriDuplica = lifecycleHook.apriDuplica;
  var confermaDuplica = lifecycleHook.confermaDuplica;
  var confermaCopiaAnno = lifecycleHook.confermaCopiaAnno;
  var editCard = lifecycleHook.editCard;
  var delCard = lifecycleHook.delCard;
  var togliDaClasse = lifecycleHook.togliDaClasse;
  var appCard = lifecycleHook.appCard;
  var appCards = lifecycleHook.appCards;
  var rifiutaConMot = lifecycleHook.rifiutaConMot;
  var importaBackupCards = lifecycleHook.importaBackupCards;

  function addCard() {
    if (!form.titolo.trim() || !user) return;
    var opzioni = buildOpzioni(form);
    var quizDomande = buildQuizDomande(form);
    var links = cleanLinks(form);
    var immagini = cleanImmagini(form);

    // Guard dimensione documento Firestore (1 MiB): ORA riguarda solo ciò che
    // resta nella card (testo + immagini base64). Gli allegati vivono in
    // `cards/{id}/allegati` (un documento per file), quindi non consumano il MiB
    // della card: è il motivo per cui una card con copertina e due PDF adesso
    // si salva. Blocchiamo prima con un toast chiaro; la modale resta aperta.
    function guardSize(card: any): boolean {
      var size = cardJsonSize(card);
      if (size > CARD_SIZE_LIMIT) {
        showToast(
          'Card troppo grande (' +
            Math.round(size / 1024) +
            'KB, max ~' +
            Math.round(CARD_SIZE_LIMIT / 1024) +
            'KB): riduci le immagini',
          'err'
        );
        return false;
      }
      return true;
    }

    // La card come sarà DOPO il salvataggio: allegati ridotti ai metadati. Serve
    // al guard, che deve misurare il documento vero e non il base64 in memoria.
    function soloMetadati(card: any) {
      return Object.assign({}, card, {
        allegati: (card.allegati || []).map(function (al: any) {
          return metadati(al);
        }),
      });
    }

    // Punto unico del salvataggio: scrive i file nella sottocollezione e poi la
    // card con i soli metadati. Se i file non si scrivono, la card NON viene
    // salvata: una card che elenca allegati inesistenti è peggio di un errore.
    function salvaConAllegati(card: any, precedenti: any[] | null) {
      return salvaAllegati(card.id, card.allegati || []).then(function (esito: any) {
        if (!esito.ok) {
          // Il motivo è la differenza fra un "Riprova" e una diagnosi: client
          // senza sottocollezioni, regole che negano la scrittura, rete o quota.
          // Senza, il docente non può sapere se riprovare serve a qualcosa.
          var motivo = esito.motivo || 'motivo non noto';
          console.warn('[ScuolaBoard] allegati non salvati:', motivo);
          showToast('Allegati non salvati: ' + motivo + '. La card non è stata salvata.', 'err');
          return null;
        }
        var finale = Object.assign({}, card, { allegati: esito.allegati });
        // Allegati tolti in modifica: i loro documenti vanno cancellati, altrimenti
        // restano per sempre nella sottocollezione (Firestore non fa cascade).
        var rimossi = (precedenti || [])
          .filter(function (al: any) {
            return (
              al &&
              al.id &&
              !esito.allegati.some(function (n: any) {
                return String(n.id) === String(al.id);
              })
            );
          })
          .map(function (al: any) {
            return al.id;
          });
        return fbSave(finale).then(function () {
          // Best-effort: un allegato rimosso che resta è spazio sprecato, non un
          // motivo per far fallire il salvataggio della card. Il catch vuoto
          // marca la promise come gestita (il servizio ha già i suoi try/catch).
          if (rimossi.length) eliminaAllegati(card.id, rimossi).catch(function () {});
          return finale;
        });
      });
    }

    if (editMode) {
      var c = buildEditCard(editMode, form, links, immagini, opzioni, quizDomande);
      if (!guardSize(soloMetadati(c))) return;
      // Il toast di successo aspetta la PROMESSA. Prima partiva subito e la modale si
      // chiudeva a prescindere dall'esito: con una scrittura negata dalle Rules si
      // leggeva "Card aggiornata ✓" e le modifiche sparivano senza lasciare traccia. È
      // così che è passato inosservato che lo studente non può modificare una card.
      // L'errore non lo annunciamo qui: fbSave ha già una rete di sicurezza che mostra
      // il toast su ogni percorso di scrittura, e due messaggi insieme farebbero
      // doppio.
      salvaConAllegati(c, editMode.allegati)
        .then(function (finale: any) {
          if (!finale) return;
          setEditMode(null);
          modals.setShowModal(false);
          showToast('Card aggiornata ✓', 'ok');
        })
        // Il `.catch` vuoto è deliberato e NON è un dimenticato: fbSave ha già
        // mostrato il toast d'errore (app-utils.tsx), quindi qui la promise
        // derivata va solo marcata come gestita. Senza, una scrittura negata
        // dalle Rules finiva come unhandled rejection — è così che la CI è
        // rimasta rossa su questo test per un commit intero.
        .catch(function () {});
    } else {
      // nextOrd.current++ SOLO dopo il guard: un tentativo bloccato per
      // dimensione non deve bruciare un numero d'ordine (gap innocui, ma pulito).
      /** @type {any} */
      var newCard = buildNewCard({
        form: form,
        myName: myName,
        user: user,
        isProf: isProf,
        classeCorrente: classeCorrente,
        annoScolastico: annoScolastico,
        ordine: cardsHook.nextOrd.current,
        opzioni: opzioni,
        quizDomande: quizDomande,
        links: links,
        immagini: immagini,
      });
      if (!guardSize(soloMetadati(newCard))) return;
      // Punto unico dell'annuncio: la card del docente entra in coda QUI, prima
      // del salvataggio. Il fan-out parte subito dopo (o al recupero, se questo
      // browser si chiude prima). `conAnnuncioInCoda` imposta flag + istante.
      if (isProf) newCard = conAnnuncioInCoda(newCard);
      cardsHook.nextOrd.current++;
      salvaConAllegati(newCard, null)
        .then(function (finale: any) {
          if (!finale) return;
          try {
            // Card pubblicata: la bozza non serve più.
            if (user && user.uid && SB.LS && SB.LS.draft) SB.LS.draft.rm(user.uid);
            setBozzaAttiva(false);
          } catch (e) {}
          // Annuncio alla classe: unico punto in avvisi-classe.ts. Il toast di
          // esito arriva quando il fan-out è concluso (o fallito); se fallisce,
          // il controllore programma da solo i ritentativi.
          if (isProf) ritentativi.esegui(finale).then(mostraEsitoAnnuncio);
          // La modale si chiude SOLO a salvataggio riuscito: se gli allegati o la
          // card non si scrivono, il lavoro del docente resta dov'è.
          modals.setShowModal(false);
          setForm(Object.assign({}, FORM0));
          showToast(isProf ? 'Card pubblicata ✓' : 'Proposta inviata al prof ✓', 'ok');
        })
        .catch(function () {});
    }
  }

  // editCard estratto in hooks/useCardLifecycle.ts

  // ── BOZZA NUOVA CARD (autosave in localStorage) ──────────────────────────
  var { bozzaAttiva, setBozzaAttiva, formToDraft, apriNuovaCard, scartaBozza } = useCardDraft({
    user: user,
    form0: FORM0,
    setForm: setForm,
    setEditMode: setEditMode,
    setShowModal: modals.setShowModal,
    showToast: showToast,
    draftStorage: SB.LS && SB.LS.draft,
  });

  // ── MEDIA CARD (upload, rimozione, didascalia) ───────────────────────────
  var { imgUploading, setImgUploading, handleImgUpload, rimuoviImmagine, setDidascalia } = useCardMedia({
    form: form,
    setForm: setForm,
    showToast: showToast,
    cardSizeLimit: CARD_SIZE_LIMIT,
  });

  // ── AZIONI AI DOCENTE SULLA CARD ─────────────────────────────────────────
  var { eliminaAnalisiAI, eliminaDomandeAI, pubblicaDomandaAI, nascondiDomandaAI } = useCardAIActions({
    db: db,
    cards: cardsHook.cards,
    isProf: isProf,
    simulaSt: simulaSt,
    showCard: showCard,
    setShowCard: setShowCard,
    setAiMap: ai.setAiMap,
    setCardAiOpen: ai.setCardAiOpen,
    showToast: showToast,
  });

  // delCard e togliDaClasse estratti in hooks/useCardLifecycle.ts

  function confirmResetRisposte(cardId: any) {
    modals.setConfirmDel({ type: 'quiz_reset', cardId: cardId });
  }

  // ── UNDO DELLE ELIMINAZIONI (estratto in hooks/useUndoDelete.ts) ─────────
  var undoHook = useUndoDelete({
    cardsHookRef: cardsHookRef,
    cards: cardsHook.cards,
    undoDelete: undoDelete,
    setUndoDelete: setUndoDelete,
    setShowCard: setShowCard,
    setToasts: setToasts,
    chiudiToastBase: toastHook.chiudiToast,
    setConfirmDel: modals.setConfirmDel,
    showToast: showToast,
    fbDel: fbDel,
  });
  var delCardWithUndo = undoHook.delCardWithUndo;
  var chiudiToast = undoHook.chiudiToast;
  var undoDeleteCard = undoHook.undoDeleteCard;
  var chiediEliminazione = undoHook.chiediEliminazione;

  // appCard e rifiutaConMot estratti in hooks/useCardLifecycle.ts

  function saveEditCm(cid: any) {
    if (!editingCm || !editingCm.testo.trim()) return;
    var card = cardsHook.cards.find(function (c: any) {
      return c.id === cid;
    });
    if (!card) return;
    function aggiornaLista(lista: any) {
      return lista.map(function (cm: any) {
        if (cm.id === editingCm.id) return Object.assign({}, cm, { testo: editingCm.testo.trim(), modificato: true });
        if (cm.risposte && cm.risposte.length) return Object.assign({}, cm, { risposte: aggiornaLista(cm.risposte) });
        return cm;
      });
    }
    var scrittura = fbSave(Object.assign({}, card, { commenti: aggiornaLista(listaCommenti(card)) }));
    // L'editor si chiude SOLO quando la scrittura è riuscita. Prima `setEditingCm(null)`
    // era una riga sincrona dopo l'avvio della scrittura: con Firestore che nega il
    // testo appena digitato spariva insieme all'editor e il commento tornava quello
    // vecchio — il caso "un errore non cancella dati già mostrati" applicato al testo
    // dell'utente. Il secondo argomento di `.then` è il gestore: la promise resta
    // gestita (una rejection non gestita fa uscire vitest con 1, AGENTS.md).
    Promise.resolve(scrittura)
      .then(function () {
        setEditingCm(null);
      })
      // Solo l'errore arriva qui: l'editor resta aperto col testo digitato, così si
      // può riprovare o annullare senza riscriverlo. fbSave ha già mostrato il
      // toast; il catch serve anche a marcare la promise come gestita (una
      // rejection non gestita fa uscire vitest con 1, AGENTS.md).
      .catch(function () {});
  }

  function toggleReaction(cardId: any, cmId: any, emoji: any) {
    var card = cardsHook.cards.find(function (c: any) {
      return String(c.id) === String(cardId);
    });
    if (!card) return;
    var vn = myName(user);
    function upd(lista: any) {
      return lista.map(function (item: any) {
        if (String(item.id) === String(cmId)) {
          var reaz = item.reazioni || {};
          var chi = reaz[emoji] || [];
          var hasMine = chi.indexOf(vn) >= 0;
          var next = hasMine
            ? chi.filter(function (x: any) {
                return x !== vn;
              })
            : chi.concat([vn]);
          var newR = Object.assign({}, reaz);
          newR[emoji] = next;
          return Object.assign({}, item, { reazioni: newR });
        }
        if (item.risposte && item.risposte.length) return Object.assign({}, item, { risposte: upd(item.risposte) });
        return item;
      });
    }
    // fbSave mostra già il toast d'errore; il catch evita unhandled rejection.
    var p: any = fbSave(Object.assign({}, card, { commenti: upd(listaCommenti(card)) }));
    if (p && typeof p.catch === 'function') p.catch(function () {});
  }

  function setCardTimer(cardId: any, isoDeadline: any) {
    var card = cardsHook.cards.find(function (c: any) {
      return String(c.id) === String(cardId);
    });
    if (!card) return;
    alarmFiredRef.current.delete(String(cardId));
    // fbSave mostra già il toast d'errore; il catch evita unhandled rejection.
    var p: any = fbSave(Object.assign({}, card, { scadenza: isoDeadline || null }));
    if (p && typeof p.catch === 'function') p.catch(function () {});
  }

  function toggleBulkSelect(id: any) {
    var sid = String(id);
    setBulkSelected(function (p: any) {
      return p.indexOf(sid) >= 0
        ? p.filter(function (x: any) {
            return x !== sid;
          })
        : p.concat([sid]);
    });
  }

  function bulkHide(vis: any) {
    var ids = bulkSelected.slice();
    var ops = ids.map(function (id: any) {
      return db
        .collection('cards')
        .doc(id)
        .update({ visibile: vis })
        .catch(function () {
          // Fallback: se l'update diretto fallisce, salva l'intera card
          var card = cardsHook.cards.find(function (c: any) {
            return String(c.id) === id;
          });
          if (card) return fbSave(Object.assign({}, card, { visibile: vis }));
          return Promise.resolve();
        });
    });
    // Toast di conferma SOLO quando tutte le scritture sono concluse
    Promise.all(ops)
      .then(function () {
        showToast(ids.length + ' card modificate', 'ok');
      })
      // Se una sola card è negata dalle Rules, `Promise.all` rigetta: senza
      // questo `.catch` è una unhandled rejection (la CI esce con codice 1 anche
      // con tutti i test verdi) e resta aperta la domanda "quante sono state
      // modificate?". fbSave ha già mostrato il toast d'errore per ogni card, e
      // il successo NON deve comparire: qui basta marcare la promise come
      // gestita, senza un secondo messaggio.
      .catch(function () {});
    setBulkSelected([]);
    setBulkMode(false);
  }

  // ── EFFECTS ──
  // Deep linking
  useEffect(
    function () {
      if (deepLinkDone.current) return;
      var id = new URLSearchParams(location.search).get('card');
      if (!id || !cardsHook.cards.length) return;
      var c = cardsHook.cards.find(function (x: any) {
        return String(x.id) === String(id);
      });
      if (c) {
        deepLinkDone.current = true;
        setShowCard(c);
        markSeen(c.id);
        markAperto(c.id);
      }
    },
    [cardsHook.cards]
  );

  // Sincronizza showCard con lo snapshot Firestore: se la card aperta viene
  // aggiornata mentre il dettaglio è visibile (es. quizDomande aggiunte con
  // Modifica da un'altra scheda/sessione, commenti, like, ...), il dettaglio
  // deve mostrare i dati freschi, non l'oggetto del momento dell'apertura.
  // L'effetto deep-link sopra non basta: una volta consumato (deepLinkDone)
  // non aggiorna più showCard, quindi una card aperta via ?card=... restava
  // stale per sempre (es. quiz non visibili nel dettaglio pur essendo salvati).
  useEffect(
    function () {
      if (!showCard) return;
      var fresh = cardsHook.cards.find(function (x: any) {
        return String(x.id) === String(showCard.id);
      });
      if (fresh && fresh !== showCard) setShowCard(fresh);
    },
    [cardsHook.cards, showCard]
  );

  // Allarmi scadenze: interval locale (nessuno state React) — il tick NON
  // ri-renderizza l'app. Gira solo finché esiste almeno una card con scadenza;
  // al primo tick in cui una scadenza è appena scaduta (finestra 2s) suona
  // l'allarme una sola volta (alarmFiredRef).
  useEffect(
    function () {
      var cards = cardsHook.cards;
      if (!cards.length) return;
      var hasScadenze = cards.some(function (c: any) {
        return c.scadenza;
      });
      if (!hasScadenze) return;
      var t = setInterval(function () {
        var n = Date.now();
        cards.forEach(function (c: any) {
          if (!c.scadenza) return;
          var key = String(c.id);
          if (alarmFiredRef.current.has(key)) return;
          var ms = new Date(c.scadenza).getTime() - n;
          if (ms <= 0 && ms > -2000) {
            alarmFiredRef.current.add(key);
            playAlarm();
          }
        });
      }, 1000);
      return function () {
        clearInterval(t);
      };
    },
    [cardsHook.cards]
  );

  // Chiusura automatica menu anno
  useEffect(
    function () {
      if (!showAnnoMenu) return;
      function handleOutside() {
        setShowAnnoMenu(false);
      }
      var t = setTimeout(function () {
        document.addEventListener('click', handleOutside);
      }, 50);
      return function () {
        clearTimeout(t);
        document.removeEventListener('click', handleOutside);
      };
    },
    [showAnnoMenu]
  );

  // Allarme proposte
  useEffect(
    function () {
      if (!isProf) return;
      var count = cardsHook.cards.filter(function (c: any) {
        return c.proposta === true;
      }).length;
      if (prevProposteCount.current > 0 && count > prevProposteCount.current) {
        playAlarm();
      }
      prevProposteCount.current = count;
    },
    [cardsHook.cards, isProf]
  );

  // Escape key
  useEffect(
    function () {
      function onKey(e: any) {
        if (e.key !== 'Escape') return;
        if (modals.lightbox) {
          modals.setLightbox(null);
          return;
        }
        if (showCard) {
          closeCard();
          return;
        }
        modals.closeAll();
      }
      document.addEventListener('keydown', onKey);
      return function () {
        document.removeEventListener('keydown', onKey);
      };
    },
    [modals.lightbox, showCard]
  );

  // Autosave della bozza NUOVA card: debounced (500ms) mentre la modale è
  // aperta, flush immediato alla chiusura. Solo card NUOVE (mai in modifica) e
  // solo se c'è contenuto: niente scritture vuote a ogni render del form.
  useEffect(
    function () {
      if (!user || !user.uid) return;
      var uid = user.uid;
      var hasContent = String(form.titolo || '').trim() || String(form.testo || '').trim();
      if (editMode || !hasContent) return;
      var draft = formToDraft(form);
      var write = function () {
        try {
          if (SB.LS && SB.LS.draft) SB.LS.draft.set(uid, draft);
        } catch (e) {}
      };
      if (modals.showModal) {
        var t = setTimeout(write, 500);
        return function () {
          clearTimeout(t);
        };
      }
      // Modale chiusa: flush della bozza corrente (una chiusura veloce non
      // deve perdere le ultime battute).
      write();
    },
    [form, modals.showModal, editMode, user]
  );

  // Popup privacy al PRIMO accesso (una volta per utente, localStorage).
  // Era codice morto: la modale esisteva ma nessun trigger apriva showPrivacy.
  // L'accettazione viene salvata in SB.LS.privacy (per uid) e il popup classe
  // viene rimandato finché la privacy non è accettata (evita due modali sovrapposte).
  // NOTA (voluto): la modale è OBBLIGATORIA — se l'utente la chiude senza
  // accettare, `modals.showPrivacy` nel dep riattiva l'effetto e la riapre.
  // Non "correggere" il loop: è il comportamento richiesto dal GDPR.
  useEffect(
    function () {
      if (!user) return;
      // Il narrowing di TS su `user` non sopravvive dentro le closure qui sotto
      // (dopoPrivacy, chiediPrivacy, .then): si cattura una volta.
      var u: any = user;
      var vivo = true;

      // Ciò che segue all'accettazione (popup classe dello studente). È una
      // funzione perché ora ci si arriva da due strade: subito, se il
      // localStorage è già valorizzato, oppure dopo la lettura della prova su
      // Firestore (browser nuovo, dati del sito cancellati).
      function dopoPrivacy() {
        if (!vivo) return;
        if (u.role === 'studente') {
          if ((u.classiPerAnno || {})[annoScolastico]) {
            modals.setShowClasseModal(false);
          } else if (annoScolastico === ANNO_CORRENTE) {
            modals.setShowClasseModal(true);
          }
        }
      }

      function chiediPrivacy() {
        if (!vivo) return;
        modals.setShowPrivacy(true);
        // La privacy è obbligatoria e deve stare sopra: mai due modali
        // sovrapposte (Classe coprirebbe Privacy, stesso zIndex).
        modals.setShowClasseModal(false);
      }

      var privacyAccettata = !!(window.SB.LS && window.SB.LS.privacy && window.SB.LS.privacy.get(u.uid));
      if (privacyAccettata) {
        dopoPrivacy();
        return;
      }

      // L'accettazione vive anche in consensi/{uid}: senza leggerla, chi ha
      // accettato dal telefono se la vedrebbe richiedere qui, e la prova
      // registrata non servirebbe a nulla. La lettura ha un tetto di tempo
      // (`leggiConsensoEntro`): se Firestore non risponde entro pochi secondi la
      // modale si apre lo stesso. Prima si aspettava senza limite, e con la rete
      // assente la bacheca restava cliccabile senza che l'informativa comparisse.
      var cache = consensoFsRef.current;
      if (cache && cache.uid === u.uid) {
        dopoPrivacy();
        return;
      }
      leggiConsensoEntro(u.uid).then(function (trovato: any) {
        if (!vivo) return;
        if (!trovato) {
          chiediPrivacy();
          return;
        }
        // Si memorizza SOLO l'esito positivo: un "non c'è" può dipendere da una
        // rete lenta, e la prossima apertura merita un altro tentativo.
        consensoFsRef.current = { uid: u.uid };
        try {
          window.SB.LS.privacy.set(u.uid);
        } catch (e) {}
        dopoPrivacy();
      })
        // leggiConsenso non rigetta mai (degrada a null), ma il catch è qui per una
        // ragione funzionale, non per zittire il test: se la lettura esplodesse
        // comunque, l'informativa va mostrata, non saltata.
        .catch(function () {
          chiediPrivacy();
        });
      return function () {
        vivo = false;
      };
    },
    [user, annoScolastico, modals.showPrivacy, modals.showClasseModal]
  );

  // Reset della scelta classe al cambio anno: senza questo, dopo un save per
  // l'anno A lo switch all'anno B (senza classe) riusava la vecchia scelta con
  // bottone già abilitato → rischio save della classe sbagliata per l'anno
  // nuovo con un solo click.
  // VOLUTAMENTE solo su annoScolastico (mai all'apertura della modale): un
  // reset all'apertura cancellerebbe una scelta già digitata se la modale
  // dovesse richiudersi/riaprirsi nel mezzo (loop obbligatorietà, HMR), con
  // bottone che torna disabilitato e click apparentemente morto.
  // setClasseInput('') a valore già '' non ri-renderizza (bail-out React).
  useEffect(
    function () {
      setClasseInput('');
    },
    [annoScolastico]
  );

  // ── COMPUTED VALUES (memoized) ──
  // QR del link alla bacheca: SOLO origin+pathname, senza ?card=... né #hash
  // (privacy: il QR server terzo non deve ricevere l'identificativo della card).
  var qrUrl = useMemo(function () {
    var base = window.location.origin + window.location.pathname;
    return 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(base);
  }, []);
  var CHUNK = 4;
  var totC = useMemo(
    function () {
      return countCommenti(cardsHook.cards);
    },
    [cardsHook.cards]
  );
  var proposte = useMemo(
    function () {
      return getProposte(cardsHook.cards);
    },
    [cardsHook.cards]
  );
  // annunciSospesiDaRiprovare e segnaleAnnunci calcolati in hooks/useAvvisiClasse.ts

  // ── BUILD CONTEXT VALUES ──
  var authValue = useMemo(
    function () {
      return {
        user: auth.user,
        isProf: auth.isProf,
        loginGoogle: auth.loginGoogle,
        logout: auth.logout,
        setUser: auth.setUser,
        authLoad: auth.authLoad,
        authErr: auth.authErr,
      };
    },
    [auth.user, auth.isProf, auth.authLoad, auth.authErr]
  );

  // AVVISO DI CONNESSIONE, una volta per episodio.
// Senza questo, perdita di rete e bacheca vuota erano indistinguibili: l'errore
// della listener finiva in console e la griglia mostrava "Nessun contenuto
// visibile", che è un'affermazione falsa (le card non sono sparite, non le
// stiamo leggendo).
//
// L'episodio si identifica per CODICE, non per identità dell'oggetto Error: ogni
// errore di rete è un Error nuovo, quindi confrontare l'oggetto mostrerebbe un
// avviso nuovo a ogni oscillazione della connessione. Il ref si azzera quando la
// listener torna a funzionare, quindi un problema davvero diverso più tardi viene
// segnalato.
var erroreSyncVisto = useRef<string | null>(null);
useEffect(
  function () {
    var e = cardsHook.erroreSync;
    var codice = e ? String((e && e.code) || 'unknown') : null;
    if (!codice) {
      erroreSyncVisto.current = null;
      return;
    }
    if (erroreSyncVisto.current === codice) return;
    erroreSyncVisto.current = codice;
    var offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    console.error('[AppProvider] errore sync card:', e && e.code, e && e.message);
    showToast(
      offline
        ? 'Connessione assente: le card mostrate sono quelle già scaricate'
        : 'Impossibile leggere le card: riprovo tra poco',
      'err'
    );
  },
  [cardsHook.erroreSync]
);

var cardsValue = useMemo(
    function () {
      return {
        allCards: cardsHook.allCards,
        cards: cardsHook.cards,
        visible: cardsHook.visible,
        visibleSorted: cardsHook.visibleSorted,
        cardsLoaded: cardsHook.cardsLoaded,
        erroreSync: cardsHook.erroreSync,
        nextOrd: cardsHook.nextOrd,
        dragId: cardsHook.dragId,
        previewSt: cardsHook.previewSt,
        setPreviewSt: cardsHook.setPreviewSt,
        previewClasse: cardsHook.previewClasse,
        setPreviewClasse: cardsHook.setPreviewClasse,
        filterClasse: cardsHook.filterClasse,
        setFilterClasse: cardsHook.setFilterClasse,
        filtroBarOpen: cardsHook.filtroBarOpen,
        setFiltroBarOpen: cardsHook.setFiltroBarOpen,
        classiCustom: cardsHook.classiCustom,
        setClassiCustom: cardsHook.setClassiCustom,
        classiNascoste: cardsHook.classiNascoste,
        setClassiNascoste: cardsHook.setClassiNascoste,
        preferiti: cardsHook.preferiti,
        setPreferiti: cardsHook.setPreferiti,
        newCardsBanner: cardsHook.newCardsBanner,
        setNewCardsBanner: cardsHook.setNewCardsBanner,
        showBanner: cardsHook.showBanner,
        setShowBanner: cardsHook.setShowBanner,
        view: cardsHook.view,
        setView: cardsHook.setView,
        viewStudenti: cardsHook.viewStudenti,
        setViewStudenti: cardsHook.setViewStudenti,
        studenti: cardsHook.studenti,
        setStudenti: cardsHook.setStudenti,
        confirmRimuovi: cardsHook.confirmRimuovi,
        setConfirmRimuovi: cardsHook.setConfirmRimuovi,
        seenRef: cardsHook.seenRef,
        addingClasse: cardsHook.addingClasse,
        setAddingClasse: cardsHook.setAddingClasse,
        newClasseInput: cardsHook.newClasseInput,
        setNewClasseInput: cardsHook.setNewClasseInput,
      };
    },
    [
      cardsHook.cards,
      // visibleSorted è memoizzato su [visible, aperti]: cambia anche quando
      // cambia SOLO l'ordine di apertura (memoria locale), senza che cambi la
      // lista `cards`. Senza questa dep la griglia resterebbe nell'ordine
      // vecchio dopo l'apertura di una card.
      cardsHook.visibleSorted,
      cardsHook.previewSt,
      cardsHook.previewClasse,
      cardsHook.filterClasse,
      cardsHook.filtroBarOpen,
      cardsHook.classiCustom,
      cardsHook.classiNascoste,
      cardsHook.preferiti,
      cardsHook.newCardsBanner,
      cardsHook.showBanner,
      cardsHook.view,
      cardsHook.viewStudenti,
      cardsHook.studenti,
      cardsHook.confirmRimuovi,
      cardsHook.addingClasse,
      cardsHook.newClasseInput,
    ]
  );

  var modalsValue = useMemo(
    function () {
      return {
        showModal: modals.showModal,
        setShowModal: modals.setShowModal,
        showQR: modals.showQR,
        setShowQR: modals.setShowQR,
        showCerca: modals.showCerca,
        setShowCerca: modals.setShowCerca,
        showClasseModal: modals.showClasseModal,
        setShowClasseModal: modals.setShowClasseModal,
        showAmm: modals.showAmm,
        setShowAmm: modals.setShowAmm,
        editAmm: modals.editAmm,
        setEditAmm: modals.setEditAmm,
        showPrivacy: modals.showPrivacy,
        setShowPrivacy: modals.setShowPrivacy,
        showPrivacyInfo: modals.showPrivacyInfo,
        setShowPrivacyInfo: modals.setShowPrivacyInfo,
        showProfilo: modals.showProfilo,
        setShowProfilo: modals.setShowProfilo,
        showTimerModal: modals.showTimerModal,
        setShowTimerModal: modals.setShowTimerModal,
        showDuplica: modals.showDuplica,
        setShowDuplica: modals.setShowDuplica,
        showRifiutaModal: modals.showRifiutaModal,
        setShowRifiutaModal: modals.setShowRifiutaModal,
        showCopiaAnno: modals.showCopiaAnno,
        setShowCopiaAnno: modals.setShowCopiaAnno,
        lightbox: modals.lightbox,
        setLightbox: modals.setLightbox,
        confirmDel: modals.confirmDel,
        setConfirmDel: modals.setConfirmDel,
        showWordCloud: modals.showWordCloud,
        setShowWordCloud: modals.setShowWordCloud,
        wcTarget: modals.wcTarget,
        setWcTarget: modals.setWcTarget,
        showStampa: modals.showStampa,
        setShowStampa: modals.setShowStampa,
        showGuida: modals.showGuida,
        setShowGuida: modals.setShowGuida,
        closeAll: modals.closeAll,
        aiCardClasses: CLASSI_LIST,
        accepted: !modals.showPrivacy,
      };
    },
    [
      modals.showModal,
      modals.showQR,
      modals.showCerca,
      modals.showClasseModal,
      modals.showAmm,
      modals.editAmm,
      modals.showPrivacy,
      modals.showProfilo,
      modals.showTimerModal,
      modals.showDuplica,
      modals.showRifiutaModal,
      modals.showCopiaAnno,
      modals.showPrivacyInfo,
      modals.showGuida,
      modals.lightbox,
      modals.confirmDel,
      modals.showWordCloud,
      modals.wcTarget,
      modals.showStampa,
      CLASSI_LIST,
    ]
  );

  var aiValue = useMemo(
    function () {
      return {
        aiRunning: ai.aiRunning,
        aiResult: ai.aiResult,
        setAiResult: ai.setAiResult,
        aiErr: ai.aiErr,
        setAiErr: ai.setAiErr,
        aiTarget: ai.aiTarget,
        setAiTarget: ai.setAiTarget,
        aiMap: ai.aiMap,
        setAiMap: ai.setAiMap,
        AQG0: ai.AQG0,
        aqg: ai.aqg,
        setAqg: ai.setAqg,
        showAiQuizGen: ai.showAiQuizGen,
        setShowAiQuizGen: ai.setShowAiQuizGen,
        cardAiLoad: ai.cardAiLoad,
        cardAiOpen: ai.cardAiOpen,
        setCardAiOpen: ai.setCardAiOpen,
        cardAiErr: ai.cardAiErr,
        cardQ: ai.cardQ,
        setCardQ: ai.setCardQ,
        cardQLoad: ai.cardQLoad,
        cardQErr: ai.cardQErr,
        cardQOpen: ai.cardQOpen,
        setCardQOpen: ai.setCardQOpen,
        showSommario: ai.showSommario,
        setShowSommario: ai.setShowSommario,
        sommarioResult: ai.sommarioResult,
        sommarioLoading: ai.sommarioLoading,
        sondaggioAiResult: ai.sondaggioAiResult,
        sondaggioAiLoading: ai.sondaggioAiLoading,
        runAI: function () {
          // Le chiamate AI sono riservate al prof (difesa in profondità oltre la UI)
          if (!isProf || simulaSt) return;
          var cards = cardsHook.cards;
          // Se aiTarget è una classe specifica (non 'tutte' o 'suddivisa'), filtra le card
          if (ai.aiTarget && ai.aiTarget !== 'tutte' && ai.aiTarget !== 'suddivisa') {
            cards = cards.filter(function (c: any) {
              // Criterio unico (card-classi.ts): una card per TUTTE la vede anche la
              // 3A e va analizzata; una card tolta alla 3A non è materiale della 3A e
              // non deve comparire nel suo riepilogo.
              return visibileAClasse(c, ai.aiTarget);
            });
          }
          // Le classi dell'istituto servono alla suddivisione: una bacheca di sole
          // card per TUTTE non nomina nessuna classe, e l'analisi per classe
          // restava senza sezioni (ai-services.ts).
          ai.runAI(cards, CLASSI_LIST);
        },
        runCardAI: function (card: any, _e: any) {
          if (!isProf || simulaSt) return;
          ai.runCardAI(card, cardsHook.cards, function (m: any) {
            // Guardia anti-crash: m deve essere sempre un oggetto (mai
            // undefined/null, altrimenti la CardDetail esplode su $.aiMap[id]).
            ai.setAiMap(m || {});
          });
        },
        runCardQ: function () {
          if (!isProf || simulaSt) return;
          ai.runCardQ(showCard);
        },
        aiGenerateQuiz: function () {
          if (!isProf || simulaSt) return;
          ai.aiGenerateQuiz();
        },
        aiRigenDomanda: function (idx: any) {
          if (!isProf || simulaSt) return;
          ai.aiRigenDomanda(idx);
        },
        aiConfirmaQuiz: function () {
          if (!isProf || simulaSt) return;
          ai.aiConfirmaQuiz(setForm);
        },
        riassuntiCommentiRun: function (card: any) {
          if (!isProf || simulaSt) return;
          ai.riassuntiCommentiRun(card);
        },
        aiAnalisiSondaggio: function (card: any) {
          if (!isProf || simulaSt) return;
          ai.aiAnalisiSondaggio(card);
        },
        aiQuizGenAnteprima: ai.aqg.anteprima,
      };
    },
    [
      ai.aiRunning,
      ai.aiResult,
      ai.aiMap,
      ai.aqg,
      ai.showAiQuizGen,
      ai.cardAiLoad,
      ai.cardAiOpen,
      ai.cardAiErr,
      ai.aiErr,
      ai.aiTarget,
      ai.cardQ,
      ai.cardQErr,
      ai.cardQLoad,
      ai.cardQOpen,
      ai.showSommario,
      ai.sommarioResult,
      ai.sommarioLoading,
      ai.sondaggioAiResult,
      ai.sondaggioAiLoading,
      showCard,
      cardsHook.cards,
      CLASSI_LIST,
      isProf,
      simulaSt,
    ]
  );

  // ── FORMCONTEXT (split di UIContext) ───────────────────────────────────
  // Stato "veloce" che cambia a ogni keystroke (form, commenti, risposte…).
  // Vive in un contesto SEPARATO: chi non lo consuma (griglia, header,
  // AppLayout — memoizzato) NON viene ri-renderizzato quando l'utente digita.
  // I setter stabili (setForm/setEditMode) restano ANCHE in uiValue perché
  // CardGrid/FAB li usano senza bisogno di ri-renderizzarsi a ogni keystroke.
  var formValue = useMemo(
    function () {
      return {
        form: form,
        setForm: setForm,
        editMode: editMode,
        setEditMode: setEditMode,
        nc: nc,
        setNc: setNc,
        editingCm: editingCm,
        setEditingCm: setEditingCm,
        replyTo: replyTo,
        setReplyTo: setReplyTo,
        replyTesto: replyTesto,
        setReplyTesto: setReplyTesto,
        classeInput: classeInput,
        setClasseInput: setClasseInput,
        rinominaClasse: rinominaClasse,
        setRinominaClasse: setRinominaClasse,
        rinominaInput: rinominaInput,
        setRinominaInput: setRinominaInput,
        rinominaConferma: rinominaConferma,
        setRinominaConferma: setRinominaConferma,
        duplicaClassi: duplicaClassi,
        setDuplicaClassi: setDuplicaClassi,
        copiaAnnoTarget: copiaAnnoTarget,
        setCopiaAnnoTarget: setCopiaAnnoTarget,
        rifiutaInput: rifiutaInput,
        setRifiutaInput: setRifiutaInput,
        timerInput: timerInput,
        setTimerInput: setTimerInput,
        qRisposte: qRisposte,
        setQRisposte: setQRisposte,
        qInviato: qInviato,
        setQInviato: setQInviato,
        qInviati: qInviati,
        qSecondi: qSecondi,
        qBozzaRipristinata: qBozzaRipristinata,
        qLoading: qLoading,
        setQLoading: setQLoading,
        quizRisposte: quizRisposte,
        setQuizRisposte: setQuizRisposte,
        // Funzioni che leggono lo stato del form: in questo memo vengono
        // rigenerate quando i valori cambiano → closure sempre fresca.
        addCard: addCard,
        editCard: editCard,
        handleImgUpload: handleImgUpload,
        rimuoviImmagine: rimuoviImmagine,
        setDidascalia: setDidascalia,
        handleAllegatiUpload: function (e: any) {
          handleAllegatiUpload(e, form, setForm, setAllegatiUploading, showToast);
        },
        confermaDuplica: confermaDuplica,
        confermaCopiaAnno: confermaCopiaAnno,
        // Handler commenti/quiz: leggono nc/replyTesto/editingCm/qRisposte
        // (e showCard) — vivono qui così digitare un commento ri-renderizza
        // SOLO il pannello della card, non la griglia (closure fresca).
        addCom: addCom,
        addReply: addReply,
        saveEditCm: saveEditCm,
        inviaRisposteQuiz: inviaRisposteQuiz,
        // Handler rinomina/classi (C1): leggono rinominaClasse/Input/Conferma
        // e classiCustom/classiNascoste — vivono qui così digitare nel rename
        // (o aggiungere classi) ri-renderizza SOLO i consumatori FormContext
        // (FilterBar/Modals), non la griglia. Chi li usava da UIContext ora
        // li trova in FormContext: sono nelle deps per closure fresca.
        apriRinomina: apriRinomina,
        eseguiRinomina: eseguiRinomina,
        addClasseCustom: addClasseCustom,
        removeClasseCustom: removeClasseCustom,
      };
    },
    [
      form,
      editMode,
      nc,
      editingCm,
      replyTo,
      replyTesto,
      classeInput,
      rinominaClasse,
      rinominaInput,
      rinominaConferma,
      duplicaClassi,
      copiaAnnoTarget,
      rifiutaInput,
      timerInput,
      qRisposte,
      qInviato,
      qBozzaRipristinata,
      qLoading,
      quizRisposte,
      user,
      isProf,
      classeCorrente,
      annoScolastico,
      showCard,
      cardsHook.cards,
      cardsHook.classiCustom,
      cardsHook.classiNascoste,
    ]
  );

  var uiValue = useMemo(
    function () {
      return {
        // Anno
        annoScolastico: annoScolastico,
        setAnnoScolastico: setAnnoScolastico,
        showAnnoMenu: showAnnoMenu,
        setShowAnnoMenu: setShowAnnoMenu,
        annoDefault: annoDefault,
        // Form / Editing — i setter stabili restano qui (CardGrid/FAB),
        // i valori "veloci" vivono in FormContext.
        setForm: setForm,
        setEditMode: setEditMode,
        // editCard è usato dal bottone ✏️ di CardItem, che riceve `$` da
        // AppLayout (senza FormContext): senza questo il click non apriva
        // mai la modale di modifica.
        editCard: editCard,
        // Bozza nuova card (autosave): apriNuovaCard ripristina la bozza
        // salvata, scartaBozza la elimina (chip ✕ nella modale).
        apriNuovaCard: apriNuovaCard,
        scartaBozza: scartaBozza,
        bozzaAttiva: bozzaAttiva,
        // Like / UI
        likeHoverCard: likeHoverCard,
        setLikeHoverCard: setLikeHoverCard,
        likeAnimCard: likeAnimCard,
        setLikeAnimCard: setLikeAnimCard,
        // Upload
        imgUploading: imgUploading,
        setImgUploading: setImgUploading,
        allegatiUploading: allegatiUploading,
        setAllegatiUploading: setAllegatiUploading,
        // Card detail
        showCard: showCard,
        setShowCard: setShowCard,
        // Toast / Undo / Bulk
        toasts: toasts,
        setToasts: setToasts,
        chiudiToast: chiudiToast,
        undoDelete: undoDelete,
        setUndoDelete: setUndoDelete,
        bulkMode: bulkMode,
        setBulkMode: setBulkMode,
        bulkSelected: bulkSelected,
        setBulkSelected: setBulkSelected,
        // Ammonizioni
        ammonizioni: ammonizioni,
        setAmmonizioni: setAmmonizioni,
        ammonizioniMap: ammonizioniMap,
        setAmmonizioniMap: setAmmonizioniMap,
        // Notifiche in-app
        notifiche: notificheHook.notifiche,
        nonLette: notificheHook.nonLette,
        segnaLetta: notificheHook.segnaLetta,
        segnaTutteLette: notificheHook.segnaTutteLette,
        showNotifiche: showNotifiche,
        setShowNotifiche: setShowNotifiche,
        // Refs
        myLikes: myLikes,
        alarmFiredRef: alarmFiredRef,
        prevProposteCount: prevProposteCount,
        quizUnsubRef: quizUnsubRef,
        quizTimerRef: quizTimerRef,
        dragId: dragId,
        // Computed
        simulaSt: simulaSt,
        CLASSI_LIST: CLASSI_LIST,
        // Classe corrente dello studente per l'anno selezionato (da classiPerAnno,
        // con fallback sul campo piatto legacy). Usata da ClasseModal per mostrare
        // la classe già scelta e disabilitare la scelta.
        classeCorrente: classeCorrente,
        // Ultimo salvataggio classe fallito → ClasseModal offre l'uscita "Esci"
        classeSaveErr: classeSaveErr,
        qrUrl: qrUrl,
        CHUNK: CHUNK,
        totC: totC,
        proposte: proposte,
        // Functions
        showToast: showToast,
        playAlarm: playAlarm,
        markSeen: markSeen,
        myName: myName,
        closeCard: closeCard,
        openCard: openCard,
        delCard: delCard,
        delCardWithUndo: delCardWithUndo,
        chiediEliminazione: chiediEliminazione,
        togliDaClasse: togliDaClasse,
        undoDeleteCard: undoDeleteCard,
        appCard: appCard,
        appCards: appCards,
        rifiutaConMot: rifiutaConMot,
        valutaAperteProfAI: function (card: any, ris: any) {
          if (!isProf || simulaSt) return;
          valutaAperteProfAI(card, ris);
        },
        resetRisposte: resetRisposte,
        confirmResetRisposte: confirmResetRisposte,
        eliminaAnalisiAI: eliminaAnalisiAI,
        eliminaDomandeAI: eliminaDomandeAI,
        pubblicaDomandaAI: pubblicaDomandaAI,
        nascondiDomandaAI: nascondiDomandaAI,
        toggleReaction: toggleReaction,
        setCardTimer: setCardTimer,
        saveClasse: saveClasse,
        loadStudenti: loadStudenti,
        aggiornaClasseStudente: aggiornaClasseStudente,
        rimuoviStudente: rimuoviStudente,
        onDragStart: onDragStart,
        onDragEnd: onDragEnd,
        onDragOver: onDragOver,
        onDragLeave: onDragLeave,
        onDrop: onDrop,
        onGridDragOver: onGridDragOver,
        onGridDrop: onGridDrop,
        toggleBulkSelect: toggleBulkSelect,
        bulkHide: bulkHide,
        toggleVisibile: toggleVisibile,
        togglePin: togglePin,
        riprovaAnnuncio: riprovaAnnuncio,
        riprovaTuttiAnnunci: riprovaTuttiAnnunci,
        annunciSospesi: annunciSospesiDaRiprovare,
        segnaleAnnunci: segnaleAnnunci,
        apriDuplica: apriDuplica,
        importaBackupCards: importaBackupCards,
        // Handlers
        toggleLike: toggleLike,
        toggleReazione: toggleReazione,
        vote: vote,
        executeDelReply: executeDelReply,
        executeDelCom: executeDelCom,
        ammonisci: ammonisci,
        handleRimuoviAllegato: function (id: any) {
          handleRimuoviAllegato(id, setForm);
        },
        apriCopiaAnno: function (card: any, e: any) {
          e.stopPropagation();
          modals.setShowCopiaAnno(card);
          setCopiaAnnoTarget('');
        },
        togglePreferito: togglePreferito,
        // Utilities
        classeColor: classeColor,
        fmt: fmt,
        fmtDT: fmtDT,
        timeAgo: timeAgo,
        badgeBg: badgeBg,
        tipoIcon: tipoIcon,
        renderLinks: function (card: any) {
          return renderLinks(card, setShowCard);
        },
        ValutazioneApertaAI: ValutazioneApertaAI,
        CLASSI_DEFAULT: CLASSI_DEFAULT,
        buildWordCloud: buildWordCloud,
        collectCloudStats: collectCloudStats,
        ANNI_DISPONIBILI: ANNI_DISPONIBILI,
        // Anno ufficiale dell'app (obbligo di scelta classe solo per questo)
        annoCorrente: ANNO_CORRENTE,
        // Modifica ammonizioni
        modificaAmm: modificaAmm,
        eliminaAmm: eliminaAmm,
        // Tema chiaro/scuro
        theme: theme,
        isLight: isLight,
        toggleTheme: toggleTheme,
      };
    },
    [
      annoScolastico,
      classeSaveErr, // ClasseModal: uscita "Esci" dopo un salvataggio fallito
      classeInput, // serve a saveClasse (useClassi): senza questa dep il uiValue
      // memo tratteneva una closure STALE con classeInput='' → il bottone
      // "Salva classe" era abilitato ma il click non salvava niente (studente
      // bloccato sulla scelta della classe).
      showAnnoMenu,
      likeHoverCard,
      likeAnimCard,
      imgUploading,
      allegatiUploading,
      showCard,
      toasts,
      undoDelete,
      bulkMode,
      bulkSelected,
      ammonizioni,
      ammonizioniMap,
      notificheHook.notifiche,
      notificheHook.nonLette,
      showNotifiche,
      theme,
      isLight,
      simulaSt,
      CLASSI_LIST,
      totC,
      proposte,
      annunciSospesiDaRiprovare,
      segnaleAnnunci,
      cardsHook.cards,
      user,
    ]
  );

  return (
    <FormContext.Provider value={formValue as any}>
      <UIContext.Provider value={uiValue as any}>
        <AuthContext.Provider value={authValue as any}>
          <CardsContext.Provider value={cardsValue as any}>
            <ModalsContext.Provider value={modalsValue as any}>
              <AIContext.Provider value={aiValue as any}>
                {children}
                {isProfAuth && (
                  <Suspense fallback={null}>
                    <LazyProfAIBridge user={auth.user} onSync={setProfAi} />
                  </Suspense>
                )}
              </AIContext.Provider>
            </ModalsContext.Provider>
          </CardsContext.Provider>
        </AuthContext.Provider>
      </UIContext.Provider>
    </FormContext.Provider>
  );
}

export default AppProvider;
