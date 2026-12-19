// AmmModal.test.tsx — Test validazione inline, preset motivazione ed Escape
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import AmmModal from './AmmModal.tsx';

describe('AmmModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('mostra errore inline se manca lo studente o la motivazione', () => {
    const ammonisci = vi.fn();
    render(
      <AmmModal
        showAmm={{ cardId: 1, cmId: 2, autore: null }}
        setShowAmm={vi.fn()}
        cards={[{ commenti: [{ autore: 'Mario Rossi', risposte: [] }] }]}
        ammonisci={ammonisci}
        S={{}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Invia ammonizione/ }));
    expect(screen.getByRole('alert').textContent).toContain('Seleziona prima uno studente');
    expect(ammonisci).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Seleziona studente'), { target: { value: 'Mario Rossi' } });
    fireEvent.click(screen.getByRole('button', { name: /Invia ammonizione/ }));
    expect(screen.getByRole('alert').textContent).toContain('Inserisci una motivazione');
    expect(ammonisci).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Commento non pertinente' }));
    fireEvent.click(screen.getByRole('button', { name: /Invia ammonizione/ }));
    expect(ammonisci).toHaveBeenCalledWith(1, 2, 'Mario Rossi', 'Commento non pertinente');
  });

  it('chiude la modale con Escape', () => {
    const setShowAmm = vi.fn();
    render(<AmmModal showAmm={{ autore: 'Luca' }} setShowAmm={setShowAmm} cards={[]} ammonisci={vi.fn()} S={{}} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowAmm).toHaveBeenCalledWith(null);
  });
});
