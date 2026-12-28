import { describe, it, expect } from 'vitest';
import { MS_GIORNO, selezionaPianoSettimana, formatPianoSettimanaTesto } from './piano-settimana.ts';

const NOW = new Date('2026-10-12T08:00:00.000Z').getTime();

function isoTra(giorni: number, ore = 0): string {
  return new Date(NOW + giorni * MS_GIORNO + ore * 3600000).toISOString();
}

describe('piano-settimana · selezionaPianoSettimana', function () {
  it('gestisce input vuoti, nulli o scadenze non valide', function () {
    expect(selezionaPianoSettimana([], NOW)).toEqual([]);
    expect(selezionaPianoSettimana(null as any, NOW)).toEqual([]);
    expect(
      selezionaPianoSettimana(
        [
          null,
          { id: '1', titolo: 'Senza scadenza', tipo: 'nota', classi: ['3A'] },
          { id: '2', titolo: 'Data rotta', tipo: 'nota', classi: ['3A'], scadenza: 'non-una-data' },
        ],
        NOW
      )
    ).toEqual([]);
  });

  it('esclude proposte, card nascoste, già scadute e oltre la finestra', function () {
    const cards = [
      { id: 'ok', titolo: 'Verifica fisica', tipo: 'compito', classi: ['3A'], scadenza: isoTra(2) },
      { id: 'prop', titolo: 'Proposta studente', tipo: 'nota', classi: ['3A'], proposta: true, scadenza: isoTra(2) },
      { id: 'hid', titolo: 'Bozza nascosta', tipo: 'nota', classi: ['3A'], visibile: false, scadenza: isoTra(2) },
      { id: 'old', titolo: 'Scaduta ieri', tipo: 'compito', classi: ['3A'], scadenza: isoTra(-1) },
      { id: 'far', titolo: 'Tra 10 giorni', tipo: 'quiz', classi: ['3A'], scadenza: isoTra(10) },
    ];
    expect(selezionaPianoSettimana(cards, NOW, 7).map((v) => v.id)).toEqual(['ok']);
    expect(selezionaPianoSettimana(cards, NOW, 14).map((v) => v.id)).toEqual(['ok', 'far']);
  });

  it('ordina cronologicamente e usa il titolo per il tie-break', function () {
    const stessaData = isoTra(3);
    const cards = [
      { id: 'c', titolo: 'Zeta', tipo: 'nota', classi: ['3A'], scadenza: stessaData },
      { id: 'a', titolo: 'Alfa', tipo: 'nota', classi: ['3A'], scadenza: stessaData },
      { id: 'b', titolo: 'Prima', tipo: 'quiz', classi: ['3A'], scadenza: isoTra(1) },
    ];
    expect(selezionaPianoSettimana(cards, NOW, 7).map((v) => v.id)).toEqual(['b', 'a', 'c']);
  });

  it('usa etichettaClassi senza esporre il segnaposto grezzo TUTTE', function () {
    const cards = [
      {
        id: 'gita',
        titolo: 'Gita',
        tipo: 'info',
        classi: ['TUTTE'],
        classiEscluse: ['3AO'],
        scadenza: isoTra(2),
      },
    ];
    const res = selezionaPianoSettimana(cards, NOW, 7);
    expect(res[0].classiLabel).toBe('Tutte le classi tranne 3AO');
    expect(res[0].classiLabel).not.toContain('TUTTE');
  });
});

describe('piano-settimana · formatPianoSettimanaTesto', function () {
  it('restituisce stringa vuota se non ci sono voci', function () {
    expect(formatPianoSettimanaTesto([])).toBe('');
  });

  it('formatta il testo pronto per il registro elettronico senza PII studenti', function () {
    const cards = [
      {
        id: 'p1',
        titolo: 'Consegna relazione',
        tipo: 'compito',
        classi: ['4B'],
        scadenza: isoTra(2),
        autore: 'Mario Rossi',
        commenti: [{ autore: 'Luca Bianchi', testo: 'Domanda riservata' }],
      },
    ];
    const voci = selezionaPianoSettimana(cards, NOW, 7);
    const txt = formatPianoSettimanaTesto(voci, { anno: '2026/2027', ambito: 'classe 4B', giorni: 7 });
    expect(txt).toContain('PIANO DELLA SETTIMANA — prossimi 7 giorni (2026/2027 · classe 4B)');
    expect(txt).toContain('Consegna relazione [COMPITO · 4B]');
    expect(txt).not.toContain('Mario Rossi');
    expect(txt).not.toContain('Luca Bianchi');
    expect(txt).not.toContain('Domanda riservata');
  });
});
