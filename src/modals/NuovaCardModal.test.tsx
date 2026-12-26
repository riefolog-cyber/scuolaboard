// NuovaCardModal.test.tsx — test unitari su accessibilità, validazione URL e touch target
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import NuovaCardModal from './NuovaCardModal.tsx';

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
});
