// AnalisiAIPanel.test.tsx — Test per la vista Analisi AI e il pulsante Copia analisi
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import AnalisiAIPanel, { formatAnalisiTesto, formatAnalisiMarkdown } from './AnalisiAIPanel.tsx';

function mk$(overrides: any = {}) {
  return Object.assign(
    {
      aiTarget: 'tutte',
      setAiTarget: vi.fn(),
      CLASSI_LIST: ['3A', '4B'],
      runAI: vi.fn(),
      aiRunning: false,
      aiErr: null,
      aiResult: null,
    },
    overrides
  );
}

describe('AnalisiAIPanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('rende il pannello e avvia l analisi AI al click', () => {
    const runAI = vi.fn();
    render(React.createElement(AnalisiAIPanel, { $: mk$({ runAI }) }));
    expect(screen.getByText('Analisi AI della bacheca')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Avvia analisi AI/ }));
    expect(runAI).toHaveBeenCalledTimes(1);
  });

  it('copia il riepilogo AI negli appunti e mostra il feedback ✓ Copiato', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(
      React.createElement(AnalisiAIPanel, {
        $: mk$({
          aiResult: {
            riepilogo: 'Buona partecipazione della classe.',
            dibattito: 'Discussione focalizzata sui temi chiave.',
          },
        }),
      })
    );
    expect(screen.getByText('Buona partecipazione della classe.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copia analisi AI' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0][0];
    expect(copied).toContain('RIEPILOGO\nBuona partecipazione della classe.');
    expect(copied).toContain('DIBATTITO\nDiscussione focalizzata sui temi chiave.');
    expect(screen.getByText('✓ Copiato')).toBeInTheDocument();
  });

  it('formatAnalisiTesto include punti_chiave e spunti_dibattito nel formato singolo e suddiviso', () => {
    var testoSingolo = formatAnalisiTesto({
      riepilogo: 'Sintesi',
      punti_chiave: ['Punto A', 'Punto B'],
      spunti_dibattito: ['Domanda 1'],
    });
    expect(testoSingolo).toContain('PUNTI CHIAVE\n- Punto A\n- Punto B');
    expect(testoSingolo).toContain('SPUNTI DIDATTICI\n- Domanda 1');

    var testoSuddiviso = formatAnalisiTesto({
      '3A': {
        riepilogo: 'Ottimo lavoro',
        punti_chiave: ['Chiave 3A'],
        spunti_dibattito: ['Spunto 3A'],
      },
    });
    expect(testoSuddiviso).toContain('=== 3A ===');
    expect(testoSuddiviso).toContain('Punti chiave:\n- Chiave 3A');
    expect(testoSuddiviso).toContain('Spunti didattici:\n- Spunto 3A');
  });

  it('formatAnalisiMarkdown genera intestazioni Markdown e badge di trasparenza AI', () => {
    var md = formatAnalisiMarkdown(
      {
        riepilogo: 'Ottima partecipazione',
        dibattito: 'Vivace',
        punti_chiave: ['Idea 1'],
        spunti_dibattito: ['Approfondire tema X'],
      },
      '3A'
    );
    expect(md).toContain('# Analisi AI della bacheca');
    expect(md).toContain('_Classe 3A_');
    expect(md).toContain('## Riepilogo');
    expect(md).toContain('1. Idea 1');
    expect(md).toContain('- Approfondire tema X');
    expect(md).toContain('Supporto IA – revisionato dal docente');
  });

  it('mostra BadgeAi ufficiale e il pulsante di esportazione Markdown quando c è un risultato', () => {
    render(
      React.createElement(AnalisiAIPanel, {
        $: mk$({
          aiResult: {
            riepilogo: 'Sintesi completa',
            punti_chiave: ['Punto 1'],
          },
        }),
      })
    );
    expect(screen.getByText(/Supporto IA – revisionato dal docente/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scarica report AI in Markdown' })).toBeInTheDocument();
  });

  it('mostra errore con role="alert" e gestisce errori di esportazione .md con toast', () => {
    const showToast = vi.fn();
    render(React.createElement(AnalisiAIPanel, { $: mk$({ aiErr: 'Errore di rete AI', showToast }) }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Errore di rete AI/);
    expect(screen.getByRole('button', { name: /Avvia analisi AI/ })).toHaveAttribute('type', 'button');

    cleanup();
    const origBlob = (window as any).Blob;
    (window as any).Blob = function () {
      throw new Error('Blob non supportato');
    };
    try {
      render(
        React.createElement(AnalisiAIPanel, {
          $: mk$({
            aiResult: { riepilogo: 'Testo di prova' },
            showToast,
          }),
        })
      );
      fireEvent.click(screen.getByRole('button', { name: 'Scarica report AI in Markdown' }));
      expect(showToast).toHaveBeenCalledWith('Esportazione non riuscita in questo browser', 'err');
    } finally {
      (window as any).Blob = origBlob;
    }
  });

  it('mostra toast di avviso se Copia analisi viene premuto senza clipboard disponibile', () => {
    const showToast = vi.fn();
    const origClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    try {
      render(
        React.createElement(AnalisiAIPanel, {
          $: mk$({
            aiResult: { riepilogo: 'Testo AI' },
            showToast,
          }),
        })
      );
      fireEvent.click(screen.getByRole('button', { name: 'Copia analisi AI' }));
      expect(showToast).toHaveBeenCalledWith('Appunti non disponibili in questo browser', 'warn');
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        value: origClipboard,
        configurable: true,
      });
    }
  });
});
