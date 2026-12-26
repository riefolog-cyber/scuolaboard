// quiz-draft.test.ts — test unitari salvataggio automatico locale risposte quiz
import { describe, it, expect, beforeEach } from 'vitest';
import {
  chiaveBozzaQuiz,
  sanificaRisposteQuiz,
  leggiBozzaQuiz,
  salvaBozzaQuiz,
  rimuoviBozzaQuiz,
} from './quiz-draft.ts';

beforeEach(() => {
  localStorage.clear();
});

describe('quiz-draft', () => {
  it('chiaveBozzaQuiz usa il prefisso sb_quiz_ e gestisce argomenti mancanti', () => {
    expect(chiaveBozzaQuiz('', 'q1')).toBe('');
    expect(chiaveBozzaQuiz('u1', '')).toBe('');
    expect(chiaveBozzaQuiz('u1', null)).toBe('');
    expect(chiaveBozzaQuiz('u1', 'q42')).toBe('sb_quiz_u1_q42');
  });

  it('sanificaRisposteQuiz accetta solo indici 0..99, numeri finiti e stringhe troncate', () => {
    const out = sanificaRisposteQuiz({
      '0': 2,
      '1': 'Risposta aperta',
      '2': '',
      '3': NaN,
      '4': Infinity,
      '5': { nested: true },
      '100': 1,
      extra: 0,
      '6': 'a'.repeat(2500),
    });
    expect(out['0']).toBe(2);
    expect(out['1']).toBe('Risposta aperta');
    expect(out['2']).toBeUndefined();
    expect(out['3']).toBeUndefined();
    expect(out['4']).toBeUndefined();
    expect(out['5']).toBeUndefined();
    expect(out['100']).toBeUndefined();
    expect(out['extra']).toBeUndefined();
    expect(String(out['6']).length).toBe(2000);
  });

  it('salva, legge e rimuove correttamente la bozza da localStorage', () => {
    expect(leggiBozzaQuiz('s1', 'q1')).toBeNull();
    salvaBozzaQuiz('s1', 'q1', { 0: 1, 1: 'ciao' });
    expect(localStorage.getItem('sb_quiz_s1_q1')).toBeTruthy();
    expect(leggiBozzaQuiz('s1', 'q1')).toEqual({ '0': 1, '1': 'ciao' });

    // Salvare un oggetto vuoto rimuove la chiave
    salvaBozzaQuiz('s1', 'q1', {});
    expect(localStorage.getItem('sb_quiz_s1_q1')).toBeNull();

    // Rimozione esplicita
    salvaBozzaQuiz('s1', 'q2', { 0: 0 });
    rimuoviBozzaQuiz('s1', 'q2');
    expect(leggiBozzaQuiz('s1', 'q2')).toBeNull();
  });

  it('restituisce null se il JSON in localStorage è corrotto', () => {
    localStorage.setItem('sb_quiz_s1_q9', '{non valido');
    expect(leggiBozzaQuiz('s1', 'q9')).toBeNull();
  });
});
