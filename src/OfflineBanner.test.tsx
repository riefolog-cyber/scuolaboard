// OfflineBanner.test.tsx — test visibilità, chiusura e reset al ritorno online
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import OfflineBanner from './OfflineBanner.tsx';

describe('OfflineBanner', () => {
  const origDescriptor = Object.getOwnPropertyDescriptor(navigator, 'onLine');

  afterEach(() => {
    if (origDescriptor) Object.defineProperty(navigator, 'onLine', origDescriptor);
  });

  it('non appare quando si è online, appare offline, si nasconde e ricompare a nuova caduta', () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    render(React.createElement(OfflineBanner));
    expect(screen.queryByRole('status')).toBeNull();

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByRole('status')).toHaveTextContent(/Sei offline/);

    fireEvent.click(screen.getByRole('button', { name: 'Nascondi avviso offline' }));
    expect(screen.queryByRole('status')).toBeNull();

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByRole('status')).toHaveTextContent(/Sei offline/);
  });
});
