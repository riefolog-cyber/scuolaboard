// AttachmentsSection.test.tsx — test unitari su allegati, stati e allowlist URL
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

import AttachmentsSection from './AttachmentsSection.tsx';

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
});
