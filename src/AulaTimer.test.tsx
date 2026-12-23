// AulaTimer.test.tsx — Test per il Timer da Aula docente (preset, format, avvio/pausa, LIM)
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import AulaTimer, { formatTimerSec } from './AulaTimer.tsx';

afterEach(cleanup);

describe('AulaTimer', () => {
  it('formatTimerSec formatta correttamente minuti e secondi con padding', () => {
    expect(formatTimerSec(0)).toBe('00:00');
    expect(formatTimerSec(65)).toBe('01:05');
    expect(formatTimerSec(600)).toBe('10:00');
    expect(formatTimerSec(-12)).toBe('00:00');
  });

  it('apre il popover, cambia preset e aggiunge 1 minuto', () => {
    render(React.createElement(AulaTimer));
    fireEvent.click(screen.getByRole('button', { name: 'Timer da aula' }));
    expect(screen.getByRole('region', { name: 'Controlli timer da aula' })).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '5m' }));
    expect(screen.getByText('05:00')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '+1m' }));
    expect(screen.getByText('06:00')).toBeTruthy();
  });

  it("apre e chiude la modalità proiezione LIM con Escape mostrando anche l'etichetta attività", () => {
    render(React.createElement(AulaTimer));
    fireEvent.click(screen.getByRole('button', { name: 'Timer da aula' }));
    fireEvent.change(screen.getByLabelText('Etichetta attività timer'), { target: { value: 'Lavoro di gruppo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Proietta timer su LIM' }));
    expect(screen.getByRole('dialog', { name: 'Timer da aula a schermo intero' })).toBeTruthy();
    expect(screen.getByText('Lavoro di gruppo')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Timer da aula a schermo intero' })).toBeNull();
  });
});
