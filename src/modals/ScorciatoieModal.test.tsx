// ScorciatoieModal.test.tsx — test di ModalShell e guida scorciatoie da tastiera
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import ScorciatoieModal from './ScorciatoieModal.tsx';

describe('ScorciatoieModal (e ModalShell)', () => {
  it('non renderizza nulla quando showScorciatoie è false', () => {
    var { container } = render(
      React.createElement(ScorciatoieModal, { showScorciatoie: false, setShowScorciatoie: vi.fn() })
    );
    expect(container.firstChild).toBeNull();
  });

  it('mostra guida scorciatoie, suggerimento prof e gestisce chiusura (pulsante, backdrop, Escape)', () => {
    var setShowScorciatoie = vi.fn();
    var { container } = render(
      React.createElement(ScorciatoieModal, {
        showScorciatoie: true,
        setShowScorciatoie: setShowScorciatoie,
        isProf: true,
        simulaSt: false,
      })
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('⌨️ Scorciatoie da tastiera')).toBeTruthy();
    expect(screen.getAllByText('Ctrl').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('K').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('?').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Esc')).toBeTruthy();
    expect(screen.getByText('←')).toBeTruthy();
    expect(screen.getByText('→')).toBeTruthy();
    expect(screen.getByText('Spazio')).toBeTruthy();
    expect(screen.getByText('#nota')).toBeTruthy();
    expect(screen.getByText('#quiz')).toBeTruthy();
    expect(screen.getByText(/Crea una nuova card/)).toBeInTheDocument();
    expect(screen.getByText(/Suggerimento docente/i)).toBeTruthy();

    fireEvent.click(screen.getByText('Chiudi'));
    expect(setShowScorciatoie).toHaveBeenCalledWith(false);

    var backdrop = container.querySelector('.sb-modal-backdrop') as Element;
    expect(backdrop).toBeTruthy();
    fireEvent.click(backdrop);
    expect(setShowScorciatoie).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowScorciatoie).toHaveBeenCalledTimes(3);
  });

  it('nasconde il suggerimento docente e la scorciatoia N nella vista studente', () => {
    render(
      React.createElement(ScorciatoieModal, {
        showScorciatoie: true,
        setShowScorciatoie: vi.fn(),
        isProf: false,
      })
    );
    expect(screen.getByText('←')).toBeTruthy();
    expect(screen.getByText('→')).toBeTruthy();
    expect(screen.queryByText('Spazio')).toBeNull();
    expect(screen.queryByText('#nota')).toBeNull();
    expect(screen.queryByText('#quiz')).toBeNull();
    expect(screen.queryByText(/Suggerimento docente/i)).toBeNull();
    expect(screen.queryByText(/Crea una nuova card/)).toBeNull();
  });
});
