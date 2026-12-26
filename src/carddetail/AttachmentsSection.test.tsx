// AttachmentsSection.test.tsx — test unitari su allegati, stati, allowlist URL e download data: URL
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';

import AttachmentsSection from './AttachmentsSection.tsx';

afterEach(cleanup);

describe('AttachmentsSection', () => {
  const baseProps = {
    userUid: 'u1',
    contenutiAllegati: null as Record<string, any> | null,
    cardLinks: [] as Array<{ url: string; label?: string }>,
    consegne: {} as Record<string, string>,
    setConsegne: vi.fn(),
  };

  it('non renderizza nulla se la card non ha allegati né link validi', () => {
    const { container } = render(
      React.createElement(AttachmentsSection, {
        ...baseProps,
        c: { id: 'c1', allegati: [] },
        cardLinks: [{ url: 'javascript:alert(1)', label: 'Malevolo' }],
      })
    );
    expect(container.firstChild).toBeNull();
  });

  it('distingue caricamento in volo (⏳) da allegato non disponibile (⚠️)', () => {
    const c = { id: 'c1', allegati: [{ id: 'a1', name: 'dispensa.pdf', type: 'application/pdf' }] };
    const { rerender } = render(React.createElement(AttachmentsSection, { ...baseProps, c, contenutiAllegati: null }));
    expect(screen.getByTestId('allegato-in-caricamento')).toHaveTextContent('dispensa.pdf');

    rerender(React.createElement(AttachmentsSection, { ...baseProps, c, contenutiAllegati: {} }));
    expect(screen.getByTestId('allegato-non-disponibile')).toHaveTextContent('dispensa.pdf');
  });

  it('blocca protocolli non sicuri sugli allegati e rende solo link https validi', () => {
    const c = {
      id: 'c2',
      allegati: [{ id: 'a2', name: 'finto.pdf', url: 'javascript:alert(1)' }],
    };
    render(
      React.createElement(AttachmentsSection, {
        ...baseProps,
        c,
        cardLinks: [
          { url: 'javascript:alert(1)', label: 'XSS' },
          { url: 'https://esempio.edu/materiale', label: 'Dispensa esterna' },
        ],
      })
    );
    expect(screen.getByTestId('allegato-non-cliccabile')).toHaveTextContent('finto.pdf');
    expect(screen.queryByText(/XSS/)).toBeNull();
    const link = screen.getByRole('link', { name: /Dispensa esterna/ });
    expect(link).toHaveAttribute('href', 'https://esempio.edu/materiale');
  });

  it('imposta attributo download mantenendo target="_blank" per allegati data: URL', () => {
    const dataUrl = 'data:application/pdf;base64,JVBERi0xLjQK';
    render(
      React.createElement(AttachmentsSection, {
        ...baseProps,
        c: {
          id: 'c3',
          allegati: [{ id: 'f1', name: 'dispensa.pdf', type: 'application/pdf', size: 1024 }],
        },
        contenutiAllegati: { f1: dataUrl },
      })
    );
    const link = screen.getByText(/dispensa\.pdf/).closest('a');
    expect(link).toBeTruthy();
    expect(link?.getAttribute('href')).toBe(dataUrl);
    expect(link?.getAttribute('download')).toBe('dispensa.pdf');
    expect(link?.getAttribute('target')).toBe('_blank');
  });

  it('mantiene target="_blank" e rel="noopener noreferrer" senza download per allegati remoti https', () => {
    const remoteUrl = 'https://example.org/file.pdf';
    render(
      React.createElement(AttachmentsSection, {
        ...baseProps,
        c: {
          id: 'c4',
          allegati: [{ id: 'f2', name: 'guida.pdf', type: 'application/pdf', size: 2048 }],
        },
        contenutiAllegati: { f2: remoteUrl },
      })
    );
    const link = screen.getByText(/guida\.pdf/).closest('a');
    expect(link).toBeTruthy();
    expect(link?.getAttribute('href')).toBe(remoteUrl);
    expect(link?.getAttribute('download')).toBeNull();
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
