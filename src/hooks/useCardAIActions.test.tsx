// useCardAIActions.test.tsx — verifica azioni AI della card, permessi ed errori gestiti
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { waitFor } from '@testing-library/react';
import { useCardAIActions } from './useCardAIActions.ts';

function makeDb() {
  const update = vi.fn().mockResolvedValue({});
  const del = vi.fn().mockResolvedValue({});
  const set = vi.fn().mockResolvedValue({});
  return {
    update,
    del,
    set,
    collection: () => ({
      doc: () => ({ update, delete: del, set }),
    }),
  };
}

beforeEach(() => {
  (window as any).aiCacheInvalidate = vi.fn();
});

describe('useCardAIActions', () => {
  it('eliminaAnalisiAI aggiorna cards, cancella ai_results e sincronizza showCard', async () => {
    const db = makeDb();
    const setShowCard = vi.fn();
    const setAiMap = vi.fn();
    const setCardAiOpen = vi.fn();
    const showToast = vi.fn();
    const card = { id: 'c1', aiAnalisi: { testo: 'vecchia' } };

    const api = useCardAIActions({
      db,
      cards: [card],
      isProf: true,
      simulaSt: false,
      showCard: card,
      setShowCard,
      setAiMap,
      setCardAiOpen,
      showToast,
    });

    api.eliminaAnalisiAI('c1');

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith('Analisi AI eliminata', 'ok');
    });
    expect(db.update).toHaveBeenCalledWith({ aiAnalisi: null });
    expect(db.del).toHaveBeenCalledTimes(1);
    expect(setShowCard).toHaveBeenCalledWith(Object.assign({}, card, { aiAnalisi: null }));
    expect(setCardAiOpen).toHaveBeenCalledWith('closed_c1');
    expect((window as any).aiCacheInvalidate).toHaveBeenCalledTimes(1);
  });

  it('eliminaDomandeAI svuota solo domande con merge: true', async () => {
    const db = makeDb();
    const setAiMap = vi.fn();
    const showToast = vi.fn();

    const api = useCardAIActions({
      db,
      cards: [{ id: 'c1' }],
      isProf: true,
      simulaSt: false,
      showCard: null,
      setShowCard: vi.fn(),
      setAiMap,
      setCardAiOpen: vi.fn(),
      showToast,
    });

    api.eliminaDomandeAI('c1');

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith("Cronologia domande all'AI eliminata", 'ok');
    });
    expect(db.set).toHaveBeenCalledWith({ domande: [] }, { merge: true });
    expect(setAiMap).toHaveBeenCalledTimes(1);
  });

  it('pubblicaDomandaAI è bloccata in modalità Simula studente', () => {
    const db = makeDb();
    const showToast = vi.fn();

    const api = useCardAIActions({
      db,
      cards: [{ id: 'c1' }],
      isProf: true,
      simulaSt: true,
      showCard: null,
      setShowCard: vi.fn(),
      setAiMap: vi.fn(),
      setCardAiOpen: vi.fn(),
      showToast,
    });

    api.pubblicaDomandaAI({ id: 'c1', aiDomandePubbliche: [] }, { id: 'q1', domanda: 'd', risposta: 'r' });
    expect(db.update).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });

  it('nascondiDomandaAI rimuove la risposta pubblicata e gestisce errore Firestore', async () => {
    const db = makeDb();
    db.update.mockRejectedValueOnce(new Error('permission-denied'));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const showToast = vi.fn();

    try {
      const api = useCardAIActions({
        db,
        cards: [{ id: 'c1' }],
        isProf: true,
        simulaSt: false,
        showCard: null,
        setShowCard: vi.fn(),
        setAiMap: vi.fn(),
        setCardAiOpen: vi.fn(),
        showToast,
      });

      api.nascondiDomandaAI({ id: 'c1', aiDomandePubbliche: [{ id: 'q1', domanda: 'd', risposta: 'r' }] }, 'q1');

      await waitFor(() => {
        expect(showToast).toHaveBeenCalledWith('Errore aggiornamento', 'err');
      });
    } finally {
      errSpy.mockRestore();
    }
  });
});
