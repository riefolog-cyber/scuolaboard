// modals/cerca-utils.test.ts — test unitari degli helper puri estratti da CercaModal.
import { describe, it, expect } from 'vitest';
import { norm } from '../utils/search.ts';
import {
  FILTRI_TIPO_PALETTE,
  corrispondeFiltroTipo,
  filtraAzioniRapide,
  type AzioneRapida,
} from './cerca-utils.ts';

describe('cerca-utils', function () {
  it('espone i 5 filtri rapidi attesi nella Command Palette', function () {
    expect(FILTRI_TIPO_PALETTE.map((f) => f.k)).toEqual(['nota', 'domanda', 'sondaggio', 'quiz', 'scadenza']);
  });

  it('filtra le card per tipo e scadenza', function () {
    expect(corrispondeFiltroTipo({ tipo: 'nota' }, '')).toBe(true);
    expect(corrispondeFiltroTipo({ tipo: 'quiz' }, 'quiz')).toBe(true);
    expect(corrispondeFiltroTipo({ tipo: 'nota' }, 'quiz')).toBe(false);
    expect(corrispondeFiltroTipo({ tipo: 'nota', scadenza: '2027-02-01' }, 'scadenza')).toBe(true);
    expect(corrispondeFiltroTipo({ tipo: 'nota' }, 'scadenza')).toBe(false);
  });

  it('filtra le azioni rapide per titolo, sottotitolo o parole chiave normalizzate', function () {
    var azioni: AzioneRapida[] = [
      { id: '1', icona: '➕', titolo: 'Nuova card', sottotitolo: 'Crea', chiavi: 'aggiungi', esegui: () => {} },
      { id: '2', icona: '🖨️', titolo: 'Stampa bacheca', sottotitolo: 'PDF', chiavi: 'esporta', esegui: () => {} },
    ];
    expect(filtraAzioniRapide(azioni, '', norm)).toHaveLength(2);
    expect(filtraAzioniRapide(azioni, norm('pdf'), norm).map((a) => a.id)).toEqual(['2']);
    expect(filtraAzioniRapide(azioni, norm('aggiungi'), norm).map((a) => a.id)).toEqual(['1']);
    expect(filtraAzioniRapide(azioni, norm('inesistente'), norm)).toEqual([]);
  });
});
