// useCardDraft.test.ts — test unitari per l'hook bozza nuova card
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import useCardDraft, { formToDraft, draftToForm } from './useCardDraft.ts';

var FORM0 = {
  tipo: 'nota',
  titolo: '',
  testo: '',
  opzioni: ['', ''],
  links: [],
  classi: [],
  quizDomande: [],
  quizTimer: '',
};

describe('useCardDraft', () => {
  it('formToDraft esclude immagini/allegati e copia i campi leggeri', () => {
    var draft = formToDraft({
      tipo: 'avviso',
      titolo: 'Titolo',
      testo: 'Corpo',
      opzioni: ['A'],
      links: [{ url: 'https://example.com', label: 'Link' }],
      classi: ['3AO'],
      quizDomande: [{ q: 'Q1' }],
      quizTimer: 10,
      copertina: 'data:image/png;base64,AAA',
      allegati: [{ id: '1' }],
    });
    expect(draft.tipo).toBe('avviso');
    expect(draft.titolo).toBe('Titolo');
    expect(draft.links).toEqual([{ url: 'https://example.com', label: 'Link' }]);
    expect((draft as any).copertina).toBeUndefined();
    expect((draft as any).allegati).toBeUndefined();
    expect(typeof draft.salvata).toBe('number');
  });

  it('draftToForm fa fallback a FORM0 per i campi mancanti', () => {
    var form = draftToForm({ titolo: 'Ripristinata' }, FORM0);
    expect(form.titolo).toBe('Ripristinata');
    expect(form.tipo).toBe('nota');
    expect(form.opzioni).toEqual(['', '']);
  });

  it('apriNuovaCard carica la bozza esistente e scartaBozza la rimuove', () => {
    var setForm = vi.fn();
    var setEditMode = vi.fn();
    var setShowModal = vi.fn();
    var showToast = vi.fn();
    var draftStorage = {
      get: vi.fn(() => ({ tipo: 'nota', titolo: 'Bozza salvata', testo: 'Testo' })),
      rm: vi.fn(),
    };

    function Probe() {
      var h = useCardDraft({
        user: { uid: 'u1' },
        form0: FORM0,
        setForm,
        setEditMode,
        setShowModal,
        showToast,
        draftStorage,
      });
      return React.createElement(
        'div',
        null,
        React.createElement('span', { 'data-testid': 'bozza' }, String(h.bozzaAttiva)),
        React.createElement('button', { onClick: h.apriNuovaCard }, 'apri'),
        React.createElement('button', { onClick: h.scartaBozza }, 'scarta')
      );
    }

    var r = render(React.createElement(Probe));
    fireEvent.click(r.getByText('apri'));
    expect(setEditMode).toHaveBeenCalledWith(null);
    expect(setShowModal).toHaveBeenCalledWith(true);
    expect(setForm).toHaveBeenCalledWith(expect.objectContaining({ titolo: 'Bozza salvata' }));
    expect(showToast).toHaveBeenCalledWith('📋 Bozza caricata', 'ok');
    expect(r.getByTestId('bozza').textContent).toBe('true');

    fireEvent.click(r.getByText('scarta'));
    expect(draftStorage.rm).toHaveBeenCalledWith('u1');
    expect(setForm).toHaveBeenLastCalledWith(FORM0);
    expect(showToast).toHaveBeenLastCalledWith('Bozza scartata', 'warn');
    expect(r.getByTestId('bozza').textContent).toBe('false');
  });
});
