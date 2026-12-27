// useNotifiche.test.tsx — Test unitari su segnaTutteLette (conformità rules + rollback)
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useNotifiche from './useNotifiche.ts';

describe('useNotifiche — segnaTutteLette', () => {
  let prevDb: any;
  let setSpy: ReturnType<typeof vi.fn>;
  let snapshotCb: any;

  beforeEach(() => {
    prevDb = (window as any).db;
    setSpy = vi.fn(() => Promise.resolve());
    snapshotCb = null;
    (window as any).db = {
      collection: () => ({
        doc: () => ({
          onSnapshot: (cb: any) => {
            snapshotCb = cb;
            return () => {};
          },
          set: setSpy,
        }),
      }),
    };
  });

  afterEach(() => {
    if (prevDb === undefined) delete (window as any).db;
    else (window as any).db = prevDb;
  });

  it('scrive solo { letta, aggiornato } senza toccare lista e non riscrive se già tutte lette', async () => {
    const { result } = renderHook(() => useNotifiche({ user: { uid: 's1' } }));

    act(() => {
      snapshotCb({
        exists: true,
        data: () => ({
          lista: [
            { id: 'n1', tipo: 'nuova_card', cardId: 'c1', titolo: 'A', msg: 'm1', createdAt: '2026-12-01T10:00:00Z' },
            { id: 'n2', tipo: 'risposta', cardId: 'c2', titolo: 'B', msg: 'm2', createdAt: '2026-12-01T11:00:00Z' },
          ],
          letta: ['n1'],
        }),
      });
    });

    expect(result.current.nonLette).toBe(1);

    await act(async () => {
      result.current.segnaTutteLette();
    });

    expect(result.current.nonLette).toBe(0);
    expect(setSpy).toHaveBeenCalledTimes(1);
    const payload = setSpy.mock.calls[0][0];
    expect(Object.keys(payload).sort()).toEqual(['aggiornato', 'letta']);
    expect(payload.letta).toEqual(['n1', 'n2']);
    expect(setSpy.mock.calls[0][1]).toEqual({ merge: true });

    // Secondo click senza nuove notifiche: nessuna scrittura ridondante.
    await act(async () => {
      result.current.segnaTutteLette();
    });
    expect(setSpy).toHaveBeenCalledTimes(1);
  });

  it('esegue rollback dello stato ottimistico se la scrittura Firestore fallisce', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setSpy.mockReturnValueOnce(Promise.reject(Object.assign(new Error('denied'), { code: 'permission-denied' })));

    const { result } = renderHook(() => useNotifiche({ user: { uid: 's1' } }));

    act(() => {
      snapshotCb({
        exists: true,
        data: () => ({
          lista: [
            { id: 'n1', tipo: 'nuova_card', cardId: 'c1', titolo: 'A', msg: 'm1', createdAt: '2026-12-01T10:00:00Z' },
          ],
          letta: [],
        }),
      });
    });

    expect(result.current.nonLette).toBe(1);

    await act(async () => {
      result.current.segnaTutteLette();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.nonLette).toBe(1);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
