// OpzioniSondaggio.test.tsx — copertura UI per aggiunta, modifica e rimozione opzioni sondaggio.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { useState } from 'react';
import OpzioniSondaggio from './OpzioniSondaggio.tsx';

afterEach(cleanup);

function Harness({ initial }: { initial: string[] }) {
  const [form, setForm] = useState({ opzioni: initial });
  return <OpzioniSondaggio form={form} setForm={setForm} />;
}

describe('OpzioniSondaggio', () => {
  it('con 2 opzioni nasconde Rimuovi e mostra + Aggiungi opzione', () => {
    render(<Harness initial={['Sì', 'No']} />);
    expect(screen.getByLabelText('Opzione 1')).toHaveValue('Sì');
    expect(screen.getByLabelText('Opzione 2')).toHaveValue('No');
    expect(screen.queryByRole('button', { name: 'Rimuovi opzione' })).toBeNull();
    expect(screen.getByRole('button', { name: '+ Aggiungi opzione' })).toBeTruthy();
  });

  it('aggiorna il testo di un opzione tramite onInput', () => {
    render(<Harness initial={['Prima', 'Seconda']} />);
    fireEvent.input(screen.getByLabelText('Opzione 2'), { target: { value: 'Modificata' } });
    expect(screen.getByLabelText('Opzione 2')).toHaveValue('Modificata');
    expect(screen.getByLabelText('Opzione 1')).toHaveValue('Prima');
  });

  it('aggiunge una nuova opzione e la rimuove quando sono più di 2', () => {
    render(<Harness initial={['A', 'B']} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Aggiungi opzione' }));
    expect(screen.getByLabelText('Opzione 3')).toHaveValue('');
    const removeBtns = screen.getAllByRole('button', { name: 'Rimuovi opzione' });
    expect(removeBtns).toHaveLength(3);

    fireEvent.click(removeBtns[1]);
    expect(screen.getByLabelText('Opzione 1')).toHaveValue('A');
    expect(screen.getByLabelText('Opzione 2')).toHaveValue('');
    expect(screen.queryByLabelText('Opzione 3')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Rimuovi opzione' })).toBeNull();
  });

  it('con 6 opzioni nasconde il pulsante + Aggiungi opzione', () => {
    render(<Harness initial={['1', '2', '3', '4', '5', '6']} />);
    expect(screen.queryByRole('button', { name: '+ Aggiungi opzione' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Rimuovi opzione' })).toHaveLength(6);
  });
});
