// CardLimOverlay.test.tsx — verifica GDPR-safe, scala testo A-/A+, tema, navigazione e Escape.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import CardLimOverlay from './CardLimOverlay.tsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const TEMA = { icon: '📊', chipBg: '#0f766e', glow: 'rgba(15,118,110,.3)' };

describe('CardLimOverlay', () => {
  it('mostra contenuto didattico e risultati aggregati sondaggio nascondendo commenti, nomi e soluzioni', () => {
    const card = {
      id: 'c1',
      tipo: 'sondaggio',
      titolo: 'Lezione sul clima',
      testo: 'Discussione guidata in aula',
      data: '2026-09-10',
      immagine: 'https://example.com/foto.png',
      opzioni: [
        { id: 'o1', testo: 'Favorevole', voti: ['stud1', 'stud2'] },
        { id: 'o2', testo: 'Contrario', voti: ['stud3'] },
      ],
      commenti: [{ id: 'cm1', autore: 'Luca Bianchi', testo: 'Commento privato studente' }],
      ammonizioni: [{ autore: 'Mario Verdi', motivo: 'Ritardo' }],
      quizDomande: [{ tipo: 'multipla', testo: 'Segreta', corretta: '0' }],
    };

    render(
      <CardLimOverlay
        card={card}
        tema={TEMA}
        cardLinks={[
          { url: 'https://example.com/risorsa', label: 'Approfondimento' },
          { url: 'javascript:alert(1)', label: 'Malevolo' },
        ]}
        scadenzaLabel="2h 15m"
        isLight={false}
        onToggleTheme={vi.fn()}
        hasNav={true}
        idxCorrente={0}
        totNav={3}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog', { name: 'Proiezione LIM: Lezione sul clima' });
    expect(dialog).toBeTruthy();
    expect(screen.getByText('MODALITÀ LIM · PRIVACY ATTIVA', { exact: false })).toBeTruthy();
    expect(screen.getByText('Discussione guidata in aula')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Approfondimento/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Malevolo/ })).toBeNull();
    expect(screen.getByText('📊 Risultati aggregati (3 voti)')).toBeTruthy();
    expect(screen.getByText('2 (67%)')).toBeTruthy();
    expect(screen.getByText('1 (33%)')).toBeTruthy();

    // Garanzia GDPR-safe: nessun nome, commento, ammonizione o soluzione quiz
    expect(dialog.textContent).not.toContain('Luca Bianchi');
    expect(dialog.textContent).not.toContain('Commento privato studente');
    expect(dialog.textContent).not.toContain('Mario Verdi');
    expect(dialog.textContent).not.toContain('stud1');
    expect(dialog.textContent).not.toContain('Segreta');
  });

  it('gestisce scala testo A-/A+ persistita in localStorage, navigazione, tema ed Escape senza propagare', () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    const onClose = vi.fn();
    const onToggleTheme = vi.fn();
    const parentEsc = vi.fn();
    document.addEventListener('keydown', parentEsc);

    try {
      render(
        <CardLimOverlay
          card={{ id: 'c1', tipo: 'nota', titolo: 'Titolo LIM', testo: 'Testo LIM' }}
          tema={TEMA}
          cardLinks={[]}
          isLight={true}
          onToggleTheme={onToggleTheme}
          hasNav={true}
          idxCorrente={1}
          totNav={4}
          onPrev={onPrev}
          onNext={onNext}
          onClose={onClose}
        />
      );

      expect(screen.getByTestId('lim-counter').textContent).toBe('2/4');
      expect(screen.getByTestId('lim-scale-pct').textContent).toBe('100%');

      fireEvent.click(screen.getByRole('button', { name: 'Ingrandisci testo LIM' }));
      expect(screen.getByTestId('lim-scale-pct').textContent).toBe('120%');
      expect(localStorage.getItem('sb_lim_scale')).toBe('2');

      fireEvent.click(screen.getByRole('button', { name: 'Riduci testo LIM' }));
      expect(screen.getByTestId('lim-scale-pct').textContent).toBe('100%');
      expect(localStorage.getItem('sb_lim_scale')).toBe('1');

      fireEvent.click(screen.getByRole('button', { name: 'Passa a tema scuro' }));
      expect(onToggleTheme).toHaveBeenCalledTimes(1);

      fireEvent.keyDown(document, { key: 'ArrowRight' });
      expect(onNext).toHaveBeenCalledTimes(1);
      fireEvent.keyDown(document, { key: 'ArrowLeft' });
      expect(onPrev).toHaveBeenCalledTimes(1);

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(parentEsc).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener('keydown', parentEsc);
    }
  });

  it('mostra la copertina da card.copertina e disabilita ← / → agli estremi', () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    const { rerender } = render(
      <CardLimOverlay
        card={{ id: 'c1', tipo: 'nota', titolo: 'Con copertina', copertina: 'https://example.com/c.png' }}
        tema={TEMA}
        cardLinks={[]}
        isLight={false}
        hasNav={true}
        idxCorrente={0}
        totNav={2}
        onPrev={onPrev}
        onNext={onNext}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Card precedente in LIM' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Card successiva in LIM' })).not.toBeDisabled();
    expect(document.querySelector('img[src="https://example.com/c.png"]')).toBeTruthy();

    rerender(
      <CardLimOverlay
        card={{ id: 'c2', tipo: 'nota', titolo: 'Ultima' }}
        tema={TEMA}
        cardLinks={[]}
        isLight={false}
        hasNav={true}
        idxCorrente={1}
        totNav={2}
        onPrev={onPrev}
        onNext={onNext}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Card precedente in LIM' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Card successiva in LIM' })).toBeDisabled();
  });
});
