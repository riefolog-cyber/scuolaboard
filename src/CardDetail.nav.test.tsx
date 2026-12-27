// CardDetail.nav.test.tsx — Test regressione navigazione ← / → tra card in CardDetail
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import React from 'react';
import CardDetail from './CardDetail.tsx';

var origScrollTo: any;

beforeEach(() => {
  origScrollTo = window.scrollTo;
  window.scrollTo = vi.fn() as any;
});

afterEach(() => {
  cleanup();
  window.scrollTo = origScrollTo;
});

function makeCard(id: string, titolo: string) {
  return {
    id: id,
    tipo: 'nota',
    titolo: titolo,
    testo: 'Contenuto ' + titolo,
    classi: ['3AO'],
    likes: 0,
    likesBy: [],
    reazioni: {},
    commenti: [],
    autore: 'Prof',
    data: '2026-09-01',
  };
}

function make$(over: any = {}) {
  var c1 = makeCard('c1', 'Prima card');
  var c2 = makeCard('c2', 'Seconda card');
  var c3 = makeCard('c3', 'Terza card');
  return Object.assign(
    {
      showCard: c2,
      visibleSorted: [c1, c2, c3],
      openCard: vi.fn(),
      closeCard: vi.fn(),
      myLikes: { current: new Set() },
      isProf: false,
      simulaSt: false,
      isLight: false,
      user: { uid: 'u1', nome: 'Luca', role: 'studente' },
      myName: () => 'Luca',
      timeAgo: () => 'ora',
      fmt: () => '01 set',
      quizRisposte: [],
      ammonizioni: [],
      ammonizioniMap: {},
      preferiti: [],
      togglePreferito: vi.fn(),
      toggleLike: vi.fn(),
      toggleReazione: vi.fn(),
      togglePin: vi.fn(),
      toggleVisibile: vi.fn(),
      apriDuplica: vi.fn(),
      apriCopiaAnno: vi.fn(),
      editCard: vi.fn(),
      delCard: vi.fn(),
      renderLinks: () => null,
      ValutazioneApertaAI: () => null,
      setReplyTo: vi.fn(),
      setReplyTesto: vi.fn(),
      setEditingCm: vi.fn(),
      setConfirmDel: vi.fn(),
      nc: { testo: '' },
      setNc: vi.fn(),
    },
    over
  );
}

describe('CardDetail · navigazione rapida ← / →', () => {
  it('naviga con pulsanti Precedente/Successiva e mostra indice corrente', async () => {
    var openCard = vi.fn();
    var $ = make$({ openCard });
    render(React.createElement(CardDetail, { $: $ }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText('2/3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Card precedente' }));
    expect(openCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));

    fireEvent.click(screen.getByRole('button', { name: 'Card successiva' }));
    expect(openCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'c3' }));
  });

  it('naviga con frecce ArrowLeft/ArrowRight ma le ignora dentro una textarea', async () => {
    var openCard = vi.fn();
    var $ = make$({ openCard });
    render(React.createElement(CardDetail, { $: $ }));
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(openCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'c3' }));
    openCard.mockClear();

    var ta = document.createElement('textarea');
    document.body.appendChild(ta);
    fireEvent.keyDown(ta, { key: 'ArrowLeft' });
    expect(openCard).not.toHaveBeenCalled();
    document.body.removeChild(ta);
  });

  it('mantiene stabile la sequenza 1/3 → 2/3 → 3/3 → 2/3 → 1/3 anche se markAperto riordina visibleSorted', async () => {
    var c1 = makeCard('c1', 'Prima card');
    var c2 = makeCard('c2', 'Seconda card');
    var c3 = makeCard('c3', 'Terza card');
    var baseOrder = [c1, c2, c3];
    var openCard = vi.fn();

    function makeWithBump(active: any) {
      var bumped = [active].concat(baseOrder.filter((x) => x.id !== active.id));
      return make$({ showCard: active, visibleSorted: bumped, openCard });
    }

    var { rerender } = render(React.createElement(CardDetail, { $: makeWithBump(c1) }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('1/3')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(openCard).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c2' }));
    rerender(React.createElement(CardDetail, { $: makeWithBump(c2) }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('2/3')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(openCard).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c3' }));
    rerender(React.createElement(CardDetail, { $: makeWithBump(c3) }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('3/3')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(openCard).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c2' }));
    rerender(React.createElement(CardDetail, { $: makeWithBump(c2) }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('2/3')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(openCard).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c1' }));
    rerender(React.createElement(CardDetail, { $: makeWithBump(c1) }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('1/3')).toBeInTheDocument();
  });
});
