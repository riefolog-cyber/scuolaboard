// SommarioModal.test.tsx — regressione: il componente usava `React` nudo
// (righe useState/useEffect) senza importarlo. Il refactor UMD→ES ha rimosso
// window.React → ReferenceError "React is not defined" al primo render
// (lazy-loaded, quindi il crash appariva solo al click su "📝 Riassumi").
// Il test monta il componente VERO e verifica che non esploda e che renda
// il contenuto atteso.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import SommarioModal, { formatSommarioMarkdown } from './SommarioModal.tsx';

function mk$(overrides: any = {}) {
  return Object.assign(
    {
      isLight: false,
      showSommario: 'c1',
      cards: [
        {
          id: 'c1',
          titolo: 'Lezione su X',
          commenti: [{ id: 'cm1', autore: 'A', testo: 'ciao', data: '2026-08-01' }],
        },
      ],
      sommarioResult: {},
      sommarioLoading: null,
      setShowSommario: () => {},
      riassuntiCommentiRun: () => {},
    },
    overrides
  );
}

describe('SommarioModal', () => {
  it('rende il titolo della card e i commenti senza crash', () => {
    render(React.createElement(SommarioModal, { $: mk$() }));
    expect(screen.getByText(/Riassunto discussione/)).toBeTruthy();
    expect(screen.getByText(/Lezione su X/)).toBeTruthy();
    expect(screen.getByText(/1 commento\b/)).toBeTruthy();
  });

  it('mostra il risultato del riassunto quando presente', () => {
    render(
      React.createElement(SommarioModal, {
        $: mk$({ sommarioResult: { c1: 'Il riassunto generato dall AI' } }),
      })
    );
    expect(screen.getByText(/Il riassunto generato dall AI/)).toBeTruthy();
  });

  it('mostra lo spinner durante l analisi', () => {
    render(
      React.createElement(SommarioModal, {
        $: mk$({ sommarioLoading: 'c1' }),
      })
    );
    var status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(screen.getByText(/Analisi in corso/)).toBeTruthy();
  });

  it('ritorna null senza card aperta', () => {
    const { container } = render(React.createElement(SommarioModal, { $: mk$({ showSommario: null }) }));
    expect(container.innerHTML).toBe('');
  });

  it('chiude la modale alla pressione del tasto Escape', () => {
    const setShowSommario = vi.fn();
    render(React.createElement(SommarioModal, { $: mk$({ setShowSommario }) }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowSommario).toHaveBeenCalledWith(null);
  });

  it('copia il riassunto negli appunti dal pulsante Copia', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(
      React.createElement(SommarioModal, {
        $: mk$({ sommarioResult: { c1: 'Riassunto sintetico pronto' } }),
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Copia riassunto' }));
    expect(writeText).toHaveBeenCalledWith('Riassunto sintetico pronto');
    expect(screen.getByText('✓ Copiato')).toBeTruthy();
  });

  it('mostra il badge ufficiale Supporto IA quando il riassunto è presente (regola 3 AGENTS.md)', () => {
    render(
      React.createElement(SommarioModal, {
        $: mk$({ sommarioResult: { c1: 'Sintesi conforme AI Act' } }),
      })
    );
    expect(screen.getByText('Supporto IA – revisionato dal docente')).toBeTruthy();
  });

  it('annulla ✓ Copiato se navigator.clipboard.writeText rifiuta', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('clipboard denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(
      React.createElement(SommarioModal, {
        $: mk$({ sommarioResult: { c1: 'Testo di prova' } }),
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Copia riassunto' }));
    await waitFor(() => {
      expect(screen.queryByText('✓ Copiato')).toBeNull();
    });
  });

  it('mostra toast warn se navigator.clipboard non è disponibile', () => {
    const origClipboard = navigator.clipboard;
    const showToast = vi.fn();
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    try {
      render(
        React.createElement(SommarioModal, {
          $: mk$({ sommarioResult: { c1: 'Testo senza clipboard' }, showToast }),
        })
      );
      fireEvent.click(screen.getByRole('button', { name: 'Copia riassunto' }));
      expect(showToast).toHaveBeenCalledWith('Appunti non disponibili in questo browser', 'warn');
      expect(screen.queryByText('✓ Copiato')).toBeNull();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        value: origClipboard,
        configurable: true,
      });
    }
  });

  it('formatSommarioMarkdown include titolo, testo e badge AI', () => {
    expect(formatSommarioMarkdown('Titolo', '')).toBe('');
    const md = formatSommarioMarkdown('Lezione su X', 'Sintesi chiara');
    expect(md).toContain('# Riassunto discussione: Lezione su X');
    expect(md).toContain('Sintesi chiara');
    expect(md).toContain('🤖 Supporto IA – revisionato dal docente');
  });

  it('esporta il riassunto in Markdown e mostra errore se il download non è disponibile', () => {
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-md');
    const revokeObjectURL = vi.fn();
    const showToast = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    try {
      render(
        React.createElement(SommarioModal, {
          $: mk$({ sommarioResult: { c1: 'Contenuto da esportare' }, showToast }),
        })
      );
      fireEvent.click(screen.getByRole('button', { name: 'Esporta riassunto in Markdown' }));
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(showToast).not.toHaveBeenCalled();

      createObjectURL.mockImplementation(() => {
        throw new Error('no blob');
      });
      fireEvent.click(screen.getByRole('button', { name: 'Esporta riassunto in Markdown' }));
      expect(showToast).toHaveBeenCalledWith('Esportazione non riuscita in questo browser', 'err');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', { value: origCreateObjectURL, configurable: true });
      Object.defineProperty(URL, 'revokeObjectURL', { value: origRevokeObjectURL, configurable: true });
      clickSpy.mockRestore();
    }
  });
});
