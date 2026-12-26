// app-utils.ts — utility globali e servizi Firestore (pattern UMD)
// Import solo dei nomi usati internamente: fmt/fmtDT/timeAgo/badgeBg/tipoIcon e
// buildWordCloud/collectCloudStats sono solo re-export (vedi fondo file, Wave 2).
import { Component } from 'react';
import { CLASSI_DEFAULT, classeColor, sbSafeUrl, safeDocId, normalizeLinks, escapeForPrompt } from './utils/format.ts';
import BadgeAi from './BadgeAi.tsx';
import { eliminaTuttiAllegati } from './allegati-card-servizio.ts';
import type { AuthErrorLike, CardFormState } from './types.ts';

var SB = window.SB || {};
window.SB = SB;
SB.db = firebase.firestore();
SB.auth = firebase.auth();
var db = SB.db;

SB.CLASSI_DEFAULT = CLASSI_DEFAULT;
SB.classeColor = classeColor;
// ── DESIGN TOKENS ───────────────────────────────────────────────────
// Safety-net centralizzata, come fbSave/fbDel: il toast parte da QUI, quindi
// ogni chiamante è al sicuro anche se scrive la promise e basta. Prima queste
// tre non avevano nulla e i chiamanti (es. togglePreferito) facevano
// `fbFavSave(uid, next);` a vuoto: la rejection non gestita teneva la CI
// rossa e, sul piano utente, il preferito risultava salvato ma non lo era.
function conToast<T>(p: T): T {
  var promiseLike = p as any;
  if (!promiseLike || typeof promiseLike.catch !== 'function') return p;
  promiseLike.catch(function (e: AuthErrorLike) {
    if (SB.showToast) SB.showToast(fbErrTxt(e), 'err');
  });
  return p;
}
export function fbClassiSave(arr: string[], anno: string) {
  return conToast(
    db
      .collection('config')
      .doc('classi_custom_' + safeDocId(anno || ''))
      .set({ lista: arr, aggiornato: new Date().toISOString() }, { merge: true })
  );
}
export function fbNascosteSave(arr: string[], anno: string) {
  return conToast(
    db
      .collection('config')
      .doc('classi_custom_' + safeDocId(anno || ''))
      .set({ nascoste: arr, aggiornato: new Date().toISOString() }, { merge: true })
  );
}
export function fbFavSave(uid: string, ids: string[]) {
  return conToast(db.collection('preferiti').doc(uid).set({ ids: ids, aggiornato: new Date().toISOString() }));
}
export var FORM0: CardFormState = {
  tipo: 'domanda',
  titolo: '',
  testo: '',
  opzioni: ['', ''],
  links: [{ url: '', label: '' }],
  classi: [],
  quizDomande: [],
  quizTimer: 10,
  immagini: [],
  copertina: null,
  // Miniatura della copertina per la griglia: piccola (≈320 px) e leggera, così
  // la bacheca non scarica l'originale (fino a 900 KB) per ogni card. L'originale
  // resta in `copertina` e si carica solo aprendo la card.
  copertinaThumb: null,
  allegati: [],
};

// ── ANNO DEFAULT: centralizzato (da SB_CONFIG) ──
var ANNI_DISPONIBILI = (window.SB_CONFIG && window.SB_CONFIG.ANNI_DISPONIBILI) || [
  '2025/2026',
  '2026/2027',
  '2027/2028',
  '2028/2029',
  '2029/2030',
];
SB.ANNI_DISPONIBILI = ANNI_DISPONIBILI;
SB.FORM0 = FORM0;

// Traduce gli errori Firestore in messaggi leggibili (regole che bloccano le scritture)
function fbErrTxt(e: AuthErrorLike | null | undefined): string {
  if (
    e &&
    (e.code === 'permission-denied' || String(e.message || '').indexOf('Missing or insufficient permissions') >= 0)
  ) {
    return 'Permesso negato: le regole Firestore bloccano questa operazione. Verifica il ruolo prof e le regole.';
  }
  return 'Errore di salvataggio: ' + ((e && e.message) || 'errore sconosciuto');
}
export function fbSave(c: Record<string, any>): Promise<any> {
  var p = db.collection('cards').doc(String(c.id)).set(c);
  // Safety-net centralizzato: mostra il toast su OGNI percorso di scrittura,
  // non solo su quelli che chiamano .catch() esplicitamente.
  p.catch(function (e: AuthErrorLike) {
    if (SB.showToast) SB.showToast(fbErrTxt(e), 'err');
  });
  return p;
}
SB.fbSave = fbSave;
export function fbDel(id: string | number): Promise<any> {
  var p = db.collection('cards').doc(String(id)).delete();
  p.catch(function (e: AuthErrorLike) {
    if (SB.showToast) SB.showToast(fbErrTxt(e), 'err');
  });
  // Firestore non fa cascade: senza questa riga i file della card restano nella
  // sottocollezione per sempre (spazio sprecato, invisibile all'utente). Sta QUI
  // e non nel chiamante perché `fbDel` è l'unico punto di cancellazione delle
  // card: prima la cascata era solo nel flusso "elimina con undo" di AppProvider,
  // e una card eliminata da un altro percorso (es. rifiuto di una proposta in
  // ProposalsPanel, o deleteCard di firestore-services) lasciava i file orfani.
  // Si aspetta l'esito della delete: se è negata, i file non si toccano (una card
  // che esiste ancora con i suoi allegati cancellati sarebbe peggio di un orfano).
  // Il secondo argomento di `.then` gestisce la rejection nella STESSA catena:
  // nessuna promise derivata resta senza gestore (la regola dell'exit code).
  p.then(
    function () {
      eliminaTuttiAllegati(id).catch(function () {});
    },
    function () {}
  );
  return p;
}
// ── Compressione immagini ─────────────────────────────────────────────────
// UN solo algoritmo, due ingressi: il File scelto dall'utente e una data URL già
// ridotta (la miniatura della copertina). Prima la miniatura ricompressa il File
// originale: due decode e due encode della stessa foto, il primo a piena
// risoluzione (12 MP da un telefono). Ora la miniatura nasce dall'immagine a
// 1920 px appena prodotta — un solo decode dell'originale.
function comprimiDaImmagine(img: any, maxW: number, maxH: number, quality?: number, targetKB?: number): string {
  var CFG = window.SB_CONFIG || {};
  var TARGET_KB = targetKB != null ? targetKB : CFG.IMG_TARGET_KB != null ? CFG.IMG_TARGET_KB : 250;
  var qStart = quality != null ? quality : CFG.IMG_QUALITY != null ? CFG.IMG_QUALITY : 0.85;
  var qMin = CFG.IMG_QUALITY_MIN != null ? CFG.IMG_QUALITY_MIN : 0.55;

  var w = img.naturalWidth,
    h = img.naturalHeight;
  var scale = Math.min(1, maxW / w, maxH / h);
  var cw = Math.round(w * scale),
    ch = Math.round(h * scale);
  var canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  var ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, cw, ch);
  // Encoding: WebP quando il browser lo supporta (≈30% più piccolo a parità
  // di qualità e mantiene la trasparenza); altrimenti JPEG. Se toDataURL
  // non supporta il tipo, il canvas restituisce PNG: in quel caso si usa
  // JPEG (molto più compatto).
  function encode(cur: any, q: number) {
    var webp: any;
    try {
      webp = cur.toDataURL('image/webp', q);
    } catch (e) {
      // toDataURL webp non supportato: caduta su JPEG
      return cur.toDataURL('image/jpeg', q);
    }
    if (webp.indexOf('data:image/webp') === 0) return webp;
    return cur.toDataURL('image/jpeg', q);
  }
  function kbOf(b64: string) {
    // KB **di documento**: la data URL è ciò che finisce in Firestore, quindi
    // 1 carattere = 1 byte. Con ×0.75 (byte del file) il target era un quarto
    // più grande di quello che il documento poteva contenere.
    return Math.round(b64.length / 1024);
  }
  // Ricerca adattiva della qualità: parte da qStart e scende finché il
  // risultato entra nel target (mai sotto qMin). Massimizza la qualità per
  // il budget disponibile — molto meglio dei gradini fissi.
  function fit(cur: any, fromQ: number) {
    var q = fromQ;
    var last: any = null;
    var lastKb = 0;
    for (var i = 0; i < 10; i++) {
      var b64 = encode(cur, q);
      var kb = kbOf(b64);
      if (kb <= TARGET_KB) return { b64: b64, kb: kb };
      last = b64;
      lastKb = kb;
      if (q <= qMin) break;
      q = Math.max(qMin, Math.round((q - 0.05) * 100) / 100);
    }
    return { b64: last, kb: lastKb };
  }
  function downscale(src: any, factor: number) {
    var c = document.createElement('canvas');
    c.width = Math.max(64, Math.round(src.width * factor));
    c.height = Math.max(64, Math.round(src.height * factor));
    c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  var cur = canvas;
  var result = fit(cur, qStart);
  if (result.kb > TARGET_KB) {
    cur = downscale(cur, 0.85);
    result = fit(cur, qStart);
  }
  if (result.kb > TARGET_KB) {
    cur = downscale(cur, 0.8);
    result = fit(cur, qStart);
  }
  return result.b64;
}

function caricaImmagine(src: string): Promise<any> {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    img.onload = function () {
      resolve(img);
    };
    img.onerror = function (e) {
      reject(e);
    };
    img.src = src;
  });
}

export function compressImage(file: File, maxW: number, maxH: number, quality?: number, targetKB?: number) {
  if (!file.type.startsWith('image/'))
    return Promise.reject(new Error("Il file selezionato non è un'immagine valida."));
  var url = URL.createObjectURL(file);
  return caricaImmagine(url).then(
    function (img) {
      try {
        return comprimiDaImmagine(img, maxW, maxH, quality, targetKB);
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    function (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
  );
}

/**
 * Come `compressImage`, ma parte da una data URL già in memoria: è il caso della
 * miniatura della copertina, che così non decodifica di nuovo il file originale.
 */
export function compressDataUrl(dataUrl: string, maxW: number, maxH: number, quality?: number, targetKB?: number) {
  return caricaImmagine(dataUrl).then(function (img) {
    return comprimiDaImmagine(img, maxW, maxH, quality, targetKB);
  });
}

// aiSave è definita canonicamente in ai-services.ts (con invalidazione cache
// SB.LS). NON ridefinire qui per evitare conflitti di override su
// window.SB.aiSave. Se serve chiamarla qui, usare: SB.aiSave(cardId, data)
export function quizListenRisposte(cardId: any, cb: (_arr: any[]) => void, studenteNome?: string | null) {
  // ⚠️ Le regole Firestore NON sono filtri: la query dello studente deve
  // vincolare il campo `studente` in QUERY, altrimenti la regola read
  // (isOwnQuizDoc: resource.data.studente == token.name) non è soddisfacibile
  // per tutti i doc e Firestore rifiuta l'INTERA query con permission-denied
  // → lo studente non vedeva le proprie risposte al refresh (quiz che ripartiva
  // da zero). Il prof (isProf, senza vincoli sul doc) continua a leggere tutto.
  var q: any = db.collection('quiz_risposte').where('cardId', '==', String(cardId));
  if (studenteNome) q = q.where('studente', '==', studenteNome);
  return q.onSnapshot(function (s: any) {
    var arr: any[] = [];
    s.forEach(function (d: any) {
      arr.push(d.data());
    });
    cb(arr);
  });
}

export var S = {
  input: {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid var(--sb-input-border)',
    borderRadius: 12,
    fontSize: 13,
    background: 'var(--sb-input-bg)',
    color: 'var(--sb-text-1)',
  },
};

SB.sbSafeUrl = sbSafeUrl;

SB.safeDocId = safeDocId;
// ── myName helper: ora definito in app-state.js ──
export function renderLinks(card: any, setShowCard: any) {
  // Aggiunto setShowCard come parametro
  var links = normalizeLinks(card);
  if (!links.length) return null;

  // Lazily initialize Firebase save function if not already available
  var saveCardToFirebase = typeof SB !== 'undefined' && SB.fbSave ? SB.fbSave : null;

  function move(i: number, delta: number) {
    var newIdx = i + delta;
    if (newIdx < 0 || newIdx >= links.length) return;
    var currentLinks = normalizeLinks(card);
    var newLinks = [...currentLinks];
    var tmp = newLinks[i];
    newLinks[i] = newLinks[newIdx];
    newLinks[newIdx] = tmp;

    // Aggiorna l'oggetto card con il nuovo array di links
    var updatedCard = Object.assign({}, card, { links: newLinks });

    // Salva su Firebase se la funzione è disponibile
    if (saveCardToFirebase) {
      var resSave = saveCardToFirebase(updatedCard);
      // fbSave mostra già il toast d'errore; il catch evita unhandled rejection.
      if (resSave && typeof resSave.catch === 'function') resSave.catch(function () {});
      if (setShowCard) {
        // Aggiorna lo stato locale della card aperta
        setShowCard(updatedCard);
      }
    } else {
      console.warn('SB.fbSave not available. Links reordering will not be persisted.');
    }
  }
  return (
    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
      {links.map(function (l: any, i: number) {
        if (!l.url || !sbSafeUrl(l.url)) return null;
        return (
          <div key={l.url + '-' + i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--sb-primary-soft-bg)',
                color: 'var(--sb-primary-fg)',
                padding: '5px 10px',
                borderRadius: 10,
                textDecoration: 'none',
                fontSize: 11,
                fontWeight: 600,
                border: '1px solid var(--sb-primary-soft-border)',
              }}
            >
              {'🔗 ' + (l.label || 'Approfondisci')}
            </a>
            {links.length > 1 && (
              <button
                type="button"
                aria-label="Sposta link su"
                title="Sposta su"
                onClick={function (e: any) {
                  e.stopPropagation();
                  move(i, -1);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--sb-text-3)',
                  fontSize: 16,
                  padding: 0,
                  width: 24,
                  height: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ⬆️
              </button>
            )}
            {links.length > 1 && (
              <button
                type="button"
                aria-label="Sposta link giù"
                title="Sposta giù"
                onClick={function (e: any) {
                  e.stopPropagation();
                  move(i, 1);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--sb-text-3)',
                  fontSize: 16,
                  padding: 0,
                  width: 24,
                  height: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ⬇️
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Componente valutazione AI aperta (riusato da prof e studente) ──
export function ValutazioneApertaAI(s: any, risposta: any, di: number, d: any, isProf: boolean) {
  if (!s) return null;
  var haVoto = s.voto != null && isFinite(Number(s.voto));
  var votoNum = haVoto ? Number(s.voto) : null;
  var colore = !haVoto
    ? 'var(--sb-primary-fg)'
    : votoNum! >= 0.75
      ? 'var(--c-success, #4ade80)'
      : votoNum! >= 0.5
        ? 'var(--c-warn, #fbbf24)'
        : 'var(--c-danger, #f87171)';
  var etichetta = !haVoto
    ? 'Riscontro qualitativo'
    : votoNum! >= 0.75
      ? 'Ottima risposta'
      : votoNum! >= 0.5
        ? 'Risposta parziale'
        : 'Da rivedere';
  var icona = !haVoto ? '📝' : votoNum! >= 0.75 ? '✅' : votoNum! >= 0.5 ? '⚠️' : '❌';
  return (
    <div
      style={{
        background: 'var(--sb-primary-soft-bg)',
        border: '1px solid var(--sb-primary-soft-border)',
        borderRadius: 14,
        padding: '12px 14px',
        marginBottom: 8,
      }}
    >
      {/* Intestazione domanda */}
      <div
        style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-text-2)', marginBottom: 6, letterSpacing: 0.5 }}
      >
        {'D' + (di + 1) + ': ' + d.testo}
      </div>
      {/* Risposta studente */}
      {risposta ? (
        <div
          style={{
            fontSize: 12,
            color: 'var(--sb-text-2)',
            fontStyle: 'italic',
            background: 'var(--sb-surface-2)',
            borderRadius: 10,
            padding: '7px 10px',
            marginBottom: 10,
            lineHeight: 1.6,
          }}
        >
          {'"' + risposta + '"'}
        </div>
      ) : (
        <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginBottom: 10 }}>(nessuna risposta fornita)</div>
      )}
      {/* Voto sintetico */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 22 }}>{icona}</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 13, color: colore }}>{etichetta}</div>
          {haVoto && (
            <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
              {'Punteggio: ' + Math.round(votoNum! * 100) + '/100'}
            </div>
          )}
        </div>
      </div>
      {/* Punti di forza */}
      {s.punti_forza && (
        <div style={{ marginBottom: 8 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--sb-success-fg)',
              letterSpacing: 0.5,
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span>💪</span>
            PUNTI DI FORZA
          </div>
          <div
            style={{
              fontSize: 12,
              color: 'var(--sb-text-1)',
              lineHeight: 1.7,
              background: 'var(--sb-success-soft-bg)',
              borderRadius: 10,
              padding: '7px 10px',
              borderLeft: '3px solid var(--sb-success-soft-border)',
            }}
          >
            {s.punti_forza}
          </div>
        </div>
      )}
      {/* Lacune */}
      {s.lacune && (
        <div style={{ marginBottom: 8 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--sb-danger-fg)',
              letterSpacing: 0.5,
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span>🔍</span>
            ASPETTI DA MIGLIORARE
          </div>
          <div
            style={{
              fontSize: 12,
              color: 'var(--sb-text-1)',
              lineHeight: 1.7,
              background: 'var(--sb-danger-soft-bg)',
              borderRadius: 10,
              padding: '7px 10px',
              borderLeft: '3px solid var(--sb-danger-soft-border)',
            }}
          >
            {s.lacune}
          </div>
        </div>
      )}
      {/* Suggerimento didattico (solo prof) */}
      {isProf && s.suggerimento && (
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--sb-warn-fg)',
              letterSpacing: 0.5,
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span>💡</span>
            SUGGERIMENTO DIDATTICO
          </div>
          <div
            style={{
              fontSize: 12,
              color: 'var(--sb-text-1)',
              lineHeight: 1.7,
              background: 'var(--sb-warn-soft-bg)',
              borderRadius: 10,
              padding: '7px 10px',
              borderLeft: '3px solid var(--sb-warn-soft-border)',
              fontStyle: 'italic',
            }}
          >
            {s.suggerimento}
          </div>
        </div>
      )}
      {/* Il giudizio è GENERATO DALL'IA ed è mostrato anche allo studente: senza badge
          la PrivacyModal promette una cosa che il codice non fa (regola 3: ogni
          contenuto IA è contrassegnato). */}
      <BadgeAi separatore={false} />
    </div>
  );
}

// ── ERROR BOUNDARY ──────────────────────────────────────────────────────────
export var ErrorBoundary = (function () {
  function ErrorBoundary(this: any, props: any) {
    Component.call(this, props, null);
    this.state = { hasError: false, error: null };
  }
  ErrorBoundary.prototype = Object.create(Component.prototype);
  ErrorBoundary.prototype.constructor = ErrorBoundary;
  ErrorBoundary.getDerivedStateFromError = function (error: any) {
    return { hasError: true, error: error };
  };
  ErrorBoundary.prototype.componentDidCatch = function (error: any, info: any) {
    console.error('[ScuolaBoard] Crash:', error, info);
  };
  ErrorBoundary.prototype.render = function () {
    if (this.state.hasError) {
      var self = this;
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--c-bg)',
            color: 'var(--sb-text-1)',
            fontFamily: 'Inter,sans-serif',
            gap: 16,
            padding: 32,
          }}
        >
          <div style={{ fontSize: 56 }}>⚠️</div>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Qualcosa è andato storto</h2>
          <p style={{ opacity: 0.6, fontSize: 14, margin: 0, textAlign: 'center', maxWidth: 380 }}>
            {(this.state.error && this.state.error.message) || 'Errore imprevisto'}
          </p>
          <button
            type="button"
            onClick={function () {
              self.setState({ hasError: false, error: null });
            }}
            style={{
              marginTop: 8,
              padding: '10px 24px',
              background: 'var(--sb-accent-solid)',
              border: 'none',
              borderRadius: 999,
              color: 'white',
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            ↩ Riprova
          </button>
        </div>
      );
    }
    return this.props.children;
  };
  return ErrorBoundary;
})();

// SB.LS — localStorage centralizzato (opt. #6)
(function () {
  if (window._SB_LS) {
    SB.LS = window._SB_LS;
    return;
  }

  function _safeGetItem(storage: any, key: string) {
    try {
      if (typeof window !== 'undefined' && storage) return storage.getItem(key);
    } catch (e) {
      console.warn('[ScuolaBoard] Storage getItem error:', e);
    }
    return null;
  }
  function _safeSetItem(storage: any, key: string, value: string) {
    try {
      if (typeof window !== 'undefined' && storage) storage.setItem(key, value);
    } catch (e) {
      console.warn('[ScuolaBoard] Storage setItem error:', e);
    }
  }
  function _safeRemoveItem(storage: any, key: string) {
    try {
      if (typeof window !== 'undefined' && storage) storage.removeItem(key);
    } catch (e) {
      console.warn('[ScuolaBoard] Storage removeItem error:', e);
    }
  }

  // ponytail: LS_KEYS_DRY; Usare CFG.LS_KEYS per tutti i riferimenti, non duplicare stringhe.
  // Tuttavia, per massima retrocompatibilità e safety, si mantengono alcuni letterali.
  var CFG_LS_KEYS = (window.SB_CONFIG && window.SB_CONFIG.LS_KEYS) || {};

  SB.LS = {
    seen: {
      get: function () {
        try {
          var s = _safeGetItem(localStorage, CFG_LS_KEYS.seen || 'seen_cards');
          return new Set(s ? JSON.parse(s) : []);
        } catch (e) {
          console.warn('[ScuolaBoard] LS.seen get error:', e);
          return new Set();
        }
      },
      set: function (s: Set<any>) {
        try {
          _safeSetItem(localStorage, CFG_LS_KEYS.seen || 'seen_cards', JSON.stringify([...s]));
        } catch (e) {
          console.warn('[ScuolaBoard] LS.seen set error:', e);
        }
      },
      rm: function () {
        try {
          _safeRemoveItem(localStorage, CFG_LS_KEYS.seen || 'seen_cards');
        } catch (e) {}
      },
    },
    aperti: {
      // Fallback (usato solo se window._SB_LS non esiste): stessa mappa di
      // apertura per utente di app-state.ts — { [cardId]: timestamp }.
      get: function (uid: string) {
        try {
          var raw = _safeGetItem(localStorage, (CFG_LS_KEYS.aperti && CFG_LS_KEYS.aperti(uid)) || 'sb_aperti_' + uid);
          var m = raw ? JSON.parse(raw) : null;
          return m && typeof m === 'object' ? m : {};
        } catch (e) {
          return {};
        }
      },
      set: function (uid: string, m: any) {
        try {
          _safeSetItem(
            localStorage,
            (CFG_LS_KEYS.aperti && CFG_LS_KEYS.aperti(uid)) || 'sb_aperti_' + uid,
            JSON.stringify(m)
          );
        } catch (e) {}
      },
      rm: function (uid: string) {
        try {
          _safeRemoveItem(localStorage, (CFG_LS_KEYS.aperti && CFG_LS_KEYS.aperti(uid)) || 'sb_aperti_' + uid);
        } catch (e) {}
      },
    },
    privacy: {
      get: function (uid: string) {
        return _safeGetItem(
          localStorage,
          (CFG_LS_KEYS.privacy && CFG_LS_KEYS.privacy(uid)) || 'privacy_accepted_' + uid
        );
      },
      set: function (uid: string) {
        _safeSetItem(localStorage, (CFG_LS_KEYS.privacy && CFG_LS_KEYS.privacy(uid)) || 'privacy_accepted_' + uid, '1');
      },
      rm: function (uid: string) {
        try {
          _safeRemoveItem(localStorage, (CFG_LS_KEYS.privacy && CFG_LS_KEYS.privacy(uid)) || 'privacy_accepted_' + uid);
        } catch (e) {}
      },
    },
    anno: {
      get: function () {
        try {
          return (
            _safeGetItem(sessionStorage, CFG_LS_KEYS.anno || 'annoScolasticoAttivo') ||
            (window.SB_CONFIG && window.SB_CONFIG.ANNO_DEFAULT) ||
            '2026/2027'
          );
        } catch (e) {
          console.warn('[ScuolaBoard] LS.anno get error:', e);
          return (window.SB_CONFIG && window.SB_CONFIG.ANNO_DEFAULT) || '2026/2027';
        }
      },
      set: function (v: string) {
        try {
          _safeSetItem(sessionStorage, CFG_LS_KEYS.anno || 'annoScolasticoAttivo', v);
        } catch (e) {
          console.warn('[ScuolaBoard] LS.anno set error:', e);
        }
      },
      rm: function () {
        try {
          _safeRemoveItem(sessionStorage, CFG_LS_KEYS.anno || 'annoScolasticoAttivo');
        } catch (e) {}
      },
    },
    draft: {
      // Bozza di NUOVA card (autosave): salva i campi di testo mentre si
      // scrive nella modale e li ripristina alla riapertura (per utente).
      // Le immagini/allegati base64 NON vengono salvati (limite localStorage).
      get: function (uid: string) {
        try {
          var s = _safeGetItem(localStorage, 'sb_card_draft_' + uid);
          return s ? JSON.parse(s) : null;
        } catch (e) {
          return null;
        }
      },
      set: function (uid: string, v: any) {
        try {
          _safeSetItem(localStorage, 'sb_card_draft_' + uid, JSON.stringify(v));
        } catch (e) {
          console.warn('[ScuolaBoard] LS.draft set error:', e);
        }
      },
      rm: function (uid: string) {
        try {
          _safeRemoveItem(localStorage, 'sb_card_draft_' + uid);
        } catch (e) {}
      },
    },
    aiCache: {
      get: function () {
        return _safeGetItem(sessionStorage, CFG_LS_KEYS.aiCache || 'ai_results_cache');
      },
      set: function (v: string) {
        try {
          _safeSetItem(sessionStorage, CFG_LS_KEYS.aiCache || 'ai_results_cache', v);
        } catch (e) {}
      },
      rm: function () {
        try {
          _safeRemoveItem(sessionStorage, CFG_LS_KEYS.aiCache || 'ai_results_cache');
        } catch (e) {}
      },
    },
    aiCacheAt: {
      get: function () {
        return _safeGetItem(sessionStorage, CFG_LS_KEYS.aiCacheAt || 'ai_results_cache_at');
      },
      set: function (v: string) {
        try {
          _safeSetItem(sessionStorage, CFG_LS_KEYS.aiCacheAt || 'ai_results_cache_at', v);
        } catch (e) {}
      },
      rm: function () {
        try {
          _safeRemoveItem(sessionStorage, CFG_LS_KEYS.aiCacheAt || 'ai_results_cache_at');
        } catch (e) {}
      },
    },
  };
  window._SB_LS = SB.LS; // Esporta per evitare reinizializzazione
})();

// Utility per sanificare input utente prima di inviarlo a modelli AI (Prompt Injection)

SB.escapeForPrompt = escapeForPrompt;

// ── ES MODULE COMPAT (Wave 2/3 UMD→ES) ──
// I globali migrati (fbSave, fmt, normalizeLinks, S, FORM0, …) sono ora
// importati direttamente dai consumatori. Restano su window SOLO i nomi
// usati via window.* o mockati dai test a call-time: compressImage,
// quizListenRisposte, ValutazioneApertaAI, ANNI_DISPONIBILI, db.
window.compressImage = compressImage;
window.compressDataUrl = compressDataUrl;
window.quizListenRisposte = quizListenRisposte;
window.ValutazioneApertaAI = ValutazioneApertaAI;
window.db = db;
window.ANNI_DISPONIBILI = ANNI_DISPONIBILI;

// ── Re-export ES per i consumatori migrati (Wave 2 UMD→ES) ───────────────
export {
  CLASSI_DEFAULT,
  classeColor,
  fmt,
  fmtDT,
  timeAgo,
  badgeBg,
  tipoIcon,
  sbSafeUrl,
  safeDocId,
  normalizeLinks,
  escapeForPrompt,
} from './utils/format.ts';
export { buildWordCloud, collectCloudStats } from './utils/cloud.ts';
