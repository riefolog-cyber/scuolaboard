// AnalisiAIPanel.test.tsx — Test per la vista Analisi AI e il pulsante Copia analisi
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import AnalisiAIPanel from './AnalisiAIPanel.tsx';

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
});
