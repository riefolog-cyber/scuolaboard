// AIPanel.test.tsx — Test conferma inline eliminazione analisi AI e visibilità per ruolo
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';

import AIPanel, { formatCardAiTesto } from './AIPanel.tsx';

afterEach(cleanup);

function mkProps(overrides: any = {}) {
  var c = {
    id: 'c1',
    titolo: 'Lezione AI',
    commenti: [{ id: 'm1', data: '2026-12-20T10:00:00Z', testo: 'Nuovo commento' }],
    aiAnalisi: {
      data: '2026-12-19T10:00:00Z',
      sintesi: 'Sintesi di prova',
      spunto: 'Spunto di prova',
    },
  };
  return {
    $: Object.assign(
      {
        isProf: true,
        simulaSt: false,
        aiMap: {},
        cardAiOpen: 'c1',
        cardAiLoad: null,
        cards: [c],
        fmtDT: () => '19/12/2026 10:00',
        runCardAI: vi.fn(),
        eliminaAnalisiAI: vi.fn(),
        setCardAiOpen: vi.fn(),
      },
      overrides.$
    ),
    c: overrides.c || c,
  };
}

describe('AIPanel', () => {
  it('elimina analisi usa conferma inline senza chiamare window.confirm', () => {
    var confirmSpy = vi.spyOn(window, 'confirm');
    var props = mkProps();
    render(React.createElement(AIPanel, props));

    expect(screen.getByText(/1 nuovi comm\./)).toBeTruthy();
    fireEvent.click(screen.getByText(/Elimina analisi/));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(props.$.eliminaAnalisiAI).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Annulla'));
    expect(props.$.eliminaAnalisiAI).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText(/Elimina analisi/));
    fireEvent.click(screen.getByText('Conferma elimina'));
    expect(props.$.eliminaAnalisiAI).toHaveBeenCalledWith('c1');
    confirmSpy.mockRestore();
  });

  it('studente vede il contenuto AI ma non i controlli di eliminazione o rigenerazione', () => {
    var props = mkProps({ $: { isProf: false } });
    render(React.createElement(AIPanel, props));

    expect(screen.getByText('Sintesi di prova')).toBeTruthy();
    expect(screen.queryByText(/Elimina analisi/)).toBeNull();
    expect(screen.queryByText(/Rigenera/)).toBeNull();
  });

  it('mostra lo spinner anche quando card.id è numerico e cardAiLoad è stringa', () => {
    var numCard = {
      id: 17123456,
      titolo: 'Lezione numerica',
      commenti: [],
    };
    var props = mkProps({
      c: numCard,
      $: {
        cardAiOpen: '17123456',
        cardAiLoad: '17123456',
        cards: [numCard],
      },
    });
    render(React.createElement(AIPanel, props));
    var status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('⚙️ Analisi in corso…');
  });

  it('formatCardAiTesto include tutte le sezioni presenti e il badge AI', () => {
    expect(formatCardAiTesto(null, 'Titolo')).toBe('');
    expect(formatCardAiTesto({}, 'Titolo')).toBe('');
    var testo = formatCardAiTesto(
      {
        sintesi: 'Sintesi breve',
        dinamica: 'Dinamica vivace',
        spunto: 'Spunto utile',
        domande_stimolo: ['Prima domanda?', 'Seconda domanda?'],
      },
      'Lezione AI'
    );
    expect(testo).toContain('ANALISI AI — Lezione AI');
    expect(testo).toContain('SINTESI\nSintesi breve');
    expect(testo).toContain('DINAMICA\nDinamica vivace');
    expect(testo).toContain('SPUNTO DIDATTICO\nSpunto utile');
    expect(testo).toContain('1. Prima domanda?\n2. Seconda domanda?');
    expect(testo).toContain('🤖 Supporto IA – revisionato dal docente');
  });

  it('copia analisi AI negli appunti e avvisa con toast warn se clipboard non è disponibile', () => {
    var origClipboard = navigator.clipboard;
    var writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    var showToast = vi.fn();
    try {
      var props = mkProps({ $: { showToast } });
      render(React.createElement(AIPanel, props));
      fireEvent.click(screen.getByRole('button', { name: 'Copia analisi AI' }));
      expect(writeText).toHaveBeenCalledTimes(1);
      var copied = writeText.mock.calls[0][0];
      expect(copied).toContain('ANALISI AI — Lezione AI');
      expect(copied).toContain('Sintesi di prova');
      expect(copied).toContain('🤖 Supporto IA – revisionato dal docente');
      expect(screen.getByText('✓ Copiato')).toBeTruthy();

      cleanup();
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        configurable: true,
      });
      render(React.createElement(AIPanel, mkProps({ $: { showToast } })));
      fireEvent.click(screen.getByRole('button', { name: 'Copia analisi AI' }));
      expect(showToast).toHaveBeenCalledWith('Appunti non disponibili in questo browser', 'warn');
      expect(screen.queryByText('✓ Copiato')).toBeNull();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        value: origClipboard,
        configurable: true,
      });
    }
  });
});
