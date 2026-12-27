// card-templates.test.ts — Test unitari sui modelli rapidi didattici
import { describe, it, expect } from 'vitest';
import { CARD_TEMPLATES, applicaTemplateCard } from './card-templates.ts';

describe('card-templates', () => {
  it('espone 4 modelli didattici con etichette distinte dai toggle tipo', () => {
    expect(CARD_TEMPLATES.map((t) => t.id)).toEqual(['compito', 'lezione', 'sondaggio', 'verifica']);
    CARD_TEMPLATES.forEach((t) => {
      expect(t.label.toLowerCase()).not.toBe('domanda');
      expect(t.label.toLowerCase()).not.toBe('sondaggio');
      expect(t.label.toLowerCase()).not.toBe('quiz');
    });
  });

  it('applicaTemplateCard preserva classi, esclusioni, link, copertina e allegati', () => {
    const base = {
      tipo: 'domanda',
      titolo: '',
      testo: '',
      classi: ['3AO', '3AI'],
      classiEscluse: ['3AI'],
      links: [{ url: 'https://example.edu.it', label: 'Sito' }],
      copertina: 'data:image/jpeg;base64,AAA',
      copertinaThumb: 'data:image/jpeg;base64,BBB',
      immagini: [{ id: 'i1', url: 'data:image/png;base64,CCC' }],
      allegati: [{ id: 'a1', name: 'doc.pdf' }],
      opzioni: ['', ''],
    };

    const sond = applicaTemplateCard(base, 'sondaggio');
    expect(sond.tipo).toBe('sondaggio');
    expect(sond.opzioni.length).toBeGreaterThanOrEqual(2);
    expect(sond.classi).toEqual(['3AO', '3AI']);
    expect(sond.classiEscluse).toEqual(['3AI']);
    expect(sond.copertina).toBe(base.copertina);
    expect(sond.allegati).toEqual(base.allegati);

    const ver = applicaTemplateCard(base, 'verifica');
    expect(ver.tipo).toBe('quiz');
    expect(ver.quizTimer).toBe(10);
  });

  it('ritorna il form invariato per template inesistente', () => {
    const base = { tipo: 'domanda', titolo: 'X', testo: 'Y' };
    expect(applicaTemplateCard(base, 'non-esiste')).toBe(base);
  });
});
