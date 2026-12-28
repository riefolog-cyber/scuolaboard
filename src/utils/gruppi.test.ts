// utils/gruppi.test.ts — verifica distribuzione bilanciata, copy-safety e formattazione testo gruppi.
import { describe, it, expect } from 'vitest';
import { generaGruppiCasuali, formatGruppiTesto } from './gruppi.ts';

function makeRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('generaGruppiCasuali', () => {
  it('ritorna array vuoto se non ci sono studenti', () => {
    expect(generaGruppiCasuali([], { modo: 'numero', valore: 3 })).toEqual([]);
  });

  it('distribuisce in modo bilanciato per numero di gruppi (10 in 3 -> 4,3,3)', () => {
    const lista = Array.from({ length: 10 }, (_, i) => ({ uid: 'u' + i, nome: 'N' + i, cognome: 'C' + i }));
    const origOrder = lista.map((x) => x.uid);
    const gruppi = generaGruppiCasuali(lista, { modo: 'numero', valore: 3 }, makeRng(1));
    expect(gruppi.map((g) => g.length)).toEqual([4, 3, 3]);
    expect(new Set(gruppi.flat().map((x) => x.uid)).size).toBe(10);
    // Copia difensiva: non muta l'array sorgente
    expect(lista.map((x) => x.uid)).toEqual(origOrder);
  });

  it('distribuisce per dimensione massima (10 max 3 -> 4 gruppi 3,3,2,2)', () => {
    const lista = Array.from({ length: 10 }, (_, i) => ({ uid: 'u' + i }));
    const gruppi = generaGruppiCasuali(lista, { modo: 'dimensione', valore: 3 }, makeRng(2));
    expect(gruppi.map((g) => g.length)).toEqual([3, 3, 2, 2]);
  });

  it('esegue clamp se il numero richiesto supera gli studenti disponibili', () => {
    const lista = [{ uid: 'a' }, { uid: 'b' }];
    const gruppi = generaGruppiCasuali(lista, { modo: 'numero', valore: 8 }, makeRng(3));
    expect(gruppi.map((g) => g.length)).toEqual([1, 1]);
  });
});

describe('formatGruppiTesto', () => {
  it('formatta correttamente intestazione classe e membri', () => {
    const txt = formatGruppiTesto(
      [
        [
          { cognome: 'Bianchi', nome: 'Luca' },
          { cognome: 'Rossi', nome: 'Anna' },
        ],
        [{ cognome: 'Verdi', nome: 'Marco' }],
      ],
      '3AO'
    );
    expect(txt).toContain('Gruppi di lavoro (3AO)');
    expect(txt).toContain('Gruppo 1 (2): Bianchi Luca, Rossi Anna');
    expect(txt).toContain('Gruppo 2 (1): Verdi Marco');
  });
});
