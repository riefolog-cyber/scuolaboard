// QuizPanel.test.tsx — Test export CSV sicuro dei risultati quiz e visibilità pulsante docente
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';
import QuizPanel, { buildQuizRisultatiCsv, calcolaAccuratezzaDomande } from './QuizPanel.tsx';

afterEach(cleanup);

describe('QuizPanel — export CSV risultati e andamento domande', () => {
  it('buildQuizRisultatiCsv ordina per percentuale decrescente e neutralizza formule CSV', () => {
    var csv = buildQuizRisultatiCsv([
      {
        studente: '=CMD|calc',
        punteggio: { score: 2, totale: 4, pct: 50 },
        aiValutato: false,
        data: '2026-12-20',
      },
      {
        studente: 'Anna Bianchi',
        punteggio: { score: 4, totale: 4, pct: 100 },
        aiValutato: true,
        data: '2026-12-20',
      },
    ]);
    var lines = csv.split('\r\n');
    expect(lines[0]).toBe('"Studente";"Punteggio";"Totale";"Percentuale";"Valutato AI";"Data"');
    expect(lines[1]).toBe('"Anna Bianchi";"4";"4";"100%";"Sì";"2026-12-20"');
    expect(lines[2]).toBe('"\'=CMD|calc";"2";"4";"50%";"No";"2026-12-20"');
  });

  it('calcolaAccuratezzaDomande esclude le aperte e calcola la percentuale corretta per domanda', () => {
    var domande = [
      { tipo: 'verofalso', testo: 'La Terra gira intorno al Sole', corretta: 0 },
      { tipo: 'multipla', testo: '2 + 2 =', opzioni: ['3', '4', '5'], corretta: 1 },
      { tipo: 'aperta', testo: 'Spiega il concetto' },
    ];
    var risposte = [
      { risposte: { 0: 0, 1: 1, 2: 'Testo libero' } },
      { risposte: { 0: 0, 1: 0, 2: 'Altro testo' } },
      { risposte: { 0: 1 } },
    ];
    var acc = calcolaAccuratezzaDomande(domande, risposte);
    expect(acc.length).toBe(2);
    expect(acc[0]).toEqual({
      indice: 0,
      testo: 'La Terra gira intorno al Sole',
      corrette: 2,
      totale: 3,
      pct: 67,
    });
    expect(acc[1]).toEqual({
      indice: 1,
      testo: '2 + 2 =',
      corrette: 1,
      totale: 2,
      pct: 50,
    });
  });

  it('mostra il pulsante CSV e il riquadro andamento al docente solo quando ci sono risposte', () => {
    var card = {
      id: 'q1',
      titolo: 'Quiz Storia',
      quizDomande: [{ tipo: 'verofalso', testo: 'Domanda 1', opzioni: ['Vero', 'Falso'], corretta: 0 }],
    };
    var base$ = {
      isProf: true,
      simulaSt: false,
      timeAgo: () => 'ora',
      confirmResetRisposte: vi.fn(),
      quizRisposte: [],
    };
    var view = render(React.createElement(QuizPanel, { $: base$, c: card }));
    expect(screen.queryByRole('button', { name: 'Esporta risultati quiz in CSV' })).toBeNull();
    expect(screen.queryByText(/ANDAMENTO PER DOMANDA/)).toBeNull();

    view.rerender(
      React.createElement(QuizPanel, {
        $: Object.assign({}, base$, {
          quizRisposte: [
            { cardId: 'q1', studente: 'Luca', risposte: { 0: 0 }, punteggio: { score: 1, totale: 1, pct: 100 } },
          ],
        }),
        c: card,
      })
    );
    expect(screen.getByRole('button', { name: 'Esporta risultati quiz in CSV' })).toBeTruthy();
    expect(screen.getByText(/ANDAMENTO PER DOMANDA/)).toBeTruthy();
    expect(screen.getByText('100% (1/1)')).toBeTruthy();
  });
});
