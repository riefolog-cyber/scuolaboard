// useUndoDelete.test.tsx — Test unitari sull'hook estratto da AppProvider
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useUndoDelete from './useUndoDelete.ts';

describe('useUndoDelete', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('avvia undo, annulla senza cancellare da Firestore e ignora doppio click sulla stessa card', () => {
    const cards = [{ id: 'c1', titolo: 'Titolo test', classi: ['3AO'] }];
    const cardsHookRef = { current: { cards, filterClasse: 'tutte' } };
    const fbDel = vi.fn(() => Promise.resolve());
    const setUndoDelete = vi.fn();
    const setShowCard = vi.fn();
    const setToasts = vi.fn();
    const chiudiToastBase = vi.fn();
    const setConfirmDel = vi.fn();
    const showToast = vi.fn();

    const { result, unmount } = renderHook(() =>
      useUndoDelete({
        cardsHookRef,
        cards,
        undoDelete: null,
        setUndoDelete,
        setShowCard,
        setToasts,
        chiudiToastBase,
        setConfirmDel,
        showToast,
        fbDel,
      })
    );

    act(() => {
      result.current.delCardWithUndo('c1');
      result.current.delCardWithUndo('c1'); // doppio click idempotente
    });

    expect(setShowCard).toHaveBeenCalledWith(null);
    expect(setToasts).toHaveBeenCalledTimes(1);
    const toastArg = setUndoDelete.mock.calls[0][0];
    expect(toastArg.card.id).toBe('c1');

    act(() => {
      result.current.undoDeleteCard(toastArg.toastId);
    });

    expect(showToast).toHaveBeenCalledWith('Eliminazione annullata ✓', 'ok');
    vi.advanceTimersByTime(6000);
    expect(fbDel).not.toHaveBeenCalled();

    // Cleanup su unmount non genera chiamate tardive
    act(() => {
      result.current.delCardWithUndo('c1');
    });
    unmount();
    vi.advanceTimersByTime(6000);
    expect(fbDel).not.toHaveBeenCalled();
  });

  it('chiediEliminazione apre conferma solo se card multi-classe e filtro classe attivo', () => {
    const cards = [{ id: 'c1', titolo: 'Card multi', classi: ['3AO', '3AI'] }];
    const cardsHookRef = { current: { cards, filterClasse: '3AO' } };
    const setConfirmDel = vi.fn();

    const { result } = renderHook(() =>
      useUndoDelete({
        cardsHookRef,
        cards,
        undoDelete: null,
        setUndoDelete: vi.fn(),
        setShowCard: vi.fn(),
        setToasts: vi.fn(),
        chiudiToastBase: vi.fn(),
        setConfirmDel,
        showToast: vi.fn(),
        fbDel: vi.fn(() => Promise.resolve()),
      })
    );

    act(() => {
      result.current.chiediEliminazione('c1');
    });

    expect(setConfirmDel).toHaveBeenCalledWith({ type: 'card', id: 'c1', soloDaClasse: '3AO' });
  });
});
