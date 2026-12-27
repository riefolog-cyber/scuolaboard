// sw-update.test.ts — Test sul rilevamento aggiornamento Service Worker e banner in OfflineBanner
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { attaccaListenerSw, getSwUpdateReady, subscribeSwUpdate } from './sw-update.ts';
import OfflineBanner from './OfflineBanner.tsx';

describe('sw-update', () => {
  it('notifica quando un nuovo SW entra in stato waiting con controller attivo e mostra il banner', () => {
    const onUpdate = vi.fn();
    const unsub = subscribeSwUpdate(onUpdate);
    const { container } = render(React.createElement(OfflineBanner));
    expect(container.textContent || '').not.toContain('Nuova versione');

    const reg = {
      waiting: {},
      addEventListener: vi.fn(),
    };
    const fakeSw = {
      controller: {},
      addEventListener: vi.fn(),
    };

    act(() => {
      attaccaListenerSw(reg, fakeSw);
    });
    expect(getSwUpdateReady()).toBe(true);
    expect(onUpdate).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/Nuova versione di ScuolaBoard disponibile/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aggiorna' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nascondi avviso aggiornamento' }));
    expect(screen.queryByText(/Nuova versione di ScuolaBoard disponibile/)).toBeNull();
    unsub();
  });
});
