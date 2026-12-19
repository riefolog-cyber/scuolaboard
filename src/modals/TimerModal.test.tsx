// TimerModal.test.tsx — Test per la modale scadenza card (preset rapidi, validazione data, Escape)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import TimerModal from './TimerModal.tsx';

function renderTimer(props: any = {}) {
  const base = {
    showTimerModal: true,
    showCard: { id: 'c1', titolo: 'Verifica di fisica' },
    timerInput: '',
    setTimerInput: vi.fn(),
    setShowTimerModal: vi.fn(),
    setCardTimer: vi.fn(),
  };
  return {
    ...render(React.createElement(TimerModal, Object.assign({}, base, props))),
    props: Object.assign({}, base, props),
  };
}

describe('TimerModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('non renderizza nulla quando chiusa', () => {
    const { container } = renderTimer({ showTimerModal: false });
    expect(container.firstChild).toBeNull();
  });

  it('i preset rapidi impostano una data locale valida YYYY-MM-DDTHH:mm', () => {
    const setTimerInput = vi.fn();
    renderTimer({ setTimerInput });
    fireEvent.click(screen.getByRole('button', { name: '+1 giorno' }));
    fireEvent.click(screen.getByRole('button', { name: '+3 giorni' }));
    fireEvent.click(screen.getByRole('button', { name: '+1 settimana' }));
    expect(setTimerInput).toHaveBeenCalledTimes(3);
    for (const call of setTimerInput.mock.calls) {
      expect(call[0]).toMatch(/^\d{4}-\d{2}-\d{2}T23:59$/);
    }
  });

  it('imposta la scadenza ISO con data valida e ignora date malformate', () => {
    const setCardTimer = vi.fn();
    const setShowTimerModal = vi.fn();
    const { rerender } = render(
      React.createElement(TimerModal, {
        showTimerModal: true,
        showCard: { id: 'c1' },
        timerInput: 'not-a-date',
        setTimerInput: vi.fn(),
        setShowTimerModal,
        setCardTimer,
      })
    );
    fireEvent.click(screen.getByRole('button', { name: '⏰ Imposta' }));
    expect(setCardTimer).not.toHaveBeenCalled();

    rerender(
      React.createElement(TimerModal, {
        showTimerModal: true,
        showCard: { id: 'c1' },
        timerInput: '2026-12-20T23:59',
        setTimerInput: vi.fn(),
        setShowTimerModal,
        setCardTimer,
      })
    );
    fireEvent.click(screen.getByRole('button', { name: '⏰ Imposta' }));
    expect(setCardTimer).toHaveBeenCalledWith('c1', new Date('2026-12-20T23:59').toISOString());
    expect(setShowTimerModal).toHaveBeenCalledWith(false);
  });

  it('chiude la modale con il tasto Escape', () => {
    const setShowTimerModal = vi.fn();
    renderTimer({ setShowTimerModal });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowTimerModal).toHaveBeenCalledWith(false);
  });
});
