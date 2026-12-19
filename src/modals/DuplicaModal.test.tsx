// DuplicaModal.test.tsx — Test per selezione rapida classi (Tutte/Nessuna), toggle ed Escape
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import DuplicaModal from './DuplicaModal.tsx';

function renderDuplica(props: any = {}) {
  const base = {
    showDuplica: { id: 'c1', titolo: 'Ripasso matematica' },
    CLASSI_LIST: ['3A', '3B', '4A'],
    duplicaClassi: ['3A'],
    setDuplicaClassi: vi.fn(),
    setShowDuplica: vi.fn(),
    confermaDuplica: vi.fn(),
  };
  return render(React.createElement(DuplicaModal, Object.assign({}, base, props)));
}

describe('DuplicaModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('non renderizza nulla quando chiusa', () => {
    const { container } = renderDuplica({ showDuplica: null });
    expect(container.firstChild).toBeNull();
  });

  it('supporta toggle singola classe e pulsanti rapidi Tutte / Nessuna', () => {
    const setDuplicaClassi = vi.fn();
    renderDuplica({ setDuplicaClassi });
    expect(screen.getByText('1/3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tutte' }));
    expect(setDuplicaClassi).toHaveBeenCalledWith(['3A', '3B', '4A']);
    fireEvent.click(screen.getByRole('button', { name: 'Nessuna' }));
    expect(setDuplicaClassi).toHaveBeenCalledWith([]);
    fireEvent.click(screen.getByRole('button', { name: '3B' }));
    expect(setDuplicaClassi).toHaveBeenCalledTimes(3);
  });

  it('conferma la duplicazione e chiude con Escape', () => {
    const confermaDuplica = vi.fn();
    const setShowDuplica = vi.fn();
    renderDuplica({ confermaDuplica, setShowDuplica });
    fireEvent.click(screen.getByRole('button', { name: /Duplica in 1 classe/ }));
    expect(confermaDuplica).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setShowDuplica).toHaveBeenCalledWith(null);
  });
});
