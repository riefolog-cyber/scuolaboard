// auth.ts — hook di autenticazione (pattern globali UMD: React, firebase via window)

import { useState, useEffect } from 'react';
import type { AuthErrorLike } from './types.ts';

// ── Filtro accesso: dominio scuola + whitelist docente ─────────────────────
// Minimizzazione dei dati (GDPR Art. 5): solo gli account istituzionali del
// dominio scuola e gli indirizzi esplicitamente autorizzati (docenti con
// account personale) possono usare l'app. Questo controllo client-side gestisce
// l'UX (sign-out immediato); il presidio di sicurezza reale è rispecchiato
// nelle Firestore Rules (helper isEmailAutorizzata).
// Esportate: la login (LoginScreen.tsx) le mostra agli alunni nel pannello
// informativo "Come accedere" — unica fonte di verità per il dominio.
export var DOMINIO_SCUOLA = '@ferrarisfermiclass.it';
export var DOCENTI_WHITELIST = ['riefolog@gmail.com'];

// Messaggio visibile sulla login quando il profilo non si riesce a caricare
// (Firestore irraggiungibile / permessi): l'utente deve capire che NON è un
// problema di credenziali e cosa fare (rete + ricarica).
var MSG_DB_DOWN =
  'Impossibile caricare il tuo profilo: database non raggiungibile. ' +
  'Controlla la connessione e ricarica la pagina.';

// Fallimento SILENZIOSO del login: un tentativo è stato avviato (loginGoogle)
// ma al rientro nessun utente è arrivato (né da getRedirectResult né da
// onAuthStateChanged). Prima questo caso lasciava l'utente su una login muta
// ("non funziona e non dice nulla"). Ora il tentativo viene annotato in
// localStorage (sopravvive al giro di redirect) e, al caricamento, se entro
// pochi secondi non arriva nessun utente si mostra questo messaggio con i
// rimedi tipici (estensioni privacy / rete).
var MSG_LOGIN_SILENT =
  "Il login con Google non è tornato correttamente all'app. " +
  'Riprova; se il problema persiste, disattiva le estensioni del browser o cambia rete.';
var LS_LOGIN_PENDING = 'sb_login_pending';
var LS_POPUP_ERR = 'sb_last_popup_err';
var LOGIN_PENDING_MAX_AGE_MS = 10 * 60 * 1000; // 10 minuti
function setLoginPending(): void {
  try {
    localStorage.setItem(LS_LOGIN_PENDING, String(Date.now()));
  } catch (e) {}
}
function setPopupErr(code: string): void {
  try {
    if (code) localStorage.setItem(LS_POPUP_ERR, code);
  } catch (e) {}
}
function consumePopupErr(): string {
  try {
    var val = localStorage.getItem(LS_POPUP_ERR) || '';
    localStorage.removeItem(LS_POPUP_ERR);
    return val;
  } catch (e) {
    return '';
  }
}
function clearLoginPending(): void {
  try {
    localStorage.removeItem(LS_LOGIN_PENDING);
  } catch (e) {}
}
// true se esiste un tentativo di login recente (entro LOGIN_PENDING_MAX_AGE_MS)
function isLoginPendingRecent(): boolean {
  try {
    var t = parseInt(localStorage.getItem(LS_LOGIN_PENDING) || '', 10);
    return !isNaN(t) && Date.now() - t <= LOGIN_PENDING_MAX_AGE_MS;
  } catch (e) {
    return false;
  }
}

// Messaggio per fallimenti del flusso Google (popup/redirect), distinto dal
// DB: su localhost l'errore tipico è auth/unauthorized-domain (dominio non
// autorizzato in Firebase Console) — mostrarlo come "database" confonde.
function msgAuth(e: AuthErrorLike | null | undefined): string {
  var code = (e && e.code) || '';
  if (code === 'auth/popup-blocked')
    return (
      "Il browser o un'estensione ha bloccato il popup di accesso Google. " +
      'Consenti i popup per questo sito (icona nella barra degli indirizzi) e clicca di nuovo «Accedi con Google».'
    );
  if (code === 'auth/unauthorized-domain')
    return (
      'Accesso Google bloccato: dominio non autorizzato (' +
      window.location.hostname +
      '). Aggiungilo in Firebase Console > Authentication > Settings > Authorized domains e riprova.'
    );
  if (code === 'auth/operation-not-supported-in-this-environment')
    return 'Accesso Google non supportato in questo browser/contesto. Prova con Chrome su http://localhost:5173.';
  if (code === 'auth/network-request-failed')
    return 'Accesso Google non riuscito: rete non raggiungibile. Controlla la connessione e riprova.';
  if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user' || code === 'auth/user-cancelled')
    return '';
  var msg = (e && e.message) || 'errore sconosciuto';
  return 'Accesso Google non riuscito' + (code ? ' (' + code + ')' : '') + ': ' + msg;
}

// Firma esplicita: script UMD — una function diventerebbe globale e TS6
// inferirebbe `() => void` (zero argomenti) → TS2554 sulle chiamate.
var isEmailAutorizzata = function (email: string | null | undefined): boolean {
  // Solo il DOMINIO, mai l'indirizzo completo: l'email è un dato personale di
  // minorenne e la regola 3 vieta di loggarlo (in console, in un issue, in un test).
  // Il dominio basta a diagnosticare il filtro accesso.
  if (window.SB_DEBUG)
    console.log(
      '[auth] filtro accesso, dominio dal token:',
      String(email || '')
        .split('@')[1] || '(nessuna)'
    );
  // Allineato al server (rules firestore.txt → emailUtente()): un'email assente
  // NON è autorizzata. Prima il client lasciava passare (return true) e poi il
  // server negava la lettura di users/{uid} con un confuso permission-denied
  // (riprodotto su localhost con account scuola). Con Google l'email c'è sempre.
  if (!email) return false;
  var em = String(email).toLowerCase().trim();
  if (em.endsWith(DOMINIO_SCUOLA.toLowerCase())) return true;
  return (
    DOCENTI_WHITELIST.filter(function (d: string) {
      return d.toLowerCase() === em;
    }).length > 0
  );
};

// Disconnessione immediata + messaggio chiaro per l'utente non autorizzato.
// Chiamata PRIMA di qualsiasi scrittura su Firestore: nessun profilo "fantasma"
// viene creato per account esterni al dominio.
var MSG_NON_AUTORIZZATO =
  'Accesso non autorizzato. Puoi accedere solo con un account ' +
  DOMINIO_SCUOLA +
  ' oppure con un account docente autorizzato.';

function negaAccesso(authInst: any, onErr?: (_msg: string) => void): void {
  try {
    // signOut è best-effort qui: il catch vuoto evita unhandled rejection.
    if (authInst && typeof authInst.signOut === 'function') {
      var p = authInst.signOut();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
  } catch (e) {}
  if (typeof onErr === 'function') onErr(MSG_NON_AUTORIZZATO);
}

// Guardia anti-doppio-click sul bottone Google: loginGoogle è async con popup
// + get/set profilo. Senza questo, un doppio click apre 2 popup in parallelo:
// il secondo fallisce con auth/cancelled-popup-request e cade nel fallback
// redirect con reload pagina mentre il primo popup è ancora aperto.
var loginInCorso = false;

// Costruisce il documento profilo iniziale per un nuovo utente Google.
// Estratto in helper condiviso: prima la stessa logica era duplicata in
// getRedirectResult e loginGoogle (rischio divergenza), e loadProfilo non la
// usava affatto (se il doc mancava dopo i retry l'utente restava "fantasma"
// sulla login fino al refresh).
function buildProfiloIniziale(fu: any): Record<string, any> {
  var np = (fu.displayName || '').split(' ');
  return {
    nome: np[0] || 'Utente',
    cognome: np.slice(1).join(' ') || '',
    // Persisto anche il displayName Google: è usato come chiave
    // canonica per le Firestore Rules (quiz_risposte, ammonizioni)
    // che confrontano resource.data.studente == request.auth.token.name.
    displayName: fu.displayName || (np[0] + ' ' + (np.slice(1).join(' ') || '')).trim() || null,
    email: fu.email || null,
    role: 'studente',
    provider: 'google',
    classiPerAnno: {},
  };
}

// Crea il profilo solo se manca (get + set condizionale). Ritorna true se il
// doc esiste (già prima o creato ora), false se la creazione è fallita
// (es. permission-denied / rete giù: il chiamante decide come proseguire).
async function ensureProfilo(db: any, fu: any): Promise<boolean> {
  try {
    var ud = await db.collection('users').doc(fu.uid).get();
    if (ud.exists) return true;
    await db.collection('users').doc(fu.uid).set(buildProfiloIniziale(fu));
    return true;
  } catch (e: any) {
    console.error('[auth] ensureProfilo fallito:', e && e.code, e && e.message);
    return false;
  }
}

// L'email può essere transiente (primo tick di onAuthStateChanged / token non
// ancora popolato): prima un email null causava sign-out immediato di utenti
// legittimi @ferrarisfermiclass.it, che poi "riuscivano dopo un po'" al
// secondo tentativo. Se l'email manca, prova un reload del FirebaseUser prima
// di dichiararlo non autorizzato.
async function emailAutorizzataConReload(fu: any): Promise<boolean> {
  if (isEmailAutorizzata(fu.email)) return true;
  if (fu.email) return false; // email presente ma fuori dominio → negato subito
  try {
    if (fu && typeof fu.reload === 'function') {
      await fu.reload();
      // Alcuni SDK aggiornano fu.email in place, altri richiedono di
      // rileggerlo dal currentUser: prova entrambi.
      var freshEmail = fu.email || null;
      try {
        if (typeof firebase !== 'undefined' && firebase.auth) {
          var cur = firebase.auth().currentUser;
          if (cur && cur.email) freshEmail = cur.email;
        }
      } catch (e) {}
      if (isEmailAutorizzata(freshEmail)) {
        try {
          fu.email = freshEmail;
        } catch (e) {}
        return true;
      }
    }
  } catch (e) {}
  // Ultimo tentativo: claim email dentro l'ID token (copre il caso di
  // fu.email null ma token già popolato).
  try {
    if (fu && typeof fu.getIdTokenResult === 'function') {
      var tok = await fu.getIdTokenResult();
      var claimEmail = (tok && tok.claims && (tok.claims.email as string)) || null;
      if (isEmailAutorizzata(claimEmail)) {
        try {
          fu.email = claimEmail;
        } catch (e) {}
        return true;
      }
    }
  } catch (e) {}
  return false;
}

export function useAuth(_annoScolastico: string) {
  // AuthUser | null: stato autenticato (merge doc users/{uid}) o non autenticato
  var [user, setUser] = useState<AuthUser | null>(null);
  var [authLoad, setAuthLoad] = useState(true);
  var [isProf, setIsProf] = useState(false);
  // Errore visibile sulla login quando il profilo non si riesce a caricare
  // (es. Firestore irraggiungibile dopo tutti i retry): prima l'utente atterrava
  // sulla login senza alcunché, scambiandolo per "credenziali non valide".
  var [authErr, setAuthErr] = useState<string | null>(null);
  // Guard against missing Firebase auth
  var auth: any = null;
  if (typeof firebase === 'undefined' || typeof firebase.auth !== 'function') {
    console.error('[auth] Firebase Auth not available. App will start in offline mode.');
  } else {
    auth = firebase.auth();
  } // Tipo strutturale dell'utente: matcha l'interfaccia `User` (storica in
  // types.ts, rimossa perché mai importata). Nessun import qui: auth.ts è uno
  // script UMD — un import lo convertirebbe in module rompendo l'export globale
  // SB.useAuth. I campi di Firestore sono opzionali: il merge con il doc users/{}
  // li completa (nascono dai dati Google).
  type AuthUser = {
    uid: string;
    nome?: string;
    cognome?: string;
    photoURL?: string | null;
    email?: string;
    role?: 'studente' | 'prof';
    classe?: string | null;
    classiPerAnno?: Record<string, string>;
    displayName?: string | null;
    [key: string]: any; // campi extra da Firestore (provider, ...)
  };

  // Guard offline: come per auth, anche firestore può mancare (es. SDK non
  // caricato) → prima questo punto crashava con ReferenceError appena montato
  // il provider, invece di partire in modalità offline con la login.
  var db: any = null;
  try {
    if (typeof firebase !== 'undefined' && typeof firebase.firestore === 'function') {
      db = firebase.firestore();
    }
  } catch (e) {
    console.error('[auth] Firebase Firestore not available. Offline mode.');
  }
  SB.LS = SB.LS || {};
  useEffect(function () {
    if (!auth || !db) {
      setAuthLoad(false);
      return;
    }
    // Guardie per le catene async di loadProfilo (vedi onAuthStateChanged):
    // `cancelled` allo smontaggio, `chainId` per invalidare i retry di un fire
    // precedente quando ne parte uno nuovo.
    var cancelled = false;
    var chainId = 0;
    // Rilevamento del fallimento silenzioso del login (vedi MSG_LOGIN_SILENT):
    // se è stato avviato un tentativo (flag in localStorage) ma entro pochi
    // secondi nessun utente è arrivato, mostra il messaggio e pulisce il flag
    // (una tantum per tentativo). `gotUser` evita falsi positivi durante il
    // caricamento lento del profilo (onAuthStateChanged ha già consegnato
    // l'utente, è solo il doc users/ che arriva con i retry).
    //
    // Verifica a INTERVALLI (non un setTimeout secco): un login popup normale
    // può superare i 6s dal caricamento pagina (scelta account + password, a
    // volte 2FA). Il primo giro scattava MENTRE lo studente stava ancora
    // autenticando: messaggio di fallimento a schermo e flag consumato, così se
    // poi chiudeva il popup l'errore restava lì. Ora il giro viene saltato
    // finché un tentativo è in corso (`loginInCorso`) e il flag NON si consuma.
    var gotUser = false;
    var silentLoginTimer = setInterval(function () {
      if (gotUser) {
        clearInterval(silentLoginTimer);
        return;
      }
      // Tentativo in corso (popup aperto / redirect in volo): non è un
      // "fallimento silenzioso", quindi niente messaggio e niente consumo del
      // flag (serve al prossimo giro, quando il tentativo sarà finito).
      if (loginInCorso) return;
      var recent = isLoginPendingRecent();
      var lastErr = consumePopupErr();
      clearLoginPending();
      if (recent) {
        setAuthErr(MSG_LOGIN_SILENT + (lastErr ? ' (dettaglio: ' + lastErr + ')' : ''));
        setAuthLoad(false);
        clearInterval(silentLoginTimer);
      }
    }, 6000);
    auth
      .getRedirectResult()
      .then(async function (cr: any) {
        if (!cr || !cr.user) return;
        var fu = cr.user;
        // Filtro accesso: account fuori dominio/whitelist → sign-out immediato,
        // prima ancora di toccare Firestore. L'email può essere transiente al
        // primo tick: ricontrolla con reload prima di negare (vedi
        // emailAutorizzataConReload) per non buttare fuori utenti legittimi.
        if (!(await emailAutorizzataConReload(fu))) {
          negaAccesso(auth, setAuthErr);
          return;
        }
        try {
          var ud0 = await db.collection('users').doc(fu.uid).get();
          if (!ud0.exists) {
            await db.collection('users').doc(fu.uid).set(buildProfiloIniziale(fu));
          } else if (!ud0.data().displayName && fu.displayName) {
            // Backfill: utenti esistenti senza displayName lo ricevono al primo login
            await db.collection('users').doc(fu.uid).update({ displayName: fu.displayName });
          }
        } catch (err: any) {
          console.error(
            '[auth] getRedirectResult: lettura profilo users/{uid} fallita:',
            err && err.code,
            err && err.message
          );
        }
      })
      .catch(function (err: any) {
        console.error('[auth] getRedirectResult fallito:', err && err.code, err && err.message);
        // Rientro dal redirect con errore (es. unauthorized-domain su
        // localhost, account esistente con credenziale diversa): prima veniva
        // solo loggato e l'utente atterrava su una login muta ("non funziona").
        // Ora l'errore è visibile, con messaggio specifico per il dominio.
        var m = msgAuth(err);
        if (m) {
          setUser(null);
          setIsProf(false);
          setAuthErr(m);
          setAuthLoad(false);
        }
      });
    // Timeout di sicurezza: se Firebase non risponde affatto (offline totale),
    // mostra comunque la login invece dello spinner infinito. Coordinato con
    // il backoff di loadProfilo (~15s): scatta DOPO l'ultimo retry così non
    // causa flash della login mentre il profilo è ancora in creazione
    // (30 primi accessi concorrenti + wifi lenta della scuola).
    var authTimeout = setTimeout(function () {
      setAuthLoad(false);
    }, 20000);
    var unsub = auth.onAuthStateChanged(function (fu: any) {
      clearTimeout(authTimeout);
      if (fu) {
        // Ogni fire di onAuthStateChanged (login, token refresh, ...) avvia una
        // catena di retry: il contatore invalida le catene precedenti così due
        // letture sovrapposte non si pestano i piedi, e `cancelled` evita
        // setState dopo lo smontaggio (le catene ora durano ~15s+).
        var myChain = ++chainId;
        gotUser = true; // l'utente è arrivato: nessun falso "fallimento silenzioso"
        setAuthErr(null); // nuovo evento auth → l'errore precedente non vale più
        // Filtro accesso su sessioni persistite (es. login via redirect
        // dell'accesso precedente): disconnessione immediata se non autorizzato.
        // Async a causa del reload in caso di email transiente: nel frattempo
        // resta lo spinner (authLoad true), MAI un sign-out affrettato.
        emailAutorizzataConReload(fu).then(function (ok: boolean) {
          if (cancelled || myChain !== chainId) return;
          if (!ok) {
            negaAccesso(auth, setAuthErr);
            setUser(null);
            setIsProf(false);
            setAuthLoad(false);
            return;
          }
          loadProfilo(fu, 0, myChain);
        });
        // FIX race redirect / primi accessi concorrenti: getRedirectResult
        // crea il doc users/{uid} in modo asincrono e 30 creazioni simultanee
        // su rete lenta possono metterci >2.5s; prima loadProfilo riprovava
        // solo 5×500ms e poi parcheggiava l'utente autenticato sulla login
        // ("fantasma" fino al refresh — da qui "alcuni entrano, altri no, poi
        // dopo un po' entrano tutti"). Ora: backoff esponenziale fino a ~15s
        // e, se il doc manca ancora, SELF-HEALING (lo crea qui invece di
        // buttare l'utente sulla login).
        // Backoff esponenziale per tentativo (indice 0-based).
        var BACKOFF_MS = [500, 750, 1000, 1500, 2000, 2500, 3000, 3000];
        function loadProfilo(fu: any, attempt: number, id: number): void {
          db.collection('users')
            .doc(fu.uid)
            .get()
            .then(function (doc: any) {
              if (cancelled || id !== chainId) return;
              var base = { uid: fu.uid, email: fu.email, displayName: fu.displayName, photoURL: fu.photoURL };
              if (doc.exists) {
                var d = doc.data();
                var finalUser = Object.assign({}, base, d) as AuthUser;
                clearLoginPending(); // login riuscito: niente "fallimento silenzioso"
                setUser(finalUser);
                setIsProf(finalUser.role === 'prof');
                setAuthErr(null);
                setAuthLoad(false);
              } else if (attempt < BACKOFF_MS.length) {
                setTimeout(function () {
                  if (cancelled || id !== chainId) return;
                  loadProfilo(fu, attempt + 1, id);
                }, BACKOFF_MS[attempt]);
              } else {
                // Self-healing: il doc non è mai apparso (create del redirect
                // persa per rete/regole, oppure login popup su altro tab).
                // Crealo ora invece di parcheggiare l'utente sulla login.
                ensureProfilo(db, fu).then(function (ok: boolean) {
                  if (cancelled || id !== chainId) return;
                  if (!ok) {
                    setUser(null);
                    setIsProf(false);
                    setAuthErr(MSG_DB_DOWN);
                    setAuthLoad(false);
                    return;
                  }
                  db.collection('users')
                    .doc(fu.uid)
                    .get()
                    .then(function (doc2: any) {
                      if (cancelled || id !== chainId) return;
                      var base2 = {
                        uid: fu.uid,
                        email: fu.email,
                        displayName: fu.displayName,
                        photoURL: fu.photoURL,
                      };
                      var d2 = doc2.exists ? doc2.data() : {};
                      var finalUser2 = Object.assign({}, base2, d2) as AuthUser;
                      clearLoginPending(); // login riuscito (self-heal): nessun falso errore
                      setUser(finalUser2);
                      setIsProf(finalUser2.role === 'prof');
                      setAuthErr(null);
                      setAuthLoad(false);
                    })
                    .catch(function (err: any) {
                      if (cancelled || id !== chainId) return;
                      console.error(
                        '[auth] rilettura profilo dopo self-heal fallita:',
                        err && err.code,
                        err && err.message
                      );
                      setUser(null);
                      setIsProf(false);
                      setAuthErr(MSG_DB_DOWN);
                      setAuthLoad(false);
                    });
                });
              }
            })
            .catch(function (err: any) {
              if (cancelled || id !== chainId) return;
              if (attempt < BACKOFF_MS.length) {
                setTimeout(function () {
                  if (cancelled || id !== chainId) return;
                  loadProfilo(fu, attempt + 1, id);
                }, BACKOFF_MS[attempt]);
                return;
              }
              // Es. permission-denied (regole non pubblicate / token senza email)
              // o rete giù: non lasciare l'app sullo spinner all'infinito —
              // mostra la login CON messaggio (non sembra un rifiuto credenziali).
              console.error('[auth] lettura profilo users/{uid} fallita:', err && err.code, err && err.message);
              setUser(null);
              setIsProf(false);
              setAuthErr(MSG_DB_DOWN);
              setAuthLoad(false);
            });
        }
      } else {
        setUser(null);
        setIsProf(false);
        // NOTA: authErr NON azzerato qui. Un fire null (sign-out, redirect
        // fallito) può arrivare DOPO il catch di getRedirectResult che ha
        // appena mostrato l'errore: azzerarlo in base all'ordine di arrivo
        // degli eventi riprodurrebbe la "login muta". Il reset avviene già
        // dove serve (logout(), nuovo login, profilo caricato).
        setAuthLoad(false);
      }
    });
    return function () {
      cancelled = true;
      if (typeof unsub === 'function') unsub();
      clearTimeout(authTimeout);
      clearInterval(silentLoginTimer);
    };
  }, []);
  async function loginGoogle() {
    if (!auth || !db) {
      // Prima: return muto con bottone apparentemente rotto. Ora errore visibile.
      setAuthErr(
        'Accesso non disponibile: Firebase non inizializzato. Controlla la connessione e ricarica la pagina.'
      );
      return;
    }
    // Anti-doppio-click: ignora i click mentre un tentativo è già in corso.
    if (loginInCorso) return;
    loginInCorso = true;
    // Watchdog anti-blocco: se signInWithPopup/signInWithRedirect non si
    // risolvono MAI (WebView o estensione che congela il flusso senza errore) il
    // flag resterebbe true per sempre e "Accedi con Google" diventerebbe un
    // click morto fino al reload. Dopo 60s il flag si sblocca: un eventuale
    // arrivo tardivo dell'utente è comunque gestito da onAuthStateChanged.
    var loginWatchdog = setTimeout(function () {
      loginInCorso = false;
    }, 60000);
    // Unico punto di uscita dal tentativo: sblocca il flag e spegne il watchdog.
    function fineLogin(): void {
      loginInCorso = false;
      clearTimeout(loginWatchdog);
    }
    setAuthErr(null); // nuovo tentativo → l'errore precedente non vale più
    consumePopupErr();
    var provider: any;
    try {
      provider = new firebase.auth.GoogleAuthProvider();
      if (provider && typeof provider.setCustomParameters === 'function') {
        // Selettore account: sui dispositivi condivisi della scuola evita
        // l'auto-login con l'account sbagliato (es. gmail personale del
        // fratello) → "non riesco ad entrare" + alert di accesso non
        // autorizzato apparentemente inspiegabile.
        provider.setCustomParameters({ prompt: 'select_account' });
      }
    } catch (e: any) {
      console.error('[auth] creazione provider Google fallita:', e && e.code, e && e.message);
      setAuthErr(msgAuth(e));
      fineLogin();
      return;
    }
    // Annota il tentativo: se al rientro (redirect) o al prossimo caricamento
    // nessun utente è arrivato, la login mostrerà un messaggio invece di
    // fallire in silenzio (vedi MSG_LOGIN_SILENT / silentLoginTimer).
    setLoginPending();
    // 1) POPUP su TUTTI gli host: verificato in produzione che il popup
    // completa anche con i warning COOP di Google ("policy would block the
    // window.closed call"): sono solo rumore in console, come su localhost.
    // Il redirect qui sotto resta SOLO come fallback per ambienti dove il
    // popup manca o fallisce con errore reale: il flusso redirect su GitHub
    // Pages si è rivelato inaffidabile (in alcuni ambienti resta appeso al
    // selettore account di Google dopo la scelta dell'account).
    if (auth && typeof auth.signInWithPopup === 'function') {
      var fu: any = null;
      try {
        var cr = await auth.signInWithPopup(provider);
        fu = cr && cr.user;
      } catch (e: any) {
        var code = (e && e.code) || '';
        // Scelta esplicita dell'utente: nessun errore, resta sulla login.
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') {
          clearLoginPending(); // chiusura esplicita dell'utente: non è un fallimento
          // …e via anche un eventuale falso allarme del watchdog: l'utente ha
          // scelto di annullare, non deve restare un errore a schermo.
          setAuthErr(null);
          fineLogin();
          return;
        }
        if (code === 'auth/popup-blocked') {
          // Popup bloccato da browser/estensione: evita il fallback al
          // redirect cross-site (che su Chrome/Edge moderni entra in loop su
          // accountchooser) e spiega subito come sbloccare il popup.
          clearLoginPending();
          setAuthErr(msgAuth(e));
          fineLogin();
          return;
        }
        setPopupErr(code);
        console.error('[auth] signInWithPopup fallito, fallback a redirect:', code, e && e.message);
        // Continua al redirect (non return): unauthorized-domain su popup
        // quasi sempre fallirebbe anche in redirect, ma il redirect mostra
        // almeno la pagina di errore Google / il rientro gestito da
        // getRedirectResult con messaggio specifico.
      }
      if (fu) {
        // Popup riuscito: filtro + creazione profilo come nel redirect.
        // Da qui gli errori sono di Firestore (profilo), NON del popup —
        // MAI fallback a redirect (ricaricherebbe la pagina con utente già
        // autenticato).
        try {
          if (!(await emailAutorizzataConReload(fu))) {
            negaAccesso(auth, setAuthErr);
            fineLogin();
            return;
          }
          var ud = await db.collection('users').doc(fu.uid).get();
          if (!ud.exists) {
            await db.collection('users').doc(fu.uid).set(buildProfiloIniziale(fu));
          } else {
            var existing = ud.data();
            if (!existing.displayName && fu.displayName) {
              await db.collection('users').doc(fu.uid).update({ displayName: fu.displayName });
            }
          }
        } catch (e3: any) {
          console.error('[auth] loginGoogle: profilo non creato/letto:', e3 && e3.code, e3 && e3.message);
          setAuthErr(MSG_DB_DOWN);
        }
        fineLogin();
        return;
      }
      // fu null senza eccezione (caso teorico): prova il redirect.
    }
    // 2) REDIRECT (fallback). Al rientro la sessione viene ripristinata da
    // getRedirectResult + onAuthStateChanged che già creano/leggono
    // users/{uid} (filtro dominio, retry e self-heal).
    try {
      await auth.signInWithRedirect(provider);
    } catch (e: any) {
      console.error('[auth] signInWithRedirect fallito:', e && e.code, e && e.message);
      var m = msgAuth(e);
      setAuthErr(m || MSG_DB_DOWN);
    }
    fineLogin();
  }
  function logout() {
    // Il sign-out deve essere infallibile: anche se Firebase non è disponibile
    // o signOut() lancia, lo stato utente va comunque azzerato (login screen).
    // Prima del fix una signOut() che falliva bloccava l'esecuzione e il tasto
    // "Esci" non faceva nulla (segnalato sul sito pubblicato con shell PWA stale).
    try {
      // signOut è best-effort: lo stato locale viene comunque azzerato; il catch
      // evita unhandled rejection (regola AGENTS).
      if (auth && typeof auth.signOut === 'function') {
        var pSignOut = auth.signOut();
        if (pSignOut && typeof pSignOut.catch === 'function') pSignOut.catch(function () {});
      }
    } catch (e) {}
    setUser(null);
    setIsProf(false);
    setAuthErr(null);
    // Invalida anche la cache AI in sessionStorage: su PC condivisi può contenere
    // analisi/sommari del docente con i nomi reali degli studenti già ripristinati.
    try {
      if (typeof window !== 'undefined' && window.SB && typeof window.SB.aiCacheInvalidate === 'function') {
        window.SB.aiCacheInvalidate();
      }
    } catch (e) {}
    // Pulisci le chiavi per-utente: bozza della card, card aperte, salvate, proposte
    // archiviate e quiz resterebbero nel localStorage di un PC scolastico condiviso.
    try {
      var daCancellare: string[] = [];
      for (var k = 0; k < localStorage.length; k++) {
        var key = localStorage.key(k) || '';
        if (
          key === 'seen_cards' ||
          key.indexOf('sb_card_draft_') === 0 ||
          key.indexOf('sb_aperti_') === 0 ||
          key.indexOf('sb_quiz_') === 0 ||
          key.indexOf('sb_salvate_') === 0 ||
          key.indexOf('sb_rifiutate_lette_') === 0
        ) {
          daCancellare.push(key);
        }
      }
      daCancellare.forEach(function (key) {
        localStorage.removeItem(key);
      });
    } catch (e) {}
  }
  return { user, isProf, loginGoogle, logout, authLoad, authErr, setUser };
}
