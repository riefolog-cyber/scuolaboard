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
});
