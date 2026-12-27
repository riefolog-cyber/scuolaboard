// PartecipazionePanel.test.tsx — privacy ammonizioni, conferma inline ed export CSV
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import React from 'react';
import PartecipazionePanel, { buildPartecipazioneCsv } from './PartecipazionePanel.tsx';

afterEach(cleanup);

function mkProps(roleOverrides: { isProf: boolean; simulaSt: boolean }, cardOverrides: any = {}, eliminaAmm = () => {}) {
  return {
    $: Object.assign(
      {
        ammonizioniMap: {
          'Mario Rossi': [
            { id: 'a1', cardId: 'c1', motivazione: 'Linguaggio inappropriato', modificata: false },
          ],
        },
        setEditAmm: () => {},
        eliminaAmm,
        showToast: () => {},
      },
      roleOverrides
    ),
    c: Object.assign({ id: 'c1', titolo: 'Discussione Test', commenti: [], likesBy: [], opzioni: null }, cardOverrides),
  };
}

describe('PartecipazionePanel — privacy ammonizioni', () => {
  it('mostra le ammonizioni al docente in vista normale', () => {
    render(React.createElement(PartecipazionePanel, mkProps({ isProf: true, simulaSt: false })));
    expect(screen.getByText(/Ammoniti in questa card/)).toBeTruthy();
    expect(screen.getByText(/Mario Rossi/)).toBeTruthy();
    expect(screen.getByText(/Linguaggio inappropriato/)).toBeTruthy();
  });

  it('nasconde ammonizioni e nomi reali in modalità Simula studente', () => {
    render(React.createElement(PartecipazionePanel, mkProps({ isProf: true, simulaSt: true })));
    expect(screen.queryByText(/Ammoniti in questa card/)).toBeNull();
    expect(screen.queryByText(/Mario Rossi/)).toBeNull();
    expect(screen.queryByText(/Linguaggio inappropriato/)).toBeNull();
  });

  it('nasconde ammonizioni e nomi reali allo studente', () => {
    render(React.createElement(PartecipazionePanel, mkProps({ isProf: false, simulaSt: false })));
    expect(screen.queryByText(/Ammoniti in questa card/)).toBeNull();
    expect(screen.queryByText(/Mario Rossi/)).toBeNull();
    expect(screen.queryByText(/Linguaggio inappropriato/)).toBeNull();
  });
});

describe('PartecipazionePanel — conferma inline rimozione ammonizione', () => {
  it('richiede conferma inline (Annulla non elimina, Conferma chiama eliminaAmm) senza window.confirm', () => {
    const eliminaAmm = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm');
    try {
      render(React.createElement(PartecipazionePanel, mkProps({ isProf: true, simulaSt: false }, {}, eliminaAmm)));

      // Click su × apre la conferma inline senza eliminare.
      fireEvent.click(screen.getByRole('button', { name: /Rimuovi ammonizione di Mario Rossi/ }));
      expect(eliminaAmm).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /Conferma rimozione ammonizione di Mario Rossi/ })).toBeTruthy();

      // Annulla richiude la conferma senza eliminare.
      fireEvent.click(screen.getByRole('button', { name: 'Annulla rimozione ammonizione' }));
      expect(eliminaAmm).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /Rimuovi ammonizione di Mario Rossi/ })).toBeTruthy();

      // Riapri e conferma.
      fireEvent.click(screen.getByRole('button', { name: /Rimuovi ammonizione di Mario Rossi/ }));
      fireEvent.click(screen.getByRole('button', { name: /Conferma rimozione ammonizione di Mario Rossi/ }));
      expect(eliminaAmm).toHaveBeenCalledTimes(1);
      expect(eliminaAmm).toHaveBeenCalledWith('Mario Rossi', 'a1');
      expect(confirmSpy).not.toHaveBeenCalled();
    } finally {
      confirmSpy.mockRestore();
    }
  });
});

describe('PartecipazionePanel — export CSV partecipazione', () => {
  it('buildPartecipazioneCsv conta commenti+risposte, ordina alfabeticamente e sanitizza formula injection', () => {
    const csv = buildPartecipazioneCsv({
      commentiV: [
        { autore: 'Zara Neri', testo: 'Ciao', risposte: [{ autore: 'Anna Bianchi', testo: 'Sì' }, { autore: 'Prof', testo: 'Ok' }] },
        { autore: 'Anna Bianchi', testo: 'Altro' },
      ],
      likers: ['Anna Bianchi', '=SUM(A1)'],
      votanti: ['Zara Neri'],
      totPart: ['Zara Neri', 'Anna Bianchi', '=SUM(A1)'],
    });
    const righe = csv.split('\r\n');
    expect(righe[0]).toBe('Studente;Commenti;Like;Voto sondaggio');
    // Formula injection sanitizzata con apice iniziale dentro doppi apici
    expect(righe[1]).toBe('"\'=SUM(A1)";"0";"Sì";"No"');
    expect(righe[2]).toBe('"Anna Bianchi";"2";"Sì";"No"');
    expect(righe[3]).toBe('"Zara Neri";"1";"No";"Sì"');
  });

  it('mostra il pulsante CSV solo al docente attivo quando ci sono partecipanti', () => {
    const cardConPart = {
      commenti: [{ id: 'cm1', autore: 'Anna Bianchi', testo: 'Presente' }],
      likesBy: [],
      opzioni: null,
    };
    const { rerender } = render(
      React.createElement(PartecipazionePanel, mkProps({ isProf: true, simulaSt: false }, cardConPart))
    );
    expect(screen.getByRole('button', { name: 'Esporta partecipazione in CSV' })).toBeTruthy();

    rerender(React.createElement(PartecipazionePanel, mkProps({ isProf: true, simulaSt: true }, cardConPart)));
    expect(screen.queryByRole('button', { name: 'Esporta partecipazione in CSV' })).toBeNull();

    rerender(React.createElement(PartecipazionePanel, mkProps({ isProf: false, simulaSt: false }, cardConPart)));
    expect(screen.queryByRole('button', { name: 'Esporta partecipazione in CSV' })).toBeNull();

    // Nessun partecipante → nascosto anche al prof.
    rerender(React.createElement(PartecipazionePanel, mkProps({ isProf: true, simulaSt: false })));
    expect(screen.queryByRole('button', { name: 'Esporta partecipazione in CSV' })).toBeNull();
  });

  it('usa token theme-aware --sb-success-fg e --sb-warn-fg sui contatori Commenti e Votanti', () => {
    render(
      React.createElement(
        PartecipazionePanel,
        mkProps({ isProf: true, simulaSt: false }, { commenti: [{ id: 'c1', autore: 'A', testo: 'x' }], opzioni: [{ testo: 'Sì', voti: ['A'] }] })
      )
    );
    const commentiVal = screen.getByText('Commenti').previousSibling as HTMLElement;
    const votantiVal = screen.getByText('Votanti').previousSibling as HTMLElement;
    expect(commentiVal.style.color).toBe('var(--sb-success-fg)');
    expect(votantiVal.style.color).toBe('var(--sb-warn-fg)');
  });
});
