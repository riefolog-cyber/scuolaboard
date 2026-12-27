// notifiche-service.test.ts — ESITO del fan-out in-app.
//
// Contratto che regge la recuperabilità degli annunci:
//  - `avvisati` è il numero di studenti che hanno ricevuto l'avviso (0 = nessuno
//    da avvisare, che NON è un errore);
//  - `mancanti` dice CHI non l'ha ricevuto (uid + nome): è ciò che il docente
//    vede sulla card e ciò che rende mirata la riprova (`soloUid`);
//  - `ok: false` significa "non tutti gli avvisi sono partiti" (query fallita o
//    push rifiutato): chi chiama NON deve chiudere la coda d'annuncio, altrimenti
//    gli studenti rimasti senza avviso non verrebbero mai più raggiunti;
//  - `notifyClasse` non rifiuta mai (i chiamanti storici non hanno `.catch`).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { notifyClasse, notifyUser } from './notifiche-service.ts';

type Studente = {
  uid: string;
  nome?: string;
  cognome?: string;
  displayName?: string;
  classe?: string;
  classiPerAnno?: Record<string, string>;
};

// Fake minimo di Firestore: solo ciò che serve al fan-out (users.where().get(),
// notifiche/{uid}.set()). `failQuery` / `failPush` / `failPushUid` permettono di
// simulare i modi in cui un annuncio può non partire.
function fakeDb(studenti: Studente[], opts: { failQuery?: boolean; failPush?: boolean; failPushUid?: string } = {}) {
  const scritti: Record<string, any[]> = {};
  const db: any = {
    _scritti: scritti,
    collection(name: string) {
      if (name === 'users') {
        return {
          where: () => ({
            get: () =>
              opts.failQuery
                ? Promise.reject(Object.assign(new Error('rete giù'), { code: 'unavailable' }))
                : Promise.resolve({
                    forEach(cb: any) {
                      studenti.forEach((s) => cb({ id: s.uid, data: () => s }));
                    },
                  }),
          }),
        };
      }
      // notifiche
      return {
        doc: (uid: string) => ({
          set(payload: any) {
            if (opts.failPush || opts.failPushUid === uid)
              return Promise.reject(Object.assign(new Error('no'), { code: 'permission-denied' }));
            scritti[uid] = (scritti[uid] || []).concat([payload]);
            return Promise.resolve();
          },
          get: () => Promise.resolve({ exists: false, data: () => ({}) }),
        }),
      };
    },
  };
  return db;
}

// Estrae le notifiche scritte per uno studente dal payload grezzo
// ({ lista: { __arrayUnion: n } }): ogni chiamata a notifyUser aggiunge una riga.
function notificheA(db: any, uid: string) {
  return (db._scritti[uid] || []).map(function (p: any) {
    return p.lista.__arrayUnion;
  });
}

function setupWindow(db: any) {
  (window as any).db = db;
  (window as any).firebase = { firestore: { FieldValue: { arrayUnion: (v: any) => ({ __arrayUnion: v }) } } };
}

const STUDENTI: Studente[] = [
  { uid: 's1', nome: 'Anna', cognome: 'Verdi', classiPerAnno: { '2026/2027': '3AI' } },
  { uid: 's2', displayName: 'Luca Bianchi', classiPerAnno: { '2026/2027': '3AI' } },
  { uid: 's3', nome: 'Ivo', cognome: 'Rossi', classe: '4BO' },
];

beforeEach(() => {
  setupWindow(fakeDb(STUDENTI));
});
afterEach(() => {
  delete (window as any).db;
});

describe('notifyClasse: esito del fan-out', () => {
  it('avvisa solo gli studenti della classe e riporta quanti sono', async () => {
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'Compiti',
      msg: 'Nuova card',
    });
    expect(esito).toEqual({ ok: true, avvisati: 2, totale: 2, mancanti: [] });
    const db: any = (window as any).db;
    expect(Object.keys(db._scritti).sort()).toEqual(['s1', 's2']);
  });

  it('TUTTE raggiunge anche lo studente senza classe', async () => {
    const db = fakeDb([{ uid: 's1' }, { uid: 's2', classe: '4BO' }]);
    setupWindow(db);
    const esito = await notifyClasse({
      classi: ['TUTTE'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({ ok: true, avvisati: 2, totale: 2, mancanti: [] });
  });

  it('esclude l autore (excludeUid)', async () => {
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
      excludeUid: 's1',
    });
    expect(esito).toEqual({ ok: true, avvisati: 1, totale: 1, mancanti: [] });
  });

  it('nessuno studente corrisponde → ok, zero avvisati (non è un errore)', async () => {
    const esito = await notifyClasse({
      classi: ['5ZZ'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({ ok: true, avvisati: 0, totale: 0, mancanti: [] });
  });

  it('id deterministico: un secondo giro sulla stessa card usa lo stesso id', async () => {
    const db = fakeDb(STUDENTI);
    setupWindow(db);
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', titolo: 'X', msg: 'Y' });
    const scritto = db._scritti['s1'][0].lista.__arrayUnion;
    expect(scritto.id).toBe('nuova_card_c1');
  });

  it('query degli studenti fallita → ok:false, così la coda resta aperta', async () => {
    setupWindow(fakeDb(STUDENTI, { failQuery: true }));
    await expect(
      notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', titolo: 'X', msg: 'Y' })
    ).resolves.toEqual({ ok: false, avvisati: 0, totale: 0, mancanti: [] });
  });

  it('push rifiutato per tutti → ok:false, destinatari noti ma tutti mancanti', async () => {
    setupWindow(fakeDb(STUDENTI, { failPush: true }));
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({
      ok: false,
      avvisati: 0,
      totale: 2,
      mancanti: [
        { uid: 's1', nome: 'Anna Verdi' },
        { uid: 's2', nome: 'Luca Bianchi' },
      ],
    });
  });

  it('push rifiutato per UNO studente → il mancante è nominato, non solo contato', async () => {
    setupWindow(fakeDb(STUDENTI, { failPushUid: 's2' }));
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito.ok).toBe(false);
    expect(esito.avvisati).toBe(1);
    expect(esito.mancanti).toEqual([{ uid: 's2', nome: 'Luca Bianchi' }]);
  });

  it('senza window.db non lancia: ok:false', async () => {
    delete (window as any).db;
    await expect(
      notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', titolo: 'X', msg: 'Y' })
    ).resolves.toEqual({ ok: false, avvisati: 0, totale: 0, mancanti: [] });
  });
});
describe('notifyClasse: la classe corrente viene da una sola formula', () => {
  it('il campo piatto classe NON vale per un anno nuovo', async () => {
    // Il vecchio sistema scriveva solo il campo piatto (epoca legacy). Per gli anni
    // nuovi quel campo non significa niente: usarlo faceva arrivare avvisi di una
    // classe che la bacheca non mostra (le card si filtrano con classeCorrenteOf).
    setupWindow(fakeDb([{ uid: 's1', classe: '3AI' }]));
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({ ok: true, avvisati: 0, totale: 0, mancanti: [] });
  });

  it("per l'anno legacy il campo piatto vale ancora", async () => {
    setupWindow(fakeDb([{ uid: 's1', classe: '3AI' }]));
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2025/2026',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({ ok: true, avvisati: 1, totale: 1, mancanti: [] });
  });

  it('una chiave null esplicita non fa riemergere la classe legacy', async () => {
    // "Nessuna classe" per l'anno corrente non e' "la classe dell'anno scorso": chi
    // non ha scelto la classe vede le card per TUTTE, quindi deve ricevere l'avviso
    // anche quando quella card esclude la sua vecchia classe.
    setupWindow(fakeDb([{ uid: 's1', classe: '3AI', classiPerAnno: { '2026/2027': null } as any }]));
    const esito = await notifyClasse({
      classi: ['TUTTE'],
      classiEscluse: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({ ok: true, avvisati: 1, totale: 1, mancanti: [] });
  });
});

// ── CONTRATTO DI NON-RIFIUTABILITÀ ────────────────────────────────────────
// `notifyClasse` non deve MAI rigettare: i chiamanti storici non hanno un
// `.catch` (AppProvider chiama notifyClasse a piede, gli handler dei commenti
// pure), quindi un rifiuto qui diventa una unhandled rejection — che fa uscire
// `vitest run` con codice 1 anche a test verdi, e in produzione non dice nulla.
//
// I test qui sopra verificano i VALORI in ogni ramo di errore, ma nessuno
// dice "la promise risolve sempre": un refactor che lasciasse sfuggire un
// rifiuto passerebbe comunque. Qui si fissa esplicitamente, in ogni scenario.
describe('notifyClasse: non rifiuta MAI (presupposto delle catene senza catch)', () => {
  const base = { classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', titolo: 'X', msg: 'Y' };

  async function risolveInOgniCaso(nome: string, opts: any, dbPrima?: () => void) {
    setupWindow(fakeDb(STUDENTI, opts));
    if (dbPrima) dbPrima();
    // `.resolves` fallisce il test se la promise rigetta: è l'asserzione.
    await expect(notifyClasse(base)).resolves.toBeTruthy();
    void nome;
  }

  it('caso nominale', async () => {
    await risolveInOgniCaso('nominale', {});
  });

  it('query degli studenti fallita', async () => {
    await risolveInOgniCaso('query', { failQuery: true });
  });

  it('scrittura della notifica negata per tutti', async () => {
    await risolveInOgniCaso('push', { failPush: true });
  });

  it('scrittura negata per uno studente', async () => {
    await risolveInOgniCaso('push-uno', { failPushUid: 's2' });
  });

  it('db assente', async () => {
    delete (window as any).db;
    await expect(notifyClasse(base)).resolves.toEqual({ ok: false, avvisati: 0, totale: 0, mancanti: [] });
  });

  it('annuncio senza destinatari (classe vuota)', async () => {
    setupWindow(fakeDb([]));
    // "nessuno da avvisare" NON è un errore: si risolve ok:true con zero
    // avvisati. L'asserzione che conta è che la promise RISOLVA.
    await expect(notifyClasse(base)).resolves.toEqual({ ok: true, avvisati: 0, totale: 0, mancanti: [] });
  });
});

describe('notifyClasse: id deterministico con cmId (commenti)', () => {
  it("senza cmId l'id resta tipo_<cardId> (annuncio card, com'era prima)", async () => {
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', titolo: 'X', msg: 'Y' });
    expect(notificheA((window as any).db, 's1')[0].id).toBe('nuova_card_c1');
  });

  it("con cmId l'id è tipo_<cardId>_<cmId>: ogni commento è un avviso DISTINTO", async () => {
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', cmId: 111, tipo: 'risposta', titolo: 'X', msg: 'commento 1' });
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', cmId: 222, tipo: 'risposta', titolo: 'X', msg: 'commento 2' });
    const ricevute = notificheA((window as any).db, 's1');
    expect(ricevute.map((n: any) => n.id)).toEqual(['risposta_c1_111', 'risposta_c1_222']);
    expect(ricevute.map((n: any) => n.msg)).toEqual(['commento 1', 'commento 2']);
  });

  it('il cmId arriva anche sulla notifica (serve a aprire il commento giusto)', async () => {
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', cmId: 111, tipo: 'risposta', titolo: 'X', msg: 'Y' });
    expect(notificheA((window as any).db, 's1')[0].cmId).toBe('111');
  });

  it("i due id di commento NON collidono con quello dell'annuncio della card", async () => {
    // La collisione era il bug: il primo commento della classe produceva
    // nuova_card_<cardId>, lo stesso id della pubblicazione della card, e la
    // dedupe in lettura (useNotifiche) lo nascondeva agli studenti.
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', titolo: 'X', msg: 'card pubblicata' });
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c1', cmId: 111, tipo: 'risposta', titolo: 'X', msg: 'primo commento' });
    const ids = notificheA((window as any).db, 's1').map((n: any) => n.id);
    expect(ids).toEqual(['nuova_card_c1', 'risposta_c1_111']); // entrambe sopravvivono alla dedupe
  });
});

describe('notifyClasse: riprova MIRATA (soloUid)', () => {
  it('avvisa soltanto gli studenti indicati', async () => {
    const db = fakeDb(STUDENTI);
    setupWindow(db);
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
      soloUid: ['s3'], // è in 4BO: con la riprova mirata conta comunque
    });
    expect(esito).toEqual({ ok: true, avvisati: 1, totale: 1, mancanti: [] });
    expect(Object.keys(db._scritti)).toEqual(['s3']);
  });

  it('un id che non è più uno studente viene ignorato (nessun crash)', async () => {
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
      soloUid: ['sparito'],
    });
    expect(esito).toEqual({ ok: true, avvisati: 0, totale: 0, mancanti: [] });
  });

  it('se uno dei mirati fallisce, resta lui solo nell elenco dei mancanti', async () => {
    setupWindow(fakeDb(STUDENTI, { failPushUid: 's3' }));
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
      soloUid: ['s1', 's3'],
    });
    expect(esito).toEqual({
      ok: false,
      avvisati: 1,
      totale: 2,
      mancanti: [{ uid: 's3', nome: 'Ivo Rossi' }],
    });
  });
});

describe('notifyUser: esito della singola scrittura', () => {
  it('risolve true quando la notifica è scritta', async () => {
    await expect(notifyUser('s1', { tipo: 'nuova_card', cardId: 'c1', titolo: 'X', msg: 'Y' })).resolves.toBe(true);
  });

  it('risolve false quando la scrittura non riesce (nessun rifiuto propagato)', async () => {
    setupWindow(fakeDb(STUDENTI, { failPush: true }));
    await expect(notifyUser('s1', { tipo: 'nuova_card', cardId: 'c1', titolo: 'X', msg: 'Y' })).resolves.toBe(false);
  });
});

describe('notifyClasse: mai un rifiuto (chiamanti storici senza .catch)', () => {
  it('anche con il database rotto il risultato è un esito, non un errore', async () => {
    setupWindow({
      collection() {
        throw new Error('db esploso');
      },
    });
    const esito = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c1',
      titolo: 'X',
      msg: 'Y',
    });
    expect(esito).toEqual({ ok: false, avvisati: 0, totale: 0, mancanti: [] });
  });
});

// Solo per capire se il fallimento stampa la diagnostica in console.
describe('diagnostica', () => {
  it('un fan-out incompleto lascia una traccia in console', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setupWindow(fakeDb(STUDENTI, { failPush: true }));
    await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c9', titolo: 'X', msg: 'Y' });
    expect(warn.mock.calls.some((c) => String(c[0]).indexOf('fan-out incompleto') >= 0)).toBe(true);
    warn.mockRestore();
  });

  // Il rumore per-studente era 34 righe di warning per ogni card pubblicata: chi
  // leggeva la console imparava a ignorarla, e i fallimenti veri erano dentro lo
  // stesso mucchio. Ora il successo tace in produzione (log solo con SB_DEBUG)
  // e non è mai un warning.
  it('fan-out riuscito: log solo con SB_DEBUG, e non è un warn', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    setupWindow(fakeDb(STUDENTI, {}));
    const esito = await notifyClasse({ classi: ['3AI'], annoScolastico: '2026/2027', cardId: 'c9', titolo: 'X', msg: 'Y' });

    expect(esito.ok).toBe(true);
    // Non tutti i studenti del seed sono della classe 3AI: conta quelli avvisati.
    expect(esito.avvisati).toBeGreaterThan(0);
    expect(esito.avvisati).toBe(esito.totale);
    // Senza SB_DEBUG la console di produzione resta pulita.
    const righe = log.mock.calls.filter((c) => String(c[0]).indexOf('[notifiche] fan-out') >= 0);
    expect(righe).toHaveLength(0);

    // Con SB_DEBUG la riga diagnostica torna, con il conteggio per card (n/N).
    (window as any).SB_DEBUG = true;
    log.mockClear();
    const esitoDebug = await notifyClasse({
      classi: ['3AI'],
      annoScolastico: '2026/2027',
      cardId: 'c9',
      titolo: 'X',
      msg: 'Y',
    });
    const righeDebug = log.mock.calls.filter((c) => String(c[0]).indexOf('[notifiche] fan-out') >= 0);
    expect(righeDebug).toHaveLength(1);
    expect(String(righeDebug[0][3])).toBe(esitoDebug.avvisati + '/' + esitoDebug.totale);
    delete (window as any).SB_DEBUG;
    // Nessun warning di successo: un invio riuscito non è un problema.
    expect(warn.mock.calls.some((c) => String(c[0]).indexOf('push ok') >= 0)).toBe(false);
    warn.mockRestore();
    log.mockRestore();
  });

  it('fallback manuale gestisce lista: null senza errori e deduplica lo stesso id', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const setMock = vi
      .fn()
      .mockRejectedValueOnce({ code: 'permission-denied' })
      .mockResolvedValueOnce(undefined);
    const getMock = vi.fn().mockResolvedValueOnce({ exists: true, data: () => ({ lista: null }) });
    (window as any).db = {
      collection: () => ({
        doc: () => ({ set: setMock, get: getMock }),
      }),
    };
    const ok1 = await notifyUser('u1', {
      id: 'nuova_card_c1',
      tipo: 'nuova_card',
      cardId: 'c1',
      titolo: 'T',
      msg: 'M1',
    });
    expect(ok1).toBe(true);
    expect(setMock.mock.calls[1][0].lista).toHaveLength(1);
    expect(setMock.mock.calls[1][0].lista[0].id).toBe('nuova_card_c1');

    // Secondo invio con lo stesso id deterministico → nessuna duplicazione
    const setMock2 = vi
      .fn()
      .mockRejectedValueOnce({ code: 'permission-denied' })
      .mockResolvedValueOnce(undefined);
    const getMock2 = vi.fn().mockResolvedValueOnce({
      exists: true,
      data: () => ({
        lista: [
          { id: 'nuova_card_c1', titolo: 'Vecchio', msg: 'Old' },
          { id: 'altra_1', titolo: 'Altra', msg: 'Keep' },
        ],
      }),
    });
    (window as any).db = {
      collection: () => ({
        doc: () => ({ set: setMock2, get: getMock2 }),
      }),
    };
    const ok2 = await notifyUser('u1', {
      id: 'nuova_card_c1',
      tipo: 'nuova_card',
      cardId: 'c1',
      titolo: 'Nuovo',
      msg: 'M2',
    });
    expect(ok2).toBe(true);
    const savedLista = setMock2.mock.calls[1][0].lista;
    expect(savedLista).toHaveLength(2);
    expect(savedLista.map((x: any) => x.id)).toEqual(['altra_1', 'nuova_card_c1']);
    expect(savedLista[1].msg).toBe('M2');
    warn.mockRestore();
  });
});
