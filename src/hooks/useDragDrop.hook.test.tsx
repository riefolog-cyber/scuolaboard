// hooks/useDragDrop.hook.test.tsx — copertura computeDropTarget e handler DOM/batch di useDragDrop.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { useDragDrop, computeDropTarget } from './useDragDrop.ts';

const origDb = (window as any).db;

afterEach(() => {
  cleanup();
  (window as any).db = origDb;
  document.body.innerHTML = '';
});

function mockRect(el: HTMLElement, rect: { left: number; top: number; width: number; height: number }) {
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
    }),
  });
}

function creaGriglia() {
  const grid = document.createElement('div');
  grid.className = 'card-grid';
  const c1 = document.createElement('div');
  c1.id = 'card-c1';
  const child = document.createElement('span');
  c1.appendChild(child);
  const c2 = document.createElement('div');
  c2.id = 'card-c2';
  const c3 = document.createElement('div');
  c3.id = 'card-c3';
  grid.append(c1, c2, c3);
  document.body.appendChild(grid);
  mockRect(c1, { left: 0, top: 0, width: 200, height: 100 });
  mockRect(c2, { left: 0, top: 140, width: 200, height: 100 });
  mockRect(c3, { left: 260, top: 0, width: 200, height: 100 });
  return { grid, c1, child, c2, c3 };
}

function mountHook(cards: any[], fbSave: (_c: any) => any, onReorder?: () => void) {
  let api: ReturnType<typeof useDragDrop> | null = null;
  function Probe() {
    api = useDragDrop(cards, fbSave, onReorder);
    return null;
  }
  render(<Probe />);
  return api!;
}

describe('computeDropTarget', () => {
  it('ritorna null se non ci sono card nella griglia', () => {
    expect(computeDropTarget({ clientX: 50, clientY: 50 })).toBeNull();
  });

  it('se il puntatore è sopra una card ritorna { toId, after: false }', () => {
    creaGriglia();
    expect(computeDropTarget({ clientX: 50, clientY: 50 })).toEqual({ toId: 'c1', after: false });
  });

  it('nel vuoto verticale della stessa colonna distingue prima/dopo il centro', () => {
    creaGriglia();
    // Gap tra c1 (0..100) e c2 (140..240): y=110 è più vicino al centro di c1 (50) → dopo c1
    expect(computeDropTarget({ clientX: 50, clientY: 110 })).toEqual({ toId: 'c1', after: true });
    // y=130 è più vicino al centro di c2 (190) → prima di c2
    expect(computeDropTarget({ clientX: 50, clientY: 130 })).toEqual({ toId: 'c2', after: false });
  });

  it('fuori colonna sceglie la card più vicina tra tutte', () => {
    creaGriglia();
    // x=600 fuori da ogni colonna, y=220 più vicino al centro di c2 (190) → dopo c2
    expect(computeDropTarget({ clientX: 600, clientY: 220 })).toEqual({ toId: 'c2', after: true });
  });
});

describe('useDragDrop hook', () => {
  it('gestisce start, over, leave (figlio e uscita) ed end pulendo le classi', () => {
    const { c1, child, c2 } = creaGriglia();
    const api = mountHook(
      [
        { id: 'c1', ordine: 1 },
        { id: 'c2', ordine: 2 },
      ],
      vi.fn().mockResolvedValue(undefined)
    );

    const setData = vi.fn();
    const dt = { effectAllowed: '', setData };
    api.onDragStart({ dataTransfer: dt }, 'c1');
    expect(api.dragId.current).toBe('c1');
    expect(dt.effectAllowed).toBe('move');
    expect(setData).toHaveBeenCalledWith('text/plain', 'c1');

    // DragOver su se stesso non aggiunge drag-over
    api.onDragOver({ preventDefault: vi.fn() }, 'c1');
    expect(c1.classList.contains('drag-over')).toBe(false);

    // DragOver su altra card aggiunge drag-over
    api.onDragOver({ preventDefault: vi.fn() }, 'c2');
    expect(c2.classList.contains('drag-over')).toBe(true);

    // DragLeave verso un figlio interno non rimuove drag-over
    c1.classList.add('drag-over');
    api.onDragLeave({ relatedTarget: child }, 'c1');
    expect(c1.classList.contains('drag-over')).toBe(true);

    // DragLeave verso esterno rimuove drag-over
    api.onDragLeave({ relatedTarget: document.body }, 'c1');
    expect(c1.classList.contains('drag-over')).toBe(false);

    // DragEnd ripulisce drag-over e indicatori drop-before/drop-after
    c2.classList.add('drop-before');
    api.onDragEnd({}, 'c1');
    expect(c2.classList.contains('drag-over')).toBe(false);
    expect(c2.classList.contains('drop-before')).toBe(false);
  });

  it('onDrop usa writeBatch atomico quando disponibile e invoca onReorder', async () => {
    creaGriglia();
    const set = vi.fn();
    const commit = vi.fn().mockResolvedValue(undefined);
    const doc = vi.fn((id: string) => ({ id }));
    (window as any).db = {
      batch: () => ({ set, commit }),
      collection: () => ({ doc }),
    };
    const fbSave = vi.fn().mockResolvedValue(undefined);
    const onReorder = vi.fn();
    const api = mountHook(
      [
        { id: 'c1', ordine: 1 },
        { id: 'c2', ordine: 2 },
      ],
      fbSave,
      onReorder
    );

    api.onDragStart({ dataTransfer: { effectAllowed: '', setData: vi.fn() } }, 'c1');
    api.onDrop({ preventDefault: vi.fn() }, 'c2');
    await Promise.resolve();

    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledTimes(2);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(fbSave).not.toHaveBeenCalled();
    expect(api.dragId.current).toBeNull();
  });

  it('fa fallback su fbSave se batch commit rigetta o se db.batch manca (senza unhandled rejection)', async () => {
    creaGriglia();
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fbSave = vi.fn().mockRejectedValue(new Error('offline'));
    (window as any).db = {
      batch: () => ({
        set: vi.fn(),
        commit: () => Promise.reject({ code: 'unavailable' }),
      }),
      collection: () => ({ doc: (id: string) => ({ id }) }),
    };
    const api = mountHook(
      [
        { id: 'c1', ordine: 1 },
        { id: 'c2', ordine: 2 },
      ],
      fbSave
    );

    api.onDragStart({ dataTransfer: { effectAllowed: '', setData: vi.fn() } }, 'c1');
    api.onDrop({ preventDefault: vi.fn() }, 'c2');
    await new Promise((r) => setTimeout(r, 20));
    expect(fbSave).toHaveBeenCalledTimes(2);
    errSpy.mockRestore();

    // Senza db.batch usa direttamente fbSave
    fbSave.mockClear();
    (window as any).db = {};
    api.onDragStart({ dataTransfer: { effectAllowed: '', setData: vi.fn() } }, 'c1');
    api.onDrop({ preventDefault: vi.fn() }, 'c2');
    await new Promise((r) => setTimeout(r, 20));
    expect(fbSave).toHaveBeenCalledTimes(2);
  });

  it('onGridDragOver e onGridDrop mostrano indicatore e riordinano nel vuoto', () => {
    const { c1, c2 } = creaGriglia();
    (window as any).db = {};
    const fbSave = vi.fn().mockResolvedValue(undefined);
    const api = mountHook(
      [
        { id: 'c1', ordine: 1 },
        { id: 'c2', ordine: 2 },
      ],
      fbSave
    );

    api.onDragStart({ dataTransfer: { effectAllowed: '', setData: vi.fn() } }, 'c1');
    api.onGridDragOver({ preventDefault: vi.fn(), clientX: 50, clientY: 110 });
    expect(c1.classList.contains('drop-after')).toBe(true);

    api.onGridDragOver({ preventDefault: vi.fn(), clientX: 50, clientY: 130 });
    expect(c1.classList.contains('drop-after')).toBe(false);
    expect(c2.classList.contains('drop-before')).toBe(true);

    api.onGridDrop({ preventDefault: vi.fn(), clientX: 50, clientY: 130 });
    expect(c2.classList.contains('drop-before')).toBe(false);
    expect(fbSave).toHaveBeenCalledTimes(2);
  });
});
