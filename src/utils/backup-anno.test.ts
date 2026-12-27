// backup-anno.test.ts — Test export Markdown e backup JSON GDPR-safe della bacheca
import { describe, it, expect, vi } from 'vitest';
import {
  buildBackupMarkdown,
  buildBackupJson,
  parseBackupJson,
  buildCardDaBackup,
  scaricaFileTesto,
} from './backup-anno.ts';

describe('buildBackupMarkdown', () => {
  it('gestisce array vuoto senza errori', () => {
    var md = buildBackupMarkdown([], { anno: '2026/2027', ambito: 'tutte le classi' });
    expect(md).toContain('# ScuolaBoard — Bacheca');
    expect(md).toContain('Anno 2026/2027 · tutte le classi · 0 card');
  });

  it('include titolo, tipo, classi, testo, link sicuri, quiz e opzioni sondaggio', () => {
    var md = buildBackupMarkdown(
      [
        {
          id: 'c1',
          titolo: 'Ripasso Equazioni',
          tipo: 'quiz',
          classi: ['3A'],
          testo: 'Svolgete le domande entro venerdì.',
          scadenza: '2026-12-30',
          pinned: true,
          links: [
            { label: 'Dispensa', url: 'https://example.org/dispensa.pdf' },
            { label: 'Malevolo', url: 'javascript:alert(1)' },
          ],
          quizDomande: [{ tipo: 'verofalso', testo: 'x = 2 risolve x + 1 = 3', corretta: 0 }],
          commenti: [{ testo: 'Ottimo' }],
        },
        {
          id: 'c2',
          titolo: 'Orario laboratorio',
          tipo: 'sondaggio',
          classi: ['3A'],
          opzioni: ['Lunedì', 'Mercoledì'],
        },
      ],
      { anno: '2026/2027', ambito: 'classe 3A' }
    );

    expect(md).toContain('## 1. Ripasso Equazioni');
    expect(md).toContain('**Tipo:** quiz');
    expect(md).toContain('**Classi:** 3A');
    expect(md).toContain('**Scadenza:** 2026-12-30');
    expect(md).toContain('**Fissata**');
    expect(md).toContain('**Commenti:** 1');
    expect(md).toContain('Svolgete le domande entro venerdì.');
    expect(md).toContain('[Dispensa](https://example.org/dispensa.pdf)');
    expect(md).not.toContain('javascript:');
    expect(md).toContain('### Domande quiz');
    expect(md).toContain('1. x = 2 risolve x + 1 = 3');
    expect(md).toContain('### Opzioni sondaggio');
    expect(md).toContain('- Lunedì');
    expect(md).toContain('- Mercoledì');
  });

  it('esegue escaping di parentesi, spazi e newline nei link Markdown', () => {
    var md = buildBackupMarkdown([
      {
        id: 'c3',
        titolo: 'Risorsa',
        tipo: 'nota',
        classi: ['3A'],
        links: [
          {
            label: '[a] (b)\n# Iniettato',
            url: 'https://example.org/file (1).pdf\r\nEXTRA',
          },
        ],
      },
    ]);
    expect(md).toContain('- [\\[a\\] (b) # Iniettato](https://example.org/file%20%281%29.pdfEXTRA)');
    expect(md).not.toContain('\n# Iniettato');
  });
});

describe('buildBackupJson', () => {
  it('genera JSON schemaVersion 1 escludendo dati personali e blob base64', () => {
    var raw = buildBackupJson(
      [
        {
          id: 'c1',
          titolo: 'Verifica Storia',
          tipo: 'quiz',
          testo: 'Testo verifica',
          classi: ['4B'],
          classiEscluse: ['4A'],
          scadenza: '2026-12-31',
          pinned: false,
          links: [
            { label: 'Fonte', url: 'https://example.org/storia' },
            { label: 'Unsafe', url: 'javascript:evil()' },
          ],
          opzioni: [],
          quizDomande: [
            { tipo: 'multipla', testo: 'Anno?', opzioni: ['1915', '1918'], corretta: 0, ai: true, extra: 'ignora' },
          ],
          commenti: [{ autore: 'Mario Rossi', testo: 'Dato personale' }],
          voti: { uid1: 0 },
          avvisiMancanti: [{ uid: 'uid2', nome: 'Giulia Verdi' }],
          copertina: 'data:image/png;base64,AAAA',
          copertinaThumb: 'data:image/png;base64,BBBB',
          immagini: ['data:image/png;base64,CCCC'],
          allegati: [{ id: 'a1', name: 'file.pdf' }],
        },
      ],
      { anno: '2026/2027', ambito: 'tutte le classi' }
    );

    var parsed = JSON.parse(raw);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.anno).toBe('2026/2027');
    expect(parsed.totaleCard).toBe(1);

    var card = parsed.cards[0];
    expect(card.titolo).toBe('Verifica Storia');
    expect(card.nCommenti).toBe(1);
    expect(card.links).toEqual([{ label: 'Fonte', url: 'https://example.org/storia' }]);
    expect(card.quizDomande[0]).toEqual({
      tipo: 'multipla',
      testo: 'Anno?',
      opzioni: ['1915', '1918'],
      corretta: 0,
      ai: true,
    });

    // Campi sensibili/pesanti mai inclusi nel backup
    expect(card.commenti).toBeUndefined();
    expect(card.voti).toBeUndefined();
    expect(card.avvisiMancanti).toBeUndefined();
    expect(card.copertina).toBeUndefined();
    expect(card.copertinaThumb).toBeUndefined();
    expect(card.immagini).toBeUndefined();
    expect(card.allegati).toBeUndefined();
  });

  it('esclude sempre i nomi reali nei voti delle opzioni sondaggio (GDPR)', () => {
    var raw = buildBackupJson(
      [
        {
          id: 's1',
          titolo: 'Giorno laboratorio',
          tipo: 'sondaggio',
          classi: ['3A'],
          opzioni: [
            { id: 'o1', testo: 'Lunedì', voti: ['Mario Rossi', 'Lucia Bianchi'] },
            { id: 'o2', testo: 'Martedì', voti: ['Anna Neri'] },
          ],
        },
      ],
      { anno: '2026/2027', ambito: 'classe 3A' }
    );

    var parsed = JSON.parse(raw);
    expect(parsed.cards[0].opzioni).toEqual([
      { id: 'o1', testo: 'Lunedì' },
      { id: 'o2', testo: 'Martedì' },
    ]);
    parsed.cards[0].opzioni.forEach(function (o: any) {
      expect(o.voti).toBeUndefined();
    });
    expect(raw).not.toContain('Mario Rossi');
    expect(raw).not.toContain('Lucia Bianchi');
    expect(raw).not.toContain('Anna Neri');
  });
});

describe('scaricaFileTesto', () => {
  it('restituisce false per contenuto vuoto', () => {
    expect(scaricaFileTesto('', 'vuoto.csv', 'text/csv')).toBe(false);
  });

  it('crea un download Blob e restituisce true', () => {
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:fake-url');
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      expect(scaricaFileTesto('a;b', 'test.csv', 'text/csv')).toBe(true);
      expect(clickSpy).toHaveBeenCalledTimes(1);
    } finally {
      clickSpy.mockRestore();
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });

  it('cattura errori Blob e restituisce false senza lanciare', () => {
    const origBlob = (window as any).Blob;
    (window as any).Blob = function () {
      throw new Error('Blob non supportato');
    };
    try {
      expect(scaricaFileTesto('dati', 'errore.md', 'text/markdown')).toBe(false);
    } finally {
      (window as any).Blob = origBlob;
    }
  });
});

describe('parseBackupJson e buildCardDaBackup', () => {
  it('esegue round-trip pulito da buildBackupJson e scarta link non sicuri e dati personali', () => {
    var raw = buildBackupJson(
      [
        {
          id: 'c1',
          titolo: 'Lezione Backup',
          tipo: 'sondaggio',
          testo: 'Scegli il giorno',
          classi: ['3AO'],
          classiEscluse: ['3AO'],
          links: [
            { label: 'Ok', url: 'https://example.edu.it' },
            { label: 'Bad', url: 'javascript:alert(1)' },
          ],
          opzioni: [{ id: 'o1', testo: 'Lunedì', voti: ['Mario Rossi'] }],
          commenti: [{ autore: 'Giulia', testo: 'Privato' }],
          scadenza: '2026-12-31T10:00:00.000Z',
          pinned: true,
        },
      ],
      { anno: '2025/2026' }
    );

    var res = parseBackupJson(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.annoOrigine).toBe('2025/2026');
    expect(res.cards.length).toBe(1);
    expect(res.cards[0].classiEscluse).toEqual([]);
    expect(res.cards[0].links).toEqual([{ label: 'Ok', url: 'https://example.edu.it' }]);
    expect(res.cards[0].opzioni).toEqual([{ id: 'o1', testo: 'Lunedì', voti: [] }]);

    var card = buildCardDaBackup(res.cards[0], {
      id: 'new1',
      ordine: 5,
      anno: '2026/2027',
      autore: 'Prof',
    });
    expect(card.visibile).toBe(false);
    expect(card.avvisiPendenti).toBe(false);
    expect(card.commenti).toEqual([]);
    expect(card.annoScolastico).toBe('2026/2027');
  });

  it('rifiuta JSON vuoto, malformato o senza cards valide', () => {
    expect(parseBackupJson('').ok).toBe(false);
    expect(parseBackupJson('{rotto').ok).toBe(false);
    expect(parseBackupJson('{"cards": []}').ok).toBe(false);
    expect(parseBackupJson('{"cards": [{"titolo": "   "}]}').ok).toBe(false);
  });
});
