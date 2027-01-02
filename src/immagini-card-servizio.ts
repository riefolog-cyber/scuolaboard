// immagini-card-servizio.ts · ScuolaBoard · immagini full-size delle card in sottocollezione
//
// ── Perché esiste (P0-1) ───────────────────────────────────────────────────
// Le immagini full-size (data URL base64) salvate dentro il documento della card
// vengono scaricate da tutti i client all'apertura della bacheca. Spostandole in
// `cards/{cardId}/immagini/{imgId}`, la card conserva solo la miniatura 320 px
// (`copertinaThumb`), `copertinaId` e i metadati `{id, caption}` della galleria:
// il dettaglio carica gli originali on-demand all'apertura.
//
// ── Schema Firestore ───────────────────────────────────────────────────────
// Le chiavi ammesse coincidono con `match /cards/{cardId}/immagini/{imgId}` in
// `rules firestore.txt`: lo verifica il test statico `rules-immagini-consistency.test.ts`.
//
// ── Fallback pre-pubblicazione rules ───────────────────────────────────────
// Il campo `codice` espone `errore.code` così `AppProvider` può distinguere un
// `permission-denied` (es. rules non ancora pubblicate in Firebase Console) o un
// client privo di sottocollezioni e ripiegare in modo sicuro sul salvataggio inline.

import { motivoErrore } from './allegati-card-servizio.ts';

var SOTTOLETTURA = 'immagini';
export var COVER_DOC_ID = 'cover';
export var CAMPI_IMMAGINE = ['url', 'caption'];

function collezione(cardId: any): { coll: any; motivo: string; codice: string } {
  var db = (window as any).db;
  if (!db || cardId == null || typeof db.collection !== 'function') {
    return { coll: null, motivo: 'Firestore non disponibile', codice: 'no-db' };
  }
  try {
    var ref = db.collection('cards').doc(String(cardId));
    if (!ref || typeof ref.collection !== 'function') {
      return {
        coll: null,
        motivo: 'client Firestore senza supporto alle sottocollezioni',
        codice: 'unsupported',
      };
    }
    return { coll: ref.collection(SOTTOLETTURA), motivo: '', codice: '' };
  } catch (e) {
    return { coll: null, motivo: 'sottocollezione immagini non raggiungibile', codice: 'unavailable' };
  }
}

function isDataImage(url: any): boolean {
  return typeof url === 'string' && /^data:image\//i.test(url);
}

/** Metadati della singola immagine conservati nel documento della card (mai il base64). */
export function metadatiImmagine(img: any, idFallback?: string): { id: string; caption: string } {
  var id = img && img.id != null && img.id !== '' ? String(img.id) : idFallback || '';
  return {
    id: id,
    caption: typeof (img && img.caption) === 'string' ? img.caption : '',
  };
}

/**
 * Scrive copertina e immagini della galleria in `cards/{cardId}/immagini`.
 * Non lancia mai: restituisce `{ ok, copertinaId, immaginiMeta, errore?, motivo?, codice? }`.
 */
export async function salvaImmagini(
  cardId: any,
  opts: { copertina?: string | null; immagini?: any[] | null }
): Promise<{
  ok: boolean;
  copertinaId: string | null;
  immaginiMeta: any[];
  errore?: any;
  motivo?: string;
  codice?: string;
}> {
  var copertina = opts && opts.copertina ? String(opts.copertina) : '';
  var immagini = (opts && Array.isArray(opts.immagini) ? opts.immagini : []).filter(function (x: any) {
    return x && (x.url || x.id);
  });
  var haCoverData = isDataImage(copertina);
  var haGalleriaData = immagini.some(function (x: any) {
    return isDataImage(x && x.url);
  });

  if (!haCoverData && !haGalleriaData) {
    return {
      ok: true,
      copertinaId: null,
      immaginiMeta: immagini.map(function (x: any) {
        return x && x.url ? x : metadatiImmagine(x);
      }),
    };
  }

  var trovata = collezione(cardId);
  var coll = trovata.coll;
  if (!coll) {
    return {
      ok: false,
      copertinaId: null,
      immaginiMeta: immagini.map(function (x: any) {
        return metadatiImmagine(x);
      }),
      motivo: trovata.motivo,
      codice: trovata.codice,
    };
  }

  var scritture: Array<{ id: string; doc: { url: string; caption: string } }> = [];
  var copertinaId: string | null = null;
  if (haCoverData) {
    copertinaId = COVER_DOC_ID;
    scritture.push({ id: COVER_DOC_ID, doc: { url: copertina, caption: '' } });
  }

  var immaginiMeta: any[] = [];
  for (var i = 0; i < immagini.length; i++) {
    var img = immagini[i] || {};
    var id =
      img.id != null && img.id !== ''
        ? String(img.id)
        : 'img_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 7);
    var caption = typeof img.caption === 'string' ? img.caption : '';
    if (isDataImage(img.url)) {
      scritture.push({ id: id, doc: { url: img.url, caption: caption } });
      immaginiMeta.push({ id: id, caption: caption });
    } else if (img.url) {
      // URL esterno (non data URL): resta direttamente nel documento card.
      immaginiMeta.push({ id: id, url: img.url, caption: caption });
    } else {
      immaginiMeta.push({ id: id, caption: caption });
    }
  }

  try {
    await Promise.all(
      scritture.map(function (s) {
        return coll.doc(s.id).set(s.doc);
      })
    );
    return { ok: true, copertinaId: copertinaId, immaginiMeta: immaginiMeta };
  } catch (errore: any) {
    var codice = errore && errore.code ? String(errore.code) : '';
    return {
      ok: false,
      copertinaId: copertinaId,
      immaginiMeta: immaginiMeta,
      errore: errore,
      motivo: motivoErrore(errore),
      codice: codice,
    };
  }
}

/** Legge tutte le immagini della sottocollezione di una card. Non lancia mai. */
export async function caricaImmagini(cardId: any): Promise<{
  copertina: string | null;
  mappa: Record<string, string>;
}> {
  var coll = collezione(cardId).coll;
  if (!coll) return { copertina: null, mappa: {} };
  try {
    var snap: any = await coll.get();
    var copertina: string | null = null;
    var mappa: Record<string, string> = {};
    snap.forEach(function (d: any) {
      var x = d.data() || {};
      if (!x.url) return;
      if (String(d.id) === COVER_DOC_ID) {
        copertina = String(x.url);
      } else {
        mappa[String(d.id)] = String(x.url);
      }
    });
    return { copertina: copertina, mappa: mappa };
  } catch (e) {
    return { copertina: null, mappa: {} };
  }
}

/** Elimina specifici documenti immagine dalla sottocollezione. Non lancia mai. */
export async function eliminaImmagini(cardId: any, ids: any[] | null | undefined): Promise<void> {
  var coll = collezione(cardId).coll;
  if (!coll) return;
  var lista = ids || [];
  for (var i = 0; i < lista.length; i++) {
    try {
      await coll.doc(String(lista[i])).delete();
    } catch (e) {}
  }
}

/** Elimina tutte le immagini della card (Firestore non fa cascade). */
export async function eliminaTutteImmagini(cardId: any): Promise<void> {
  var coll = collezione(cardId).coll;
  if (!coll) return;
  try {
    var snap: any = await coll.get();
    var ids: string[] = [];
    snap.forEach(function (d: any) {
      ids.push(String(d.id));
    });
    await eliminaImmagini(cardId, ids);
  } catch (e) {}
}

/**
 * Copia le immagini da una card sorgente a una nuova card (duplica / copia anno).
 * Supporta anche le card legacy con `copertina`/`immagini[].url` inline.
 */
export async function copiaImmagini(
  cardIdSorgente: any,
  cardIdDestinazione: any,
  cardSorgente?: any
): Promise<{
  ok: boolean;
  copertinaId: string | null;
  immaginiMeta: any[];
  errore?: any;
  motivo?: string;
  codice?: string;
}> {
  var lette = await caricaImmagini(cardIdSorgente);
  var src = cardSorgente || {};
  var copertina = lette.copertina || (src.copertina ? String(src.copertina) : null);
  var immaginiLista = (Array.isArray(src.immagini) ? src.immagini : []).map(function (img: any) {
    var id = img && img.id != null ? String(img.id) : '';
    var url = (img && img.url) || (id ? lette.mappa[id] : '') || '';
    return Object.assign({}, img, url ? { url: url } : {});
  });
  return salvaImmagini(cardIdDestinazione, {
    copertina: copertina,
    immagini: immaginiLista,
  });
}
