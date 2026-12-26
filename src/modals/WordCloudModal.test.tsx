// WordCloudModal.test.tsx — test interattività parole, token theme-aware e copia
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import WordCloudModal from './WordCloudModal.tsx';
import { buildWordCloud, collectCloudStats } from '../utils/cloud.ts';

describe('WordCloudModal', () => {
  const cards = [
    {
      id: 'c1',
      titolo: 'Lezione algebra',
      classi: ['3AO'],
      commenti: [{ classe: '3AO', autore: 'Luca', testo: 'equazioni equazioni facili' }],
    },
    {
      id: 'c2',
      titolo: 'Ripasso geometria',
      classi: ['TUTTE'],
      commenti: [{ classe: '3AO', autore: 'Anna', testo: 'triangoli e equazioni' }],
    },
  ];

  it('espone aria-pressed, filtra card per parola cliccata e apre la card selezionata', () => {
    const openCard = vi.fn();
    const setShowWordCloud = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    render(
      React.createElement(WordCloudModal, {
        showWordCloud: true,
        isProf: true,
        cards,
        wcTarget: 'tutte',
        setWcTarget: vi.fn(),
        setShowWordCloud,
        openCard,
        aiCardClasses: ['3AO'],
        buildWordCloud,
        collectCloudStats,
      })
    );

    expect(screen.getByRole('button', { name: 'Tutte le classi' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '3AO' })).toHaveAttribute('aria-pressed', 'false');

    const wordBtn = screen.getByRole('button', { name: 'equazioni' });
    expect(wordBtn.style.color).toContain('var(--sb-');
    fireEvent.click(wordBtn);
    expect(wordBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Card con «equazioni» (2)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Lezione algebra/ }));
    expect(setShowWordCloud).toHaveBeenCalledWith(false);
    expect(openCard).toHaveBeenCalledWith(cards[0]);

    fireEvent.click(screen.getByRole('button', { name: /Copia parole/ }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('equazioni (3)');
    expect(screen.getByText('✓ Copiato')).toBeInTheDocument();
  });
});
