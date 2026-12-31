// PrintModal.test.tsx — Tests for the print/PDF preview modal
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import React from 'react';

import PrintModal from './PrintModal.tsx';

function mkCards() {
  return [
    {
      id: 'c1',
      titolo: 'Le frazioni',
      tipo: 'info',
      testo: 'Ripasso delle frazioni equivalenti.',
      classi: ['3A'],
      likes: 5,
      commenti: [{ id: 'x' }, { id: 'y' }],
      autore: 'Prof. Bianchi',
    },
    {
      id: 'c2',
      titolo: 'Quiz su Roma',
      tipo: 'quiz',
      classi: ['3A'],
      quizDomande: [{ testo: 'Anno?' }, { testo: 'Chi?' }],
    },
  ];
}

function renderModal(props = {}) {
  const base = {
    showStampa: true,
    setShowStampa: vi.fn(),
    visibleSorted: mkCards(),
    cards: [],
    annoScolastico: '2026/2027',
    filterClasse: '3A',
    isProf: true,
    simulaSt: false,
    tipoIcon: (t: string) => (t === 'quiz' ? '🧩' : '📌'),
  };
  return render(React.createElement(PrintModal, Object.assign({}, base, props)));
}

describe('PrintModal', () => {
  beforeEach(() => {
    vi.spyOn(window, 'print').mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders nothing when closed', () => {
    const { container } = renderModal({ showStampa: false });
    expect(container.firstChild).toBeNull();
  });

  it('shows the paper preview with the visible cards', () => {
    renderModal();
    expect(screen.getByText('ANTEPRIMA STAMPA')).toBeInTheDocument();
    expect(screen.getByText(/2 card/)).toBeInTheDocument();
    expect(screen.getByText(/Le frazioni/)).toBeInTheDocument();
    expect(screen.getByText(/Quiz su Roma/)).toBeInTheDocument();
  });

  it('prints via window.print', () => {
    renderModal();
    fireEvent.click(screen.getByText(/Stampa \/ Salva PDF/));
    expect(window.print).toHaveBeenCalled();
  });

  it('closes via ✕ and via the backdrop', () => {
    const setShowStampa = vi.fn();
    const { container } = renderModal({ setShowStampa });
    fireEvent.click(screen.getByLabelText('Chiudi anteprima stampa'));
    expect(setShowStampa).toHaveBeenCalledWith(false);
    // backdrop (primo figlio fixed)
    fireEvent.click(container.firstChild!);
    expect(setShowStampa).toHaveBeenCalledWith(false);
  });

  it('shows the empty state when there are no cards', () => {
    renderModal({ visibleSorted: [] });
    expect(screen.getByText('Nessuna card da stampare.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Stampa \/ Salva PDF/ })).toBeDisabled();
  });

  it('lists the active filters in the header and preview', () => {
    renderModal();
    // filtro classe mostrato sia nell'intestazione UI sia nell'anteprima
    expect(screen.getAllByText(/classe 3A/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/classe 3A/).length).toBe(2);
  });

  // Il confronto era con 'TUTTE' maiuscolo mentre `filterClasse` vale 'tutte' /
  // '_solo' / il nome della classe: il foglio stampava «classe tutte» e, nella
  // vista solo prof, «classe _solo» — un identificatore interno su un documento
  // che finisce in mano agli studenti.
  it('«tutte le classi» si legge così, non come «classe tutte»', () => {
    renderModal({ filterClasse: 'tutte' });
    expect(screen.getAllByText(/tutte le classi/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('classe tutte');
  });

  it('la vista solo prof non stampa l\'identificatore «_solo»', () => {
    renderModal({ filterClasse: '_solo' });
    expect(screen.getAllByText(/solo prof/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('_solo');
  });

  it('la destinazione stampata mostra le esclusioni, non il segnaposto TUTTE', () => {
    const cards = [
      { id: 'e1', titolo: 'Gita', tipo: 'info', testo: 'x', classi: ['TUTTE'], classiEscluse: ['3AO'] },
      { id: 'e2', titolo: 'Solo docenti', tipo: 'nota', testo: 'y', classi: [] },
    ];
    const { container } = renderModal({ visibleSorted: cards, filterClasse: '3AO' });
    expect(container.textContent).toContain('Tutte le classi tranne 3AO');
    expect(container.textContent).toContain('Solo prof');
    expect(container.textContent).not.toContain('TUTTE');
  });

  // Il foglio finisce in classe: le proposte non approvate e le card nascoste
  // sono proprio quelle che l'app non mostra agli studenti.
  it('proposte e card nascoste restano fuori dal foglio', () => {
    const cards = [
      { id: 'p1', titolo: 'Card pubblicata', tipo: 'nota', testo: 'x', classi: ['TUTTE'] },
      { id: 'p2', titolo: 'Proposta in attesa', tipo: 'domanda', testo: 'y', classi: ['TUTTE'], proposta: true },
      { id: 'p3', titolo: 'Card nascosta', tipo: 'nota', testo: 'z', classi: ['TUTTE'], visibile: false },
    ];
    const { container } = renderModal({ visibleSorted: cards, filterClasse: 'tutte' });
    expect(container.textContent).not.toContain('Proposta in attesa');
    expect(container.textContent).not.toContain('Card nascosta');
    expect(container.textContent).toContain('2 card fuori dal foglio');
  });

  it('chiude l anteprima stampa con il tasto Escape', () => {
    const setShowStampa = vi.fn();
    renderModal({ setShowStampa });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowStampa).toHaveBeenCalledWith(false);
  });

  it('copia il riepilogo testuale della bacheca negli appunti', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Copia testo bacheca' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0][0];
    expect(copied).toContain('SCUOLABOARD — BACHECA (2026/2027 · classe 3A)');
    expect(copied).toContain('1. Le frazioni [INFO · 3A]');
    expect(copied).toContain('2. Quiz su Roma [QUIZ · 3A]');
    expect(screen.getByText('✓ Copiato')).toBeInTheDocument();
  });

  it('annulla il feedback ✓ Copiato se navigator.clipboard.writeText rifiuta', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('clipboard denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Copia testo bacheca' }));
    await waitFor(() => {
      expect(screen.queryByText('✓ Copiato')).toBeNull();
    });
  });

  it('mostra esportazione Markdown e backup JSON solo al docente (non allo studente)', () => {
    const view = renderModal({ isProf: true, simulaSt: false });
    expect(screen.getByRole('button', { name: 'Esporta bacheca in Markdown' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scarica backup bacheca in JSON' })).toBeInTheDocument();

    view.rerender(
      React.createElement(PrintModal, {
        showStampa: true,
        setShowStampa: vi.fn(),
        visibleSorted: mkCards(),
        cards: [],
        annoScolastico: '2026/2027',
        filterClasse: '3A',
        isProf: false,
        simulaSt: false,
        tipoIcon: () => '📌',
      })
    );
    expect(screen.getByRole('button', { name: 'Esporta bacheca in Markdown' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Scarica backup bacheca in JSON' })).toBeNull();
  });

  it('consente al docente di importare un backup JSON con anteprima e conferma', async () => {
    const importaBackupCards = vi.fn((_items: any[]) => Promise.resolve({ importate: 1, errori: 0 }));
    renderModal({ isProf: true, simulaSt: false, visibleSorted: [], importaBackupCards });

    expect(screen.getByRole('button', { name: 'Importa backup bacheca da JSON' })).toBeEnabled();
    const input = screen.getByLabelText('Seleziona file backup JSON');
    const file = new File(
      [JSON.stringify({ schemaVersion: 1, anno: '2025/2026', cards: [{ titolo: 'Importata', tipo: 'domanda', testo: 'T' }] })],
      'backup.json',
      { type: 'application/json' }
    );
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Pronte 1 card da importare/);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Conferma importazione' }));
    await waitFor(() => {
      expect(importaBackupCards).toHaveBeenCalledTimes(1);
    });
    expect(importaBackupCards.mock.calls[0][0][0].titolo).toBe('Importata');
  });

  it('rifiuta un file backup JSON oltre 5 MB senza leggerlo in memoria', () => {
    renderModal({ isProf: true, simulaSt: false, visibleSorted: [], importaBackupCards: vi.fn() });
    const input = screen.getByLabelText('Seleziona file backup JSON');
    const bigFile = new File(['{}'], 'enorme.json', { type: 'application/json' });
    Object.defineProperty(bigFile, 'size', { value: 6 * 1024 * 1024 });
    const textSpy = vi.fn(() => Promise.resolve('{}'));
    Object.defineProperty(bigFile, 'text', { value: textSpy });

    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent('File troppo grande (max 5 MB).');
    expect(textSpy).not.toHaveBeenCalled();
  });

  it('mantiene l anteprima aperta con errore se importaBackupCards non importa alcuna card', async () => {
    const importaBackupCards = vi.fn(() => Promise.resolve({ importate: 0, errori: 2 }));
    renderModal({ isProf: true, simulaSt: false, visibleSorted: [], importaBackupCards });
    const input = screen.getByLabelText('Seleziona file backup JSON');
    const file = new File(
      [JSON.stringify({ schemaVersion: 1, anno: '2025/2026', cards: [{ titolo: 'Card A', tipo: 'nota', testo: 'X' }] })],
      'backup.json',
      { type: 'application/json' }
    );
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Pronte 1 card da importare/);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Conferma importazione' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Importazione non riuscita/);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/Pronte 1 card da importare/);
  });

  it('nasconde il Piano della settimana se non ci sono scadenze imminenti', () => {
    renderModal();
    expect(screen.queryByRole('region', { name: 'Piano della settimana' })).toBeNull();
  });

  it('mostra il Piano della settimana, supporta lo switch 7/14 giorni e copia per registro', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const now = Date.now();
    const cards = [
      {
        id: 's1',
        titolo: 'Verifica algebra',
        tipo: 'compito',
        classi: ['3A'],
        scadenza: new Date(now + 2 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 's2',
        titolo: 'Consegna lab',
        tipo: 'nota',
        classi: ['TUTTE'],
        classiEscluse: ['3AO'],
        scadenza: new Date(now + 10 * 24 * 3600 * 1000).toISOString(),
      },
    ];
    renderModal({ visibleSorted: cards, filterClasse: 'tutte' });

    const region = screen.getByRole('region', { name: 'Piano della settimana' });
    expect(region).toHaveTextContent('PIANO DELLA SETTIMANA');
    expect(region).toHaveTextContent('1 in scadenza');
    expect(region).toHaveTextContent('Verifica algebra');
    expect(region).not.toHaveTextContent('Consegna lab');

    fireEvent.click(screen.getByRole('button', { name: '14 giorni' }));
    expect(region).toHaveTextContent('2 in scadenza');
    expect(region).toHaveTextContent('Consegna lab');
    expect(region).toHaveTextContent('Tutte le classi tranne 3AO');

    fireEvent.click(screen.getByRole('button', { name: 'Copia piano della settimana per registro' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0][0];
    expect(copied).toContain('PIANO DELLA SETTIMANA — prossimi 14 giorni');
    expect(copied).toContain('Verifica algebra [COMPITO · 3A]');
    expect(copied).toContain('Consegna lab [NOTA · Tutte le classi tranne 3AO]');

    vi.useFakeTimers();
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const createSpy = vi.fn(() => 'blob:piano-ics');
    const revokeSpy = vi.fn();
    URL.createObjectURL = createSpy;
    URL.revokeObjectURL = revokeSpy;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      const btnIcs = screen.getByRole('button', { name: 'Scarica calendario .ics del piano della settimana' });
      expect(btnIcs).toBeEnabled();
      fireEvent.click(btnIcs);
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(1000);
      expect(revokeSpy).toHaveBeenCalledWith('blob:piano-ics');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
      vi.useRealTimers();
    }
  });

  it('disabilita Copia per registro e Scarica .ics quando la finestra a 7 giorni è vuota', () => {
    const now = Date.now();
    renderModal({
      visibleSorted: [
        {
          id: 's10',
          titolo: 'Scadenza tra 10 giorni',
          tipo: 'compito',
          classi: ['3A'],
          scadenza: new Date(now + 10 * 24 * 3600 * 1000).toISOString(),
        },
      ],
      filterClasse: 'tutte',
    });

    const btnCopia = screen.getByRole('button', { name: 'Copia piano della settimana per registro' });
    const btnIcs = screen.getByRole('button', { name: 'Scarica calendario .ics del piano della settimana' });
    expect(btnCopia).toBeDisabled();
    expect(btnIcs).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '14 giorni' }));
    expect(btnCopia).toBeEnabled();
    expect(btnIcs).toBeEnabled();
  });
});