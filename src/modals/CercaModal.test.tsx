// CercaModal.test.tsx — Tests for the prof keyword-search modal
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import CercaModal from './CercaModal.tsx';

describe('CercaModal', () => {
  let props: any;
  let cards: any;

  beforeEach(() => {
    cards = [
      {
        id: 'c1',
        tipo: 'nota',
        titolo: 'Equazioni di primo grado',
        testo: 'Come si risolvono',
        classi: ['3AO'],
        commenti: [],
        ordine: 1,
        annoScolastico: '2026/2027',
      },
      {
        id: 'c2',
        tipo: 'nota',
        titolo: 'Roma antica',
        testo: 'La fondazione di Roma',
        classi: [],
        commenti: [],
        ordine: 2,
        annoScolastico: '2026/2027',
      }, // Solo prof
      {
        id: 'c3',
        tipo: 'domanda',
        titolo: 'Perché il cielo è blu?',
        testo: 'Domanda di approfondimento',
        classi: ['3AI'],
        commenti: [{ id: 'x', autore: 'Luca', testo: 'La lezione di fisica era interessante', data: '2026-01-01' }],
        ordine: 3,
        annoScolastico: '2026/2027',
      },
      {
        id: 'c4',
        tipo: 'quiz',
        titolo: 'Quiz algebra',
        testo: 'Domande sulle equazioni',
        classi: ['TUTTE'],
        quizDomande: [{ testo: 'Risolvi x+2=5' }],
        ordine: 4,
        annoScolastico: '2026/2027',
      },
    ];
    props = {
      showCerca: true,
      isProf: true,
      setShowCerca: vi.fn(),
      openCard: vi.fn(),
      cards: cards,
      allCards: cards.concat([
        {
          id: 'old1',
          tipo: 'nota',
          titolo: 'Equazioni vecchio anno',
          testo: '',
          classi: ['3AO'],
          commenti: [],
          ordine: 99,
          annoScolastico: '2025/2026',
        },
      ]),
      annoScolastico: '2026/2027',
      badgeBg: () => '#6366f1',
      tipoIcon: () => '📌',
    };
  });

  function renderModal(overrides = {}) {
    // debounceMs: 0 → ricerca immediata nei test (il debounce è verificato
    // separatamente nel test dedicato).
    return render(React.createElement(CercaModal, Object.assign({}, props, { debounceMs: 0 }, overrides)));
  }

  it('renders nothing when closed', () => {
    renderModal({ showCerca: false });
    expect(screen.queryByText(/Cerca nelle card/)).toBeNull();
  });

  it('renders the search also for students (vista studente)', () => {
    renderModal({ isProf: false, classeCorrente: '3AO' });
    expect(screen.getByText(/Cerca nelle card/)).toBeTruthy();
  });

  it('student search excludes Solo-prof and other-class cards', () => {
    renderModal({ isProf: false, classeCorrente: '3AO' });
    // c2 (Roma antica) è "Solo prof" (classi []) → NON compare per lo studente
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Roma' } });
    expect(screen.queryByRole('button', { name: /Roma antica/ })).toBeNull();
    // c1 è in 3AO → visibile; c3 è in 3AI → NON visibile a 3AO
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Equazioni' } });
    expect(screen.getByRole('button', { name: /Equazioni di primo grado/ })).toBeTruthy();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'cielo' } });
    expect(screen.queryByRole('button', { name: /Perché il cielo è blu/ })).toBeNull();
    // c4 (classi ['TUTTE']) resta visibile a ogni classe
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'algebra' } });
    expect(screen.getByRole('button', { name: /Quiz algebra/ })).toBeTruthy();
  });

  it('hides the SOLO PROF badge and the year picker for students', () => {
    renderModal({ isProf: false, classeCorrente: '3AO' });
    expect(screen.queryByText('SOLO PROF')).toBeNull();
    expect(screen.queryByRole('button', { name: /Scegli anno scolastico/ })).toBeNull();
    expect(screen.queryByText(/Tutti gli anni/)).toBeNull();
  });

  it('prof in vista studente (simulaSt) cerca solo le card della classe di anteprima', () => {
    renderModal({ isProf: true, simulaSt: true, previewClasse: '3AO' });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Roma' } });
    expect(screen.queryByRole('button', { name: /Roma antica/ })).toBeNull();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Equazioni' } });
    expect(screen.getByRole('button', { name: /Equazioni di primo grado/ })).toBeTruthy();
  });

  it('debounces la ricerca: nessun risultato prima del delay, poi appare', () => {
    vi.useFakeTimers();
    renderModal({ debounceMs: 300 });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Roma' } });
    // Subito dopo la digitazione non c'è ancora alcun risultato
    expect(screen.queryByRole('button', { name: /Roma antica/ })).toBeNull();
    act(function () {
      vi.advanceTimersByTime(350);
    });
    expect(screen.getByRole('button', { name: /Roma antica/ })).toBeTruthy();
    vi.useRealTimers();
  });

  it('finds cards by title', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Roma' } });
    // Le righe risultato hanno role=button: l'accessible name include TUTTO il
    // testo (anche dentro <mark> dell'evidenziazione), a differenza di getByText.
    expect(screen.getByRole('button', { name: /Roma antica/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Equazioni di primo grado/ })).toBeNull();
  });

  it('matches inside the card text', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'fondazione' } });
    expect(screen.getByRole('button', { name: /Roma antica/ })).toBeTruthy();
  });

  it('matches comment text', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'fisica' } });
    expect(screen.getByRole('button', { name: /Perché il cielo è blu/ })).toBeTruthy();
  });

  it('matches quiz questions', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'x+2=5' } });
    expect(screen.getByRole('button', { name: /Quiz algebra/ })).toBeTruthy();
  });

  it('includes solo-prof cards in results', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Roma' } });
    expect(screen.getByText('Solo prof')).toBeTruthy();
  });

  it("is accent-insensitive (cielo matcha 'è')", () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'cielo' } });
    expect(screen.getByRole('button', { name: /Perché il cielo è blu/ })).toBeTruthy();
  });

  it('shows the no-results state', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'inesistente' } });
    expect(screen.getByText(/Nessuna card trovata/)).toBeTruthy();
  });

  it('clicking a result opens the card and closes the search', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Roma' } });
    fireEvent.click(screen.getByRole('button', { name: /Roma antica/ }));
    expect(props.openCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'c2' }));
    expect(props.setShowCerca).toHaveBeenCalledWith(false);
  });

  it("searches all years when the 'Tutti gli anni' toggle is active", async () => {
    renderModal();
    fireEvent.click(screen.getByText(/Tutti gli anni/));
    // Il toggle avvia il fetch delle card dal db: aspetta che lo stato si assesti
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Equazioni' } });
    expect(screen.getByRole('button', { name: /Equazioni di primo grado/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Equazioni vecchio anno/ })).toBeTruthy();
  });

  it("carica dal db le card degli anni passati quando il toggle 'Tutti gli anni' è attivo", async () => {
    // Simula il caso reale: la bacheca ha SOLO le card dell'anno selezionato
    // (filtro server-side in firestore-sync) ma nel db ci sono anche card di
    // anni precedenti, che devono comparire nella ricerca "Tutti gli anni".
    const origCollection = window.db.collection;
    window.db.collection = () => ({
      get: () =>
        Promise.resolve({
          forEach: (cb: any) => {
            cb({
              data: () => ({
                id: 'oldDb',
                tipo: 'nota',
                titolo: 'Equazioni anno precedente',
                testo: '',
                classi: ['3AO'],
                commenti: [],
                ordine: 50,
                annoScolastico: '2024/2025',
              }),
            });
          },
        }),
    });
    try {
      renderModal({ allCards: cards }); // l'anno passato NON è tra le props
      fireEvent.click(screen.getByText(/Tutti gli anni/));
      fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Equazioni' } });
      expect(await screen.findByRole('button', { name: /Equazioni anno precedente/ })).toBeTruthy();
      // Il merge non deve perdere le card dell'anno corrente già in memoria
      expect(screen.getByRole('button', { name: /Equazioni di primo grado/ })).toBeTruthy();
    } finally {
      window.db.collection = origCollection;
    }
  });

  it('cliccando sul pulsante anno apre il menu con gli anni disponibili', () => {
    renderModal();
    // Menu chiuso: nessun anno elencato come voce
    expect(screen.queryByRole('button', { name: /2025\/2026/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Scegli anno scolastico/ }));
    // Menu aperto: gli anni di window.ANNI_DISPONIBILI compaiono come voci
    expect(screen.getByRole('button', { name: /2025\/2026/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /2026\/2027/ })).toBeTruthy();
  });

  it("selezionando un anno passato cerca solo in quell'anno", async () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /Scegli anno scolastico/ }));
    fireEvent.click(screen.getByRole('button', { name: /2025\/2026/ }));
    // Il cambio anno avvia il fetch del dataset completo: aspetta che si assesti
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'Equazioni' } });
    // Trovata la card del 2025/2026 (da props.allCards), NON quella del 2026/2027
    expect(screen.getByRole('button', { name: /Equazioni vecchio anno/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Equazioni di primo grado/ })).toBeNull();
    // L'anno scelto è mostrato sul pulsante e la card espone il badge 📅
    expect(screen.getByRole('button', { name: /Scegli anno scolastico/ })).toHaveTextContent('2025/2026');
    expect(screen.getByText('📅 2025/2026')).toBeTruthy();
  });

  it('studente: la ricerca non fruga nei commenti delle altre classi', () => {
    // Card TUTTE con due commenti di classi diverse: lo studente 3AO trova solo
    // col testo del commento della SUA classe, mai con quello della 3AI.
    var cardCondivisa = {
      id: 'c5',
      tipo: 'nota',
      titolo: 'Nobel per la pace',
      testo: 'Discussione aperta',
      classi: ['TUTTE'],
      commenti: [
        { id: 'm1', autore: 'A', testo: 'parola zebrino solo 3AI', classe: '3AI' },
        { id: 'm2', autore: 'B', testo: 'parola girasole solo 3AO', classe: '3AO' },
      ],
      ordine: 5,
      annoScolastico: '2026/2027',
    };
    renderModal({ isProf: false, classeCorrente: '3AO', cards: cards.concat([cardCondivisa]) });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'zebrino' } });
    expect(screen.queryByRole('button', { name: /Nobel per la pace/ })).toBeNull();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'girasole' } });
    expect(screen.getByRole('button', { name: /Nobel per la pace/ })).toBeTruthy();
  });

  it('prof: la ricerca vede i commenti di tutte le classi', () => {
    var cardCondivisa = {
      id: 'c5',
      tipo: 'nota',
      titolo: 'Nobel per la pace',
      testo: 'Discussione aperta',
      classi: ['TUTTE'],
      commenti: [{ id: 'm1', autore: 'A', testo: 'parola zebrino solo 3AI', classe: '3AI' }],
      ordine: 5,
      annoScolastico: '2026/2027',
    };
    renderModal({ cards: cards.concat([cardCondivisa]) });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'zebrino' } });
    expect(screen.getByRole('button', { name: /Nobel per la pace/ })).toBeTruthy();
  });

  it('card legacy senza `classi`: «Tutte le classi», non «Solo prof»', () => {
    // Una card scritta prima del campo `classi` vale per TUTTI: senza accessore
    // condiviso la ricerca la etichettava «Solo prof», cioè il contrario.
    var legacy = {
      id: 'lg',
      tipo: 'nota',
      titolo: 'Pagina storica',
      testo: '',
      commenti: [],
      ordine: 9,
      annoScolastico: '2026/2027',
    };
    // Sia `cards` (anno in bacheca) sia `allCards` (tutti gli anni): la ricerca
    // sceglie la fonte in base al filtro anni, e il test non deve dipendere da quello.
    var conLegacy = cards.concat([legacy]);
    renderModal({ cards: conLegacy, allCards: conLegacy });
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'storica' } });
    expect(screen.getByText('Tutte le classi')).toBeTruthy();
    expect(screen.queryByText('Solo prof')).toBeNull();
  });

  it('card per TUTTE: chip «Tutte le classi», non il segnaposto interno', () => {
    renderModal();
    fireEvent.input(screen.getByLabelText('Cerca card'), { target: { value: 'algebra' } });
    expect(screen.getByText('Tutte le classi')).toBeTruthy();
    expect(screen.queryByText('TUTTE')).toBeNull();
  });

  it('command palette: mostra ed esegue azioni rapide quando sono disponibili i handler', () => {
    const setView = vi.fn();
    const toggleTheme = vi.fn();
    renderModal({ view: 'bacheca', setView, toggleTheme });
    expect(screen.getByText('AZIONI RAPIDE')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Vai ad Analisi AI/ }));
    expect(setView).toHaveBeenCalledWith('analisi');
    expect(props.setShowCerca).toHaveBeenCalledWith(false);
  });

  it('command palette: filtra i comandi e apre con Enter dal campo di ricerca', () => {
    const toggleTheme = vi.fn();
    renderModal({ toggleTheme, isLight: false });
    const input = screen.getByLabelText('Cerca card');
    input.focus();
    fireEvent.input(input, { target: { value: 'tema chiaro' } });
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(toggleTheme).toHaveBeenCalledTimes(1);
    expect(props.setShowCerca).toHaveBeenCalledWith(false);
  });

  it('command palette: mostra ed esegue l azione rapida Scorciatoie da tastiera', () => {
    var setShowScorciatoie = vi.fn();
    render(
      React.createElement(
        CercaModal,
        Object.assign({}, props, {
          setShowScorciatoie: setShowScorciatoie,
        })
      )
    );
    fireEvent.click(screen.getByText('Scorciatoie da tastiera'));
    expect(setShowScorciatoie).toHaveBeenCalledWith(true);
    expect(props.setShowCerca).toHaveBeenCalledWith(false);
  });

  it('command palette: sincronizza setViewStudenti aprendo Studenti e tornando in Bacheca', () => {
    const setView = vi.fn();
    const setViewStudenti = vi.fn();
    const { rerender } = render(
      React.createElement(
        CercaModal,
        Object.assign({}, props, {
          view: 'bacheca',
          viewStudenti: false,
          setView,
          setViewStudenti,
        })
      )
    );
    fireEvent.click(screen.getByRole('button', { name: /Vai a Studenti/ }));
    expect(setView).toHaveBeenCalledWith('$.studenti');
    expect(setViewStudenti).toHaveBeenCalledWith(true);

    rerender(
      React.createElement(
        CercaModal,
        Object.assign({}, props, {
          view: '$.studenti',
          viewStudenti: true,
          setView,
          setViewStudenti,
        })
      )
    );
    expect(screen.queryByRole('button', { name: /Vai a Studenti/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Vai a Bacheca/ }));
    expect(setView).toHaveBeenCalledWith('bacheca');
    expect(setViewStudenti).toHaveBeenCalledWith(false);
  });

  it('command palette: apre stampa e word cloud quando disponibili (prof)', () => {
    const setShowStampa = vi.fn();
    const setShowWordCloud = vi.fn();
    renderModal({ setShowStampa, setShowWordCloud });
    fireEvent.click(screen.getByRole('button', { name: /Stampa o esporta PDF/ }));
    expect(setShowStampa).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: /Word Cloud commenti/ }));
    expect(setShowWordCloud).toHaveBeenCalledWith(true);
  });

  it('non viola le Rules of Hooks passando showCerca da false a true', () => {
    const view = render(React.createElement(CercaModal, Object.assign({}, props, { showCerca: false })));
    expect(screen.queryByRole('dialog')).toBeNull();
    view.rerender(React.createElement(CercaModal, Object.assign({}, props, { showCerca: true, debounceMs: 0 })));
    expect(screen.getByRole('dialog')).toBeTruthy();
    view.rerender(React.createElement(CercaModal, Object.assign({}, props, { showCerca: false })));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('command palette: filtra per tipo via #quiz e via click chip', () => {
    renderModal();
    const input = screen.getByLabelText('Cerca card');
    fireEvent.input(input, { target: { value: '#quiz' } });
    expect(screen.getByRole('button', { name: /Quiz algebra/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Roma antica/ })).toBeNull();

    fireEvent.input(input, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: '#domanda' }));
    expect(screen.getByRole('button', { name: /Perché il cielo è blu/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Quiz algebra/ })).toBeNull();
  });

  it('command palette: espone e lancia #scadenza, vista Timeline, backup JSON e notifiche lette', () => {
    const setBachecaVista = vi.fn();
    const setShowStampa = vi.fn();
    const segnaTutteLette = vi.fn();
    const cardsConScad = cards.concat([
      {
        id: 'sc1',
        tipo: 'nota',
        titolo: 'Verifica scritta',
        testo: 'Portare foglio protocollo',
        classi: ['3AO'],
        commenti: [],
        ordine: 5,
        annoScolastico: '2026/2027',
        scadenza: '2026-12-30T10:00:00.000Z',
      },
    ]);
    renderModal({
      cards: cardsConScad,
      allCards: cardsConScad,
      bachecaVista: 'griglia',
      setBachecaVista,
      setShowStampa,
      nonLette: 3,
      segnaTutteLette,
    });
    expect(screen.getByRole('button', { name: /Esporta scadenze calendario \(\.ics\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Passa a vista Timeline/ }));
    expect(setBachecaVista).toHaveBeenCalledWith('timeline');

    fireEvent.click(screen.getByRole('button', { name: /Backup o importa anno \(\.json\)/ }));
    expect(setShowStampa).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /Segna tutte le notifiche lette/ }));
    expect(segnaTutteLette).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '#scadenza' }));
    expect(screen.getByRole('button', { name: /Verifica scritta/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Roma antica/ })).toBeNull();
  });
});
