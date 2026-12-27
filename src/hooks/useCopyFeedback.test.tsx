// useCopyFeedback.test.tsx — verifica copia clipboard, reset timer, rollback su errore e reset manuale
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useCopyFeedback } from './useCopyFeedback.ts';

afterEach(() => {
  vi.useRealTimers();
});

describe('useCopyFeedback', () => {
  it('restituisce false per testo vuoto o navigator.clipboard assente', () => {
    const origClip = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    try {
      const { result } = renderHook(() => useCopyFeedback(500));
      expect(result.current.copia('')).toBe(false);
      expect(result.current.copia('ciao')).toBe(false);
      expect(result.current.copiato).toBe(false);
    } finally {
      if (origClip) Object.defineProperty(navigator, 'clipboard', origClip);
    }
  });

  it('imposta copiato=true e lo riporta a false dopo durataMs', () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const { result } = renderHook(() => useCopyFeedback(1500));
    act(() => {
      expect(result.current.copia('testo')).toBe(true);
    });
    expect(writeText).toHaveBeenCalledWith('testo');
    expect(result.current.copiato).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.copiato).toBe(false);
  });

  it('annulla copiato se writeText rifiuta', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const { result } = renderHook(() => useCopyFeedback(5000));
    act(() => {
      result.current.copia('testo rifiutato');
    });
    await waitFor(() => {
      expect(result.current.copiato).toBe(false);
    });
  });

  it('resetCopiato annulla subito lo stato', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const { result } = renderHook(() => useCopyFeedback(5000));
    act(() => {
      result.current.copia('testo');
    });
    expect(result.current.copiato).toBe(true);
    act(() => {
      result.current.resetCopiato();
    });
    expect(result.current.copiato).toBe(false);
  });
});
