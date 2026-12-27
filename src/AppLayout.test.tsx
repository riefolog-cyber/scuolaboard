// AppLayout.test.tsx — Tests for AppLayout component
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

// Import contexts to provide mock values
import AuthContext from './contexts/AuthContext.tsx';
import CardsContext from './contexts/CardsContext.tsx';
import ModalsContext from './contexts/ModalsContext.tsx';
import AIContext from './contexts/AIContext.tsx';
import UIContext from './contexts/UIContext.tsx';
import FormContext from './contexts/FormContext.tsx';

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

import AppLayout from './AppLayout.tsx';

// Sensible defaults for all contexts
var emptyAuth = { user: null, isProf: false, authLoad: true, loginGoogle: () => {}, logout: () => {} };
var emptyCards = {
  cards: [],
  visible: [],
  visibleSorted: [],
  totC: 0,
  proposte: [],
  annunciSospesi: [],
  riprovaTuttiAnnunci: () => {},
  preferiti: [],
  classiCustom: [],
  classiNascoste: [],
  newClasseInput: '',
  previewSt: false,
  previewClasse: 'TUTTE',
  filterClasse: 'tutte',
  filtroBarOpen: false,
  addingClasse: false,
  seenRef: { current: new Set() },
  setClassiCustom: () => {},
  setClassiNascoste: () => {},
  setAddingClasse: () => {},
  setNewClasseInput: () => {},
  setPreferiti: () => {},
  setPreviewSt: () => {},
  setPreviewClasse: () => {},
  setFilterClasse: () => {},
  setFiltroBarOpen: () => {},
  setNewCardsBanner: () => {},
  showBanner: false,
  newCardsBanner: [],
};
var emptyModals = {
  showModal: false,
  showPrivacy: false,
  showClasseModal: false,
  showAmm: null,
  editAmm: null,
  showProfilo: false,
  showTimerModal: false,
  showRifiutaModal: null,
  confirmDel: null,
  lightbox: null,
  showQR: false,
  showAnnoMenu: false,
  showPrivacyInfo: false,
  showGuida: false,
  view: 'bacheca',
  setShowModal: () => {},
  setShowPrivacy: () => {},
  setShowClasseModal: () => {},
  setShowAmm: () => {},
  setEditAmm: () => {},
  setShowProfilo: () => {},
  setShowTimerModal: () => {},
  setShowRifiutaModal: () => {},
  setConfirmDel: () => {},
  setLightbox: () => {},
  setShowQR: () => {},
  setShowAnnoMenu: () => {},
  setShowPrivacyInfo: () => {},
  setShowGuida: () => {},
  setView: () => {},
  setViewStudenti: () => {},
};
var emptyAI = {
  aiRunning: false,
  aiResult: null,
  aiErr: '',
  aiTarget: 'tutte',
  aiMap: {},
  aqg: { testo: '', loading: false, err: '', numDom: 4, tipo: 'multipla', anteprima: null, regenIdx: null },
  showAiQuizGen: false,
  cardAiLoad: null,
  cardAiOpen: null,
  cardAiErr: null,
  cardQ: '',
  cardQLoad: false,
  cardQErr: '',
  cardQOpen: {},
  showSommario: null,
  sommarioResult: {},
  sommarioLoading: null,
  sondaggioAiResult: {},
  sondaggioAiLoading: null,
  setAiResult: () => {},
  setAiErr: () => {},
  setAiTarget: () => {},
  setAiMap: () => {},
  setAqg: () => {},
  setShowAiQuizGen: () => {},
  setCardAiOpen: () => {},
  setCardQ: () => {},
  setCardQOpen: () => {},
  setShowSommario: () => {},
  runAI: () => {},
  runCardAI: () => {},
  runCardQ: () => {},
  aiGenerateQuiz: () => {},
  aiRigenDomanda: () => {},
  aiConfirmaQuiz: () => {},
  riassuntiCommentiRun: () => {},
  aiAnalisiSondaggio: () => {},
};
var emptyUI = {};

// Use React.createElement (not JSX) to avoid h() pragma issues
var h = React.createElement;
function wrap(authOverrides: any = {}, cardsOverrides: any = {}, modalsOverrides: any = {}) {
  var authCtx = Object.assign({}, emptyAuth, authOverrides);
  var cardsCtx = Object.assign({}, emptyCards, cardsOverrides);
  var modalsCtx = Object.assign({}, emptyModals, modalsOverrides);
  var aiCtx = Object.assign({}, emptyAI);
  var uiCtx = Object.assign({}, emptyUI);
  return function Wrapper({ children }: { children: React.ReactNode }): React.ReactElement {
    return h(
      FormContext.Provider,
      { value: {} as any },
      h(
        AuthContext.Provider,
        { value: authCtx as any },
        h(
          CardsContext.Provider,
          { value: cardsCtx as any },
          h(
            ModalsContext.Provider,
            { value: modalsCtx as any },
            h(AIContext.Provider, { value: aiCtx as any }, h(UIContext.Provider, { value: uiCtx as any }, children))
          )
        )
      )
    );
  };
}

describe('AppLayout', () => {
  it('renders loading spinner when authLoad is true', () => {
    var Wrapper = wrap({ authLoad: true });
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    expect(screen.getByText('SCUOLABOARD')).toBeTruthy();
  });

  it('renders login screen when no user and authLoad is false', () => {
    var Wrapper = wrap({ user: null, authLoad: false });
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    expect(screen.getByText('Accedi con Google')).toBeTruthy();
  });

  it('renders main layout when user is logged in', () => {
    var Wrapper = wrap({
      user: { uid: '123', nome: 'Test', cognome: 'User', photoURL: null, classe: null, classiPerAnno: {} },
      isProf: true,
      authLoad: false,
    });
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    expect(screen.getByText('SCUOLA')).toBeTruthy();
    expect(screen.getByText('BOARD')).toBeTruthy();
  });

  it('shows live indicator in main layout', () => {
    var Wrapper = wrap({
      user: { uid: '123', nome: 'Test', cognome: 'User', photoURL: null, classe: null, classiPerAnno: {} },
      isProf: true,
      authLoad: false,
    });
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    expect(screen.getByText('LIVE')).toBeTruthy();
  });

  // Il badge privacy/sicurezza è un presidio informativo: se qualcuno lo
  // rimuove o smette di aprire la modale, la garanzia sparisce dalla UI.
  it('mostra il badge privacy e apre la modale privacy al clic', () => {
    var openPrivacy = vi.fn();
    var Wrapper = wrap(
      {
        user: { uid: '123', nome: 'Test', cognome: 'User', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      {},
      { setShowPrivacyInfo: openPrivacy }
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    var badge = document.querySelector('.privacy-badge');
    expect(badge).toBeTruthy();
    expect(screen.getByText('Privacy protetta')).toBeTruthy();
    fireEvent.click(badge as Element);
    expect(openPrivacy).toHaveBeenCalledWith(true);
  });

  // Indicatore degli annunci di classe non partiti: se sparisce, il docente non
  // ha più modo di accorgersi degli invii interrotti né di riprovarli in blocco.
  it('mostra al docente gli annunci in sospeso e riprova tutti al clic', () => {
    var riprova = vi.fn();
    var Wrapper = wrap(
      {
        user: { uid: '123', nome: 'Test', cognome: 'User', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      { annunciSospesi: [{ id: 1 }, { id: 2 }], riprovaTuttiAnnunci: riprova }
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });

    var indicatore = document.querySelector('.annunci-sospesi');
    expect(indicatore).toBeTruthy();
    expect(screen.getByText(/2 avvisi in sospeso/)).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Riprova tutti gli avvisi'));
    expect(riprova).toHaveBeenCalledTimes(1);
  });

  it('niente indicatore degli annunci in sospeso per lo studente', () => {
    var Wrapper = wrap(
      {
        user: { uid: '9', nome: 'Stud', cognome: 'Ente', photoURL: null, classe: '3A', classiPerAnno: {} },
        isProf: false,
        authLoad: false,
      },
      { annunciSospesi: [{ id: 1 }] }
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    expect(document.querySelector('.annunci-sospesi')).toBeNull();
  });

  // Il badge "Cos'è la bacheca" è la porta d'ingresso della spiegazione +
  // diagramma: se sparisce o non apre più nulla, nessuno lo usa.
  it('mostra il badge "Cos\'è la bacheca" e apre la guida al clic', () => {
    var openGuida = vi.fn();
    var Wrapper = wrap(
      {
        user: { uid: '123', nome: 'Test', cognome: 'User', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      {},
      { setShowGuida: openGuida }
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    var badge = document.querySelector('.guida-badge');
    expect(badge).toBeTruthy();
    expect(screen.getByText("Cos'è la bacheca")).toBeTruthy();
    fireEvent.click(badge as Element);
    expect(openGuida).toHaveBeenCalledWith(true);
  });

  it('nella vista Analisi AI senza risultati mostra un solo empty state (non duplicato)', async () => {
    var Wrapper = wrap(
      {
        user: { uid: '123', nome: 'Prof', cognome: 'Test', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      { CLASSI_LIST: ['3A'] },
      { view: 'analisi' }
    );
    var { container } = render(React.createElement(AppLayout), { wrapper: Wrapper });
    await screen.findByText('Analisi AI disponibile');
    expect(container.querySelectorAll('.empty-state').length).toBe(1);
  });

  it('Ctrl+K apre la ricerca rapida della bacheca', () => {
    var setShowCerca = vi.fn();
    var Wrapper = wrap(
      {
        user: { uid: '123', nome: 'Prof', cognome: 'Test', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      {},
      { setShowCerca }
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(setShowCerca).toHaveBeenCalledWith(true);
  });

  it('? apre la guida scorciatoie fuori dai campi di testo ma non dentro un input', async () => {
    var Wrapper = wrap(
      {
        user: { uid: '123', nome: 'Prof', cognome: 'Test', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      {},
      {}
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });

    var inp = document.createElement('input');
    document.body.appendChild(inp);
    fireEvent.keyDown(inp, { key: '?' });
    expect(screen.queryByText('⌨️ Scorciatoie da tastiera')).toBeNull();
    document.body.removeChild(inp);

    fireEvent.keyDown(document, { key: '?' });
    expect(await screen.findByText('⌨️ Scorciatoie da tastiera')).toBeTruthy();
  });

  it('monta ProposalsPanel per lo studente quando ha solo una proposta rifiutata', async () => {
    var Wrapper = wrap(
      {
        user: { uid: 's1', nome: 'Luca', cognome: 'Bianchi', photoURL: null, classe: '3AO', classiPerAnno: { '2026/2027': '3AO' } },
        isProf: false,
        authLoad: false,
        myName: () => 'Luca Bianchi',
      },
      {
        cards: [
          {
            id: 'r1',
            titolo: 'Proposta respinta',
            autore: 'Luca Bianchi',
            proposta: 'rifiutata',
            motivazioneRifiuto: 'Fuori tema',
            classi: ['3AO'],
          },
        ],
      },
      {}
    );
    render(React.createElement(AppLayout), { wrapper: Wrapper });
    expect(await screen.findByText('PROPOSTE RIFIUTATE', { exact: false })).toBeTruthy();
    expect(screen.getByText('Proposta respinta')).toBeTruthy();
  });

  it('mostra filtro rapido "⏳ Da fare" solo agli studenti e filtra non lette o in scadenza entro 7 giorni', () => {
    var tra3g = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    var tra20g = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();
    var sampleCards = [
      { id: 'c1', titolo: 'Card letta senza scadenza', tipo: 'nota', classi: ['3AO'], data: '2026-10-01' },
      { id: 'c2', titolo: 'Card non letta', tipo: 'nota', classi: ['3AO'], data: '2026-10-02' },
      { id: 'c3', titolo: 'Card in scadenza breve', tipo: 'quiz', classi: ['3AO'], data: '2026-10-03', scadenza: tra3g },
      { id: 'c4', titolo: 'Card lontana', tipo: 'nota', classi: ['3AO'], data: '2026-10-04', scadenza: tra20g },
    ];
    var seen = { current: new Set(['c1', 'c3', 'c4']) };

    // Docente: bottone assente
    var ProfWrap = wrap(
      {
        user: { uid: 'p1', nome: 'Prof', cognome: 'Test', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      { cards: sampleCards, visibleSorted: sampleCards, seenRef: seen, myLikes: { current: new Set() }, timeAgo: () => '', fmt: (d: any) => String(d || ''), CLASSI_DEFAULT: ['3AO'], classeColor: () => '#4f46e5' },
      {}
    );
    var resProf = render(React.createElement(AppLayout), { wrapper: ProfWrap });
    expect(screen.queryByRole('button', { name: 'Filtra card da fare o in scadenza' })).toBeNull();
    resProf.unmount();

    // Studente: conteggio 2 (c2 non letta + c3 in scadenza entro 7 giorni)
    var StudWrap = wrap(
      {
        user: { uid: 's1', nome: 'Luca', cognome: 'Bianchi', photoURL: null, classe: '3AO', classiPerAnno: { '2026/2027': '3AO' } },
        isProf: false,
        authLoad: false,
        myName: () => 'Luca Bianchi',
      },
      { cards: sampleCards, visibleSorted: sampleCards, seenRef: seen, myLikes: { current: new Set() }, timeAgo: () => '', fmt: (d: any) => String(d || ''), CLASSI_DEFAULT: ['3AO'], classeColor: () => '#4f46e5' },
      {}
    );
    render(React.createElement(AppLayout), { wrapper: StudWrap });
    var btn = screen.getByRole('button', { name: 'Filtra card da fare o in scadenza' });
    expect(btn.textContent).toContain('⏳ Da fare');
    expect(btn.textContent).toContain('2');
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('Card letta senza scadenza')).toBeNull();
    expect(screen.getByText('Card non letta')).toBeTruthy();
    expect(screen.getByText('Card in scadenza breve')).toBeTruthy();
    expect(screen.queryByText('Card lontana')).toBeNull();
  });

  it('mostra filtro rapido "✨ Nuove" con contatore e filtra solo le card non ancora lette', () => {
    var sampleCards = [
      { id: 'c1', titolo: 'Card già vista', tipo: 'nota', classi: ['3AO'], data: '2026-10-01' },
      { id: 'c2', titolo: 'Card nuova 1', tipo: 'nota', classi: ['3AO'], data: '2026-10-02' },
      { id: 'c3', titolo: 'Card nuova 2', tipo: 'quiz', classi: ['3AO'], data: '2026-10-03' },
    ];
    var seen = { current: new Set(['c1']) };
    var ProfWrap = wrap(
      {
        user: { uid: 'p1', nome: 'Prof', cognome: 'Test', photoURL: null, classe: null, classiPerAnno: {} },
        isProf: true,
        authLoad: false,
      },
      {
        cards: sampleCards,
        visibleSorted: sampleCards,
        seenRef: seen,
        myLikes: { current: new Set() },
        timeAgo: () => '',
        fmt: (d: any) => String(d || ''),
        CLASSI_DEFAULT: ['3AO'],
        classeColor: () => '#4f46e5',
      },
      {}
    );
    render(React.createElement(AppLayout), { wrapper: ProfWrap });
    var btn = screen.getByRole('button', { name: 'Filtra solo card nuove' });
    expect(btn.textContent).toContain('✨ Nuove');
    expect(btn.textContent).toContain('2');
    expect(btn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('Card già vista')).toBeNull();
    expect(screen.getByText('Card nuova 1')).toBeTruthy();
    expect(screen.getByText('Card nuova 2')).toBeTruthy();

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText('Card già vista')).toBeTruthy();
  });
});
