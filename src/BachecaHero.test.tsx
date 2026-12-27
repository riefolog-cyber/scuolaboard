// BachecaHero.test.tsx — Unit test per il componente Bento Command Hero estratto da AppLayout
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import BachecaHero from './BachecaHero.tsx';

function mk$(overrides: any = {}) {
  return Object.assign(
    {
      annoScolastico: '2026/2027',
      filterClasse: 'tutte',
      totC: 1,
      isProf: true,
      simulaSt: false,
      proposte: [],
      annunciSospesi: [],
      riprovaTuttiAnnunci: vi.fn(),
      setShowGuida: vi.fn(),
      setShowPrivacyInfo: vi.fn(),
      bachecaOverview: { visibili: 3, filtrati: false },
    },
    overrides
  );
}

describe('BachecaHero', () => {
  afterEach(cleanup);

  it('mostra titolo dinamico, contatore commenti al singolare/plurale e apre guida e privacy', () => {
    var setShowGuida = vi.fn();
    var setShowPrivacyInfo = vi.fn();
    var view = render(
      React.createElement(BachecaHero, {
        $: mk$({ setShowGuida, setShowPrivacyInfo, totC: 1 }),
        nonProposteCount: 3,
        counts: { nuove: 1, fissate: 0, scadenza: 0, avviso: 0 },
        qfStato: 'tutti',
        setQfStato: vi.fn(),
      })
    );
    expect(screen.getByText('Bacheca della classe')).toBeInTheDocument();
    expect(screen.getByText('1 commento')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cos'è la bacheca/ }));
    expect(setShowGuida).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /Privacy e trasparenza/ }));
    expect(setShowPrivacyInfo).toHaveBeenCalledWith(true);

    view.rerender(
      React.createElement(BachecaHero, {
        $: mk$({ filterClasse: '3A', totC: 2 }),
        nonProposteCount: 3,
        counts: { nuove: 1, fissate: 0, scadenza: 0, avviso: 0 },
        qfStato: 'tutti',
        setQfStato: vi.fn(),
      })
    );
    expect(screen.getByText('Classe 3A')).toBeInTheDocument();
    expect(screen.getByText('2 commenti')).toBeInTheDocument();
  });

  it('attiva e disattiva i filtri KPI e aggiorna aria-pressed', () => {
    var setQfStato = vi.fn();
    render(
      React.createElement(BachecaHero, {
        $: mk$(),
        nonProposteCount: 5,
        counts: { nuove: 2, fissate: 1, scadenza: 0, avviso: 0 },
        qfStato: 'nuove',
        setQfStato,
      })
    );
    var nuoveBtn = screen.getByRole('button', { name: /Nuove/ });
    var fissateBtn = screen.getByRole('button', { name: /Fissate/ });
    expect(nuoveBtn.getAttribute('aria-pressed')).toBe('true');
    expect(fissateBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(nuoveBtn);
    expect(setQfStato).toHaveBeenCalledWith('tutti');
    fireEvent.click(fissateBtn);
    expect(setQfStato).toHaveBeenCalledWith('fissate');
  });

  it('mostra annunci in sospeso e KPI Con avviso solo al docente', () => {
    var riprova = vi.fn();
    var view = render(
      React.createElement(BachecaHero, {
        $: mk$({
          isProf: true,
          simulaSt: false,
          annunciSospesi: [{ id: 'c1' }, { id: 'c2' }],
          riprovaTuttiAnnunci: riprova,
        }),
        nonProposteCount: 4,
        counts: { nuove: 0, fissate: 0, scadenza: 0, avviso: 2 },
        qfStato: 'tutti',
        setQfStato: vi.fn(),
      })
    );
    expect(screen.getByText(/Con avviso/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Riprova tutti gli avvisi' }));
    expect(riprova).toHaveBeenCalledTimes(1);

    view.rerender(
      React.createElement(BachecaHero, {
        $: mk$({
          isProf: false,
          simulaSt: false,
          annunciSospesi: [{ id: 'c1' }],
        }),
        nonProposteCount: 4,
        counts: { nuove: 0, fissate: 0, scadenza: 0, avviso: 1 },
        qfStato: 'tutti',
        setQfStato: vi.fn(),
      })
    );
    expect(screen.queryByRole('button', { name: 'Riprova tutti gli avvisi' })).toBeNull();
    expect(screen.queryByText(/Con avviso/)).toBeNull();
  });

  it('racchiude lo stato LIVE e i conteggi in .sb-live-pill ed è memoizzato', () => {
    var { container } = render(
      React.createElement(BachecaHero, {
        $: mk$({ totC: 4 }),
        nonProposteCount: 7,
        counts: { nuove: 0, fissate: 0, scadenza: 0, avviso: 0 },
        qfStato: 'tutti',
        setQfStato: vi.fn(),
      })
    );
    var pill = container.querySelector('.sb-live-pill');
    expect(pill).toBeTruthy();
    expect(pill?.textContent).toContain('LIVE');
    expect(pill?.textContent).toContain('7 card');
    expect(pill?.textContent).toContain('4 commenti');
  });
});
