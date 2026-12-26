// useOnlineStatus.test.ts — test dell'hook reattivo online/offline
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';
import { useOnlineStatus } from './useOnlineStatus.ts';

function Probe() {
  var online = useOnlineStatus();
  return React.createElement('span', null, online ? 'ONLINE' : 'OFFLINE');
}

describe('useOnlineStatus', () => {
  const origDescriptor = Object.getOwnPropertyDescriptor(navigator, 'onLine');

  afterEach(() => {
    if (origDescriptor) Object.defineProperty(navigator, 'onLine', origDescriptor);
  });

  it('reagisce agli eventi window offline e online', () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    render(React.createElement(Probe));
    expect(screen.getByText('ONLINE')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('OFFLINE')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.getByText('ONLINE')).toBeInTheDocument();
  });
});
