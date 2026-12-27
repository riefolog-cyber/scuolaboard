// ProfiloModal.test.tsx — test nome fallback, statistiche, riepilogo quiz e accessibilità
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import ProfiloModal from './ProfiloModal.tsx';

describe('ProfiloModal', () => {
  it('non mostra undefined se cognome manca e calcola il riepilogo quiz dell anno corrente', () => {
    const setShowProfilo = vi.fn();
    render(
      React.createElement(ProfiloModal, {
        showProfilo: true,
        isProf: false,
        user: { uid: 'u1', nome: 'Luca', photoURL: null },
        classeCorrente: '3AO',
        myName: () => 'Luca',
        preferiti: ['c1'],
        cards: [
          { id: 'c1', commenti: [{ autore: 'Luca', risposte: [] }], likesBy: ['Luca'], opzioni: [] },
          { id: 'q1', commenti: [], likesBy: [], opzioni: [] },
          { id: 'q2', commenti: [], likesBy: [], opzioni: [] },
        ],
        quizRisposte: [
          { cardId: 'q1', studente: 'Luca', punteggio: { pct: 80 } },
          { cardId: 'q2', studente: 'Luca', punteggio: { pct: 100 } },
          { cardId: 'old', studente: 'Luca', punteggio: { pct: 20 } },
          { cardId: 'q1', studente: 'Giulia', punteggio: { pct: 50 } },
        ],
        setShowProfilo,
      })
    );

    expect(screen.getByText('Luca')).toBeInTheDocument();
    expect(screen.queryByText(/undefined/i)).toBeNull();
    expect(screen.getByText(/Quiz completati:/)).toHaveTextContent('🧩 Quiz completati: 2 · Media: 90%');

    const chiudiBtn = screen.getByRole('button', { name: 'Chiudi' });
    expect(chiudiBtn).toHaveAttribute('type', 'button');
    fireEvent.click(chiudiBtn);
    expect(setShowProfilo).toHaveBeenCalledWith(false);
  });

  it('mostra prossime scadenze ordinate, sondaggi da votare e permette di aprire la card', () => {
    const setShowProfilo = vi.fn();
    const openCard = vi.fn();
    const fra1g = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const fra5g = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const passata = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    render(
      React.createElement(ProfiloModal, {
        showProfilo: true,
        isProf: false,
        user: { uid: 'u1', nome: 'Luca', photoURL: null },
        classeCorrente: '3AO',
        myName: () => 'Luca',
        preferiti: [],
        cards: [
          { id: 'c-late', titolo: 'Verifica lontana', classi: ['3AO'], scadenza: fra5g, commenti: [], likesBy: [] },
          { id: 'c-past', titolo: 'Scadenza passata', classi: ['3AO'], scadenza: passata, commenti: [], likesBy: [] },
          { id: 'c-soon', titolo: 'Compito urgente', classi: ['3AO'], scadenza: fra1g, commenti: [], likesBy: [] },
          { id: 'c-other', titolo: 'Altra classe', classi: ['4AI'], scadenza: fra1g, commenti: [], likesBy: [] },
          {
            id: 's-open',
            tipo: 'sondaggio',
            titolo: 'Sondaggio gita',
            classi: ['3AO'],
            opzioni: [{ testo: 'Sì', voti: [] }],
            commenti: [],
            likesBy: [],
          },
          {
            id: 's-done',
            tipo: 'sondaggio',
            titolo: 'Sondaggio votato',
            classi: ['3AO'],
            opzioni: [{ testo: 'Sì', voti: ['Luca'] }],
            commenti: [],
            likesBy: [],
          },
        ],
        quizRisposte: [],
        setShowProfilo,
        openCard,
      })
    );

    expect(screen.getByText(/1 sondaggio ancora da votare/)).toBeInTheDocument();
    expect(screen.getByText('📅 Prossime scadenze')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Esporta le tue scadenze/i })).toBeInTheDocument();
    expect(screen.queryByText('Scadenza passata')).toBeNull();
    expect(screen.queryByText('Altra classe')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Compito urgente/ }));
    expect(setShowProfilo).toHaveBeenCalledWith(false);
    expect(openCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'c-soon' }));
  });

  it('mostra i quiz della classe non ancora completati e apre la card al click', () => {
    const setShowProfilo = vi.fn();
    const openCard = vi.fn();
    render(
      React.createElement(ProfiloModal, {
        showProfilo: true,
        isProf: false,
        user: { uid: 'u1', nome: 'Luca', photoURL: null },
        classeCorrente: '3AO',
        myName: () => 'Luca',
        preferiti: [],
        cards: [
          {
            id: 'q-done',
            tipo: 'quiz',
            titolo: 'Quiz già svolto',
            classi: ['3AO'],
            quizDomande: [{ tipo: 'verofalso', testo: 'D1', opzioni: ['V', 'F'], corretta: 0 }],
            commenti: [],
            likesBy: [],
          },
          {
            id: 'q-todo',
            tipo: 'quiz',
            titolo: 'Quiz frazioni da fare',
            classi: ['3AO'],
            quizDomande: [{ tipo: 'verofalso', testo: 'D1', opzioni: ['V', 'F'], corretta: 0 }],
            commenti: [],
            likesBy: [],
          },
          {
            id: 'q-other',
            tipo: 'quiz',
            titolo: 'Quiz altra classe',
            classi: ['4AI'],
            quizDomande: [{ tipo: 'verofalso', testo: 'D1', opzioni: ['V', 'F'], corretta: 0 }],
            commenti: [],
            likesBy: [],
          },
        ],
        quizRisposte: [{ cardId: 'q-done', studente: 'Luca', punteggio: { pct: 100 } }],
        setShowProfilo,
        openCard,
      })
    );
    expect(screen.getByText(/Quiz da completare \(1\)/)).toBeInTheDocument();
    expect(screen.getByText('Quiz frazioni da fare')).toBeInTheDocument();
    expect(screen.queryByText('Quiz già svolto')).toBeNull();
    expect(screen.queryByText('Quiz altra classe')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Quiz frazioni da fare/ }));
    expect(setShowProfilo).toHaveBeenCalledWith(false);
    expect(openCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'q-todo' }));
  });
});
