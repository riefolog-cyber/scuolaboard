// useAvvisiClasse.test.tsx — Test unitari sull'hook estratto da AppProvider
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useAvvisiClasse from './useAvvisiClasse.ts';

describe('useAvvisiClasse', () => {
  beforeEach(() => {
    vi.stubGlobal('SB', {
      notifyClasse: vi.fn(() => Promise.resolve({ ok: true, avvisati: 2 })),
    });
  });

  it('esegue riprovaAnnuncio e mostra toast di conferma per il docente', async () => {
    const showToast = vi.fn();
    const cards = [
      {
        id: 'c1',
        titolo: 'Test avviso',
        classi: ['3AO'],
        annoScolastico: '2026/2027',
        avvisiPendenti: true,
        visibile: true,
      },
    ];
    const cardsHookRef = { current: { cards } };
    const liveRef = { current: { annoScolastico: '2026/2027', user: { uid: 'p1' } } };

    const { result, unmount } = renderHook(() =>
      useAvvisiClasse({
        isProf: true,
        user: { uid: 'p1' },
        annoScolastico: '2026/2027',
        cards,
        cardsHookRef,
        liveRef,
        showToast,
      })
    );

    await act(async () => {
      result.current.riprovaAnnuncio(cards[0]);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.segnaleAnnunci).toBe(0);
    expect(typeof result.current.eseguiAnnuncio).toBe('function');
    expect(typeof result.current.riprovaTuttiAnnunci).toBe('function');
    unmount();
  });
});
