// ordina-bacheca.test.ts — test per i 4 criteri di ordinamento rapido bacheca
import { describe, it, expect } from 'vitest';
import { ordinaBacheca } from './ordina-bacheca.ts';

var SAMPLE = [
  { id: '1', pinned: false, data: '2026-12-01T10:00:00Z', commenti: [1, 2, 3], scadenza: '2026-12-30T10:00:00Z' },
  { id: '2', pinned: true, data: '2026-11-10T10:00:00Z', commenti: [], scadenza: null },
  { id: '3', pinned: false, data: '2026-12-20T10:00:00Z', commenti: [1], scadenza: '2026-12-22T10:00:00Z' },
  { id: '4', pinned: false, data: '2026-12-05T10:00:00Z', commenti: [], scadenza: null },
];

describe('ordinaBacheca', () => {
  it('in modalità priorita restituisce la lista invariata', () => {
    var out = ordinaBacheca(SAMPLE, 'priorita');
    expect(out.map((c) => c.id)).toEqual(['1', '2', '3', '4']);
  });

  it('mantiene sempre le card fissate davanti in recenti, commenti e scadenza', () => {
    expect(ordinaBacheca(SAMPLE, 'recenti').map((c) => c.id)).toEqual(['2', '3', '4', '1']);
    expect(ordinaBacheca(SAMPLE, 'commenti').map((c) => c.id)).toEqual(['2', '1', '3', '4']);
    expect(ordinaBacheca(SAMPLE, 'scadenza').map((c) => c.id)).toEqual(['2', '3', '1', '4']);
  });
});
