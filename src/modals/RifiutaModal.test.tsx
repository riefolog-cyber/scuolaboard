// RifiutaModal.test.tsx — Test unitari per modale rifiuto proposta studente
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import RifiutaModal from './RifiutaModal.tsx';

function renderModal(overrides: Record<string, any> = {}) {
  const props = {
    showRifiutaModal: { id: 'p1', titolo: 'Proposta approfondimento' },
    setShowRifiutaModal: vi.fn(),
    rifiutaInput: '',
    setRifiutaInput: vi.fn(),
    rifiutaConMot: vi.fn(),
    ...overrides,
  };
  return { ...render(<RifiutaModal {...props} />), props };
}

describe('RifiutaModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('non renderizza nulla quando showRifiutaModal è null', () => {
    const { container } = renderModal({ showRifiutaModal: null });
    expect(container.innerHTML).toBe('');
  });

  it('mostra il titolo della proposta e aggiorna la motivazione tramite onChange', () => {
    const { props } = renderModal();
    expect(screen.getByText('Rifiuta proposta')).toBeInTheDocument();
    expect(screen.getByText('Proposta approfondimento')).toBeInTheDocument();

    const textarea = screen.getByLabelText('Motivazione del rifiuto');
    fireEvent.change(textarea, { target: { value: 'Argomento già svolto in classe' } });
    expect(props.setRifiutaInput).toHaveBeenCalledWith('Argomento già svolto in classe');
  });

  it('chiude e svuota la motivazione cliccando su Annulla', () => {
    const { props } = renderModal({ rifiutaInput: 'Bozza' });
    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
    expect(props.setShowRifiutaModal).toHaveBeenCalledWith(null);
    expect(props.setRifiutaInput).toHaveBeenCalledWith('');
  });

  it('chiude e svuota la motivazione premendo Escape', () => {
    const { props } = renderModal({ rifiutaInput: 'Bozza' });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.setShowRifiutaModal).toHaveBeenCalledWith(null);
    expect(props.setRifiutaInput).toHaveBeenCalledWith('');
  });

  it('invoca rifiutaConMot con id e motivazione alla conferma', () => {
    const { props } = renderModal({ rifiutaInput: 'Fuori tema' });
    fireEvent.click(screen.getByRole('button', { name: /Rifiuta/ }));
    expect(props.rifiutaConMot).toHaveBeenCalledWith('p1', 'Fuori tema');
  });

  it('non solleva errori se rifiutaConMot non è passato', () => {
    renderModal({ rifiutaConMot: undefined });
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: /Rifiuta/ }));
    }).not.toThrow();
  });
});
