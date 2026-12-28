// EditAmmModal.test.tsx — copertura UI per modifica motivazione ammonizione, validazione e scorciatoie.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import EditAmmModal from './EditAmmModal.tsx';

afterEach(cleanup);

const AMM = { nome: 'Luca Bianchi', id: 'a1', motivazione: 'Ritardo in ingresso' };

describe('EditAmmModal', () => {
  it('non renderizza nulla quando editAmm è null', () => {
    const { container } = render(<EditAmmModal editAmm={null} setEditAmm={vi.fn()} modificaAmm={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('mostra studente, motivazione iniziale e blocca il salvataggio vuoto con alert', () => {
    const modificaAmm = vi.fn();
    const setEditAmm = vi.fn();
    render(<EditAmmModal editAmm={AMM} setEditAmm={setEditAmm} modificaAmm={modificaAmm} />);

    expect(screen.getByText('Studente: Luca Bianchi')).toBeTruthy();
    const input = screen.getByLabelText('Motivazione ammonizione') as HTMLTextAreaElement;
    expect(input.value).toBe('Ritardo in ingresso');

    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Salva modifica/ }));
    expect(screen.getByRole('alert').textContent).toBe('Inserisci una motivazione.');
    expect(modificaAmm).not.toHaveBeenCalled();
    expect(setEditAmm).not.toHaveBeenCalled();

    fireEvent.input(input, { target: { value: 'Nuova motivazione' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('salva tramite pulsante e scorciatoia Ctrl+Invio chiudendo la modale', () => {
    const modificaAmm = vi.fn();
    const setEditAmm = vi.fn();
    const { rerender } = render(<EditAmmModal editAmm={AMM} setEditAmm={setEditAmm} modificaAmm={modificaAmm} />);

    const input = screen.getByLabelText('Motivazione ammonizione') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: 'Motivazione aggiornata' } });
    fireEvent.click(screen.getByRole('button', { name: /Salva modifica/ }));
    expect(modificaAmm).toHaveBeenCalledWith('Luca Bianchi', 'a1', 'Motivazione aggiornata');
    expect(setEditAmm).toHaveBeenCalledWith(null);

    modificaAmm.mockClear();
    setEditAmm.mockClear();
    rerender(<EditAmmModal editAmm={AMM} setEditAmm={setEditAmm} modificaAmm={modificaAmm} />);
    const input2 = screen.getByLabelText('Motivazione ammonizione') as HTMLTextAreaElement;
    fireEvent.change(input2, { target: { value: 'Da tastiera' } });
    fireEvent.keyDown(input2, { key: 'Enter', ctrlKey: true });
    expect(modificaAmm).toHaveBeenCalledWith('Luca Bianchi', 'a1', 'Da tastiera');
    expect(setEditAmm).toHaveBeenCalledWith(null);
  });

  it('chiude tramite pulsante Annulla e tasto Escape', () => {
    const setEditAmm = vi.fn();
    render(<EditAmmModal editAmm={AMM} setEditAmm={setEditAmm} modificaAmm={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
    expect(setEditAmm).toHaveBeenCalledWith(null);

    setEditAmm.mockClear();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setEditAmm).toHaveBeenCalledWith(null);
  });
});
