// WordCloudModal.test.tsx — test interattività parole, token theme-aware e copia
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import WordCloudModal, { formatWordCloudMarkdown } from './WordCloudModal.tsx';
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

  it('formatWordCloudMarkdown formatta ambito e contatori senza nomi reali', () => {
    expect(formatWordCloudMarkdown([], 'tutte')).toBe('');
    const mdTutte = formatWordCloudMarkdown([['equazioni', 3]], 'tutte', {
      cardCount: 2,
      commentCount: 4,
      studentCount: 2,
    });
    expect(mdTutte).toContain('# Analisi parole — Tutte le classi');
    expect(mdTutte).toContain('Card: 2 · Commenti: 4 · Studenti: 2');
    expect(mdTutte).toContain('- **equazioni**: 3×');

    const mdClasse = formatWordCloudMarkdown([['triangoli', 1]], 'classe_3AO');
    expect(mdClasse).toContain('# Analisi parole — Classe 3AO');
  });

  it('mostra toast warn se clipboard manca e gestisce export Markdown con fallback errore', () => {
    const origClipboard = navigator.clipboard;
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-wc');
    const revokeObjectURL = vi.fn();
    const showToast = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    try {
      render(
        React.createElement(WordCloudModal, {
          showWordCloud: true,
          isProf: true,
          cards,
          wcTarget: 'classe_3AO',
          setWcTarget: vi.fn(),
          setShowWordCloud: vi.fn(),
          showToast,
          aiCardClasses: ['3AO'],
          buildWordCloud,
          collectCloudStats,
        })
      );
      fireEvent.click(screen.getByRole('button', { name: /Copia parole/ }));
      expect(showToast).toHaveBeenCalledWith('Appunti non disponibili in questo browser', 'warn');

      fireEvent.click(screen.getByRole('button', { name: 'Esporta analisi parole in Markdown' }));
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);

      createObjectURL.mockImplementation(() => {
        throw new Error('no blob');
      });
      fireEvent.click(screen.getByRole('button', { name: 'Esporta analisi parole in Markdown' }));
      expect(showToast).toHaveBeenCalledWith('Esportazione non riuscita in questo browser', 'err');
    } finally {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: origClipboard });
      Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: origCreateObjectURL });
      Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: origRevokeObjectURL });
      clickSpy.mockRestore();
    }
  });
});
