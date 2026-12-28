// AulaTimer.test.tsx — Test per il Timer da Aula docente (preset, format, avvio/pausa, LIM)
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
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

  it('riallinea il countdown al timestamp reale su visibilitychange (anti-drift background)', () => {
    vi.useFakeTimers();
    try {
      var now = 1_700_000_000_000;
      vi.setSystemTime(now);
      render(React.createElement(AulaTimer));
      fireEvent.click(screen.getByRole('button', { name: 'Timer da aula' }));
      fireEvent.click(screen.getByRole('button', { name: '5m' }));
      expect(screen.getByText('05:00')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: /Avvia/i }));
      // Simula 120s passati in background con throttling (nessun tick intermedio eseguito).
      act(() => {
        vi.setSystemTime(now + 120_000);
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(screen.getAllByText('03:00').length).toBeGreaterThanOrEqual(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('gestisce il tasto Spazio per avviare e mettere in pausa in modalità LIM', () => {
    render(React.createElement(AulaTimer));
    fireEvent.click(screen.getByRole('button', { name: 'Timer da aula' }));
    fireEvent.click(screen.getByRole('button', { name: 'Proietta timer su LIM' }));
    var dialog = screen.getByRole('dialog', { name: 'Timer da aula a schermo intero' });
    expect(dialog).toBeTruthy();

    fireEvent.keyDown(document, { key: ' ', code: 'Space' });
    expect(screen.getAllByRole('button', { name: /Pausa/i }).length).toBeGreaterThanOrEqual(1);

    fireEvent.keyDown(document, { key: ' ', code: 'Space' });
    expect(screen.getAllByRole('button', { name: /Riprendi|Avvia/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('supporta initialOpen={true} per il caricamento lazy dal trigger in Header', () => {
    render(<AulaTimer initialOpen={true} />);
    expect(screen.getByRole('region', { name: 'Controlli timer da aula' })).toBeTruthy();
  });
});
