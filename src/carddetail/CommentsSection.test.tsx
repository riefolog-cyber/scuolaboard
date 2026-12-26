// CommentsSection.test.tsx — test tastiera, accessibilità, target touch e contrasto
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import CommentsSection from './CommentsSection.tsx';

describe('CommentsSection', () => {
  let $: any;
  let card: any;

  beforeEach(() => {
    $ = {
      isLight: true,
      isProf: true,
      simulaSt: false,
      user: { uid: 'p1', nome: 'Prof', cognome: 'Rossi' },
      myName: () => 'Prof Rossi',
      timeAgo: () => '1m fa',
      nc: { testo: '' },
      setNc: vi.fn(),
      addCom: vi.fn(),
      editingCm: null,
      setEditingCm: vi.fn(),
      saveEditCm: vi.fn(),
      replyTo: null,
      setReplyTo: vi.fn(),
      replyTesto: '',
      setReplyTesto: vi.fn(),
      addReply: vi.fn(),
      setConfirmDel: vi.fn(),
      setShowAmm: vi.fn(),
      setShowSommario: vi.fn(),
      sommarioResult: {},
      riassuntiCommentiRun: vi.fn(),
    };
    card = {
      id: 'c1',
      commenti: [{ id: 'cm1', autore: 'Luca', testo: 'Primo commento', data: '2026-09-01', risposte: [] }],
    };
  });

  it('pulsanti icona hanno type="button" e target touch >= 26px', () => {
    render(React.createElement(CommentsSection, { $, c: card }));
    for (const label of ['Rispondi', 'Modifica commento', 'Elimina commento']) {
      const btn = screen.getByRole('button', { name: label });
      expect(btn).toHaveAttribute('type', 'button');
      expect(btn.style.minWidth).toBe('26px');
      expect(btn.style.minHeight).toBe('26px');
    }
  });

  it('risposta: Invio invia, Shift+Invio non invia, Escape annulla e disabilitato usa --sb-text-3', () => {
    const { rerender } = render(
      React.createElement(CommentsSection, {
        $: Object.assign({}, $, { replyTo: { id: 'cm1', autore: 'Luca' }, replyTesto: '' }),
        c: card,
      })
    );
    const inviaBtn = screen.getByRole('button', { name: 'Invia risposta' });
    expect(inviaBtn).toHaveAttribute('type', 'button');
    expect(inviaBtn.style.color).toBe('var(--sb-text-3)');

    rerender(
      React.createElement(CommentsSection, {
        $: Object.assign({}, $, { replyTo: { id: 'cm1', autore: 'Luca' }, replyTesto: 'Risposta valida' }),
        c: card,
      })
    );
    const ta = screen.getByLabelText('Testo della risposta');
    fireEvent.keyDown(ta, { key: 'Enter', shiftKey: true });
    expect($.addReply).not.toHaveBeenCalled();

    fireEvent.keyDown(ta, { key: 'Enter', shiftKey: false });
    expect($.addReply).toHaveBeenCalledWith('cm1');

    fireEvent.keyDown(ta, { key: 'Escape' });
    expect($.setReplyTo).toHaveBeenCalledWith(null);
    expect($.setReplyTesto).toHaveBeenCalledWith('');
  });

  it('modifica: Escape annulla e bottone Salva disabilitato usa --sb-text-3', () => {
    render(
      React.createElement(CommentsSection, {
        $: Object.assign({}, $, { editingCm: { id: 'cm1', testo: '   ' } }),
        c: card,
      })
    );
    const salvaBtn = screen.getByRole('button', { name: 'Salva commento' });
    expect(salvaBtn).toHaveAttribute('type', 'button');
    expect(salvaBtn.style.color).toBe('var(--sb-text-3)');

    const ta = screen.getByLabelText('Testo del commento da modificare');
    fireEvent.keyDown(ta, { key: 'Escape' });
    expect($.setEditingCm).toHaveBeenCalledWith(null);
  });
});
