// ProposalsPanel.test.tsx — Tests for ProposalsPanel component
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

beforeEach(() => {
  window.SB = window.SB || {};
  (window as any).fbDel = () => Promise.resolve();
});

import ProposalsPanel from './ProposalsPanel.tsx';

function make$(overrides = {}) {
  return Object.assign(
    {
      isProf: false,
      simulaSt: false,
      cards: [],
      visible: [],
      preferiti: [],
      proposte: [],
      user: null,
      myName: () => 'Studente Test',
      appCard: () => {},
      setShowRifiutaModal: () => {},
      openCard: () => {},
      setShowBanner: () => {},
      setNewCardsBanner: () => {},
      markSeen: () => {},
      showBanner: false,
      newCardsBanner: [],
    },
    overrides
  );
}

describe('ProposalsPanel', () => {
  it('renders nothing when no relevant content', () => {
    var $ = make$();
    var { container } = render(React.createElement(ProposalsPanel, { $ }));
    expect(container.innerHTML).toBe('');
  });

  it('shows pending proposals for professor', () => {
    var $ = make$({
      isProf: true,
      proposte: [{ id: 1, titolo: 'Mia proposta', autore: 'Studente', proposta: true }],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText(/PROPOSTE IN ATTESA/)).toBeTruthy();
    expect(screen.getByText('Mia proposta')).toBeTruthy();
  });

  it('shows pending proposals for student author', () => {
    var $ = make$({
      isProf: false,
      user: { uid: '123' },
      cards: [{ id: 1, titolo: 'La mia proposta', autore: 'Studente Test', proposta: true }],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText(/LE TUE PROPOSTE IN ATTESA/)).toBeTruthy();
    expect(screen.getByText('La mia proposta')).toBeTruthy();
  });

  it('shows rejected proposals for student', () => {
    var $ = make$({
      isProf: false,
      user: { uid: '123' },
      cards: [
        {
          id: 2,
          titolo: 'Proposta rifiutata',
          autore: 'Studente Test',
          proposta: 'rifiutata',
          motivazioneRifiuto: 'Non pertinente',
        },
      ],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText(/PROPOSTE RIFIUTATE/)).toBeTruthy();
    expect(screen.getByText('Proposta rifiutata')).toBeTruthy();
    expect(screen.getByText(/Non pertinente/)).toBeTruthy();
  });

  it('shows favorites section for student with visible preferiti', () => {
    var $ = make$({
      isProf: false,
      preferiti: ['1'],
      visible: [{ id: 1, titolo: 'Card Preferita', tipo: 'domanda', classi: ['TUTTE'], commenti: [], likes: 0 }],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText(/I TUOI PREFERITI/)).toBeTruthy();
    expect(screen.getByText('Card Preferita')).toBeTruthy();
  });

  it('shows new cards banner for student', () => {
    var $ = make$({
      isProf: false,
      showBanner: true,
      newCardsBanner: [{ id: 3, titolo: 'Nuova card!' }],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText(/nuova card!/)).toBeTruthy();
    expect(screen.getByText('Nuova card!')).toBeTruthy();
  });

  it('usa il plurale corretto quando ci sono più card nuove nel banner', () => {
    var $ = make$({
      isProf: false,
      showBanner: true,
      newCardsBanner: [
        { id: 3, titolo: 'Card A' },
        { id: 4, titolo: 'Card B' },
      ],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText('+2 nuove card!')).toBeTruthy();
  });

  it('renders nothing for professor with no pending proposals', () => {
    var $ = make$({ isProf: true, proposte: [] });
    var { container } = render(React.createElement(ProposalsPanel, { $ }));
    expect(container.innerHTML).toBe('');
  });

  it('prof: click sul titolo di una proposta in attesa apre l anteprima via openCard', () => {
    var called: any = null;
    var prop = { id: 9, titolo: 'Approfondimento', autore: 'Luca', proposta: true };
    var $ = make$({
      isProf: true,
      proposte: [prop],
      openCard: (c: any) => {
        called = c;
      },
    });
    render(React.createElement(ProposalsPanel, { $ }));
    const btn = screen.getByRole('button', { name: /Approfondimento/ });
    btn.click();
    expect(called).toEqual(prop);
  });

  it('prof: filtra proposte per classe e approva tutte con conferma inline a 2 step', () => {
    var appCards = vi.fn();
    var appCard = vi.fn();
    var proposte = [
      { id: 'p1', titolo: 'Idea 3AO', autore: 'Anna', classi: ['3AO'], proposta: true },
      { id: 'p2', titolo: 'Idea 3AI', autore: 'Marco', classi: ['3AI'], proposta: true },
      { id: 'p3', titolo: 'Altra 3AO', autore: 'Luca', classi: ['3AO'], proposta: true },
    ];
    var $ = make$({
      isProf: true,
      proposte,
      appCards,
      appCard,
    });
    render(React.createElement(ProposalsPanel, { $ }));

    // Filtro per classe
    fireEvent.click(screen.getByRole('button', { name: '3AO (2)' }));
    expect(screen.getByText('Idea 3AO')).toBeTruthy();
    expect(screen.getByText('Altra 3AO')).toBeTruthy();
    expect(screen.queryByText('Idea 3AI')).toBeNull();

    // Conferma inline a 2 step su proposte filtrate
    fireEvent.click(screen.getByRole('button', { name: 'Approva tutte le 2 proposte' }));
    expect(appCards).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Conferma approvazione di 2 proposte' }));
    expect(appCards).toHaveBeenCalledWith(['p1', 'p3']);
  });

  it('prof: approva tutte usa il fallback appCard se appCards non è presente', () => {
    var appCard = vi.fn();
    var $ = make$({
      isProf: true,
      proposte: [
        { id: 'p1', titolo: 'Proposta 1', autore: 'A', classi: ['3AO'], proposta: true },
        { id: 'p2', titolo: 'Proposta 2', autore: 'B', classi: ['3AO'], proposta: true },
      ],
      appCard,
    });
    render(React.createElement(ProposalsPanel, { $ }));
    fireEvent.click(screen.getByRole('button', { name: 'Approva tutte le 2 proposte' }));
    fireEvent.click(screen.getByRole('button', { name: 'Conferma approvazione di 2 proposte' }));
    expect(appCard).toHaveBeenCalledTimes(2);
    expect(appCard).toHaveBeenNthCalledWith(1, 'p1');
    expect(appCard).toHaveBeenNthCalledWith(2, 'p2');
  });

  it('studente: "Ho capito" archivia la proposta rifiutata in localStorage senza chiamare fbDel', () => {
    localStorage.removeItem('sb_rifiutate_lette_u1');
    var $ = make$({
      isProf: false,
      user: { uid: 'u1', displayName: 'Studente Test', role: 'studente' },
      cards: [{ id: 'rif1', titolo: 'Idea scartata', autore: 'Studente Test', proposta: 'rifiutata', motivazioneRifiuto: 'Fuori tema' }],
    });
    render(React.createElement(ProposalsPanel, { $ }));
    expect(screen.getByText('Idea scartata')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Ho capito/ }));
    expect(screen.queryByText('Idea scartata')).toBeNull();
    expect(JSON.parse(localStorage.getItem('sb_rifiutate_lette_u1') || '[]')).toContain('rif1');
    localStorage.removeItem('sb_rifiutate_lette_u1');
  });
});
