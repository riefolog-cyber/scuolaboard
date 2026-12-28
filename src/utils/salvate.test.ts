// utils/salvate.test.ts — test per segnalibri personali "Da rileggere" isolati per uid.
import { describe, it, expect, afterEach } from 'vitest';
import { chiaveSalvate, leggiSalvate, toggleSalvata, unioneSalvate } from './salvate.ts';

afterEach(() => {
  localStorage.clear();
});

describe('salvate (Da rileggere)', () => {
  it('aggiunge, rimuove e isola i segnalibri per uid', () => {
    expect(leggiSalvate('u1')).toEqual([]);
    expect(toggleSalvata('u1', 'c1')).toEqual(['c1']);
    expect(toggleSalvata('u1', 'c2')).toEqual(['c1', 'c2']);
    expect(leggiSalvate('u2')).toEqual([]);
    expect(toggleSalvata('u1', 'c1')).toEqual(['c2']);
    expect(leggiSalvate('u1')).toEqual(['c2']);
  });

  it('gestisce JSON corrotto e deduplica valori sporchi', () => {
    localStorage.setItem(chiaveSalvate('u1'), '{corrotto');
    expect(leggiSalvate('u1')).toEqual([]);

    localStorage.setItem(chiaveSalvate('u1'), JSON.stringify(['c1', '', null, 'c1', 'c2']));
    expect(leggiSalvate('u1')).toEqual(['c1', 'c2']);
  });

  it('unisce segnalibri locali e preferiti Firestore senza duplicati', () => {
    const s = unioneSalvate(['c1', 'c2'], ['c2', 'c3']);
    expect(Array.from(s).sort()).toEqual(['c1', 'c2', 'c3']);
  });
});
