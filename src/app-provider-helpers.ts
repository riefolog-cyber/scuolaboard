import { senzaAnnuncio } from './avvisi-classe.ts';
import { classiDi, escluseCoerenti } from './card-classi.ts';
import type { Card, CardImmagine, CardLink, QuizDomanda } from './card-tipo.ts';

// app-provider-helpers.ts · ScuolaBoard · Fase 7: helper PURI estratti da
// AppProvider. Nessuna dipendenza da stato React: ricevono tutto come
// parametri. Usati da AppProvider.tsx per ridurne la mole (1427 → più snello)
// e rendere testabili le logiche di costruzione card/form/dupliche.

export function playAlarm() {
  try {
    var ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    function beep(freq: number, start: number, dur: number) {
      var o = ctx.createOscillator(),
        g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.type = 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.6, ctx.currentTime + start);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      o.start(ctx.currentTime + start);
      o.stop(ctx.currentTime + start + dur + 0.05);
    }
    beep(880, 0, 0.18);
    beep(660, 0.22, 0.18);
    beep(440, 0.44, 0.35);
    // Chiude l'AudioContext al termine dei beep per evitare il leak dei contesti
    // audio (molti browser pongono un tetto rigido intorno a 6-32 istanze).
    if (typeof ctx.close === 'function') {
      setTimeout(function () {
        try {
          var p = ctx.close();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (e) {}
      }, 1000);
    }
  } catch (e) {}
}

// Anno dell'EPOCA LEGACY: l'unico anno in cui il vecchio sistema scriveva il
// campo piatto `classe` (prima era ANNI_DISPONIBILI[0], quindi bastava togliere
// un anno dalla testa della lista perché il fallback legacy si spostasse su un
// altro anno e reinterpretasse come "legacy" dati correnti).
export var ANNO_LEGACY = '2025/2026';

// Classe dello studente per l'anno selezionato — UNICA fonte di verità per UI,
// filtro card ed elenco studenti. Prima la stessa formula era duplicata qui, in
// cards.ts e in loadStudenti (useClassi): tre copie che potevano divergere, e
// infatti due delle tre applicavano il fallback legacy a QUALSIASI anno.
// Regole:
// - classiPerAnno[anno] vince se la chiave ESISTE, anche quando vale null (null
//   esplicito = "nessuna scelta": non deve far riemergere la classe legacy);
// - il campo piatto `classe` vale SOLO per annoLegacy. Senza `annoLegacy`
//   (chiamanti vecchi) nessun fallback: solo la mappa per-anno.
export function classeCorrenteOf(user: any, annoScolastico: string, annoLegacy?: string | null): string | null {
  if (!user) return null;
  var map = user.classiPerAnno;
  if (map && typeof map === 'object' && Object.prototype.hasOwnProperty.call(map, annoScolastico)) {
    return map[annoScolastico] || null;
  }
  if (!annoLegacy || annoScolastico !== annoLegacy) return null;
  return user.classe || null;
}

// ── Builder del form → card ────────────────────────────────────────────────
export function buildOpzioni(form: any): any[] | null {
  if (form.tipo !== 'sondaggio') return null;
  return form.opzioni
    .filter(function (o: string) {
      return o.trim();
    })
    .map(function (o: string, i: number) {
      return { id: 'o' + Date.now() + '_' + i, testo: o, voti: [] };
    });
}

export function buildQuizDomande(form: any): any[] | null {
  if (form.tipo !== 'quiz' || !form.quizDomande || !form.quizDomande.length) return null;
  return form.quizDomande.filter(function (d: any) {
    if (!d.testo || !d.testo.trim()) return false;
    if (d.tipo === 'multipla') {
      var ops = (d.opzioni || []).filter(function (o: string) {
        return o && o.trim();
      });
      return ops.length >= 2;
    }
    return true;
  });
}

export function cleanLinks(form: any): any[] {
  return (form.links || [])
    .filter(function (l: any) {
      return l.url && l.url.trim();
    })
    .map(function (l: any) {
      return { url: l.url.trim(), label: (l.label || '').trim() };
    });
}

export function cleanImmagini(form: any): any[] {
  return (form.immagini || []).filter(function (x: any) {
    return x.url;
  });
}

// Card da salvare in modalità EDIT (editMode presente)
export function buildEditCard(
  editMode: any,
  form: any,
  links: any[],
  immagini: any[],
  opzioni: any[] | null,
  quizDomande: any[] | null
): any {
  var c: Card = Object.assign({}, editMode, {
    tipo: form.tipo,
    titolo: form.titolo.trim(),
    testo: form.testo.trim(),
    links: links,
    classi: form.classi,
    // Va scritto esplicitamente: `Object.assign` qui NON lo copierebbe dalla
    // card originale (l'`editMode`), quindi rimuovere un'esclusione nell'editor
    // non si salverebbe e la classe resterebbe esclusa per sempre.
    //
    // `escluseCoerenti` chiude l'unica contraddizione possibile: una classe
    // elencata ESPLICITAMENTE in `classi` non può restare anche fra le escluse.
    // Senza questo, scegliendo solo la 3A su una card che era «tutte tranne 3A»
    // il documento salvava entrambe le cose e la card spariva a tutti gli
    // studenti: la bacheca non mostra niente e nessun errore lo dice.
    classiEscluse: escluseCoerenti(form.classi, form.classiEscluse),
    immagini: immagini,
    copertina: form.copertina || null,
    copertinaId: form.copertinaId || null,
    copertinaThumb: form.copertinaThumb || null,
    allegati: form.allegati || [],
  });
  if (opzioni) c.opzioni = opzioni;
  if (quizDomande) {
    c.quizDomande = quizDomande;
    if (form.tipo === 'quiz') c.quizTimer = form.quizTimer || 10;
  } else {
    // La card NON è (più) un quiz: rimuovi quizDomande e quizTimer ereditati
    // dall'oggetto vecchio (Object.assign sopra). Altrimenti la card salva
    // tipo diverso da 'quiz' ma con quizDomande ancora presenti → il pannello
    // quiz (gated da c.tipo === 'quiz') non compare nel dettaglio né nella
    // griglia, mentre la modifica (gated solo su form.quizDomande) le mostra.
    delete c.quizDomande;
    delete c.quizTimer;
  }
  return c;
}

// NB: la logica degli AVVISI DI CLASSE (coda, fan-out, recupero) sta tutta in
// `src/avvisi-classe.ts`. Qui restano solo i costruttori puri di card e form:
// chi crea una card usa `conAnnuncioInCoda()` da quel modulo.

// Nuova card (modalità creazione, prof o studente)
export function buildNewCard(opts: {
  form: any;
  myName: (_u: any) => string;
  user: any;
  isProf: boolean;
  classeCorrente: string | null;
  annoScolastico: string;
  ordine: number;
  opzioni: any[] | null;
  quizDomande: QuizDomanda[] | null;
  links: CardLink[];
  immagini: CardImmagine[];
}): Card {
  var newCard: Card = {
    id: Date.now(),
    tipo: opts.form.tipo,
    titolo: opts.form.titolo.trim(),
    testo: opts.form.testo.trim(),
    data: new Date().toISOString().slice(0, 10),
    autore: opts.myName(opts.user),
    commenti: [],
    ordine: opts.ordine,
    links: opts.links,
    classi: opts.form.classi,
    immagini: opts.immagini,
    copertina: opts.form.copertina || null,
    copertinaThumb: opts.form.copertinaThumb || null,
    allegati: opts.form.allegati || [],
    annoScolastico: opts.annoScolastico,
  };
  // likes e visibile si scrivono SOLO per il docente. Motivo: la create della proposta
  // dello studente vieta quei campi (rules firestore.txt) e `keys().hasAny([...])`
  // conta una chiave presente anche se il valore è 0/true — quindi scriverli sempre
  // rendeva ILLEGALI tutte le proposte degli studenti. Non è una difesa teorica: le
  // rules sono state pubblicate e il create è stato negato davvero.
  //
  // Lasciandoli via, la proposta resta per costruzione invisibile agli altri: non ha
  // `visibile: true`, quindi non entra nella query dei compagni
  // (where('visibile','==',true)) né soddisfa la regola di lettura. Diventa pubblica
  // solo quando il prof approva, ed è lì che `appCard` scrive `visibile: true`.
  if (opts.isProf) {
    newCard.likes = 0;
    newCard.visibile = true;
  }
  if (opts.opzioni) newCard['opzioni'] = opts.opzioni;
  if (opts.quizDomande) newCard['quizDomande'] = opts.quizDomande;
  if (opts.form.tipo === 'quiz') newCard['quizTimer'] = opts.form.quizTimer || 10;
  // La card del docente NON viene marcata qui per l'annuncio: se ne occupa
  // `conAnnuncioInCoda()` (src/avvisi-classe.ts) nel punto in cui viene pubblicata.
  if (!opts.isProf) {
    newCard['proposta'] = true;
    if (opts.classeCorrente) newCard.classi = [opts.classeCorrente];
  }
  return newCard;
}

// Form di editing precompilato (editCard)
export function buildEditForm(card: any, normalizeLinks: (_c: any) => any[]): any {
  var links = normalizeLinks(card);
  return {
    tipo: card.tipo,
    titolo: card.titolo,
    testo: card.testo || '',
    opzioni: card.opzioni
      ? card.opzioni.map(function (o: any) {
          return o.testo;
        })
      : ['', ''],
    links: links.length ? links : [{ url: '', label: '' }],
    classi: classiDi(card),
    // Le esclusioni entrano nel form perché devono essere RIMUOVIBILI: se il
    // docente esclude una classe per errore e poi modifica la card, senza questo
    // campo l'editor non le mostrerebbe e l'esclusione diventerebbe definitiva
    // (nessuna UI per tornare indietro). Vedi il pannello "Non per queste classi".
    classiEscluse: card.classiEscluse || [],
    quizDomande: card.quizDomande || [],
    quizTimer: card.quizTimer || 10,
    immagini: card.immagini || [],
    allegati: card.allegati || [],
    copertina: card.copertina || null,
    copertinaId: card.copertinaId || null,
    copertinaThumb: card.copertinaThumb || null,
  };
}

// Copia per DUPLICA (stesso anno, classe target, voti azzerati)
export function buildDuplicaCopia(src: Card, cl: string, newId: string, ordine: number): Card {
  var copia: Card = Object.assign({}, src, {
    id: newId,
    classi: [cl],
    ordine: ordine,
    commenti: [],
    likes: 0,
    likesBy: [],
    reazioni: {},
    data: new Date().toISOString().slice(0, 10),
    titolo: src.titolo + ' [' + cl + ']',
  });
  // La copia nasce per UNA classe sola, quindi le esclusioni della sorgente non
  // hanno più senso:-erano state scelte per il suo pubblico. E non devono
  // sopravvivere: duplicando in 3AO una card con classiEscluse ['3AO'] si
  // otterrebbe una copia invisibile proprio a chi l'ha richiesta, senza
  // alcun errore (la copia esiste, nessuno la vede).
  delete copia.classiEscluse;
  // Una copia NON è una card nuova per la classe: nessun avviso da inviare.
  copia = senzaAnnuncio(copia);
  if (Array.isArray(src.opzioni) && src.opzioni.length > 0) {
    copia.opzioni = src.opzioni.map(function (o: any) {
      return Object.assign({}, o, { voti: [] });
    });
  }
  return copia;
}

// Copia per COPIA IN ALTRO ANNO (reset voti/reazioni, nascosta, proposta rimossa)
export function buildCopiaAnno(src: Card, newId: string, ordine: number, annoTarget: string): Card {
  var copia: Card = Object.assign({}, src, {
    id: newId,
    ordine: ordine,
    commenti: [],
    likes: 0,
    likesBy: [],
    reazioni: {},
    data: new Date().toISOString().slice(0, 10),
    annoScolastico: annoTarget,
    visibile: false,
  });
  // Copia in un altro anno (per giunta nascosta): nessun avviso da inviare.
  copia = senzaAnnuncio(copia);
  delete copia.proposta;
  delete copia.motivazioneRifiuto;
  if (Array.isArray(src.opzioni)) {
    copia.opzioni = src.opzioni.map(function (o: any) {
      return Object.assign({}, o, { voti: [] });
    });
  }
  return copia;
}

// ── Limite dimensione documento Firestore ──────────────────────────────────
// Firestore ha un limite di 1 MiB (1.048.576 byte) per documento. Le immagini
// e gli allegati sono salvati come base64 DENTRO il documento card, quindi una
// card con copertina + molte immagini o più allegati può superare il limite e
// il salvataggio fallisce con 'Document size limit'. Il guard usa ~900KB per
// avere margine (JSON.stringify è molto vicino alla dimensione effettiva del
// doc, i nomi dei campi aggiungono qualche byte).
export const CARD_SIZE_LIMIT = 900 * 1024; // ~900KB

export function cardJsonSize(card: any): number {
  try {
    if (typeof Blob === 'undefined') return 0;
    return new Blob([JSON.stringify(card)]).size;
  } catch (e) {
    return 0;
  }
}

// ── Budget immagini dentro la card (guard Firestore ~900KB) ────────────────
// Le immagini (base64) vivono DENTRO il documento card: il totale copertina +
// galleria deve restare sotto CARD_SIZE_LIMIT. imgUsageKB misura l'occupazione
// corrente; computeImageTargetKB calcola il target per la prossima immagine in
// modo che la card resti salvabile, riservando spazio per al più `reservedFuture`
// slot futuri: 1-2 immagini → qualità alta, card piene → qualità minore ma ok.
//
// Gli ALLEGATI non stanno più qui: il loro contenuto vive in
// `cards/{cardId}/allegati/{fileId}` (un documento per file, vedi
// allegati-card-servizio.ts), quindi non consumano il MiB della card. NON
// reintrodurre il loro peso in questo budget: era ciò che costringeva la
// copertina a essere più piccola del necessario.
//
// ⚠️ UNITÀ DI MISURA: si contano i BYTE DEL DOCUMENTO, cioè i caratteri della data
// URL (`url.length`), NON i byte del file originale. Base64 usa 4 caratteri ogni 3
// byte, quindi misurare il file (×0.75) sottostimava di un quarto lo spazio
// realmente occupato dal documento: i budget "sommati" potevano sfiorare i 1200KB
// su un documento che Firestore rifiuta oltre 1MiB, e una card di sole immagini
// poteva non essere salvabile affatto.
export const IMG_TEXT_OVERHEAD_KB = 10;

/** KB occupati nel documento Firestore da una data URL (1 carattere = 1 byte). */
export function urlKB(url: any): number {
  return String(url || '').length / 1024;
}

export function imgUsageKB(
  coverB64: string | null | undefined,
  immagini: any[] | null | undefined,
  thumbB64?: string | null
): number {
  // La miniatura è una data URL come la copertina: vive nello stesso documento e
  // consuma lo stesso MiB. Non contarla qui rendeva il cruscotto ottimista di
  // ~18 KB per ogni card con copertina.
  var kb = (coverB64 ? urlKB(coverB64) : 0) + (thumbB64 ? urlKB(thumbB64) : 0);
  (immagini || []).forEach(function (x: any) {
    if (x && x.url) kb += urlKB(x.url);
  });
  return kb;
}

/**
 * KB già occupati dal documento prima di un upload di immagini.
 * Con `isCover` la vecchia copertina sparisce, ma la nuova avrà comunque una
 * miniatura: la sua quota va RISERVATA qui, perché viene sommata a `usedKB`
 * solo dopo che `computeImageTargetKB` ha scelto la qualità della copertina.
 * Senza riserva, la copertina nuova si prende lo spazio del thumb e il guard
 * "Card troppo grande" scatta su una card che una volta salvata starebbe dentro.
 */
export function usedKBPerUpload(form: any, isCover: boolean, thumbRiservaKB = 18): number {
  var f = form || {};
  return isCover
    ? imgUsageKB(null, f.immagini, null) + thumbRiservaKB
    : imgUsageKB(f.copertina, f.immagini, f.copertinaThumb);
}

/**
 * Target in KB **di documento** (base64, come lo conta cardJsonSize) per la
 * prossima immagine. `usedKB` e `cardLimitKB` devono usare la stessa unità.
 */
export function computeImageTargetKB(opts: {
  usedKB: number;
  currentSlots: number;
  maxSlots: number;
  cardLimitKB: number;
  maxSingleKB?: number;
  minKB?: number;
  reservedFuture?: number;
}): number {
  var cardLimitKB = opts.cardLimitKB;
  var maxSingleKB = opts.maxSingleKB != null ? opts.maxSingleKB : 700;
  var minKB = opts.minKB != null ? opts.minKB : 120;
  var reservedFuture = opts.reservedFuture != null ? opts.reservedFuture : 3;
  var remainingSlots = Math.max(1, opts.maxSlots - opts.currentSlots);
  var expected = Math.max(1, Math.min(remainingSlots, reservedFuture));
  var remainingKB = cardLimitKB - IMG_TEXT_OVERHEAD_KB - opts.usedKB;
  var target = remainingKB / expected;
  var floor = Math.max(25, Math.min(minKB, target));
  return Math.round(Math.max(floor, Math.min(maxSingleKB, target)));
}

// ── Contatori / selettori puri ─────────────────────────────────────────────
export function countCommenti(cards: any[]): number {
  return cards.reduce(function (a, c) {
    return a + (c.commenti || []).length;
  }, 0);
}

export function getProposte(cards: any[]): any[] {
  return cards.filter(function (c) {
    return c.proposta === true;
  });
}

// ── Notifica esito proposta all'autore ─────────────────────────────────────
// Cerca l'utente per displayName e chiama SB.notifyUser. Estrae la logica
// duplicata in AppProvider (appCard / rifiutaConMot): stesso lookup, stesso
// payload, unica differenza il messaggio.
export function notifyProposalAuthor(db: any, card: any, msg: string): Promise<void> {
  if (!db || !card) return Promise.resolve();
  return db
    .collection('users')
    .get()
    .then(function (snap: any) {
      snap.forEach(function (d: any) {
        var ud = d.data() || {};
        var name = ud.displayName || ((ud.nome || '') + ' ' + (ud.cognome || '')).trim();
        if (
          name === card.autore &&
          typeof window !== 'undefined' &&
          (window as any).SB &&
          (window as any).SB.notifyUser
        ) {
          (window as any).SB.notifyUser(d.id, {
            tipo: 'proposta_esito',
            cardId: card.id,
            titolo: card.titolo,
            msg: msg,
            annoScolastico: card.annoScolastico,
          });
        }
      });
    })
    .catch(function () {});
}

// ── DOMANDE AI PUBBLICATE (docente → studenti, sola lettura) ───────────────
// Il docente interroga l'AI (ai_results, prof-only) e pubblica SOLO le risposte
// scelte nel campo card.aiDomandePubbliche. Lo studente le legge dalla card
// (gia leggibile se visibile) senza mai chiamare l'AI. Funzioni pure: ricevono
// la lista pubblicata e restituiscono la nuova lista (mai mutation dell'input).
export function aggiungiDomandaPubblicata(pub: any, dq: any): any[] {
  var lista = Array.isArray(pub) ? pub.slice() : [];
  if (!dq) return lista;
  var esiste = lista.some(function (x: any) {
    return x && String(x.id) === String(dq.id);
  });
  if (!esiste) {
    lista.push({ id: dq.id, q: dq.q, risposta: dq.risposta, data: dq.data || new Date().toISOString() });
  }
  return lista;
}

export function rimuoviDomandaPubblicata(pub: any, dqId: any): any[] {
  var lista = Array.isArray(pub) ? pub.slice() : [];
  return lista.filter(function (x: any) {
    return !x || String(x.id) !== String(dqId);
  });
}

export function isDomandaPubblicata(pub: any, dqId: any): boolean {
  if (!Array.isArray(pub)) return false;
  return pub.some(function (x: any) {
    return x && String(x.id) === String(dqId);
  });
}
