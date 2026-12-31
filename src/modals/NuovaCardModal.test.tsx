// NuovaCardModal.test.tsx — test unitari su accessibilità, validazione URL e touch target
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import NuovaCardModal from './NuovaCardModal.tsx';
import { cardJsonSize } from '../app-provider-helpers.ts';
import { metadati } from '../allegati-card-servizio.ts';

describe('NuovaCardModal', () => {
  let baseProps: any;

  beforeEach(() => {
    baseProps = {
      showModal: true,
      showAiQuizGen: false,
      setShowModal: vi.fn(),
      editMode: null,
      setEditMode: vi.fn(),
      form: {
        tipo: 'domanda',
        titolo: 'Lezione 1',
        testo: '',
        classi: ['3AO'],
        classiEscluse: [],
        links: [{ url: '', label: '' }],
        immagini: [],
        allegati: [],
        opzioni: [],
        quizDomande: [],
      },
      setForm: vi.fn(),
      addCard: vi.fn(),
      isProf: true,
      CLASSI_LIST: ['3AO', '3AI'],
      imgUploading: false,
      handleImgUpload: vi.fn(),
      handleCopertinaUpload: vi.fn(),
      handleAllegatiUpload: vi.fn(),
      setShowAiQuizGen: vi.fn(),
      S: {
        input: { width: '100%' },
      },
    };
  });

  it('espone aria-pressed su tipo card e classi e mostra contatore titolo vicino al limite', () => {
    baseProps.form.titolo = 'a'.repeat(190);
    render(React.createElement(NuovaCardModal, baseProps));
    expect(screen.getByRole('button', { name: /domanda/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /sondaggio/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /3AO/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /3AI/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('190/250')).toBeInTheDocument();
  });

  it('avvisa su URL senza schema e permette fix "+ https://", ma NON propone fix su javascript:', () => {
    baseProps.form.links = [{ url: 'www.istituto.edu.it', label: '' }];
    const { rerender } = render(React.createElement(NuovaCardModal, baseProps));
    expect(screen.getByRole('alert')).toHaveTextContent(/URL non valido/);
    fireEvent.click(screen.getByRole('button', { name: /\+ https:\/\// }));
    expect(baseProps.setForm).toHaveBeenCalledTimes(1);
    const updater = baseProps.setForm.mock.calls[0][0];
    const next = updater(baseProps.form);
    expect(next.links[0].url).toBe('https://www.istituto.edu.it');

    const unsafeProps = Object.assign({}, baseProps, {
      form: Object.assign({}, baseProps.form, {
        links: [{ url: 'javascript:alert(1)', label: '' }],
      }),
    });
    rerender(React.createElement(NuovaCardModal, unsafeProps));
    expect(screen.getByRole('alert')).toHaveTextContent(/URL non valido/);
    expect(screen.queryByRole('button', { name: /\+ https:\/\// })).toBeNull();
  });

  it('bottone rimozione immagine rispetta target touch minimo >= 24px', () => {
    baseProps.form.immagini = [{ id: 'img1', url: 'data:image/png;base64,AAA', name: 'foto.png' }];
    render(React.createElement(NuovaCardModal, baseProps));
    const btn = screen.getByRole('button', { name: 'Rimuovi immagine' });
    expect(btn.style.width).toBe('24px');
    expect(btn.style.height).toBe('24px');
  });

  it('mostra riepilogo peso card e allegati pronti quando presenti', () => {
    baseProps.form.allegati = [
      { id: 'a1', name: 'dispensa.pdf', type: 'application/pdf', size: 12000, url: 'data:application/pdf;base64,AAA' },
      { id: 'a2', name: 'esercizi.pdf', type: 'application/pdf', size: 8000, url: 'data:application/pdf;base64,BBB' },
    ];
    render(React.createElement(NuovaCardModal, baseProps));
    expect(screen.getByText(/Peso card:/)).toBeInTheDocument();
    expect(screen.getByText('📎 2 allegati pronti (salvati separatamente)')).toBeInTheDocument();
  });

  it('blocca il salvataggio e mostra alert se il peso della card supera ~900 KB', () => {
    baseProps.form.copertina = 'data:image/jpeg;base64,' + 'A'.repeat(930 * 1024);
    render(React.createElement(NuovaCardModal, baseProps));
    expect(screen.getByRole('alert')).toHaveTextContent(/Superato il limite di ~900 KB/);
    const submitBtn = screen.getByRole('button', { name: /Crea card/ });
    expect(submitBtn).toBeDisabled();
  });

  it('mantiene ordine hook stabile su transizione showModal false -> true -> false', () => {
    const { rerender } = render(
      React.createElement(NuovaCardModal, Object.assign({}, baseProps, { showModal: false }))
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(React.createElement(NuovaCardModal, Object.assign({}, baseProps, { showModal: true })));
    expect(screen.getByRole('button', { name: /Crea card/ })).toBeInTheDocument();
    rerender(React.createElement(NuovaCardModal, Object.assign({}, baseProps, { showModal: false })));
    expect(screen.queryByRole('button', { name: /Crea card/ })).toBeNull();
  });

  it('calcolo peso split corrisponde esattamente a cardJsonSize(docStimato) con UTF-8, immagini e allegati', () => {
    const richForm = {
      tipo: 'sondaggio',
      titolo: 'Sondaggio 📝 con accenti àèìòù',
      testo: 'Testo di prova 🚀 '.repeat(100),
      classi: ['3AO', '3AI'],
      classiEscluse: [],
      links: [{ url: 'https://example.edu.it', label: 'Portale' }],
      opzioni: ['Opzione A', 'Opzione B'],
      quizDomande: [],
      copertina: 'data:image/jpeg;base64,' + 'A'.repeat(120 * 1024),
      copertinaThumb: 'data:image/jpeg;base64,' + 'B'.repeat(10 * 1024),
      immagini: [{ id: 'img1', url: 'data:image/png;base64,' + 'C'.repeat(40 * 1024), name: 'g.png' }],
      allegati: [
        { id: 'a1', name: 'dispensa.pdf', type: 'application/pdf', size: 12000, url: 'data:application/pdf;base64,ZZZ' },
      ],
    };
    const expectedDoc = {
      tipo: richForm.tipo,
      titolo: richForm.titolo,
      testo: richForm.testo,
      links: richForm.links,
      classi: richForm.classi,
      opzioni: richForm.opzioni,
      quizDomande: richForm.quizDomande,
      copertina: richForm.copertina,
      copertinaThumb: richForm.copertinaThumb,
      immagini: richForm.immagini,
      allegati: richForm.allegati.map(metadati),
    };
    const expectedKB = Math.round(cardJsonSize(expectedDoc) / 1024);

    render(React.createElement(NuovaCardModal, Object.assign({}, baseProps, { form: richForm })));
    expect(screen.getByText(new RegExp('Peso card:\\s*' + expectedKB + '\\s*/\\s*900\\s*KB'))).toBeInTheDocument();
  });

  it('modelli rapidi: applica subito su form vuoto preservando classi e chiede conferma inline se c’è già testo', () => {
    baseProps.form.titolo = '';
    baseProps.form.testo = '';
    const { rerender } = render(React.createElement(NuovaCardModal, baseProps));
    fireEvent.click(screen.getByRole('button', { name: /Compito/ }));
    expect(baseProps.setForm).toHaveBeenCalledTimes(1);
    const updater = baseProps.setForm.mock.calls[0][0];
    const next = updater(baseProps.form);
    expect(next.titolo).toContain('Compito:');
    expect(next.classi).toEqual(['3AO']);

    // Con contenuto già presente deve chiedere conferma inline
    baseProps.setForm.mockClear();
    rerender(
      React.createElement(
        NuovaCardModal,
        Object.assign({}, baseProps, { form: Object.assign({}, baseProps.form, { titolo: 'Bozza esistente' }) })
      )
    );
    fireEvent.click(screen.getByRole('button', { name: /Lezione/ }));
    expect(baseProps.setForm).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent(/Sostituire titolo e testo con “Lezione”/);
    fireEvent.click(screen.getByRole('button', { name: 'Applica' }));
    expect(baseProps.setForm).toHaveBeenCalledTimes(1);

    // Assente in editMode e in modalità studente
    rerender(React.createElement(NuovaCardModal, Object.assign({}, baseProps, { editMode: { id: 'c1' } })));
    expect(screen.queryByLabelText('Modelli rapidi')).toBeNull();
    rerender(React.createElement(NuovaCardModal, Object.assign({}, baseProps, { isProf: false })));
    expect(screen.queryByLabelText('Modelli rapidi')).toBeNull();
  });

  it('aggiorna tipo, titolo e testo tramite onChange/click e invoca addCard al submit', () => {
    render(React.createElement(NuovaCardModal, baseProps));

    fireEvent.click(screen.getByRole('button', { name: /sondaggio/i }));
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).tipo).toBe('sondaggio');

    baseProps.setForm.mockClear();
    fireEvent.change(screen.getByLabelText('Titolo della card'), { target: { value: 'Nuovo titolo' } });
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).titolo).toBe('Nuovo titolo');

    baseProps.setForm.mockClear();
    fireEvent.change(screen.getByLabelText('Testo della card'), { target: { value: 'Nuovo testo' } });
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).testo).toBe('Nuovo testo');

    fireEvent.click(screen.getByRole('button', { name: /Crea card/ }));
    expect(baseProps.addCard).toHaveBeenCalledTimes(1);
  });

  it('gestisce classi TUTTE, rimozione automatica da classiEscluse, rimozione esplicita ed empty state solo prof', () => {
    baseProps.form.classi = ['3AO'];
    baseProps.form.classiEscluse = ['3AI'];
    const { rerender } = render(React.createElement(NuovaCardModal, baseProps));

    // Toggle TUTTE LE CLASSI
    fireEvent.click(screen.getByRole('button', { name: /TUTTE LE CLASSI/ }));
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).classi).toEqual(['TUTTE']);

    // Selezionare 3AI rimuove 3AI anche da classiEscluse
    baseProps.setForm.mockClear();
    fireEvent.click(screen.getByRole('button', { name: '3AI' }));
    const afterSelect = baseProps.setForm.mock.calls[0][0](baseProps.form);
    expect(afterSelect.classi).toEqual(['3AO', '3AI']);
    expect(afterSelect.classiEscluse).toEqual([]);

    // Rimozione esplicita dell'esclusione 3AI
    baseProps.setForm.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Rimuovi esclusione 3AI' }));
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).classiEscluse).toEqual([]);

    // Avviso solo prof quando classi è vuoto
    rerender(
      React.createElement(
        NuovaCardModal,
        Object.assign({}, baseProps, { form: Object.assign({}, baseProps.form, { classi: [] }) })
      )
    );
    expect(screen.getByText(/Nessuna classe: visibile solo al prof/)).toBeInTheDocument();
  });

  it('gestisce aggiunta, modifica (onChange) e rimozione link', () => {
    baseProps.form.links = [
      { url: 'https://a.example', label: 'A' },
      { url: 'https://b.example', label: 'B' },
    ];
    render(React.createElement(NuovaCardModal, baseProps));

    fireEvent.click(screen.getByRole('button', { name: '+ Aggiungi' }));
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).links).toHaveLength(3);

    baseProps.setForm.mockClear();
    fireEvent.change(screen.getAllByLabelText('URL del link')[0], { target: { value: 'https://aggiornato.example' } });
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).links[0].url).toBe('https://aggiornato.example');

    baseProps.setForm.mockClear();
    fireEvent.change(screen.getAllByLabelText('Etichetta del link')[0], { target: { value: 'Aggiornato' } });
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).links[0].label).toBe('Aggiornato');

    baseProps.setForm.mockClear();
    fireEvent.click(screen.getAllByRole('button', { name: 'Rimuovi link' })[0]);
    expect(baseProps.setForm.mock.calls[0][0](baseProps.form).links).toEqual([
      { url: 'https://b.example', label: 'B' },
    ]);
  });

  it('gestisce rimozione copertina, didascalia immagine via onChange e rimozione immagine', () => {
    baseProps.form.copertina = 'data:image/jpeg;base64,AAA';
    baseProps.form.copertinaThumb = 'data:image/jpeg;base64,BBB';
    baseProps.form.immagini = [{ id: 'img1', url: 'data:image/png;base64,CCC', name: 'foto.png', didascalia: '' }];
    baseProps.setDidascalia = vi.fn();
    baseProps.rimuoviImmagine = vi.fn();
    render(React.createElement(NuovaCardModal, baseProps));

    fireEvent.click(screen.getByRole('button', { name: 'Rimuovi copertina' }));
    const afterCop = baseProps.setForm.mock.calls[0][0](baseProps.form);
    expect(afterCop.copertina).toBeNull();
    expect(afterCop.copertinaThumb).toBeNull();

    fireEvent.change(screen.getByLabelText('Didascalia immagine'), { target: { value: 'Lavagna' } });
    expect(baseProps.setDidascalia).toHaveBeenCalledWith('img1', 'Lavagna');

    fireEvent.click(screen.getByRole('button', { name: 'Rimuovi immagine' }));
    expect(baseProps.rimuoviImmagine).toHaveBeenCalledWith('img1');
  });

  it('chiude la modale con Chiudi modale e con Escape azzerando editMode', () => {
    baseProps.editMode = { id: 'c1' };
    render(React.createElement(NuovaCardModal, baseProps));
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi modale' }));
    expect(baseProps.setShowModal).toHaveBeenCalledWith(false);
    expect(baseProps.setEditMode).toHaveBeenCalledWith(null);

    baseProps.setShowModal.mockClear();
    baseProps.setEditMode.mockClear();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(baseProps.setShowModal).toHaveBeenCalledWith(false);
    expect(baseProps.setEditMode).toHaveBeenCalledWith(null);
  });
});
