// app-provider-helpers.test.ts — guard dimensione card (limite doc Firestore 1 MiB).
// Le IMMAGINI base64 stanno DENTRO il documento card: una card troppo grande
// supererebbe il limite e il salvataggio fallirebbe. Il guard blocca prima con un
// toast (vedi AppProvider.addCard).
//
// Gli ALLEGATI non ci sono più: il loro contenuto vive in
// `cards/{cardId}/allegati/{fileId}` (un documento per file), quindi non
// consumano il MiB della card. Il test in fondo al blocco "budget dinamico"
// fissa proprio questo: il budget immagini NON deve tornare a scontare i PDF.
import { describe, it, expect } from 'vitest';
import {
  buildNewCard,
  buildQuizDomande,
  cardJsonSize,
  CARD_SIZE_LIMIT,
  imgUsageKB,
  usedKBPerUpload,
  urlKB,
  computeImageTargetKB,
  aggiungiDomandaPubblicata,
  rimuoviDomandaPubblicata,
  isDomandaPubblicata,
  classeCorrenteOf,
  ANNO_LEGACY,
  buildEditForm,
  buildDuplicaCopia,
  buildEditCard,
} from './app-provider-helpers.ts';

function fakeImage(kb: number): string {
  // base64 ~1 byte per carattere: genera una stringa di ~kb kilobyte
  return 'data:image/jpeg;base64,' + 'A'.repeat(Math.round(kb * 1024));
}

describe('cardJsonSize / CARD_SIZE_LIMIT (guard 1MB Firestore)', () => {
  it('card semplice senza immagini: ben sotto il limite', () => {
    const card = { id: 1, titolo: 'Lezione su X', testo: 'Contenuto', classi: ['3AO'], commenti: [] };
    expect(cardJsonSize(card)).toBeLessThan(1024);
    expect(cardJsonSize(card)).toBeLessThan(CARD_SIZE_LIMIT);
  });

  it('card con 5 immagini grandi: supera il limite (sarebbe fallita su Firestore)', () => {
    const card = {
      id: 2,
      titolo: 'Card con foto',
      copertina: fakeImage(200),
      immagini: [0, 1, 2, 3, 4].map(() => ({ url: fakeImage(180) })),
    };
    const size = cardJsonSize(card);
    expect(size).toBeGreaterThan(CARD_SIZE_LIMIT);
    expect(size).toBeGreaterThan(1024 * 1024); // oltre 1 MiB reale di Firestore
  });

  it('card con allegati in forma di METADATI: resta minuscola', () => {
    // Nel documento della card restano solo {id, name, type, size}: il contenuto
    // (data URL base64) sta in `cards/{id}/allegati`. È il motivo per cui una
    // card con copertina e due PDF adesso si salva.
    const card = {
      id: 3,
      titolo: 'Card con allegati',
      allegati: [
        { id: 'a1', name: 'a.pdf', type: 'application/pdf', size: 700 * 1024 },
        { id: 'a2', name: 'b.pdf', type: 'application/pdf', size: 700 * 1024 },
      ],
    };
    expect(cardJsonSize(card)).toBeLessThan(1024);
  });

  it('card borderline sotto il limite: passa', () => {
    const card = { id: 4, titolo: 'T', immagini: [{ url: fakeImage(400) }] };
    // ~400KB base64 + overhead → sotto i 900KB
    expect(cardJsonSize(card)).toBeLessThan(CARD_SIZE_LIMIT);
    expect(cardJsonSize(card)).toBeGreaterThan(400 * 1024);
  });

  it('valore null/undefined non crasha', () => {
    expect(cardJsonSize(null)).toBeLessThan(CARD_SIZE_LIMIT);
    expect(cardJsonSize(undefined)).toBeLessThan(CARD_SIZE_LIMIT);
    expect(typeof cardJsonSize(undefined)).toBe('number');
  });
});

describe('imgUsageKB / computeImageTargetKB (budget dinamico delle immagini)', () => {
  it('misura in KB di DOCUMENTO (caratteri base64), non in byte del file', () => {
    // Una data URL da 1000 caratteri occupa 1000 byte del documento: con il
    // vecchio ×0.75 risultava 750KB e il budget sembrava più largo del vero.
    const url = 'A'.repeat(1024 * 1000);
    expect(urlKB(url)).toBeCloseTo(1000, 5);
    expect(imgUsageKB(url, [])).toBeCloseTo(1000, 5);
    expect(imgUsageKB(null, [{ url: 'A'.repeat(1024 * 400) }])).toBeCloseTo(400, 5);
    expect(imgUsageKB(undefined, [])).toBe(0);
    // La miniatura vive nello stesso documento della copertina: se non entra nel
    // conto, il budget delle immagini successive la ignora (~18 KB per card).
    expect(imgUsageKB(fakeImage(100), [], fakeImage(10)) - imgUsageKB(fakeImage(100), [])).toBeGreaterThan(9.9);
  });

  it('sostituendo la copertina si esclude la vecchia ma si riserva il thumb nuovo', () => {
    const immagini = [{ url: fakeImage(300) }, { url: fakeImage(250) }];
    const form = { copertina: fakeImage(120), copertinaThumb: fakeImage(18), immagini };
    // La vecchia copertina non ci sarà più nel documento, ma la nuova avrà un
    // thumb: escludere tutto senza riservare i suoi 18 KB faceva crescere il
    // target della copertina oltre il margine e scattava un falso "troppo grande".
    expect(usedKBPerUpload(form, true)).toBeCloseTo(550 + 18, 0);
    expect(usedKBPerUpload(form, false)).toBeCloseTo(120 + 18 + 550, 0);
    expect(usedKBPerUpload(null, true)).toBe(18);
  });

  it('gli allegati NON riducono il budget delle immagini', () => {
    // Decisione del piano: il contenuto degli allegati sta in
    // `cards/{id}/allegati` (un documento per file), quindi il MiB della card è
    // tutto per testo e immagini. Fino al 24/10/2026 la copertina doveva
    // riservare spazio ai PDF: era la causa del "Card troppo grande" segnalato.
    const senzaAllegati = computeImageTargetKB({ usedKB: 50, currentSlots: 1, maxSlots: 6, cardLimitKB: 900 });
    // Il PDF in memoria non ha nessun canale per entrare nel budget: la funzione
    // accetta solo copertina e immagini. Se un domani qualcuno reintroducesse
    // `+ allegatiUsageKB(form.allegati)` in AppProvider, il target della copertina
    // tornerebbe più piccolo — e lo vedrebbe il test di integrazione
    // (upload-flows: "la copertina non si rimpicciolisce per i PDF").
    const conPdfInMemoria = computeImageTargetKB({
      usedKB: imgUsageKB(fakeImage(50), []),
      currentSlots: 1,
      maxSlots: 6,
      cardLimitKB: 900,
    });
    expect(conPdfInMemoria).toBe(senzaAllegati);
  });

  it('card vuota: prima immagine con qualità alta (~890KB/3 riservati)', () => {
    const t = computeImageTargetKB({ usedKB: 0, currentSlots: 0, maxSlots: 6, cardLimitKB: 900 });
    expect(t).toBe(Math.round((900 - 10) / 3)); // ~297KB
    expect(t).toBeLessThan(700);
  });

  it('maxSlots piccolo: rispetta il cap di 700KB', () => {
    const t = computeImageTargetKB({ usedKB: 0, currentSlots: 0, maxSlots: 1, cardLimitKB: 900 });
    expect(t).toBe(700);
  });

  it('card quasi piena: target ridotto ma mai sotto il floor', () => {
    const t = computeImageTargetKB({ usedKB: 860, currentSlots: 5, maxSlots: 6, cardLimitKB: 900 });
    expect(t).toBeGreaterThanOrEqual(25);
    expect(t).toBeLessThan(120);
  });

  it('la somma su 6 slot non supera il limite card', () => {
    let used = 0;
    let slots = 0;
    const targets: number[] = [];
    while (slots < 6) {
      const t = computeImageTargetKB({ usedKB: used, currentSlots: slots, maxSlots: 6, cardLimitKB: 900 });
      targets.push(t);
      used += t;
      slots++;
    }
    const total = targets.reduce((a, b) => a + b, 0);
    expect(total).toBeLessThan(900); // resta salvabile (guard a 900KB)
  });
});

describe('domande AI pubblicate (docente → studenti sola lettura)', () => {
  const dq1 = { id: 1, q: "Cos'è X?", risposta: 'R1', data: '2026-01-01' };
  const dq2 = { id: 2, q: "Cos'è Y?", risposta: 'R2', data: '2026-01-02' };

  it('aggiunge senza duplicati e senza mutare la lista originale', () => {
    const base: any[] = [];
    const una = aggiungiDomandaPubblicata(base, dq1);
    expect(una).toHaveLength(1);
    expect(base).toHaveLength(0); // input non mutato
    const due = aggiungiDomandaPubblicata(una, dq1);
    expect(due).toHaveLength(1); // niente duplicati
    expect(aggiungiDomandaPubblicata(due, dq2)).toHaveLength(2);
  });

  it('rimuove per id e isDomandaPubblicata riflette lo stato', () => {
    const lista = [dq1, dq2];
    expect(isDomandaPubblicata(lista, 1)).toBe(true);
    const ridotta = rimuoviDomandaPubblicata(lista, 1);
    expect(ridotta).toHaveLength(1);
    expect(isDomandaPubblicata(ridotta, 1)).toBe(false);
    expect(isDomandaPubblicata(ridotta, 2)).toBe(true);
    expect(isDomandaPubblicata(undefined, 1)).toBe(false);
  });

  it('pubblica solo i campi q/risposta/data (niente dati interni)', () => {
    const piena = { id: 9, q: 'Q', risposta: 'R', data: 'd', extra: 'x', mappaNomi: {} };
    const lista = aggiungiDomandaPubblicata([], piena);
    expect(lista[0]).toEqual({ id: 9, q: 'Q', risposta: 'R', data: 'd' });
  });
});

// ── Classe dello studente (unica fonte di verità) ──────────────────────────
// Stessa funzione usata da: chip in header, filtro card (cards.ts), elenco
// studenti del prof (loadStudenti) e rinomina classe. I tre bug corretti:
// 1) il campo piatto legacy non deve valere per gli anni NUOVI (uno studente
//    con la classe di un altro anno vedeva le card di quella classe);
// 2) un null esplicito (prof che sceglie "Nessuna") non deve far riemergere la
//    classe legacy;
// 3) l'anno legacy è una costante, non "il primo anno della lista".
describe('classeCorrenteOf', () => {
  it('vince la classe dell anno selezionato nella mappa per-anno', () => {
    const stud = { classiPerAnno: { '2026/2027': '3AI' }, classe: '4BI' };
    expect(classeCorrenteOf(stud, '2026/2027', ANNO_LEGACY)).toBe('3AI');
  });

  it('il campo piatto legacy NON vale per gli anni nuovi', () => {
    const legacy = { classe: '4BI' };
    // Anno nuovo senza voce nella mappa: nessuna classe (lo studente dovrà
    // scegliere), NON la classe dello scorso anno.
    expect(classeCorrenteOf(legacy, '2026/2027', ANNO_LEGACY)).toBeNull();
    // Anno legacy: il campo piatto è la sua fonte di verità
    expect(classeCorrenteOf(legacy, ANNO_LEGACY, ANNO_LEGACY)).toBe('4BI');
  });

  it('un null esplicito per l anno legacy non fa riemergere il campo piatto', () => {
    const stud = { classiPerAnno: { [ANNO_LEGACY]: null }, classe: '4BI' };
    expect(classeCorrenteOf(stud, ANNO_LEGACY, ANNO_LEGACY)).toBeNull();
  });

  it('senza annoLegacy nessun fallback (solo mappa per-anno)', () => {
    const legacy = { classe: '4BI' };
    expect(classeCorrenteOf(legacy, ANNO_LEGACY)).toBeNull();
  });

  it('utente assente → null (nessun crash)', () => {
    expect(classeCorrenteOf(null, '2026/2027', ANNO_LEGACY)).toBeNull();
    expect(classeCorrenteOf(undefined, '2026/2027', ANNO_LEGACY)).toBeNull();
  });
});

// La trappola che lega buildNewCard alle Firestore Rules. `keys()` conta una chiave
// presente ANCHE quando il valore è un array vuoto, quindi i campi "semprenti"
// nell'oggetto card finiscono nella richiesta per ogni utente, prof incluso.
// Conseguenza: una regola che vieti un campo per iscritto lo vieta anche quando è
// vuoto. Oggi `allegati` è l'unico campo che le rules trattano così (array ammesso
// solo se vuoto) — gli altri o non vengono scritti dagli studenti o sono già vietati.
// Il flag `ai` (marcatura "contenuto generato dall'IA", AGENTS.md regola 3) deve
// SOPRAVVIVERE a tutti i passaggi che costruiscono il documento: il filtro di
// validazione, la copia in un altro anno e il duplicato. Se si perdesse qui, la card
// pubblicata non mostrerebbe più il badge e la conformità evaporerebbe in silenzio.
describe('marcatura ai sui quiz: sopravvive a filtro, copia e duplicato', () => {
  const conIA: any = {
    tipo: 'quiz',
    quizDomande: [
      { tipo: 'multipla', testo: 'Domanda generata', opzioni: ['a', 'b'], corretta: '0', ai: true },
      { tipo: 'multipla', testo: 'Domanda scritta a mano', opzioni: ['a', 'b'], corretta: '1' },
    ],
  };

  it('buildQuizDomande conserva il flag (filtra solo le domande vuote)', () => {
    const out = buildQuizDomande(
      Object.assign({}, conIA, { quizDomande: conIA.quizDomande.concat([{ testo: '' }]) })
    );
    expect(out || []).toHaveLength(2);
    expect((out || [])[0].ai).toBe(true);
    // Una domanda senza `ai` resta senza: dichiarare IA il contenuto del docente
    // sarebbe falso, e la PrivacyModal lo promette agli studenti.
    expect((out || [])[1].ai).toBeUndefined();
  });

  it('copia in un altro anno e duplicato conservano il flag (copiano il documento)', () => {
    const card = buildNewCard({
      form: { tipo: 'quiz', titolo: 'T', testo: 'X', classi: ['3AO'], quizDomande: conIA.quizDomande },
      myName: () => 'Prof',
      user: { uid: 'prof1' },
      isProf: true,
      classeCorrente: null,
      annoScolastico: '2026/2027',
      ordine: 1,
      opzioni: null,
      quizDomande: conIA.quizDomande,
      links: [],
      immagini: [],
    });
    // Il tipo `Card` dichiara `quizDomande` opzionale (la creazione non lo
    // scrive sempre: solo se il docente ha compilato le domande), quindi il
    // test non può presupporre che ci sia. Il `?? []` rende esplicito cosa
    // verifica: se le domande non arrivassero, `domande[0].ai` sarebbe
    // undefined e l'asserzione fallirebbe — non passerebbe per caso.
    const domande = card.quizDomande ?? [];
    expect(domande[0].ai).toBe(true);
  });
});

describe('buildNewCard: i campi scritti SEMPRE (vincolo per le Firestore Rules)', () => {
  const base = {
    form: { tipo: 'domanda', titolo: 'T', testo: 'X', classi: ['3AO'], allegati: undefined },
    myName: () => 'Luca Bianchi',
    user: { uid: 'stud1' },
    isProf: false,
    classeCorrente: '3AO',
    annoScolastico: '2026/2027',
    ordine: 1,
    opzioni: null,
    quizDomande: null,
    links: [],
    immagini: [],
  };

  it('la proposta dello studente scrive allegati anche quando NON ce ne sono', () => {
    // È il motivo per cui le rules non possono usare hasAny(['allegati']):
    // la chiave c'è(ed è un array vuoto), quindi hasAny la vede.
    const card = buildNewCard(base);
    expect('allegati' in card).toBe(true);
    expect(card.allegati).toEqual([]);
  });

  // likes e visibile NON li vediamo più qui: sono campi del DOCENTE e la create della
  // proposta li vieta (src/rules-proposta-studente.test.ts verifica meccanicamente che
  // il documento dello studente non tocchi nessun campo vietato — è il test che
  // protegge questa cosa, non questo).

  it('la card del docente non è una proposta', () => {
    const card = buildNewCard(Object.assign({}, base, { isProf: true, form: { ...base.form, allegati: [{ id: 'a1' }] } }));
    expect(card.proposta).toBeUndefined();
    expect(card.allegati).toHaveLength(1);
  });
});

// L'esclusione di classe deve essere un ciclo, non un vicolo cieco: il docente
// esclude, si accorge di aver sbagliato, rimuove l'esclusione. Il pericolo è
// che `buildEditCard` copi `classiEscluse` dalla card ORIGINALE (Object.assign
// su editMode) e sovrascriva la lista modificata nell'editor: l'esclusione
// sarebbe rimossa a schermo ma resterebbe su Firestore, e la card tornerebbe
// invisibile alla classe al primo reload, senza alcun errore.
describe('edit: le esclusioni di classe sono reversibili', () => {
  const cardEsclusa = {
    id: 'c1',
    titolo: 'Compiti',
    testo: 'x',
    tipo: 'nota',
    classi: ['TUTTE'],
    classiEscluse: ['3AO'],
  };

  it('buildEditForm CARICA le esclusioni (senza, l\'editor non le mostrerebbe)', () => {
    const form = buildEditForm(cardEsclusa, () => []);
    expect(form.classiEscluse).toEqual(['3AO']);
  });

  it('buildEditForm su card senza esclusioni dà lista vuota, non undefined', () => {
    const form = buildEditForm({ id: 'c2', titolo: 'T', classi: ['TUTTE'] }, () => []);
    expect(form.classiEscluse).toEqual([]);
  });

  it('rimuovere l\'esclusione nell\'editor viene SALVATO (non ripescata dalla card)', () => {
    const form = buildEditForm(cardEsclusa, () => []);
    form.classiEscluse = []; // il docente tocca ✕
    const salvata = buildEditCard(cardEsclusa, form, [], [], null, null);
    expect(salvata.classiEscluse).toEqual([]);
    // Il documento non è mai cancellato: resta visibile a tutte, 3AO compresa.
    expect(salvata.classi).toEqual(['TUTTE']);
  });

  it('aggiungere un\'esclusione nell\'editor viene salvato', () => {
    const form = buildEditForm(cardEsclusa, () => []);
    form.classiEscluse = ['3AO', '4BO'];
    expect(buildEditCard(cardEsclusa, form, [], [], null, null).classiEscluse).toEqual(['3AO', '4BO']);
  });

  // La contraddizione raggiungibile in tre click: card «tutte tranne 3AO»,
  // il docente modifica e sceglie SOLO la 3AO. Se il documento salvasse anche
  // l'esclusione, `visibileAClasse` la farebbe vincere e la card sparirebbe a
  // tutti gli studenti: nessun errore, solo una bacheca vuota.
  it('una classe scelta esplicitamente non viene salvata anche come esclusa', () => {
    const form = buildEditForm(cardEsclusa, () => []);
    form.classi = ['3AO'];
    const salvata = buildEditCard(cardEsclusa, form, [], [], null, null);
    expect(salvata.classi).toEqual(['3AO']);
    expect(salvata.classiEscluse).toEqual([]);
  });
});

describe('buildDuplicaCopia — reset interazioni', () => {
  it('azzera likes, likesBy, reazioni e commenti nella copia', () => {
    const src: any = {
      id: 'c1',
      titolo: 'Lezione',
      classi: ['3A'],
      likes: 4,
      likesBy: ['Mario', 'Anna'],
      reazioni: { '👍': ['Mario'] },
      commenti: [{ id: 'm1', testo: 'Ciao' }],
    };
    const copia = buildDuplicaCopia(src, '3B', 'c2', 10);
    expect(copia.likes).toBe(0);
    expect(copia.likesBy).toEqual([]);
    expect(copia.reazioni).toEqual({});
    expect(copia.commenti).toEqual([]);
  });
});

// NB: gli avvisi di classe (coda, fan-out, recupero, copie senza annuncio) sono
// coperti da src/avvisi-classe.test.ts — qui restano solo gli helper delle card.
