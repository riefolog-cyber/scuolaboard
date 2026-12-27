// useCardLifecycle.test.tsx — Test unitari sull'hook estratto da AppProvider e importazione backup JSON
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useCardLifecycle from './useCardLifecycle.ts';

describe('useCardLifecycle — importaBackupCards', () => {
  function setup(overrides: any = {}) {
    const fbSave = overrides.fbSave || vi.fn(() => Promise.resolve());
    const showToast = overrides.showToast || vi.fn();
    const deps = Object.assign(
      {
        db: {},
        cards: [],
        nextOrd: { current: 10 },
        annoScolastico: '2026/2027',
        user: { uid: 'p1', nome: 'Prof' },
        isProf: true,
        myName: () => 'Prof',
        modals: {
          setShowDuplica: vi.fn(),
          setShowCopiaAnno: vi.fn(),
          setShowModal: vi.fn(),
          setConfirmDel: vi.fn(),
          setShowRifiutaModal: vi.fn(),
        },
        duplicaClassi: [],
        setDuplicaClassi: vi.fn(),
        copiaAnnoTarget: '',
        setCopiaAnnoTarget: vi.fn(),
        showCard: null,
        setShowCard: vi.fn(),
        setEditMode: vi.fn(),
        setForm: vi.fn(),
        setRifiutaInput: vi.fn(),
        normalizeLinks: () => [],
        fbSave,
        showToast,
        eseguiAnnuncio: vi.fn(() => Promise.resolve({ ok: true, avvisati: 0 })),
        mostraEsitoAnnuncio: vi.fn(),
      },
      overrides
    );
    return { ...renderHook(() => useCardLifecycle(deps)), fbSave, showToast, deps };
  }

  it('salva le card importate come nascoste, senza avvisiPendenti e con toast riepilogativo', async () => {
    const { result, fbSave, showToast } = setup();
    let esito: any;
    await act(async () => {
      esito = await result.current.importaBackupCards([
        {
          titolo: 'Modulo 1',
          tipo: 'domanda',
          testo: 'Contenuto',
          classi: ['3AO'],
          classiEscluse: [],
          scadenza: null,
          pinned: false,
          links: [],
          opzioni: [],
          quizDomande: [],
        },
      ]);
    });

    expect(esito).toEqual({ importate: 1, errori: 0 });
    expect(fbSave).toHaveBeenCalledTimes(1);
    const saved = fbSave.mock.calls[0][0];
    expect(saved.titolo).toBe('Modulo 1');
    expect(saved.visibile).toBe(false);
    expect(saved.avvisiPendenti).toBe(false);
    expect(saved.annoScolastico).toBe('2026/2027');
    expect(saved.ordine).toBe(10);
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('Importate 1 card'), 'ok');
  });

  it('gestisce errori di salvataggio senza unhandled rejection', async () => {
    const fbSave = vi.fn(() => Promise.reject(new Error('permission-denied')));
    const { result, showToast } = setup({ fbSave });
    let esito: any;
    await act(async () => {
      esito = await result.current.importaBackupCards([
        {
          titolo: 'Modulo fallito',
          tipo: 'domanda',
          testo: '',
          classi: [],
          classiEscluse: [],
          scadenza: null,
          pinned: false,
          links: [],
          opzioni: [],
          quizDomande: [],
        },
      ]);
    });

    expect(esito).toEqual({ importate: 0, errori: 1 });
    expect(showToast).toHaveBeenCalledWith('Importazione non riuscita', 'err');
  });
});
