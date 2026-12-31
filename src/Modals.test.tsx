// Modals.test.tsx — Tests for Modals aggregator
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import React from 'react';

beforeEach(() => {
  window.SB = window.SB || {};
  window.SB.LS = { privacy: { set: () => {} } };
});

import Modals from './Modals.tsx';
import EditAmmModal from './modals/EditAmmModal.tsx';

describe('Modals', () => {
  function make$(): any {
    return {
      lightbox: null,
      setLightbox: () => {},
      showPrivacy: false,
      setShowPrivacy: () => {},
      showClasseModal: false,
      setShowClasseModal: () => {},
      classeInput: '',
      setClasseInput: () => {},
      S: {},
      CLASSI_LIST: [],
      CLASSI_DEFAULT: [],
      classeColor: () => '#fb923c',
      classiCustom: [],
      classeCorrente: null,
      saveClasse: () => {},
      showAiQuizGen: false,
      setShowAiQuizGen: () => {},
      aqg: { testo: '', loading: false, err: '', numDom: 4, tipo: 'multipla', anteprima: null, regenIdx: null },
      setAqg: () => {},
      aiGenerateQuiz: () => {},
      aiRigenDomanda: () => {},
      aiConfirmaQuiz: () => {},
      showAmm: null,
      setShowAmm: () => {},
      cards: [],
      ammonisci: () => {},
      editAmm: null,
      setEditAmm: () => {},
      modificaAmm: () => {},
      showProfilo: false,
      isProf: false,
      user: null,
      preferiti: [],
      setShowProfilo: () => {},
      myName: () => 'Test',
      showTimerModal: false,
      showCard: null,
      timerInput: '',
      setTimerInput: () => {},
      setShowTimerModal: () => {},
      setCardTimer: () => {},
      showModal: false,
      form: {
        tipo: 'domanda',
        titolo: '',
        testo: '',
        opzioni: ['', ''],
        classi: [],
        links: [],
        immagini: [],
        allegati: [],
        quizDomande: [],
      },
      setForm: () => {},
      setShowModal: () => {},
      editMode: null,
      setEditMode: () => {},
      addCard: () => {},
      handleImgUpload: () => {},
      rimuoviImmagine: () => {},
      setDidascalia: () => {},
      imgUploading: false,
      handleAllegatiUpload: () => {},
      handleRimuoviAllegato: () => {},
      allegatiUploading: false,
      setAllegatiUploading: () => {},
      showToast: () => {},
      showRifiutaModal: null,
      setShowRifiutaModal: () => {},
      rifiutaInput: '',
      setRifiutaInput: () => {},
      rifiutaProposta: () => {},
      confirmDel: null,
      setConfirmDel: () => {},
      delCard: () => {},
    };
  }

  it('SB.Modals exists and is a function', () => {
    expect(typeof Modals).toBe('function');
  });

  it('renders nothing when all modals are hidden', () => {
    var $ = make$();
    var container = render(React.createElement(Modals, { $ })).container;
    // Con FocusTrap spostato dentro ModalShell (e sui dialog standalone),
    // quando tutte le modali sono chiuse l'aggregatore non monta alcun nodo.
    expect(container.children.length).toBe(0);
    expect(container.querySelector(".modal-inner, [role='dialog']")).toBeNull();
  });

  it('renders lightbox modal when lightbox is set', () => {
    var $ = make$();
    $.lightbox = { url: 'test.jpg', didascalia: 'Test' };
    var container = render(React.createElement(Modals, { $ })).container;
    expect(container.querySelector('img')).toBeTruthy();
  });

  it('renders privacy modal when showPrivacy is true', () => {
    var $ = make$();
    $.showPrivacy = true;
    $.user = { uid: '123' };
    render(React.createElement(Modals, { $ }));
    expect(document.body.textContent || '').toContain('Ho capito');
  });

  it('renders confirm del modal when confirmDel is set', () => {
    var $ = make$();
    $.confirmDel = { type: 'comment', cardId: '1', id: '999' };
    var { container } = render(React.createElement(Modals, { $ }));
    expect(container.children.length).toBeGreaterThan(0);
  });

  it('NuovaCardModal: click che parte dentro la modale e finisce sul backdrop NON la chiude', () => {
    var $ = make$();
    $.showModal = true;
    $.form = Object.assign({}, $.form, { titolo: 'Bozza in corso' });
    const setShowModal = vi.fn();
    $.setShowModal = setShowModal;
    var { container } = render(React.createElement(Modals, { $ }));

    const backdrop = container.querySelector('[style*="z-index: 500"]') as HTMLElement;
    expect(backdrop).toBeTruthy();
    const titolo = screen.getByLabelText('Titolo della card');

    // pointerdown DENTRO la modale (es. selezione testo) + click sul backdrop
    // (il click si risolve sull'antenato comune) → NON chiude la modale
    fireEvent.pointerDown(titolo);
    fireEvent.click(backdrop);
    expect(setShowModal).not.toHaveBeenCalled();

    // click pulito sul backdrop (pointerdown + click) → chiude
    fireEvent.pointerDown(backdrop);
    fireEvent.click(backdrop);
    expect(setShowModal).toHaveBeenCalledWith(false);
  });

  // Le Firestore Rules vietano allo studente di scrivere `allegati` in una proposta
  // (vedi rules firestore.txt): senza questo gate lo studente caricherebbe i file e la
  // card fallirebbe con permission-denied solo al salvataggio, perdendo anche il testo.
  it('NuovaCardModal: il pannello allegati c\'è solo per il docente', () => {
    function inputAllegati() {
      return Array.from(document.querySelectorAll('input[type="file"]')).find((i) => (i as HTMLInputElement).accept.indexOf('.pdf') >= 0);
    }

    var $prof = make$();
    $prof.showModal = true;
    $prof.isProf = true;
    $prof.form = Object.assign({}, $prof.form, { titolo: 'Card del prof', allegati: [] });
    var { unmount } = render(React.createElement(Modals, { $: $prof }));
    expect(screen.getByText('📎 ALLEGATI')).toBeTruthy();
    expect(inputAllegati()).toBeTruthy();
    unmount();

    var $stud = make$();
    $stud.showModal = true;
    $stud.isProf = false;
    $stud.form = Object.assign({}, $stud.form, { titolo: 'Proposta', allegati: [] });
    render(React.createElement(Modals, { $: $stud }));
    expect(screen.queryByText('📎 ALLEGATI')).toBeNull();
    expect(inputAllegati()).toBeUndefined();
    // Il resto del compositore funziona: si può comunque proporre una card.
    expect(screen.getByLabelText('Titolo della card')).toBeTruthy();
  });

  // Un commento `//` scritto fra i figli di un elemento JSX viene RENDUTO come
  // nodo di testo: è successo con la nota sul gate di QuizBuilder
  // (NuovaCardModal), che compariva come blocco di testo nella modale di
  // creazione card. In JSX un commento è `{/* … */}`; il `//` è lecito solo
  // dentro un tag (posizione attributo), dove non finisce nel DOM.
  // Guardia: NESSUN nodo di testo renderizzato può iniziare con `//`.
  // Si scandiscono i NODI DI TESTO (non gli elementi): il commento finiva
  // dentro un contenitore che ha anche figli element, quindi un controllo sui
  // soli elementi senza figli non lo vedeva e la guardia passava anche col bug.
  it('nessun commento di codice finisce nel DOM della modale di creazione card', () => {
    var $ = make$();
    $.showModal = true;
    $.isProf = true;
    // tipo 'quiz': è il ramo in cui il pannello QuizBuilder (preceduto dal
    // commento che lo spiega) viene renderizzato dal docente.
    $.form = Object.assign({}, $.form, { titolo: 'Quiz del prof', tipo: 'quiz' });
    render(React.createElement(Modals, { $ }));

    var leak: string[] = [];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node = walker.nextNode();
    while (node) {
      if (/^\s*\/\//.test(node.nodeValue || '')) leak.push((node.nodeValue || '').trim().slice(0, 60));
      node = walker.nextNode();
    }
    expect(leak).toEqual([]);
  });

  it('EditAmm: salvare una modifica scrive e CHIUDE la modale (FIX bug E2E)', () => {
    // Bug trovato dall'esplorazione E2E: dopo "✓ Salva modifica" la modale
    // restava aperta e l'overlay z-600 bloccava i click su tutta la UI.
    var modificaAmm = vi.fn();
    var setEditAmm = vi.fn();
    render(
      React.createElement(EditAmmModal, {
        editAmm: { nome: 'Luca Bianchi', id: 1701, motivazione: 'Fuori tema' },
        setEditAmm: setEditAmm,
        modificaAmm: modificaAmm,
        S: {},
      })
    );
    fireEvent.change(document.getElementById('editamm-input') as HTMLElement, {
      target: { value: 'Fuori tema (corretto)' },
    });
    fireEvent.click(screen.getByRole('button', { name: '✓ Salva modifica' }));
    expect(modificaAmm).toHaveBeenCalledWith('Luca Bianchi', 1701, 'Fuori tema (corretto)');
    expect(setEditAmm).toHaveBeenCalledWith(null);
  });

  it('EditAmm: con motivazione vuota il salvataggio NON chiude la modale', () => {
    // Caso negativo del fix: valore vuoto → niente modifica, niente chiusura.
    var modificaAmm = vi.fn();
    var setEditAmm = vi.fn();
    render(
      React.createElement(EditAmmModal, {
        editAmm: { nome: 'Luca Bianchi', id: 1701, motivazione: 'Fuori tema' },
        setEditAmm: setEditAmm,
        modificaAmm: modificaAmm,
        S: {},
      })
    );
    fireEvent.change(document.getElementById('editamm-input') as HTMLElement, {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: '✓ Salva modifica' }));
    expect(modificaAmm).not.toHaveBeenCalled();
    expect(setEditAmm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/Inserisci una motivazione/);
  });
});
