// csv-cell.test.ts — test sicurezza CSV Formula Injection per sanitizeCsvCell
import { describe, it, expect } from 'vitest';
import { sanitizeCsvCell, plurale } from './format.ts';

describe('plurale', () => {
  it('concorda il sostantivo con il numero', () => {
    expect(plurale(0, 'commento', 'commenti')).toBe('0 commenti');
    expect(plurale(1, 'commento', 'commenti')).toBe('1 commento');
    expect(plurale(49, 'commento', 'commenti')).toBe('49 commenti');
  });
});

describe('sanitizeCsvCell', () => {
  it('mantiene testo normale racchiuso tra virgolette', () => {
    expect(sanitizeCsvCell('Mario Rossi')).toBe('"Mario Rossi"');
  });

  it('escapa le virgolette doppie interne', () => {
    expect(sanitizeCsvCell('L\'aula "A"')).toBe('"L\'aula ""A"""');
  });

  it('neutralizza formule con =, +, -, @, tab e CR anche precedute da spazi', () => {
    expect(sanitizeCsvCell('=CMD|\' /C calc\'!A0')).toBe('"\'=CMD|\' /C calc\'!A0"');
    expect(sanitizeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(sanitizeCsvCell('-2')).toBe('"\'-2"');
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(sanitizeCsvCell('\t=1')).toBe('"\'\t=1"');
    expect(sanitizeCsvCell('  =1+1')).toBe('"\'  =1+1"');
    expect(sanitizeCsvCell('\r=1')).toBe('"\'\r=1"');
  });

  it('gestisce null e undefined come stringa vuota', () => {
    expect(sanitizeCsvCell(null)).toBe('""');
    expect(sanitizeCsvCell(undefined)).toBe('""');
  });
});
