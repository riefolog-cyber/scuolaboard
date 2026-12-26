// CardGrid.test.tsx — Tests for CardGrid component
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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
        bulkMode: false,
        bulkSelected: [],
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

  it('pagina progressivamente oltre 60 card ed espande con Mostra altre', () => {
    var molte = Array.from({ length: 70 }, function (_, i) {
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
    expect(screen.getByText('Mostrate 60 di 70 card')).toBeTruthy();
    expect(screen.queryByText('Card Pagina 69')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mostra altre 10' }));
    expect(screen.getByText('Card Pagina 69')).toBeTruthy();
    expect(screen.queryByText(/Mostrate .* di 70 card/)).toBeNull();
  });
});
