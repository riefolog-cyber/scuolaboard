// app-state.js  ·  ScuolaBoard  ·  Configurazione + stato globale (ex app-config.js + app-state.js)
(function () {
  // ── CONFIGURAZIONE (ex app-config.js) ────────────────────────────
  var CFG = {
    ANNO_DEFAULT: '2026/2027',
    ANNI_DISPONIBILI: ['2025/2026', '2026/2027', '2027/2028', '2028/2029', '2029/2030'],
    AI_CACHE_TTL_MS: 15 * 60 * 1000,
    // Limite SORGENTE immagine: il file viene accettato e poi compresso via
    // canvas; il peso finale nel documento resta molto più basso (target
    // IMG_TARGET_KB) perché le immagini vivono dentro il doc Firestore (1 MiB).
    IMG_MAX_BYTES: 12 * 1024 * 1024,
    IMG_MAX_COUNT: 5,
    IMG_COVER_SIZE: 1920, // lato lungo max (px) dopo la compressione
    IMG_QUALITY: 0.85, // qualità iniziale (poi adattiva: scende finché entra nel target)
    IMG_QUALITY_MIN: 0.55, // floor qualità durante la ricerca adattiva
    IMG_TARGET_KB: 250, // target di ripiego (KB di documento/base64) se il budget card non è calcolabile
    IMG_MAX_SINGLE_KB: 700, // cap per immagine singola (rispetta il guard ~900KB della card)
    QUIZ_EVAL_CHUNK: 4,
    UNDO_TIMEOUT_MS: 5000,
    TOAST_TIMEOUT_MS: 2400,
    ALARM_WINDOW_MS: 2000,
    // NB: il modello AI NON si sceglie qui. La selezione è server-side nel
    // Cloudflare Worker (worker cloudflare.txt → getModelCandidates), che
    // interroga i cataloghi Groq/OpenRouter e adotta automaticamente il miglior
    // modello gratuito disponibile (cache 24h). Override manuale: env var
    // GROQ_MODEL / OPENROUTER_MODEL nel pannello Cloudflare.
    LS_KEYS: {
      seen: 'seen_cards',
      anno: 'annoScolasticoAttivo',
      aiCache: 'ai_results_cache',
      aiCacheAt: 'ai_results_cache_at',
      privacy: function (uid: string) {
        return 'privacy_accepted_' + uid;
      },
      // Ordine di apertura delle card, PER UTENTE: { [cardId]: timestamp }.
      // Vive in localStorage perché è una preferenza di lettura personale:
      // nessuna scrittura Firestore, nessun cambio alle regole.
      aperti: function (uid: string) {
        return 'sb_aperti_' + uid;
      },
    },
  };
  window.SB_CONFIG = CFG;

  // Flag debug globale (attivabile con ?debug=1, persistito in localStorage).
  // I console.warn di sola-diagnostica sono gated dietro questo flag; i
  // console.error critici restano sempre visibili.
  window.SB_DEBUG = (function () {
    try {
      var LS_KEY = 'sb_debug';
      var urlValue = new URLSearchParams(location.search).get('debug');
      if (urlValue === '1') {
        localStorage.setItem(LS_KEY, '1');
        return true;
      }
      if (urlValue === '0') {
        localStorage.removeItem(LS_KEY);
        return false;
      }
      return localStorage.getItem(LS_KEY) === '1';
    } catch (e) {
      return false;
    }
  })();

  window._SB_LS = {
    seen: {
      get: function () {
        try {
          var s = typeof localStorage !== 'undefined' ? localStorage.getItem(CFG.LS_KEYS.seen) : null;
          return new Set(s ? JSON.parse(s) : []);
        } catch (e) {
          return new Set();
        }
      },
      set: function (s: Set<any>) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.setItem(CFG.LS_KEYS.seen, JSON.stringify([...s]));
        } catch (e) {}
      },
      rm: function () {
        try {
          if (typeof localStorage !== 'undefined') localStorage.removeItem(CFG.LS_KEYS.seen);
        } catch (e) {}
      },
    },
    aperti: {
      // Ordine di apertura delle card per utente: { [cardId]: timestamp }.
      // get() normalizza qualunque contenuto corrotto in {} (mai throw).
      get: function (uid: string) {
        try {
          var raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CFG.LS_KEYS.aperti(uid)) : null;
          var m = raw ? JSON.parse(raw) : null;
          return m && typeof m === 'object' ? m : {};
        } catch (e) {
          return {};
        }
      },
      set: function (uid: string, m: any) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.setItem(CFG.LS_KEYS.aperti(uid), JSON.stringify(m));
        } catch (e) {}
      },
      rm: function (uid: string) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.removeItem(CFG.LS_KEYS.aperti(uid));
        } catch (e) {}
      },
    },
    privacy: {
      get: function (uid: string) {
        try {
          return typeof localStorage !== 'undefined' ? localStorage.getItem(CFG.LS_KEYS.privacy(uid)) : null;
        } catch (e) {
          return null;
        }
      },
      set: function (uid: string) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.setItem(CFG.LS_KEYS.privacy(uid), '1');
        } catch (e) {}
      },
      rm: function (uid: string) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.removeItem(CFG.LS_KEYS.privacy(uid));
        } catch (e) {}
      },
    },
    anno: {
      get: function () {
        try {
          return (
            (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CFG.LS_KEYS.anno) : null) ||
            CFG.ANNO_DEFAULT
          );
        } catch (e) {
          return CFG.ANNO_DEFAULT;
        }
      },
      set: function (v: string) {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(CFG.LS_KEYS.anno, v);
        } catch (e) {}
      },
      rm: function () {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(CFG.LS_KEYS.anno);
        } catch (e) {}
      },
    },
    draft: {
      // Bozza NUOVA card (autosave): campi di testo salvati mentre si scrive
      // nella modale e ripristinati alla riapertura (per utente).
      get: function (uid: string) {
        try {
          var s = typeof localStorage !== 'undefined' ? localStorage.getItem('sb_card_draft_' + uid) : null;
          return s ? JSON.parse(s) : null;
        } catch (e) {
          return null;
        }
      },
      set: function (uid: string, v: any) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.setItem('sb_card_draft_' + uid, JSON.stringify(v));
        } catch (e) {}
      },
      rm: function (uid: string) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.removeItem('sb_card_draft_' + uid);
        } catch (e) {}
      },
    },
    aiCache: {
      get: function () {
        try {
          return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CFG.LS_KEYS.aiCache) : null;
        } catch (e) {
          return null;
        }
      },
      set: function (v: string) {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(CFG.LS_KEYS.aiCache, v);
        } catch (e) {}
      },
      rm: function () {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(CFG.LS_KEYS.aiCache);
        } catch (e) {}
      },
    },
    aiCacheAt: {
      get: function () {
        try {
          return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CFG.LS_KEYS.aiCacheAt) : null;
        } catch (e) {
          return null;
        }
      },
      set: function (v: string) {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(CFG.LS_KEYS.aiCacheAt, v);
        } catch (e) {}
      },
      rm: function () {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(CFG.LS_KEYS.aiCacheAt);
        } catch (e) {}
      },
    },
  };

  // ── STATO GLOBALE (ex app-state.js) ──────────────────────────────
  var SB = window.SB || {};
  window.SB = SB;

  // SB.LS: app-utils.ts copia window._SB_LS → SB.LS (bridge automatico).
  // NON ridefinire SB.LS qui — lo fa già app-utils.ts con le chiavi corrette.
  // safeDocId / normalizeLinks / escapeForPrompt / FORM0 sono definiti in
  // modo canonico in app-utils.ts (import da utils/format.ts) e qui NON
  // vengono duplicati per evitare drift tra le due versioni.

  SB.user = null;

  SB.showToast = function (msg: string, type?: string) {
    console.warn('[ScuolaBoard]', type || 'info', msg);
  };

  SB.myName = function (u: any) {
    return u
      ? u.role === 'prof'
        ? 'Prof'
        : SB.safeDocId(u.displayName || (u.nome + ' ' + u.cognome).trim() || u.email)
      : '?';
  };

  // Log di caricamento disabilitato in produzione
})();
