// GuidaModal.test.tsx — copertura UI per la guida "Cos'è la bacheca".
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import GuidaModal from './GuidaModal.tsx';

afterEach(cleanup);

describe('GuidaModal', () => {
  it('non renderizza nulla quando showGuida è false', () => {
    const { container } = render(<GuidaModal showGuida={false} setShowGuida={() => {}} />);
    expect(container.innerHTML).toBe('');
  });

  it('mostra titolo, 4 punti, link a tutto schermo e iframe sandboxato', () => {
    render(<GuidaModal showGuida={true} setShowGuida={() => {}} />);
    expect(screen.getByRole('dialog', { name: "Cos'è la bacheca" })).toBeTruthy();
    expect(screen.getByText('Una bacheca, tanti tipi di contenuto')).toBeTruthy();
    expect(screen.getByText('Il docente decide')).toBeTruthy();
    expect(screen.getByText('Lo studente partecipa')).toBeTruthy();
    expect(screen.getByText('Privacy e supporto IA')).toBeTruthy();

    const link = screen.getByRole('link', { name: /Apri a tutto schermo/ });
    expect(link.getAttribute('href')).toContain('cose-la-bacheca.html');
    expect(link.getAttribute('rel')).toContain('noopener');

    const iframe = screen.getByTitle('Mappa di ScuolaBoard');
    expect(iframe.getAttribute('src')).toContain('cose-la-bacheca.html');
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin');
  });

  it('chiude tramite pulsante Chiudi e tasto Escape', () => {
    const setShowGuida = vi.fn();
    render(<GuidaModal showGuida={true} setShowGuida={setShowGuida} />);

    fireEvent.click(screen.getByRole('button', { name: /Chiudi/ }));
    expect(setShowGuida).toHaveBeenCalledWith(false);

    setShowGuida.mockClear();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowGuida).toHaveBeenCalledWith(false);
  });
});
