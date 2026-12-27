// cards-hook-opt.test.tsx — Regressione sulle ottimizzazioni di useCards (stabilità referenziale e memo)
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCards } from './cards.ts';

describe('useCards — stabilità referenziale', () => {
  beforeEach(() => {
    const snap = {
      allCards: [
        {
          id: 'c1',
          titolo: 'Card 1',
          annoScolastico: '2025/2026',
          classi: ['3AO'],
          visibile: true,
        },
      ],
      classiCustom: [],
      classiNascoste: [],
      preferiti: [],
      loaded: true,
    };
    vi.stubGlobal('SB', {
      LS: {
        aperti: { get: () => ({}), set: () => {}, rm: () => {} },
        seen: { get: () => new Set(), set: () => {} },
      },
    });
    vi.stubGlobal('__firestoreSync', {
      createCombinedStore: () => ({
        subscribe: () => () => {},
        getSnapshot: () => snap,
        destroy: () => {},
      }),
    });
  });

  it('applyOptimistic mantiene identità stabile e visible non ricalcola se cambia solo un campo irrilevante di user', () => {
    const user1 = {
      uid: 's1',
      nome: 'Mario',
      photoURL: 'https://example.com/a.png',
      role: 'studente',
      classiPerAnno: { '2025/2026': '3AO' },
    };
    const user2 = Object.assign({}, user1, {
      nome: 'Mario Rossi',
      photoURL: 'https://example.com/b.png',
    });

    const { result, rerender } = renderHook(({ user }) => useCards(user, '2025/2026'), {
      initialProps: { user: user1 },
    });

    const firstApply = result.current.applyOptimistic;
    const firstVisible = result.current.visible;

    rerender({ user: user2 });

    expect(result.current.applyOptimistic).toBe(firstApply);
    expect(result.current.visible).toBe(firstVisible);

    act(() => {
      result.current.applyOptimistic('c1', { likes: 5 }, ['likes']);
    });
    expect(result.current.applyOptimistic).toBe(firstApply);
  });
});
