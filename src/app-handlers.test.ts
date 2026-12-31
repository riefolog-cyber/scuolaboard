// @ts-nocheck — test UNITARI di createAppHandlers (src/app-handlers.ts).
// saveCard/updateCard NON sono esportate dal return: si esercitano tramite le
// funzioni pubbliche che le usano (addCom/executeDelCom per saveCard,
// toggleLike/vote per updateCard). cardServices/db vengono catturati DENTRO
// la factory (window.SB.services / window.SB.db), quindi vanno impostati
// PRIMA di createAppHandlers.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setupTestEnv, teardownTestEnv } from './integration/fixtures';
import { createAppHandlers, anteprimaTesto } from './app-handlers.ts';

beforeEach(setupTestEnv);
afterEach(teardownTestEnv);

// ── anteprimaTesto: il testo nel messaggio di notifica ──────────────────────
// Il messaggio deve dire SE vale l'apertura: testo del commento accorciato al
// confine di parola, whitespace unificato, «…» solo se tagliato.
describe('anteprimaTesto', () => {
  it('testo corto: passa intatto', () => {
    expect(anteprimaTesto('Che posto fantastico!')).toBe('Che posto fantastico!');
  });

  it('testo lungo: taglio al confine di parola con «…»', () => {
    const out = anteprimaTesto('parola '.repeat(30), 60);
    expect(out.length).toBeLessThanOrEqual(61);
    expect(out.endsWith('…')).toBe(true);
    expect(out.endsWith('parol…')).toBe(false); // non a metà parola
  });

  it('a capo e spazi multipli diventano UNO spazio', () => {
    expect(anteprimaTesto('prima  riga\n\nseconda  riga')).toBe('prima riga seconda riga');
  });

  it('null/undefined: stringa vuota (nessun «null» nel messaggio)', () => {
    expect(anteprimaTesto(null)).toBe('');
    expect(anteprimaTesto(undefined)).toBe('');
    expect(anteprimaTesto('   ')).toBe('');
  });

  it('senza spazi: taglio netto a max caratteri + «…»; a max esatti non taglia', () => {
    const s61 = 'a'.repeat(61);
    expect(anteprimaTesto(s61, 60)).toBe('a'.repeat(60) + '…');
    const s60 = 'b'.repeat(60);
    expect(anteprimaTesto(s60, 60)).toBe(s60);
  });
});

function clearServices() {
  delete window.SB.services;
  delete window.SB.db;
}

// ── saveCard (via executeDelCom → saveCard) ────────────────────────────────
describe('saveCard: routing (via executeDelCom)', () => {
  function comCtx(over = {}) {
    return Object.assign(
      {
        cards: [{ id: 'c1', titolo: 'Titolo', commenti: [{ id: 'cm1' }] }],
        onOptimistic: vi.fn(),
      },
      over
    );
  }

  it('senza ordine e con createCardWithOrder → lo usa (e NON fbSave)', () => {
    const createCardWithOrder = vi.fn().mockResolvedValue({ ok: true });
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    window.SB.services = { createCardWithOrder: createCardWithOrder };
    const handlers = createAppHandlers(comCtx({ fbSave: fbSave }));
    // executeDelCom costruisce la card SENZA ordine → saveCard → createCardWithOrder
    handlers.executeDelCom('c1', 'cm1');
    expect(createCardWithOrder).toHaveBeenCalledTimes(1);
    expect(fbSave).not.toHaveBeenCalled();
  });

  it('con cardServices.saveCard → lo preferisce a fbSave', () => {
    const svcSave = vi.fn().mockResolvedValue({ ok: true });
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    window.SB.services = { saveCard: svcSave };
    const handlers = createAppHandlers(
      comCtx({ cards: [{ id: 'c1', titolo: 'T', ordine: 1, commenti: [{ id: 'cm1' }] }], fbSave: fbSave })
    );
    handlers.executeDelCom('c1', 'cm1');
    expect(svcSave).toHaveBeenCalledTimes(1);
    expect(fbSave).not.toHaveBeenCalled();
  });

  it('senza servizi → fallback a fbSave del ctx', () => {
    clearServices();
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    const handlers = createAppHandlers(
      comCtx({ cards: [{ id: 'c1', titolo: 'T', ordine: 1, commenti: [{ id: 'cm1' }] }], fbSave: fbSave })
    );
    handlers.executeDelCom('c1', 'cm1');
    expect(fbSave).toHaveBeenCalledTimes(1);
  });

  it('senza servizi né fbSave → scrittura diretta su db (window.SB.db)', () => {
    clearServices();
    const setMock = vi.fn().mockResolvedValue({});
    window.SB.db = { collection: () => ({ doc: () => ({ set: setMock }) }) };
    const handlers = createAppHandlers(
      comCtx({ cards: [{ id: 'c1', titolo: 'T', ordine: 1, commenti: [{ id: 'cm1' }] }] })
    );
    handlers.executeDelCom('c1', 'cm1');
    expect(setMock).toHaveBeenCalledTimes(1);
  });
});

// ── updateCard (via toggleLike) ────────────────────────────────────────────
describe('updateCard: routing (via toggleLike)', () => {
  function likeCtx(over = {}) {
    var myLikes = { current: new Set() };
    return Object.assign(
      {
        cards: [{ id: 'c1', likes: 0, likesBy: [], reazioni: {} }],
        myLikes: myLikes,
        myName: () => 'Prof Test',
        user: { uid: 'u1', role: 'prof' },
        onOptimistic: vi.fn(),
        showToast: vi.fn(),
        setLikeAnimCard: vi.fn(),
      },
      over
    );
  }

  it('con cardServices.updateCard → delega senza toccare db', async () => {
    const svcUpdate = vi.fn().mockResolvedValue({ ok: true });
    const updateMock = vi.fn();
    window.SB.services = { updateCard: svcUpdate };
    window.SB.db = { collection: () => ({ doc: () => ({ update: updateMock }) }) };
    const handlers = createAppHandlers(likeCtx());
    await handlers.toggleLike('c1');
    expect(svcUpdate).toHaveBeenCalledTimes(1);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('update diretto fallisce → fallback a fbSave con la card completa', async () => {
    clearServices();
    const updateMock = vi.fn().mockRejectedValue(new Error('denied'));
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    window.SB.db = { collection: () => ({ doc: () => ({ update: updateMock }) }) };
    const handlers = createAppHandlers(likeCtx({ fbSave: fbSave }));
    await handlers.toggleLike('c1');
    expect(fbSave).toHaveBeenCalledTimes(1); // fallback dopo update fallito
    expect(fbSave.mock.calls[0][0].likes).toBe(1);
    expect(fbSave.mock.calls[0][0].likesBy).toEqual(['Prof Test']);
  });

  it(
    "toggleLike: se anche il fallback `fbSave` fallisce la promise risolve (rejection gestita, non unhandled)",
    async () => {
      clearServices();
      window.SB.db = {
        collection: () => ({ doc: () => ({ update: vi.fn().mockRejectedValue(new Error('denied')) }) }),
      };
      const fbSave = vi.fn().mockRejectedValue(new Error('denied'));
      const handlers = createAppHandlers(likeCtx({ fbSave: fbSave }));
      // Nessun `.catch` nei gestori di click: la promise deve risolvere, non rigettare.
      await expect(handlers.toggleLike('c1')).resolves.toBe(false);
      expect(fbSave).toHaveBeenCalled();
    }
  );

  it('toggleLike: la scrittura negata ANNULLA l overlay ottimistico (niente like fantasma)', async () => {
    clearServices();
    window.SB.db = {
      collection: () => ({ doc: () => ({ update: vi.fn().mockRejectedValue(new Error('denied')) }) }),
    };
    const fbSave = vi.fn().mockRejectedValue(new Error('denied'));
    const onOpt = vi.fn();
    const myLikes = { current: new Set() };
    const handlers = createAppHandlers(likeCtx({ myLikes: myLikes, onOptimistic: onOpt, fbSave: fbSave }));
    await expect(handlers.toggleLike('c1')).resolves.toBe(false);
    // L'overlay si pota solo quando lo snapshot del server converge ai valori del
    // patch: un patch negato non converge mai, quindi va tolto a mano.
    expect(onOpt).toHaveBeenCalledTimes(2);
    expect(onOpt.mock.calls[1][0]).toBe('c1');
    expect(onOpt.mock.calls[1][1]).toBeNull();
    expect(onOpt.mock.calls[1][2]).toEqual([]);
    // Anche myLikes locale va ripristinato (era false prima del click).
    expect(myLikes.current.has('c1')).toBe(false);

    // Verifica il caso inverso: rimozione like fallita → 'c1' resta in myLikes.
    const myLikesRimozione = { current: new Set(['c1']) };
    const handlersRim = createAppHandlers(likeCtx({ myLikes: myLikesRimozione, onOptimistic: onOpt, fbSave: fbSave }));
    await expect(handlersRim.toggleLike('c1')).resolves.toBe(false);
    expect(myLikesRimozione.current.has('c1')).toBe(true);
  });

  it('togglePreferito: se fbFavSave rigetta ripristina preferiti e non mostra toast ok', async () => {
    clearServices();
    const setPreferiti = vi.fn();
    const showToast = vi.fn();
    const fbFavSave = vi.fn().mockRejectedValue(new Error('permission-denied'));
    const handlers = createAppHandlers({
      user: { uid: 'u1', role: 'studente' },
      preferiti: ['c0'],
      setPreferiti: setPreferiti,
      fbFavSave: fbFavSave,
      showToast: showToast,
    });
    handlers.togglePreferito('c1');
    expect(setPreferiti).toHaveBeenCalledWith(['c0', 'c1']);
    await vi.waitFor(() => {
      expect(setPreferiti).toHaveBeenCalledTimes(2);
    });
    expect(setPreferiti).toHaveBeenLastCalledWith(['c0']);
    expect(showToast).not.toHaveBeenCalledWith('Aggiunto ai preferiti ★', 'ok');
  });

  it('update diretto OK → nessun fallback fbSave', async () => {
    clearServices();
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    window.SB.db = { collection: () => ({ doc: () => ({ update: vi.fn().mockResolvedValue({}) }) }) };
    const handlers = createAppHandlers(likeCtx({ fbSave: fbSave }));
    await handlers.toggleLike('c1');
    expect(fbSave).not.toHaveBeenCalled();
  });

  it('toggleLike: secondo click rimuove like (clampato a >= 0 su likesBy.length)', async () => {
    clearServices();
    window.SB.db = { collection: () => ({ doc: () => ({ update: vi.fn().mockResolvedValue({}) }) }) };
    var myLikes = { current: new Set(['c1']) };
    var onOpt = vi.fn();
    const handlers = createAppHandlers(likeCtx({ myLikes: myLikes, onOptimistic: onOpt }));
    await handlers.toggleLike('c1');
    expect(onOpt).toHaveBeenCalledTimes(1);
    expect(onOpt.mock.calls[0][1].likes).toBe(0); // mai negativo: derivato da likesBy.length
    expect(onOpt.mock.calls[0][1].likesBy).toEqual([]);
  });
});

// ── togglePin / toggleVisibile: scritture ottimistiche chiuse e annullabili ──
// Erano in AppProvider dentro `try { fbSave(...) } catch {}`: un try/catch
// SINCRONO non prende una rejection, quindi la promise restava senza gestore
// (vitest esce con 1) e la card restava fissata in cima anche quando Firestore
// aveva negato la scrittura.
describe('togglePin / toggleVisibile', () => {
  function pinCtx(over = {}) {
    return Object.assign(
      {
        cards: [{ id: 'c1', titolo: 'T', pinned: false, visibile: true }],
        user: { uid: 'u1', role: 'prof' },
        onOptimistic: vi.fn(),
        showToast: vi.fn(),
      },
      over
    );
  }

  it('togglePin: applica il fissaggio in modo ottimistico e attende la scrittura', async () => {
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    const onOpt = vi.fn();
    const handlers = createAppHandlers(pinCtx({ fbSave: fbSave, onOptimistic: onOpt }));
    await expect(handlers.togglePin('c1')).resolves.toBe(true);
    expect(fbSave.mock.calls[0][0].pinned).toBe(true);
    expect(onOpt).toHaveBeenCalledTimes(1);
    expect(onOpt.mock.calls[0][1].pinned).toBe(true);
    expect(onOpt.mock.calls[0][2]).toEqual(['pinned']);
  });

  it('togglePin: se Firestore nega, l overlay viene annullato e la promise risolve', async () => {
    const fbSave = vi.fn().mockRejectedValue(Object.assign(new Error('negato'), { code: 'permission-denied' }));
    const onOpt = vi.fn();
    const handlers = createAppHandlers(pinCtx({ fbSave: fbSave, onOptimistic: onOpt }));
    await expect(handlers.togglePin('c1')).resolves.toBe(false);
    expect(onOpt).toHaveBeenCalledTimes(2);
    expect(onOpt.mock.calls[1][0]).toBe('c1');
    expect(onOpt.mock.calls[1][1]).toBeNull();
  });

  it('togglePin: una card inesistente non scrive niente', async () => {
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    const handlers = createAppHandlers(pinCtx({ cards: [], fbSave: fbSave }));
    await expect(handlers.togglePin('c9')).resolves.toBe(false);
    expect(fbSave).not.toHaveBeenCalled();
  });

  it('toggleVisibile: nasconde la card e ferma la propagazione del clic', async () => {
    const fbSave = vi.fn().mockResolvedValue({ ok: true });
    const handlers = createAppHandlers(pinCtx({ fbSave: fbSave }));
    const e = { stopPropagation: vi.fn() };
    await expect(handlers.toggleVisibile({ id: 'c1', visibile: true }, e)).resolves.toBe(true);
    expect(e.stopPropagation).toHaveBeenCalledTimes(1);
    expect(fbSave.mock.calls[0][0].visibile).toBe(false);
  });

  it('toggleVisibile: una scrittura negata risolve (nessuna rejection non gestita)', async () => {
    const fbSave = vi.fn().mockRejectedValue(new Error('permission-denied'));
    const handlers = createAppHandlers(pinCtx({ fbSave: fbSave }));
    const e = { stopPropagation: vi.fn() };
    await expect(handlers.toggleVisibile({ id: 'c1', visibile: true }, e)).resolves.toBe(false);
  });
});

// ── vote / toggleReazione ──────────────────────────────────────────────────
describe('vote / toggleReazione', () => {
  it('vote: rimuove il voto dell utente dall opzione e lo aggiunge a quella cliccata', async () => {
    clearServices();
    var ctx = {
      cards: [
        {
          id: 'c1',
          opzioni: [
            { id: 'o1', voti: ['Altro'] },
            { id: 'o2', voti: [] },
          ],
        },
      ],
      myLikes: { current: new Set() },
      myName: () => 'Mario',
      user: { uid: 'u1', role: 'studente' },
      onOptimistic: vi.fn(),
      showToast: vi.fn(),
      setLikeAnimCard: vi.fn(),
    };
    window.SB.db = { collection: () => ({ doc: () => ({ update: vi.fn().mockResolvedValue({}) }) }) };
    const handlers = createAppHandlers(ctx);
    await handlers.vote('c1', 'o1');
    expect(ctx.showToast).toHaveBeenCalledWith('Voto registrato ✓', 'ok');
    // o1: 'Altro' resta (utente diverso), Mario viene aggiunto
    expect(ctx.onOptimistic.mock.calls[0][1].opzioni[0].voti).toEqual(['Altro', 'Mario']);
  });

  it(
    "vote: il toast non compare prima che la scrittura sia confermata (niente conferme a vuoto)",
    async () => {
      clearServices();
      var risolvi: any;
      var update = vi.fn().mockReturnValue(
        new Promise(function (r) {
          risolvi = r;
        })
      );
      var ctx = {
        cards: [{ id: 'c1', opzioni: [{ id: 'o1', voti: [] }, { id: 'o2', voti: [] }] }],
        myLikes: { current: new Set() },
        myName: () => 'Mario',
        user: { uid: 'u1', role: 'studente' },
        onOptimistic: vi.fn(),
        showToast: vi.fn(),
        setLikeAnimCard: vi.fn(),
      };
      window.SB.db = { collection: () => ({ doc: () => ({ update: update }) }) };
      const handlers = createAppHandlers(ctx);
      var p = handlers.vote('c1', 'o1');
      expect(ctx.showToast).not.toHaveBeenCalledWith('Voto registrato ✓', 'ok');
      risolvi({});
      await p;
      expect(ctx.showToast).toHaveBeenCalledWith('Voto registrato ✓', 'ok');
    }
  );

  it(
    "vote: scrittura negata → nessun «Voto registrato ✓» e nessuna rejection",
    async () => {
      clearServices();
      var ctx = {
        cards: [{ id: 'c1', opzioni: [{ id: 'o1', voti: [] }] }],
        myLikes: { current: new Set() },
        myName: () => 'Mario',
        user: { uid: 'u1', role: 'studente' },
        onOptimistic: vi.fn(),
        showToast: vi.fn(),
        setLikeAnimCard: vi.fn(),
        fbSave: vi.fn().mockRejectedValue(new Error('denied')),
      };
      window.SB.db = {
        collection: () => ({ doc: () => ({ update: vi.fn().mockRejectedValue(new Error('denied')) }) }),
      };
      const handlers = createAppHandlers(ctx);
      await expect(handlers.vote('c1', 'o1')).resolves.toBeUndefined();
      expect(ctx.showToast).not.toHaveBeenCalledWith('Voto registrato ✓', 'ok');
    }
  );

  it('vote: la scrittura negata toglie il voto ottimistico (lo studente non resta con un voto fantasma)', async () => {
    clearServices();
    var ctx = {
      cards: [{ id: 'c1', opzioni: [{ id: 'o1', voti: [] }, { id: 'o2', voti: [] }] }],
      myLikes: { current: new Set() },
      myName: () => 'Mario',
      user: { uid: 'u1', role: 'studente' },
      onOptimistic: vi.fn(),
      showToast: vi.fn(),
      setLikeAnimCard: vi.fn(),
      fbSave: vi.fn().mockRejectedValue(new Error('denied')),
    };
    window.SB.db = {
      collection: () => ({ doc: () => ({ update: vi.fn().mockRejectedValue(new Error('denied')) }) }),
    };
    const handlers = createAppHandlers(ctx);
    await handlers.vote('c1', 'o1');
    expect(ctx.showToast).not.toHaveBeenCalledWith('Voto registrato ✓', 'ok');
    expect(ctx.onOptimistic).toHaveBeenCalledTimes(2);
    expect(ctx.onOptimistic.mock.calls[1][1]).toBeNull();
  });

  it('vote: senza getUser (logout) → no-op', async () => {
    clearServices();
    var ctx = {
      cards: [{ id: 'c1', opzioni: [{ id: 'o1', voti: [] }] }],
      myLikes: { current: new Set() },
      myName: () => 'Mario',
      user: null,
      onOptimistic: vi.fn(),
      showToast: vi.fn(),
      setLikeAnimCard: vi.fn(),
    };
    const handlers = createAppHandlers(ctx);
    await handlers.vote('c1', 'o1');
    expect(ctx.onOptimistic).not.toHaveBeenCalled();
  });

  it('toggleReazione: aggiunge e rimuove emoji', async () => {
    clearServices();
    window.SB.db = { collection: () => ({ doc: () => ({ update: vi.fn().mockResolvedValue({}) }) }) };
    var ctx = {
      cards: [{ id: 'c1', reazioni: {} }],
      myLikes: { current: new Set() },
      myName: () => 'Mario',
      user: { uid: 'u1', role: 'studente' },
      onOptimistic: vi.fn(),
      showToast: vi.fn(),
      setLikeAnimCard: vi.fn(),
    };
    var handlers = createAppHandlers(ctx);
    await handlers.toggleReazione('c1', '🤔');
    expect(ctx.onOptimistic.mock.calls[0][1].reazioni['🤔']).toEqual(['Mario']);
    // secondo click → rimuove
    ctx.cards[0].reazioni = ctx.onOptimistic.mock.calls[0][1].reazioni;
    await handlers.toggleReazione('c1', '🤔');
    expect(ctx.onOptimistic.mock.calls[1][1].reazioni['🤔']).toEqual([]);
  });
});

// ── executeDelReply / executeDelCom ────────────────────────────────────────
describe('executeDelReply / executeDelCom', () => {
  it('executeDelReply rimuove la risposta dal thread giusto', async () => {
    clearServices();
    const fbSave = vi.fn().mockResolvedValue({});
    const ctx = {
      cards: [
        {
          id: 'c1',
          commenti: [
            {
              id: 'cm1',
              risposte: [
                { id: 'r1', testo: 'da rimuovere' },
                { id: 'r2', testo: 'resta' },
              ],
            },
          ],
        },
      ],
      onOptimistic: vi.fn(),
      fbSave: fbSave,
    };
    const handlers = createAppHandlers(ctx);
    await handlers.executeDelReply('cm1', 'r1', 'c1');
    var next = ctx.onOptimistic.mock.calls[0][1];
    expect(next.commenti[0].risposte.map((r) => r.id)).toEqual(['r2']);
  });

  it('executeDelCom rimuove il commento dalla card', async () => {
    clearServices();
    const ctx = {
      cards: [{ id: 'c1', commenti: [{ id: 'cm1' }, { id: 'cm2' }] }],
      onOptimistic: vi.fn(),
      fbSave: vi.fn().mockResolvedValue({}),
    };
    const handlers = createAppHandlers(ctx);
    await handlers.executeDelCom('c1', 'cm1');
    expect(ctx.onOptimistic.mock.calls[0][1].commenti.map((c) => c.id)).toEqual(['cm2']);
  });

  // Il commento eliminato è un OVERLAY: si pota solo quando lo snapshot converge
  // ai valori del patch, e una scrittura negata non converge mai. Senza
  // l'annullamento il commento restava sparito dalla card fino al reload, cioè una
  // UI che dice "eliminato" per un'eliminazione che Firestore non ha.
  it('executeDelCom: la scrittura negata annulla l overlay (il commento non resta sparito)', async () => {
    clearServices();
    const ctx = {
      cards: [{ id: 'c1', commenti: [{ id: 'cm1' }, { id: 'cm2' }] }],
      onOptimistic: vi.fn(),
      fbSave: vi.fn().mockRejectedValue(new Error('denied')),
    };
    const handlers = createAppHandlers(ctx);
    await expect(handlers.executeDelCom('c1', 'cm1')).resolves.toBe(false);
    expect(ctx.onOptimistic).toHaveBeenCalledTimes(2);
    expect(ctx.onOptimistic.mock.calls[1]).toEqual(['c1', null, []]);
  });

  it('executeDelReply: la scrittura negata annulla l overlay della risposta', async () => {
    clearServices();
    const ctx = {
      cards: [{ id: 'c1', commenti: [{ id: 'cm1', risposte: [{ id: 'r1' }, { id: 'r2' }] }] }],
      onOptimistic: vi.fn(),
      fbSave: vi.fn().mockRejectedValue(Object.assign(new Error('negato'), { code: 'permission-denied' })),
    };
    const handlers = createAppHandlers(ctx);
    await expect(handlers.executeDelReply('cm1', 'r1', 'c1')).resolves.toBe(false);
    expect(ctx.onOptimistic).toHaveBeenCalledTimes(2);
    expect(ctx.onOptimistic.mock.calls[1]).toEqual(['c1', null, []]);
  });

  it('una card senza commenti non fa esplodere l eliminazione', async () => {
    clearServices();
    const ctx = {
      cards: [{ id: 'c1' }],
      onOptimistic: vi.fn(),
      fbSave: vi.fn().mockResolvedValue({}),
    };
    const handlers = createAppHandlers(ctx);
    await expect(handlers.executeDelCom('c1', 'cm1')).resolves.toBe(true);
    expect(ctx.onOptimistic.mock.calls[0][1].commenti).toEqual([]);
  });
});

// ── ammonisci ──────────────────────────────────────────────────────────────
describe('ammonisci (gating prof e lunghezza)', () => {
  it('non-prof → no-op (nessun salvataggio)', async () => {
    const handlers = createAppHandlers({ isProf: false, showToast: vi.fn() });
    var r = handlers.ammonisci('c1', 'cm1', 'Studente', 'motivo');
    expect(r).toBeUndefined();
  });

  it('motivazione > 300 caratteri → toast warn, nessuna scrittura', () => {
    const showToast = vi.fn();
    const dbSpy = vi.fn();
    window.SB.db = { collection: dbSpy };
    const handlers = createAppHandlers({ isProf: true, showToast: showToast });
    handlers.ammonisci('c1', 'cm1', 'Studente', 'x'.repeat(301));
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/300/), 'warn');
    expect(dbSpy).not.toHaveBeenCalled();
  });

  it('prof con cardServices.addAmmonizione → delega e chiude la modale', async () => {
    const addAmm = vi.fn().mockResolvedValue({});
    window.SB.services = { addAmmonizione: addAmm };
    const setShowAmm = vi.fn();
    const handlers = createAppHandlers({ isProf: true, showToast: vi.fn(), setShowAmm: setShowAmm });
    await handlers.ammonisci('c1', 'cm1', 'Studente', 'motivo valido');
    expect(addAmm).toHaveBeenCalledTimes(1);
    expect(addAmm.mock.calls[0][0]).toBe('Studente');
    expect(addAmm.mock.calls[0][1].motivazione).toBe('motivo valido');
    expect(setShowAmm).toHaveBeenCalledWith(null);
  });
});

// ── classi: addClasseCustom / removeClasseCustom / apriRinomina ────────────
describe('addClasseCustom / removeClasseCustom', () => {
  function classiCtx(over = {}) {
    return Object.assign(
      {
        CLASSI_LIST: ['1A', '1B'],
        classiCustom: [],
        classiNascoste: [],
        newClasseInput: '3AI',
        setClassiCustom: vi.fn(),
        setClassiNascoste: vi.fn(),
        setAddingClasse: vi.fn(),
        setNewClasseInput: vi.fn(),
        fbClassiSave: vi.fn().mockResolvedValue({}),
        fbNascosteSave: vi.fn().mockResolvedValue({}),
        showToast: vi.fn(),
      },
      over
    );
  }

  it('addClasseCustom: input vuoto → no-op', () => {
    const handlers = createAppHandlers(classiCtx({ newClasseInput: '  ' }));
    handlers.addClasseCustom();
    expect(handlers).toBeTruthy(); // non lancia
  });

  it('addClasseCustom: classe già in lista → chiude e pulisce senza salvare', () => {
    const ctx = classiCtx({ newClasseInput: '1B' });
    const handlers = createAppHandlers(ctx);
    handlers.addClasseCustom();
    expect(ctx.setAddingClasse).toHaveBeenCalledWith(false);
    expect(ctx.setNewClasseInput).toHaveBeenCalledWith('');
    expect(ctx.setClassiCustom).not.toHaveBeenCalled();
  });

  it('addClasseCustom: classe PREDEFINITA nascosta → la ri-mostra (classiNascoste)', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    // NB: CLASSI_LIST NON contiene '1A' (è nascosta) — altrimenti l'early return
    // "già in lista" prenderebbe il sopravvento.
    const ctx = classiCtx({ newClasseInput: '1A', classiNascoste: ['1A', '2A'], CLASSI_LIST: ['1B'] });
    const handlers = createAppHandlers(ctx);
    handlers.addClasseCustom();
    expect(ctx.setClassiNascoste).toHaveBeenCalledWith(['2A']);
    expect(ctx.fbNascosteSave).toHaveBeenCalledWith(['2A']);
    expect(ctx.setClassiCustom).not.toHaveBeenCalled();
  });

  it('addClasseCustom: classe CUSTOM nuova → aggiunta e salvata', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = classiCtx({ newClasseInput: '3AI' });
    const handlers = createAppHandlers(ctx);
    handlers.addClasseCustom();
    expect(ctx.setClassiCustom).toHaveBeenCalledWith(['3AI']);
    expect(ctx.fbClassiSave).toHaveBeenCalledWith(['3AI']);
    expect(ctx.setAddingClasse).toHaveBeenCalledWith(false);
  });

  it('removeClasseCustom: PREDEFINITA → la nasconde (classiNascoste)', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = classiCtx({ classiNascoste: [] });
    const handlers = createAppHandlers(ctx);
    handlers.removeClasseCustom('1A');
    expect(ctx.setClassiNascoste).toHaveBeenCalledWith(['1A']);
    expect(ctx.fbNascosteSave).toHaveBeenCalledWith(['1A']);
  });

  it('removeClasseCustom: CUSTOM → tolta dalla lista custom', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = classiCtx({ classiCustom: ['3AI', '4BI'] });
    const handlers = createAppHandlers(ctx);
    handlers.removeClasseCustom('3AI');
    expect(ctx.setClassiCustom).toHaveBeenCalledWith(['4BI']);
    expect(ctx.fbClassiSave).toHaveBeenCalledWith(['4BI']);
  });

  it('apriRinomina: imposta classe, input e resetta la conferma', () => {
    const ctx = {
      setRinominaClasse: vi.fn(),
      setRinominaInput: vi.fn(),
      setRinominaConferma: vi.fn(),
    };
    const handlers = createAppHandlers(ctx);
    handlers.apriRinomina('2A');
    expect(ctx.setRinominaClasse).toHaveBeenCalledWith('2A');
    expect(ctx.setRinominaInput).toHaveBeenCalledWith('2A');
    expect(ctx.setRinominaConferma).toHaveBeenCalledWith(false);
  });
});

// ── eseguiRinomina ─────────────────────────────────────────────────────────
function rinCtx(over = {}) {
  const db = {
    collection: (name) => ({
      where: () => ({
        get: () =>
          Promise.resolve({
            forEach: (cb) =>
              Object.entries({
                stud1: { classiPerAnno: { '2026/2027': '1A' }, classe: '1A' },
              }).forEach(([id, data]) => cb({ id, data: () => data, ref: { update: vi.fn().mockResolvedValue({}) } })),
          }),
      }),
    }),
  };
  return Object.assign(
    {
      rinominaClasse: '1A',
      rinominaInput: '1AX',
      rinominaConferma: true,
      classiNascoste: [],
      classiCustom: [],
      setClassiNascoste: vi.fn(),
      setClassiCustom: vi.fn(),
      setRinominaClasse: vi.fn(),
      setRinominaConferma: vi.fn(),
      fbNascosteSave: vi.fn().mockResolvedValue({}),
      fbClassiSave: vi.fn().mockResolvedValue({}),
      fbSave: vi.fn().mockResolvedValue({}),
      cards: [{ id: 'c1', classi: ['1A'] }],
      annoScolastico: '2026/2027',
      showToast: vi.fn(),
      _db: db,
    },
    over
  );
}

describe('eseguiRinomina', () => {
  it('nuovo nome vuoto o identico → chiude senza salvare', () => {
    const ctx = rinCtx({ rinominaInput: '1A' });
    window.SB.db = ctx._db;
    const handlers = createAppHandlers(ctx);
    handlers.eseguiRinomina();
    expect(ctx.setRinominaClasse).toHaveBeenCalledWith(null);
    expect(ctx.fbClassiSave).not.toHaveBeenCalled();
  });

  it('senza conferma → chiede conferma e si ferma', () => {
    const ctx = rinCtx({ rinominaConferma: false });
    const handlers = createAppHandlers(ctx);
    handlers.eseguiRinomina();
    expect(ctx.setRinominaConferma).toHaveBeenCalledWith(true);
    expect(ctx.fbClassiSave).not.toHaveBeenCalled();
  });

  it('PREDEFINITA → CUSTOM: nasconde la vecchia, aggiunge la nuova, aggiorna card e studenti', async () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = rinCtx();
    window.SB.db = ctx._db;
    const handlers = createAppHandlers(ctx);
    handlers.eseguiRinomina();
    expect(ctx.setClassiNascoste).toHaveBeenCalledWith(['1A']);
    expect(ctx.setClassiCustom).toHaveBeenCalledWith(['1AX']);
    expect(ctx.fbNascosteSave).toHaveBeenCalledWith(['1A']);
    expect(ctx.fbClassiSave).toHaveBeenCalledWith(['1AX']);
    expect(ctx.fbSave).toHaveBeenCalledWith(expect.objectContaining({ classi: ['1AX'] }));
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.setRinominaClasse).toHaveBeenCalledWith(null);
    expect(ctx.setRinominaConferma).toHaveBeenCalledWith(false);
  });

  it('CUSTOM → PREDEFINITA: tolta da custom, la nuova ri-mostrata (nascoste)', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = rinCtx({ rinominaClasse: '1AX', rinominaInput: '1A', classiCustom: ['1AX'] });
    const handlers = createAppHandlers(ctx);
    handlers.eseguiRinomina();
    // la nuova '1A' è predefinita → esce da classiCustom e via dalle nascoste
    expect(ctx.setClassiCustom).toHaveBeenCalledWith([]);
    expect(ctx.setClassiNascoste).toHaveBeenCalledWith([]);
  });

  it('CUSTOM → CUSTOM: rinominata in lista', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = rinCtx({ rinominaClasse: '1AX', rinominaInput: '1BZ', classiCustom: ['1AX'] });
    const handlers = createAppHandlers(ctx);
    handlers.eseguiRinomina();
    expect(ctx.setClassiCustom).toHaveBeenCalledWith(['1BZ']);
  });

  it('rinomina: `classiEscluse` e i commenti seguono il nuovo nome come `classi`', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = rinCtx({
      cards: [
        { id: 'c1', classi: ['1A'] },
        { id: 'c2', classi: ['TUTTE'], classiEscluse: ['1A'] },
        { id: 'c3', classi: ['1B'], classiEscluse: ['2A'] },
        {
          id: 'c4',
          classi: ['TUTTE'],
          commenti: [
            { id: 'm1', classe: '1A', risposte: [{ id: 'r1', classe: '1A' }] },
            { id: 'm2', classe: '1B' },
          ],
        },
      ],
    });
    window.SB.db = ctx._db;
    createAppHandlers(ctx).eseguiRinomina();
    // Solo le card che nominano la vecchia classe vengono riscritte.
    expect(ctx.fbSave).toHaveBeenCalledTimes(3);
    expect(ctx.fbSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1', classi: ['1AX'] }));
    // La card resta per TUTTE, ma l'esclusione non deve più nominare 1A: dopo la
    // rinomina quella classe non esiste, e l'esclusione tornerebbe a valere per gli
    // stessi studenti (ora 1AX) o per una futura 1A ricreata.
    expect(ctx.fbSave).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c2', classi: ['TUTTE'], classiEscluse: ['1AX'] })
    );
    // Anche le discussioni: la 1AX deve continuare a vedere i propri commenti, e
    // le risposte (che ereditano la classe del padre) seguono il padre.
    expect(ctx.fbSave).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'c4',
        commenti: [
          { id: 'm1', classe: '1AX', risposte: [{ id: 'r1', classe: '1AX' }] },
          { id: 'm2', classe: '1B' },
        ],
      })
    );
  });

  it('rinomina: non riscrive le card degli anni passati', () => {
    window.SB.CLASSI_DEFAULT = ['1A', '1B'];
    const ctx = rinCtx({
      cards: [
        // La 1A del 2025/26 non è la 1A del 2026/27: riscriverla falserebbe il
        // record storico (e i suoi commenti si vedrebbero dalla classe sbagliata).
        { id: 'old', classi: ['1A'], annoScolastico: '2025/2026' },
        { id: 'cur', classi: ['1A'], annoScolastico: '2026/2027' },
        // Card senza anno: legacy, `cards.ts` la mostra nell'anno corrente.
        { id: 'legacy', classi: ['1A'] },
      ],
    });
    window.SB.db = ctx._db;
    createAppHandlers(ctx).eseguiRinomina();
    expect(ctx.fbSave).toHaveBeenCalledTimes(2);
    expect(ctx.fbSave).not.toHaveBeenCalledWith(expect.objectContaining({ id: 'old' }));
    expect(ctx.fbSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'cur', classi: ['1AX'] }));
    expect(ctx.fbSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'legacy', classi: ['1AX'] }));
  });

  it(
    "card non salvata: la promise rifiutata di `fbSave` è gestita (in test: nessuna unhandled)",
    async () => {
      window.SB.CLASSI_DEFAULT = ['1A', '1B'];
      const ctx = rinCtx({
        cards: [{ id: 'c1', classi: ['1A'] }],
        fbSave: vi.fn().mockRejectedValue(new Error('denied')),
      });
      window.SB.db = ctx._db;
      createAppHandlers(ctx).eseguiRinomina();
      // `fbSave` mostra già il toast d'errore: qui conta solo che la rejection
      // non resti senza gestore (la guardia di `test-setup` la attribuirebbe a
      // questo test, facendo uscire vitest con 1).
      await new Promise((r) => setTimeout(r, 0));
      expect(ctx.fbSave).toHaveBeenCalled();
    }
  );
});

// ── togglePreferito ────────────────────────────────────────────────────────
describe('togglePreferito', () => {
  it('aggiunge e rimuove dai preferiti con salvataggio e toast', async () => {
    const fbFavSave = vi.fn().mockResolvedValue({});
    const showToast = vi.fn();
    const setPreferiti = vi.fn();
    // ctx è l'oggetto mutabile: gli handler rileggono ctx.preferiti a ogni call,
    // quindi il setter deve aggiornare la PROPRIETÀ dello stesso oggetto.
    const ctx: any = {
      preferiti: [],
      setPreferiti: (next: any) => {
        ctx.preferiti = next;
        setPreferiti(next);
      },
      fbFavSave: fbFavSave,
      showToast: showToast,
      user: { uid: 'u1' },
    };
    const handlers = createAppHandlers(ctx);
    handlers.togglePreferito('c1');
    expect(setPreferiti).toHaveBeenCalledWith(['c1']);
    expect(fbFavSave).toHaveBeenCalledWith('u1', ['c1']);
    // Il toast aspetta la PROMESSA della scrittura: prima confermava "Aggiunto"
    // mentre il salvataggio era ancora in corso, quindi se Firestore negava la
    // stella restava accesa e il preferito spariva al reload.
    expect(showToast).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith('Aggiunto ai preferiti ★', 'ok'));

    handlers.togglePreferito('c1');
    expect(setPreferiti).toHaveBeenLastCalledWith([]);
    await vi.waitFor(() => expect(showToast).toHaveBeenLastCalledWith('Rimosso dai preferiti', 'ok'));
  });

  // Il caso che la regola "il toast aspetta la promessa" protegge davvero: se la
  // scrittura viene negata, l'utente NON deve vedere il messaggio di successo.
  // fbFavSave ha già il proprio safety-net che mostra l'errore, quindi qui il
  // catch serve solo a non duplicarlo.
  it('scrittura negata → nessun toast di successo (l utente non viene ingannato)', async () => {
    const fbFavSave = vi.fn().mockRejectedValue(Object.assign(new Error('no'), { code: 'permission-denied' }));
    const showToast = vi.fn();
    const ctx: any = {
      preferiti: [],
      setPreferiti: vi.fn(),
      fbFavSave: fbFavSave,
      showToast: showToast,
      user: { uid: 'u1' },
    };
    const handlers = createAppHandlers(ctx);
    handlers.togglePreferito('c1');
    await new Promise((r) => setTimeout(r, 0));
    expect(showToast).not.toHaveBeenCalledWith('Aggiunto ai preferiti ★', 'ok');
  });
});

// ── notifiche di addCom / addReply (studente → prof) ───────────────────────
describe('addCom/addReply: notifiche', () => {
  function notifDb() {
    return {
      collection: (name) => ({
        // saveCard scrive su cards/{id} quando non ci sono servizi/fbSave
        doc: () => ({ set: vi.fn().mockResolvedValue({}) }),
        where: () => ({
          get: () =>
            Promise.resolve({
              forEach: (cb) => cb({ id: 'prof1', data: () => ({ role: 'prof' }) }),
            }),
        }),
        get: () =>
          Promise.resolve({
            forEach: (cb) =>
              cb({ id: 'prof1', data: () => ({ displayName: 'Prof Rossi' }) }),
          }),
      }),
    };
  }

  it('addCom da studente → notifica i prof e la classe, pulisce l input', async () => {
    window.SB.notifyUser = vi.fn();
    window.SB.notifyClasse = vi.fn();
    const db = notifDb();
    window.SB.db = db;
    window.db = db;
    const setNc = vi.fn();
    const ctx = {
      cards: [{ id: 'c1', titolo: 'T', classi: ['3AI'], annoScolastico: '2026/2027', commenti: [] }],
      showCard: { id: 'c1' },
      nc: { testo: 'Ciao prof' },
      user: { uid: 'stud1', role: 'studente' },
      myName: () => 'Luca',
      setNc: setNc,
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    };
    const handlers = createAppHandlers(ctx);
    handlers.addCom();
    await new Promise((r) => setTimeout(r, 0));
    expect(window.SB.notifyUser).toHaveBeenCalledWith(
      'prof1',
      expect.objectContaining({ tipo: 'risposta', cardId: 'c1' })
    );
    expect(window.SB.notifyClasse).toHaveBeenCalledWith(expect.objectContaining({ classi: ['3AI'] }));
    // Il messaggio porta l'ANTEPRIMA del commento, non solo il titolo della card:
    // chi riceve capisce subito se vale l'apertura.
    expect(window.SB.notifyUser).toHaveBeenCalledWith(
      'prof1',
      expect.objectContaining({ msg: 'Luca ha commentato: Ciao prof' })
    );
    expect(window.SB.notifyClasse).toHaveBeenCalledWith(
      expect.objectContaining({ msg: 'Luca ha commentato: Ciao prof' })
    );
    expect(setNc).toHaveBeenCalledWith({ testo: '' });
  });

  // Una proposta esiste solo per il docente (`cards.ts` non la mostra agli
  // studenti): «il prof ha commentato» alla classe sarebbe un invito ad aprire
  // una card che per lei non esiste. Le notifiche ai prof restano: anche su una
  // proposta il docente vuole sapere che è arrivato un commento.
  it('addCom su una proposta non fa fan-out alla classe', async () => {
    window.SB.notifyUser = vi.fn();
    window.SB.notifyClasse = vi.fn();
    const db = notifDb();
    window.SB.db = db;
    window.db = db;
    const ctx = {
      cards: [{ id: 'p1', titolo: 'Proposta', classi: ['3AI'], proposta: true, commenti: [] }],
      showCard: { id: 'p1' },
      nc: { testo: 'Aggiungi le fonti' },
      user: { uid: 'prof1', role: 'prof' },
      myName: () => 'Prof Rossi',
      setNc: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    };
    createAppHandlers(ctx).addCom();
    await new Promise((r) => setTimeout(r, 0));
    expect(window.SB.notifyClasse).not.toHaveBeenCalled();
  });

  // Una card nascosta è stata tolta dalla bacheca dal docente: la classe non deve
  // ricevere l'avviso di una risposta a un thread che non può aprire.
  it('addReply su una card nascosta non fa fan-out alla classe', async () => {
    window.SB.notifyUser = vi.fn();
    window.SB.notifyClasse = vi.fn();
    const db = notifDb();
    window.SB.db = db;
    window.db = db;
    const ctx = {
      cards: [
        {
          id: 'c1',
          titolo: 'Nascosta',
          classi: ['3AI'],
          visibile: false,
          commenti: [{ id: 'cm1', risposte: [] }],
        },
      ],
      showCard: { id: 'c1' },
      replyTesto: 'Ci penso io',
      user: { uid: 'stud1', role: 'studente' },
      myName: () => 'Luca',
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    };
    createAppHandlers(ctx).addReply('cm1');
    await new Promise((r) => setTimeout(r, 0));
    expect(window.SB.notifyClasse).not.toHaveBeenCalled();
  });

  // Card «tutte tranne la 3A»: lo studente della 3A non la vede in bacheca, quindi
  // non deve ricevere nemmeno l'avviso del commento. `classiEscluse` esisteva già
  // in `notifyClasse` (e `annunciaClasse` la passava da sempre): il fan-out dei
  // commenti no, e l'avviso lo invitava ad aprire una card che per lui non esiste.
  it('addCom passa le classi escluse al fan-out alla classe', async () => {
    window.SB.notifyUser = vi.fn();
    window.SB.notifyClasse = vi.fn();
    const db = notifDb();
    window.SB.db = db;
    window.db = db;
    const ctx = {
      cards: [{ id: 'c1', titolo: 'T', classi: ['TUTTE'], classiEscluse: ['3AI'], commenti: [] }],
      showCard: { id: 'c1' },
      nc: { testo: 'Ciao' },
      user: { uid: 'stud1', role: 'studente' },
      myName: () => 'Luca',
      setNc: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    };
    createAppHandlers(ctx).addCom();
    await new Promise((r) => setTimeout(r, 0));
    expect(window.SB.notifyClasse).toHaveBeenCalledWith(
      expect.objectContaining({ classi: ['TUTTE'], classiEscluse: ['3AI'] })
    );
  });

  it('addCom senza user o con testo vuoto → no-op', () => {
    window.SB.notifyUser = vi.fn();
    const handlers = createAppHandlers({ cards: [], nc: { testo: '' }, user: null, showToast: vi.fn(), setNc: vi.fn() });
    handlers.addCom();
    expect(window.SB.notifyUser).not.toHaveBeenCalled();
  });

  // Il commento inviato è un OVERLAY come il like e la cancellazione: si pota solo
  // quando lo snapshot converge ai valori del patch, e una scrittura negata non
  // converge mai. Senza l'annullamento il commento respinto resterebbe sullo
  // schermo per sempre, con il toast rosso che dice il contrario.
  it('addCom: la scrittura negata annulla l overlay e non svuota il campo', async () => {
    clearServices();
    var rifiuta: any;
    const ctx = {
      cards: [{ id: 'c1', titolo: 'T', commenti: [] }],
      showCard: { id: 'c1' },
      nc: { testo: 'Non deve restare' },
      user: { uid: 'stud1', role: 'studente' },
      myName: () => 'Luca',
      setNc: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
      fbSave: vi.fn(function () {
        return new Promise(function (_ok, ko) {
          rifiuta = ko;
        });
      }),
    };
    const handlers = createAppHandlers(ctx);
    handlers.addCom();
    expect(ctx.onOptimistic).toHaveBeenCalledTimes(1);
    rifiuta(new Error('denied'));
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.onOptimistic).toHaveBeenCalledTimes(2);
    expect(ctx.onOptimistic.mock.calls[1]).toEqual(['c1', null, []]);
    expect(ctx.setNc).not.toHaveBeenCalled();
  });

  it('addReply: la scrittura negata annulla l overlay del thread', async () => {
    clearServices();
    var rifiuta: any;
    const ctx = {
      cards: [{ id: 'c1', titolo: 'T', commenti: [{ id: 'cm1', risposte: [] }] }],
      showCard: { id: 'c1' },
      replyTesto: 'Risposta respinta',
      user: { uid: 'stud1', role: 'studente' },
      myName: () => 'Luca',
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
      fbSave: vi.fn(function () {
        return new Promise(function (_ok, ko) {
          rifiuta = ko;
        });
      }),
    };
    const handlers = createAppHandlers(ctx);
    handlers.addReply('cm1');
    expect(ctx.onOptimistic).toHaveBeenCalledTimes(1);
    rifiuta(new Error('denied'));
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.onOptimistic.mock.calls[1]).toEqual(['c1', null, []]);
    // Il testo della risposta resta: si può riprovare senza riscriverlo.
    expect(ctx.setReplyTesto).not.toHaveBeenCalled();
  });

  it('addReply su una card senza campo commenti non esplode', async () => {
    clearServices();
    const ctx = {
      cards: [{ id: 'c1', titolo: 'T' }],
      showCard: { id: 'c1' },
      replyTesto: 'Risposta',
      user: { uid: 'stud1', role: 'studente' },
      myName: () => 'Luca',
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
      fbSave: vi.fn().mockResolvedValue({}),
    };
    const handlers = createAppHandlers(ctx);
    expect(function () {
      handlers.addReply('cm1');
    }).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.onOptimistic.mock.calls[0][1].commenti).toEqual([]);
  });

  it('addReply: risposta > 2000 char → toast warn', () => {
    const showToast = vi.fn();
    const handlers = createAppHandlers({
      cards: [{ id: 'c1', commenti: [] }],
      showCard: { id: 'c1' },
      replyTesto: 'x'.repeat(2001),
      user: { uid: 'u1', role: 'studente' },
      myName: () => 'Luca',
      showToast: showToast,
      onOptimistic: vi.fn(),
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
    });
    handlers.addReply('cm1');
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/2000/), 'warn');
  });

  it('addCom salva autoreUid sul commento creato', async () => {
    clearServices();
    const fbSave = vi.fn().mockResolvedValue({});
    const handlers = createAppHandlers({
      cards: [{ id: 'c1', titolo: 'T', commenti: [] }],
      showCard: { id: 'c1' },
      nc: { testo: 'Nuovo commento' },
      user: { uid: 'uid-luca', role: 'studente' },
      myName: () => 'Luca',
      fbSave: fbSave,
      setNc: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    });
    handlers.addCom();
    await vi.waitFor(() => expect(fbSave).toHaveBeenCalledTimes(1));
    expect(fbSave.mock.calls[0][0].commenti[0].autoreUid).toBe('uid-luca');
  });

  it('addReply con autoreUid sul padre notifica direttamente senza full-scan users.get()', async () => {
    clearServices();
    const notifyUser = vi.fn();
    const usersGet = vi.fn().mockResolvedValue({ forEach: () => {} });
    const fbSave = vi.fn().mockResolvedValue({});
    window.SB.notifyUser = notifyUser;
    window.db = {
      collection: () => ({
        get: usersGet,
        where: () => ({ get: usersGet }),
      }),
    };
    const handlers = createAppHandlers({
      cards: [
        {
          id: 'c1',
          titolo: 'Lezione',
          commenti: [{ id: 'cm1', autore: 'Anna', autoreUid: 'uid-anna', testo: 'Ciao', risposte: [] }],
        },
      ],
      showCard: { id: 'c1' },
      replyTesto: 'Risposta diretta',
      user: { uid: 'uid-luca', role: 'prof' },
      myName: () => 'Luca',
      fbSave: fbSave,
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    });
    handlers.addReply('cm1');
    await vi.waitFor(() => expect(notifyUser).toHaveBeenCalledTimes(1));
    expect(notifyUser.mock.calls[0][0]).toBe('uid-anna');
    expect(usersGet).not.toHaveBeenCalled();
    expect(fbSave.mock.calls[0][0].commenti[0].risposte[0].autoreUid).toBe('uid-luca');
  });

  it('addReply sul proprio commento (autoreUid === user.uid) non invia auto-notifica né users.get()', async () => {
    clearServices();
    const notifyUser = vi.fn();
    const usersGet = vi.fn().mockResolvedValue({ forEach: () => {} });
    const fbSave = vi.fn().mockResolvedValue({});
    window.SB.notifyUser = notifyUser;
    window.db = {
      collection: () => ({
        get: usersGet,
        where: () => ({ get: usersGet }),
      }),
    };
    const handlers = createAppHandlers({
      cards: [
        {
          id: 'c1',
          titolo: 'Lezione',
          commenti: [{ id: 'cm1', autore: 'Luca', autoreUid: 'uid-luca', testo: 'Nota', risposte: [] }],
        },
      ],
      showCard: { id: 'c1' },
      replyTesto: 'Aggiunta',
      user: { uid: 'uid-luca', role: 'studente' },
      myName: () => 'Luca',
      fbSave: fbSave,
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
      showToast: vi.fn(),
      onOptimistic: vi.fn(),
    });
    handlers.addReply('cm1');
    await vi.waitFor(() => expect(fbSave).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 20));
    expect(notifyUser).not.toHaveBeenCalled();
    expect(usersGet).not.toHaveBeenCalled();
  });
});

// ── handleAllegatiUpload / handleRimuoviAllegato ───────────────────────────
describe('handleAllegatiUpload (allowlist MIME e sicurezza)', () => {
  function allegatiCtx() {
    return {
      setForm: vi.fn(),
      setAllegatiUploading: vi.fn(),
      showToast: vi.fn(),
    };
  }
  function fakeEvent(files) {
    return { target: { files: files, value: 'unset' } };
  }
  function fileOf(name, type, size = 1000) {
    return new File([new ArrayBuffer(size)], name, { type: type });
  }

  it('estensione doppia (file.pdf.exe) → toast warn e nessun upload', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    const ev = fakeEvent([fileOf('file.pdf.exe', 'application/pdf')]);
    handlers.handleAllegatiUpload(ev, {}, ctx.setForm, ctx.setAllegatiUploading, ctx.showToast);
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.showToast).toHaveBeenCalledWith(expect.stringMatching(/estensione doppia/), 'warn');
    expect(ctx.setForm).not.toHaveBeenCalled();
  });

  it('tipo non supportato (mime ed estensione fuori allowlist) → toast warn', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    handlers.handleAllegatiUpload(fakeEvent([fileOf('virus.xyz', 'application/x-evil')]), {}, ctx.setForm, ctx.setAllegatiUploading, ctx.showToast);
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.showToast).toHaveBeenCalledWith(expect.stringMatching(/Tipo file non supportato/), 'warn');
  });

  it('file troppo grande (>700KB) → toast warn', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('big.pdf', 'application/pdf', 700 * 1024 + 1)]),
      {},
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.showToast).toHaveBeenCalledWith(expect.stringMatching(/troppo grande/), 'warn');
  });

  it('SVG → bloccato per sicurezza (stored XSS)', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    // .svg non è in allowlist, ma un nome consentito (.png) con MIME image/svg+xml
    // passa i guard precedenti: è il caso che il blocco dedicated deve chiudere.
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('logo.png', 'image/svg+xml')]),
      {},
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.showToast).toHaveBeenCalledWith(expect.stringMatching(/sicurezza/), 'warn');
    expect(ctx.setForm).not.toHaveBeenCalled();
  });

  it('HTML → ammesso (si anteprima sabbiata, non si esegue)', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('pagina.html', 'text/html', 5000)]),
      {},
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    await vi.waitFor(() => expect(ctx.setForm).toHaveBeenCalledTimes(1), { timeout: 3000 });
    const next = ctx.setForm.mock.calls[0][0]({ allegati: [] });
    expect(next.allegati).toHaveLength(1);
    expect(next.allegati[0].name).toBe('pagina.html');
    expect(next.allegati[0].url).toMatch(/^data:text\/html/);
    expect(ctx.showToast).not.toHaveBeenCalledWith(expect.stringMatching(/sicurezza/), 'warn');
  });

  it('.htm ammesso anche con MIME vuoto (molti browser non lo dichiarano)', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('dispensa.htm', '', 5000)]),
      {},
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    await vi.waitFor(() => expect(ctx.setForm).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(ctx.setForm.mock.calls[0][0]({ allegati: [] }).allegati).toHaveLength(1);
  });

  it('estensione doppia travestita da .html (logo.svg.html) → bloccata', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('logo.svg.html', 'image/svg+xml')]),
      {},
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.showToast).toHaveBeenCalledWith(expect.stringMatching(/estensione doppia/), 'warn');
    expect(ctx.setForm).not.toHaveBeenCalled();
  });

  it('file valido → letto e aggiunto al form', async () => {
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('dispensa.pdf', 'application/pdf', 5000)]),
      {},
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    // FileReader in jsdom completa in un task successivo: attesa attiva
    await vi.waitFor(() => expect(ctx.setForm).toHaveBeenCalledTimes(1), { timeout: 3000 });
    const updater = ctx.setForm.mock.calls[0][0];
    const next = updater({ allegati: [] });
    expect(next.allegati).toHaveLength(1);
    expect(next.allegati[0].name).toBe('dispensa.pdf');
    expect(ctx.setAllegatiUploading).toHaveBeenLastCalledWith(false);
  });

  it('una copertina grande NON blocca più l upload di un allegato', async () => {
    // Fino al 24/10/2026 qui si bloccava con "supererebbe il limite Firestore":
    // il contenuto degli allegati stava DENTRO il documento della card e il budget
    // era condiviso con copertina e immagini. Ora ogni allegato ha il suo
    // documento (`cards/{id}/allegati/{fileId}`), quindi il MiB della card non
    // c'entra più: resta solo il tetto per singolo file (700KB), verificato sopra.
    const ctx = allegatiCtx();
    const handlers = createAppHandlers({});
    const currentForm = { copertina: 'a'.repeat(1500 * 1024) };
    handlers.handleAllegatiUpload(
      fakeEvent([fileOf('piccolo.pdf', 'application/pdf', 5000)]),
      currentForm,
      ctx.setForm,
      ctx.setAllegatiUploading,
      ctx.showToast
    );
    await vi.waitFor(() => expect(ctx.setForm).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(ctx.setForm.mock.calls[0][0]({ allegati: [] }).allegati).toHaveLength(1);
    expect(ctx.showToast).not.toHaveBeenCalledWith(expect.stringMatching(/limite Firestore/), 'err');
  });

  it('handleRimuoviAllegato: toglie l allegato dall elenco', () => {
    const setForm = vi.fn();
    const handlers = createAppHandlers({});
    handlers.handleRimuoviAllegato('a1', setForm);
    const next = setForm.mock.calls[0][0]({ allegati: [{ id: 'a1' }, { id: 'a2' }] });
    expect(next.allegati.map((a) => a.id)).toEqual(['a2']);
  });
});
