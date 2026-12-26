// useAmmonizioni.test.tsx — verifica permessi ruolo, stato ottimistico/rollback e reset logout
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, waitFor, act } from '@testing-library/react';
import React from 'react';

let useAmmonizioni: any;
let fakeDb: any;
let getMock: any;
let setMock: any;
let onSnapshotMock: any;
let unsubMock: any;

function makeFakeDb() {
  getMock = vi.fn().mockResolvedValue({
    forEach: (cb: any) => {
      cb({
        id: 'Luca Bianchi',
        data: () => ({
          lista: [{ id: 'a1', motivazione: 'Test iniziale', modificata: false }],
        }),
      });
    },
  });
  setMock = vi.fn().mockResolvedValue({});
  unsubMock = vi.fn();
  onSnapshotMock = vi.fn((onNext: any) => {
    onNext({ exists: true, data: () => ({ lista: [{ id: 'a1', motivazione: 'Avviso studente' }] }) });
    return unsubMock;
  });

  return {
    collection: (name: string) => {
      expect(name).toBe('ammonizioni');
      return {
        get: getMock,
        doc: (_id: string) => ({
          onSnapshot: onSnapshotMock,
          set: setMock,
        }),
      };
    },
  };
}

beforeEach(async () => {
  vi.resetModules();
  fakeDb = makeFakeDb();
  (window as any).db = fakeDb;
  useAmmonizioni = (await import('./useAmmonizioni.ts')).default;
});

function mountHook(userInit: any) {
  let api: any = null;
  function Probe({ user }: { user: any }) {
    api = useAmmonizioni({ user, myName: (u: any) => (u ? u.nome : '') });
    return null;
  }
  const utils = render(React.createElement(Probe, { user: userInit }));
  return {
    getApi: () => api,
    rerenderUser: (next: any) => utils.rerender(React.createElement(Probe, { user: next })),
  };
}

describe('useAmmonizioni', () => {
  it('studente: sottoscrive il proprio doc ma NON chiama collection.get()', async () => {
    const h = mountHook({ uid: 's1', role: 'studente', nome: 'Luca Bianchi' });
    await waitFor(() => expect(h.getApi().ammonizioni).toHaveLength(1));
    expect(onSnapshotMock).toHaveBeenCalledTimes(1);
    expect(getMock).not.toHaveBeenCalled();
  });

  it('prof: carica ammonizioniMap con .get() e la svuota al logout', async () => {
    const h = mountHook({ uid: 'p1', role: 'prof', nome: 'Prof' });
    await waitFor(() => expect(h.getApi().ammonizioniMap['Luca Bianchi']).toHaveLength(1));
    expect(getMock).toHaveBeenCalledTimes(1);

    h.rerenderUser(null);
    await waitFor(() => {
      expect(h.getApi().ammonizioni).toEqual([]);
      expect(h.getApi().ammonizioniMap).toEqual({});
    });
  });

  it('modificaAmm: aggiorna stato e tronca a 300 caratteri', async () => {
    const h = mountHook({ uid: 'p1', role: 'prof', nome: 'Prof' });
    await waitFor(() => expect(h.getApi().ammonizioniMap['Luca Bianchi']).toHaveLength(1));

    const lunga = 'x'.repeat(350);
    act(() => {
      h.getApi().modificaAmm('Luca Bianchi', 'a1', '  ' + lunga + '  ');
    });

    await waitFor(() => {
      expect(h.getApi().ammonizioniMap['Luca Bianchi'][0].motivazione.length).toBe(300);
      expect(h.getApi().ammonizioniMap['Luca Bianchi'][0].modificata).toBe(true);
    });
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock.mock.calls[0][1]).toEqual({ merge: true });
    expect(setMock.mock.calls[0][0].lista[0].motivazione.length).toBe(300);
  });

  it('modificaAmm: fa rollback locale se Firestore rigetta la scrittura', async () => {
    setMock.mockRejectedValueOnce(new Error('permission-denied'));
    const h = mountHook({ uid: 'p1', role: 'prof', nome: 'Prof' });
    await waitFor(() => expect(h.getApi().ammonizioniMap['Luca Bianchi']).toHaveLength(1));

    act(() => {
      h.getApi().modificaAmm('Luca Bianchi', 'a1', 'Nuova motivazione');
    });

    await waitFor(() => {
      expect(h.getApi().ammonizioniMap['Luca Bianchi'][0].motivazione).toBe('Test iniziale');
    });
  });

  it('eliminaAmm: rimuove la voce e aggiorna Firestore senza window.confirm', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    try {
      const h = mountHook({ uid: 'p1', role: 'prof', nome: 'Prof' });
      await waitFor(() => expect(h.getApi().ammonizioniMap['Luca Bianchi']).toHaveLength(1));

      act(() => {
        h.getApi().eliminaAmm('Luca Bianchi', 'a1');
      });

      await waitFor(() => {
        expect(h.getApi().ammonizioniMap['Luca Bianchi']).toEqual([]);
      });
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(setMock).toHaveBeenCalledTimes(1);
      expect(setMock.mock.calls[0][1]).toEqual({ merge: true });
      expect(setMock.mock.calls[0][0].lista).toEqual([]);
    } finally {
      confirmSpy.mockRestore();
    }
  });

  it('eliminaAmm: fa rollback locale se Firestore rigetta la scrittura', async () => {
    setMock.mockRejectedValueOnce(new Error('permission-denied'));
    const h = mountHook({ uid: 'p1', role: 'prof', nome: 'Prof' });
    await waitFor(() => expect(h.getApi().ammonizioniMap['Luca Bianchi']).toHaveLength(1));

    act(() => {
      h.getApi().eliminaAmm('Luca Bianchi', 'a1');
    });

    await waitFor(() => {
      expect(h.getApi().ammonizioniMap['Luca Bianchi']).toHaveLength(1);
      expect(h.getApi().ammonizioniMap['Luca Bianchi'][0].id).toBe('a1');
    });
  });
});
