// sorteggio.test.ts — test per estrazione casuale studente senza ripetizioni
import { describe, it, expect } from 'vitest';
import { estraiStudenteCasuale } from './sorteggio.ts';

var CLASSE = [
  { uid: 'u1', nome: 'Anna', cognome: 'Bianchi' },
  { uid: 'u2', nome: 'Luca', cognome: 'Verdi' },
  { uid: 'u3', nome: 'Sara', cognome: 'Neri' },
];

describe('estraiStudenteCasuale', () => {
  it('restituisce null con elenco vuoto', () => {
    var esito = estraiStudenteCasuale([], []);
    expect(esito.studente).toBeNull();
    expect(esito.nuoviEstratti).toEqual([]);
    expect(esito.riavviato).toBe(false);
  });

  it('evita di ripetere studenti già estratti finché non finisce il giro', () => {
    var e1 = estraiStudenteCasuale(CLASSE, ['u1'], () => 0);
    expect(e1.studente && e1.studente.uid).toBe('u2');
    expect(e1.riavviato).toBe(false);
    expect(e1.nuoviEstratti).toEqual(['u1', 'u2']);

    var e2 = estraiStudenteCasuale(CLASSE, e1.nuoviEstratti, () => 0);
    expect(e2.studente && e2.studente.uid).toBe('u3');
    expect(e2.riavviato).toBe(false);
    expect(e2.nuoviEstratti).toEqual(['u1', 'u2', 'u3']);
  });

  it('riavvia automaticamente il giro quando tutti sono già stati estratti', () => {
    var e = estraiStudenteCasuale(CLASSE, ['u1', 'u2', 'u3'], () => 0.5);
    expect(e.riavviato).toBe(true);
    expect(e.studente && e.studente.uid).toBe('u2');
    expect(e.nuoviEstratti).toEqual(['u2']);
  });
});
