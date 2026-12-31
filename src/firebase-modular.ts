// firebase-modular.ts · ScuolaBoard · Fase 5: Modular SDK + sottile shim compat
// ─────────────────────────────────────────────────────────────────────────────
// Sostituisce l'SDK compat (firebase/compat/*, ~497 kB raw nel vendor chunk)
// con i moduli modular tree-shakeable (firebase/app, firebase/auth,
// firebase/firestore). Espone la STESSA superficie namespaced usata dal
// codebase (db.collection(...).doc(...).set(...), firebase.auth(),
// FieldValue.arrayUnion, ecc.), così i ~54 call-site esistenti restano
// invariati e i test di integrazione (che iniettano il proprio fake via
// harness.ts) non vengono toccati.
import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  query,
  where,
  orderBy,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  writeBatch,
  arrayUnion,
  FieldPath,
} from 'firebase/firestore';

let _app: any = null;
let _db: any = null;
let _auth: any = null;

// ── Adapter snapshot compat → shape { exists, data(), id, ref } ────────────
function compatDocSnap(d: any) {
  const ref = wrapRef(d.ref);
  return { exists: d.exists(), data: () => d.data(), id: d.id, ref };
}

function compatQuerySnap(s: any) {
  return {
    docs: s.docs.map(compatDocSnap),
    docChanges() {
      return typeof s.docChanges === 'function'
        ? s.docChanges().map((ch: any) => ({ type: ch.type, doc: compatDocSnap(ch.doc) }))
        : [];
    },
    forEach(cb: (_d: any) => void) {
      s.docs.forEach((d: any) => cb(compatDocSnap(d)));
    },
  };
}

// ── DocRef compat: avvolge il DocumentReference modulare ───────────────────
function wrapRef(ref: any): any {
  return {
    ref, // ref reale per runTransaction/writeBatch
    // Sottocollezione (cards/{id}/allegati): il compat SDK espone .collection()
    // su un DocumentReference, questo shim no. Senza questo metodo `collezione()`
    // in allegati-card-servizio.ts restituisce null e OGNI salvataggio di allegato
    // fallisce senza toccare Firestore ("Allegati non salvati", produzione
    // 25/10/2026). I test non lo vedevano perché il fake Firestore lo supporta.
    collection: (name: string) => compatCollection(ref, name),
    get: async () => compatDocSnap(await getDoc(ref)),
    set: (data: any, opts?: any) => setDoc(ref, data, opts || {}),
    // update() compat: supporta sia {campo: v} sia dot-notation {'a.b': v}.
    // Le chiavi anno ('2026/2027') contengono '/': passate come stringa
    // 'classiPerAnno.2026/2027' l'updateDoc modulare le rifiuta come
    // field-path. Qui le convertiamo in FieldPath('classiPerAnno','2026/2027')
    // così qualsiasi call-site dot-notation resta funzionante.
    update: (patch: any) => {
      try {
        var keys = patch ? Object.keys(patch) : [];
        var hasDot = keys.some(function (k: string) {
          return k.indexOf('.') >= 0;
        });
        if (!hasDot) return updateDoc(ref, patch);
        var args: any[] = [];
        keys.forEach(function (k: string) {
          var v = patch[k];
          if (k.indexOf('.') < 0) args.push(new FieldPath(k), v);
          else args.push(new FieldPath(...k.split('.')), v);
        });
        return (updateDoc as any)(ref, ...args);
      } catch (e) {
        return updateDoc(ref, patch);
      }
    },
    delete: () => deleteDoc(ref),
    onSnapshot: (cb: (_d: any) => void, err?: (_e: any) => void) =>
      onSnapshot(ref, (d: any) => cb(compatDocSnap(d)), err),
  };
}

// ── Query compat: chainable .where()/.orderBy()/.doc()/.get()/.onSnapshot() ─
function compatCollection(parent: any, name: string) {
  const base = collection(parent, name);
  function make(conds: any[], orders: any[]) {
    let q: any = base;
    for (const c of conds) q = query(q, where(c.field, c.op, c.value));
    for (const o of orders) q = query(q, orderBy(o.field, o.dir || 'asc'));
    return q;
  }
  function api(conds: any[], orders: any[]) {
    return {
      doc(id: string) {
        return wrapRef(doc(base, id));
      },
      where(field: string, op: string, value: any) {
        return api(conds.concat([{ field, op, value }]), orders);
      },
      orderBy(field: string, dir?: string) {
        return api(conds, orders.concat([{ field, dir }]));
      },
      async get() {
        return compatQuerySnap(await getDocs(make(conds, orders)));
      },
      onSnapshot(cb: (_s: any) => void, err?: (_e: any) => void) {
        return onSnapshot(make(conds, orders), (s: any) => cb(compatQuerySnap(s)), err);
      },
    };
  }
  return api([], []);
}

// ── Firestore: cache PERSISTENTE (IndexedDB) ────────────────────────────────
// Senza questa la cache è solo in memoria: a ogni riapertura dell'app la bacheca
// riparte dagli skeleton e aspetta la rete. Con la persistenza le card escono da
// IndexedDB al primo paint e si riconciliano con il server dopo. Misure del
// rendering lato client (src/integration): il montaggio della griglia costa
// ~700 ms fissi + ~5,7 ms per card, e il re-render è costante (~160 ms) a 12 o
// 200 card — cioè il tempo percepito NON è il rendering ma l'attesa dei dati.
// Per questo il cache è l'intervento su quel tempo, non i byte del bundle.
// · tabManager: senza,due tab aperte su Firebase si avvisano ("multiple tabs")
//   e possono vedere dati incoerenti.
// · cacheSizeBytes 40 MB: è già il default, ma si dichiara. Motivo: `allegati`
//   sta base64 DENTRO il documento card (fino a ~900 KB a card, vedi
//   src/allegati.ts) → la cache su disco cresce in fretta, e la soglia con
//   evicting LRU è ciò che tiene sotto controllo lo spazio sul telefono.
// · try/catch: Safari in privata (o IndexedDB bloccato) non ha uno store
//   disponibile. In quel caso si degrada alla cache in memoria e l'app parte
//   ugualmente: meglio una riapertura lenta che un'app che non parte.
let _fs: any = null;
function fs(): any {
  if (!_fs) {
    try {
      _fs = initializeFirestore(_app, {
        experimentalAutoDetectLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
          cacheSizeBytes: 40 * 1024 * 1024,
        }),
      });
    } catch (e) {
      console.warn('[firestore] cache persistente non disponibile, si usa quella in memoria');
      _fs = initializeFirestore(_app, { experimentalAutoDetectLongPolling: true });
    }
  }
  return _fs;
}

// ── db compat: collection()/runTransaction()/batch() ────────────────────────
// Memoizzata: window.db, SB.db e i moduli che catturano il riferimento al primo
// import (firestore-sync, app-utils) devono ricevere lo STESSO wrapper, altrimenti
// si romperebbe l'identità tra le istanze.
function compatDb() {
  if (!_db) {
    const fs_ = fs();
    _db = {
      collection: (name: string) => compatCollection(fs_, name),
      runTransaction: (fn: any) =>
        runTransaction(fs_, async (tx) =>
          fn({
            get: async (ref: any) => compatDocSnap(await tx.get(ref.ref || ref)),
            set: (ref: any, data: any, opts?: any) => tx.set(ref.ref || ref, data, opts || {}),
            update: (ref: any, patch: any) => tx.update(ref.ref || ref, patch),
          })
        ),
      batch: () => {
        const b = writeBatch(fs_);
        return {
          delete: (ref: any) => b.delete(ref.ref || ref),
          set: (ref: any, data: any, opts?: any) => b.set(ref.ref || ref, data, opts || {}),
          commit: () => b.commit(),
        };
      },
    };
  }
  return _db;
}

// ── Auth compat: getAuth() + metodi namespaced richiesti da auth.ts ────────
// Memoizzata: app-utils e auth.ts chiamano firebase.auth() due volte e devono
// ricevere la stessa istanza (gli metodi compat vengono attaccati una sola volta).
function compatAuth() {
  if (!_auth) {
    // Usa localStorage (browserLocalPersistence) al posto di IndexedDB:
    // su Chrome/Edge Windows IndexedDB può chiudersi durante il popup OAuth
    // lanciando "Database is closing/hidden" e facendo fallire signInWithPopup.
    let auth: any;
    try {
      const authOpts: any = {
        persistence: [browserLocalPersistence, browserSessionPersistence],
      };
      if (typeof browserPopupRedirectResolver === 'function') {
        authOpts.popupRedirectResolver = browserPopupRedirectResolver;
      }
      auth = initializeAuth(_app, authOpts);
    } catch (e) {
      auth = getAuth(_app);
    }
    auth.signInWithPopup = (p: any) => signInWithPopup(auth, p);
    auth.signInWithRedirect = (p: any) => signInWithRedirect(auth, p);
    auth.getRedirectResult = () => getRedirectResult(auth);
    // ⚠️ NIENTE auth.signOut = () => signOut(auth): il signOut modulare di
    // firebase/auth chiama INTERNAMENTE auth.signOut() sull'istanza → il wrapper
    // sovrascriveva il metodo nativo e ricorreva all'infinito (RangeError:
    // Maximum call stack size exceeded) → "Esci" non chiudeva mai la sessione.
    // Il metodo nativo signOut dell'istanza è già quello modulare: va lasciato.
    _auth = auth;
  }
  return _auth;
}

// ── Namespace firebase compat (stessa forma di window.firebase) ────────────
const firestoreFn: any = () => compatDb();
firestoreFn.FieldValue = { arrayUnion };

const authFn: any = () => compatAuth();
authFn.GoogleAuthProvider = GoogleAuthProvider;

export const firebase: any = {
  // Guard di idempotenza: con Vite HMR un re-import di globals.ts ricarica il
  // modulo e il initializeApp modulare lancerebbe "already exists" → riuso _app
  // se presente, altrimenti un app già registrata nel registry Firebase
  // (getApps[0] copre anche il caso di HMR a re-eval completo, dove _app
  // torna null ma il registry Firebase conserva l'app).
  initializeApp: (config: any) => {
    if (_app) return _app;
    _app = getApps()[0] || initializeApp(config);
    return _app;
  },
  app: () => _app || getApp(),
  // L'app non usa Storage (immagini base64 in Firestore): shim graceful.
  storage: () => null,
  firestore: firestoreFn,
  auth: authFn,
};

export default firebase;
