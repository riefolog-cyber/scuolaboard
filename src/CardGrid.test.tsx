// CardGrid.test.tsx — Tests for CardGrid component
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

// Mock window globals needed by CardGrid and CardItem
beforeEach(() => {
  vi.stubGlobal('FORM0', {
    tipo: 'domanda',
    titolo: '',
    testo: '',
    opzioni: ['', ''],
    classi: [],
    links: [],
    immagini: [],
    allegati: [],
    quizDomande: [],
  });
});

import CardItem from './CardItem.tsx';
import CardGrid, { GRID_STYLE, chiaveGiornoLocale } from './CardGrid.tsx';

describe('CardGrid', () => {
  function make$(overrides = {}) {
    return Object.assign(
      {
        cards: [],
        visible: [],
        visibleSorted: [],
        filterClasse: 'tutte',
        isProf: true,
        simulaSt: false,
        CLASSI_DEFAULT: [],
        CLASSI_LIST: [],
        classiCustom: [],
        classeColor: () => '#fb923c',
        myLikes: { current: new Set() },
        seenRef: { current: new Set() },
        aiMap: {},
        preferiti: [],
        setEditMode: () => {},
        setForm: () => {},
        setShowModal: () => {},
        setFilterClasse: () => {},
        openCard: () => {},
        toggleLike: () => {},
        toggleReazione: () => {},
        togglePreferito: () => {},
        toggleVisibile: () => {},
        editCard: () => {},
        delCardWithUndo: () => {},
        apriDuplica: () => {},
        apriCopiaAnno: () => {},
        showToast: () => {},
        setLikeHoverCard: () => {},
        likeHoverCard: null,
        likeAnimCard: null,
        setShowSommario: () => {},
        sommarioResult: {},
        riassuntiCommentiRun: () => {},
        setLightbox: () => {},
        badgeBg: () => '#6366f1',
        tipoIcon: () => '',
        timeAgo: () => '1h fa',
        fmt: () => '',
        fmtDT: () => '',
        myName: () => 'Test',
      },
      overrides
    );
  }

  it('renders skeleton when cards array is empty', () => {
    var $ = make$({ cards: [] });
    var { container } = render(React.createElement(CardGrid, { $ }));
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });

  it('renders empty state (not skeleton) when cards are loaded but empty', () => {
    var $ = make$({ cards: [], cardsLoaded: true });
    var { container } = render(React.createElement(CardGrid, { $ }));
    expect(container.querySelectorAll('.skeleton').length).toBe(0);
    expect(screen.getByText('Nessun contenuto visibile')).toBeTruthy();
  });

  it('renders empty state when visibleSorted is empty but cards exist', () => {
    var $ = make$({
      cards: [{ id: 1, titolo: 'Test', tipo: 'domanda', classi: ['TUTTE'], commenti: [], likes: 0 }],
      visibleSorted: [],
    });
    render(React.createElement(CardGrid, { $ }));
    expect(screen.getByText('Nessun contenuto visibile')).toBeTruthy();
  });

  it('renders empty state with filter message when filter is active', () => {
    var $ = make$({
      cards: [{ id: 1, titolo: 'Test', tipo: 'domanda', classi: ['1A'], commenti: [], likes: 0 }],
      visibleSorted: [],
      filterClasse: '1A',
    });
    render(React.createElement(CardGrid, { $ }));
    expect(screen.getByText(/Nessuna card per la classe/)).toBeTruthy();
  });

  it('usa una griglia row-major (ordine da sinistra a destra, non a colonne)', () => {
    // Regressione: con le colonne CSS (masonry) la priorità (fissate, aperture
    // recenti) finiva impilata in VERTICALE nella prima colonna invece di
    // scorrere sulla prima riga. Il layout deve restare una grid con più colonne.
    expect(GRID_STYLE.display).toBe('grid');
    expect(GRID_STYLE.gridTemplateColumns).toContain('auto-fill');
  });

  it('renders cards when visibleSorted has items', () => {
    var card = {
      id: 1,
      titolo: 'Mia Card',
      tipo: 'domanda',
      classi: ['TUTTE'],
      commenti: [],
      likes: 0,
      likesBy: [],
      reazioni: {},
      autore: 'Prof',
      data: new Date().toISOString(),
      testo: 'Testo esempio',
      visibile: true,
    };
    var $ = make$({
      cards: [card],
      visible: [card],
      visibleSorted: [card],
    });
    render(React.createElement(CardGrid, { $ }));
    expect(screen.getByText('Mia Card')).toBeTruthy();
  });

  // La destinazione nella vista elenco era una TERZA copia della regola: diceva
  // «Tutte le classi» anche per una card tolta proprio alla classe selezionata,
  // cioè il contrario di quello che la bacheca stava facendo.
  it('vista elenco: la destinazione dichiara le esclusioni', () => {
    var card = {
      id: 'x1',
      titolo: 'Compiti',
      tipo: 'nota',
      classi: ['TUTTE'],
      classiEscluse: ['3AO'],
      commenti: [],
      likes: 0,
      visibile: true,
      data: new Date().toISOString(),
      autore: 'Prof',
    };
    var $ = make$({ cards: [card], visible: [card], visibleSorted: [card], bachecaVista: 'elenco' });
    var { container } = render(React.createElement(CardGrid, { $ }));
    expect(container.textContent).toContain('Tutte le classi tranne 3AO');
  });

  it('renders add first card button for professor in empty state', () => {
    var $ = make$({
      cards: [{ id: 1, titolo: 'Test', tipo: 'domanda', classi: ['TUTTE'], commenti: [], likes: 0 }],
      visibleSorted: [],
      isProf: true,
      simulaSt: false,
    });
    render(React.createElement(CardGrid, { $ }));
    expect(screen.getByText(/Aggiungi la prima card/)).toBeTruthy();
  });

  it('chiaveGiornoLocale usa il calendario locale (scadenza 23:59 non slitta al giorno UTC precedente)', () => {
    var locale2359 = new Date(2026, 11, 20, 23, 59, 0);
    expect(chiaveGiornoLocale(locale2359)).toBe('2026-12-20');
  });

  it('vista timeline raggruppa le card per giorno locale della scadenza', () => {
    var locale2359 = new Date(2026, 11, 20, 23, 59, 0);
    var card = {
      id: 't1',
      titolo: 'Verifica di fine modulo',
      tipo: 'quiz',
      classi: ['TUTTE'],
      commenti: [],
      likes: 0,
      visibile: true,
      scadenza: locale2359.toISOString(),
      data: locale2359.toISOString(),
      autore: 'Prof',
    };
    var $ = make$({ cards: [card], visible: [card], visibleSorted: [card], bachecaVista: 'timeline' });
    var { container } = render(React.createElement(CardGrid, { $ }));
    expect(container.querySelector('#timeline-day-2026-12-20')).toBeTruthy();
    expect(screen.getByText('Verifica di fine modulo')).toBeTruthy();
  });

  it('pagina progressivamente oltre 30 card ed espande con Mostra altre', () => {
    var molte = Array.from({ length: 40 }, function (_, i) {
      return {
        id: 'p' + i,
        titolo: 'Card Pagina ' + i,
        tipo: 'nota',
        classi: ['TUTTE'],
        commenti: [],
        likes: 0,
        likesBy: [],
        reazioni: {},
        visibile: true,
        data: new Date().toISOString(),
        autore: 'Prof',
      };
    });
    var $ = make$({ cards: molte, visible: molte, visibleSorted: molte });
    render(React.createElement(CardGrid, { $ }));
    expect(screen.getByText('Mostrate 30 di 40 card')).toBeTruthy();
    expect(screen.queryByText('Card Pagina 39')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mostra altre 10' }));
    expect(screen.getByText('Card Pagina 39')).toBeTruthy();
    expect(screen.queryByText(/Mostrate .* di 40 card/)).toBeNull();
  });

  it('espande automaticamente le card via IntersectionObserver quando la sentinella entra in vista', () => {
    var prevIO = (window as any).IntersectionObserver;
    var trigger: ((entries: any[]) => void) | null = null;
    (window as any).IntersectionObserver = function (cb: any) {
      trigger = cb;
      this.observe = function () {};
      this.disconnect = function () {};
    };
    try {
      var molte = Array.from({ length: 40 }, function (_, i) {
        return {
          id: 'io' + i,
          titolo: 'Card IO ' + i,
          tipo: 'nota',
          classi: ['TUTTE'],
          commenti: [],
          likes: 0,
          likesBy: [],
          reazioni: {},
          visibile: true,
          data: new Date().toISOString(),
          autore: 'Prof',
        };
      });
      var $ = make$({ cards: molte, visible: molte, visibleSorted: molte });
      render(React.createElement(CardGrid, { $ }));
      expect(screen.getByText('Mostrate 30 di 40 card')).toBeTruthy();
      expect(trigger).toBeTruthy();
      act(function () {
        trigger!([{ isIntersecting: true }]);
      });
      expect(screen.queryByText(/Mostrate .* di 40 card/)).toBeNull();
    } finally {
      if (prevIO === undefined) delete (window as any).IntersectionObserver;
      else (window as any).IntersectionObserver = prevIO;
    }
  });

  it('vista timeline ordina cronologicamente e separa card senza scadenza o con data invalida', () => {
    var later = new Date(2026, 11, 22, 10, 0, 0);
    var earlier = new Date(2026, 11, 18, 9, 0, 0);
    var cards = [
      { id: 't-late', titolo: 'Seconda scadenza', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, scadenza: later.toISOString(), autore: 'Prof' },
      { id: 't-inv', titolo: 'Data invalida', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, scadenza: 'non-una-data', autore: 'Prof' },
      { id: 't-none', titolo: 'Senza data', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, autore: 'Prof' },
      { id: 't-early', titolo: 'Prima scadenza', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, scadenza: earlier.toISOString(), autore: 'Prof' },
    ];
    var $ = make$({ cards, visible: cards, visibleSorted: cards, bachecaVista: 'timeline' });
    var { container } = render(React.createElement(CardGrid, { $ }));
    var dayTitles = Array.from(container.querySelectorAll('.timeline-group[id^="timeline-day-"]')).map((el) => el.id);
    expect(dayTitles).toEqual(['timeline-day-2026-12-18', 'timeline-day-2026-12-22']);
    expect(screen.getByText('Senza scadenza (2)')).toBeTruthy();
    expect(screen.getByText('Data invalida')).toBeTruthy();
    expect(screen.getByText('Senza data')).toBeTruthy();
  });

  it('raggruppa per sezione e permette di comprimere/espandere un gruppo', () => {
    var cards = [
      { id: 'g1', titolo: 'Card Fissata', tipo: 'nota', pinned: true, classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, autore: 'Prof' },
      { id: 'g2', titolo: 'Card Normale', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, autore: 'Prof' },
    ];
    var $ = make$({
      cards,
      visible: cards,
      visibleSorted: cards,
      bachecaRaggruppa: true,
      seenRef: { current: new Set(['g1', 'g2']) },
    });
    render(React.createElement(CardGrid, { $ }));
    expect(screen.getByText('Card Fissata')).toBeTruthy();
    var toggleBtn = screen.getByRole('button', { name: /Fissate/ });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Card Fissata')).toBeNull();
    fireEvent.click(toggleBtn);
    expect(screen.getByText('Card Fissata')).toBeTruthy();
  });

  it('mostra il pulsante Esporta .ics in Timeline solo se ci sono card con scadenza', () => {
    var noDate = [{ id: 'nd1', titolo: 'Senza scadenza', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, autore: 'Prof' }];
    var { rerender } = render(
      React.createElement(CardGrid, { $: make$({ cards: noDate, visible: noDate, visibleSorted: noDate, bachecaVista: 'timeline' }) })
    );
    expect(screen.queryByRole('button', { name: /Esporta scadenze/i })).toBeNull();

    var withDate = [
      { id: 'wd1', titolo: 'Con scadenza', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, scadenza: new Date(2026, 11, 20, 12, 0, 0).toISOString(), autore: 'Prof' },
    ];
    rerender(
      React.createElement(CardGrid, { $: make$({ cards: withDate, visible: withDate, visibleSorted: withDate, bachecaVista: 'timeline' }) })
    );
    expect(screen.getByRole('button', { name: /Esporta scadenze/i })).toBeInTheDocument();
  });

  it('è memoizzato: non ri-renderizza se cambia solo un riferimento di proprietà non usata', () => {
    var card = { id: 'm1', titolo: 'Memo Card', tipo: 'nota', classi: ['TUTTE'], commenti: [], likes: 0, visibile: true, autore: 'Prof' };
    var timeAgo = vi.fn(() => '1h fa');
    var base = make$({ cards: [card], visible: [card], visibleSorted: [card], timeAgo });
    var { rerender } = render(React.createElement(CardGrid, { $: base }));
    expect(timeAgo).toHaveBeenCalledTimes(1);
    rerender(React.createElement(CardGrid, { $: Object.assign({}, base, { showAspetto: true }) }));
    expect(timeAgo).toHaveBeenCalledTimes(1);
  });
});
