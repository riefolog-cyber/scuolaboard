// ical.test.ts — Test unitari per esportazione scadenze RFC 5545 GDPR-safe
import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildIcsCalendar, escapeIcsText, formatIcsDateUtc, scaricaScadenzeIcs } from './ical.ts';

describe('ical (RFC 5545)', () => {
  it('escapeIcsText fa escaping di backslash, punto e virgola, virgola e newline e rimuove caratteri di controllo', () => {
    expect(escapeIcsText('a\\b;c,d\ne\r\nf\x00g')).toBe('a\\\\b\\;c\\,d\\ne\\nfg');
  });

  it('formatIcsDateUtc formatta in YYYYMMDDTHHMMSSZ', () => {
    const d = new Date('2026-12-20T09:05:07.000Z');
    expect(formatIcsDateUtc(d)).toBe('20261220T090507Z');
  });

  it('restituisce stringa vuota se non ci sono card con scadenza valida', () => {
    expect(buildIcsCalendar([])).toBe('');
    expect(buildIcsCalendar([{ id: '1', titolo: 'Senza data' }, { id: '2', scadenza: 'invalida' }])).toBe('');
  });

  it('genera VCALENDAR valido con DTSTART/DTEND +30min, URL sicuro ed esclude dati personali (GDPR)', () => {
    const ics = buildIcsCalendar(
      [
        {
          id: 'c1',
          titolo: 'Verifica; finale, 3A',
          testo: 'Portare quaderno\nRileggere capitolo 3',
          classi: ['3AO'],
          scadenza: '2026-12-20T10:00:00.000Z',
          links: [
            { label: 'Portale', url: 'https://scuola.example.edu' },
            { label: 'Malevolo', url: 'javascript:alert(1)' },
          ],
          commenti: [{ autore: 'Mario Rossi', testo: 'Commento privato' }],
          avvisiMancanti: [{ uid: 'u1', nome: 'Giulia Bianchi' }],
          opzioni: [{ testo: 'Sì', voti: ['Luca Verdi'] }],
        },
      ],
      { calName: 'ScuolaBoard 2026/2027', baseUrl: 'https://scuolaboard.example.edu/' }
    );

    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
    expect(ics).toContain('X-WR-CALNAME:ScuolaBoard 2026/2027\r\n');
    expect(ics).toContain('UID:scuolaboard-card-c1@scuolaboard.local\r\n');
    expect(ics).toContain('DTSTART:20261220T100000Z\r\n');
    expect(ics).toContain('DTEND:20261220T103000Z\r\n');
    expect(ics).toContain('SUMMARY:[ScuolaBoard] Verifica\\; finale\\, 3A\r\n');
    expect(ics).toContain('URL:https://scuolaboard.example.edu/?card=c1\r\n');
    expect(ics).toContain('https://scuola.example.edu');
    expect(ics).not.toContain('javascript:');
    // Garanzia GDPR: nessun dato personale studente
    expect(ics).not.toContain('Mario Rossi');
    expect(ics).not.toContain('Commento privato');
    expect(ics).not.toContain('Giulia Bianchi');
    expect(ics).not.toContain('Luca Verdi');
  });

  it('rifiuta baseUrl con CRLF o caratteri di controllo per prevenire header injection RFC 5545', () => {
    const ics = buildIcsCalendar(
      [
        {
          id: 'c2',
          titolo: 'Consegna relazione',
          classi: ['3AO'],
          scadenza: '2026-12-21T10:00:00.000Z',
        },
      ],
      { baseUrl: 'https://scuolaboard.example.edu/\r\nBEGIN:VALARM\r\nTRIGGER:-PT0M\r\nEND:VALARM' }
    );

    const righe = ics.split('\r\n');
    expect(righe.filter((l) => l.startsWith('BEGIN:VALARM'))).toEqual([]);
    expect(righe.filter((l) => l.startsWith('TRIGGER:'))).toEqual([]);
    expect(righe.filter((l) => l.startsWith('URL:'))).toEqual([]);
  });

  describe('scaricaScadenzeIcs', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('ritorna false se non ci sono scadenze valide', () => {
      expect(scaricaScadenzeIcs([], 'vuoto.ics')).toBe(false);
    });

    it('crea un Blob text/calendar e avvia il download su card valide', () => {
      vi.useFakeTimers();
      const origCreate = URL.createObjectURL;
      const origRevoke = URL.revokeObjectURL;
      const createSpy = vi.fn(() => 'blob:mock-ics');
      const revokeSpy = vi.fn();
      URL.createObjectURL = createSpy;
      URL.revokeObjectURL = revokeSpy;
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      try {
        const ok = scaricaScadenzeIcs(
          [
            {
              id: 'k1',
              titolo: 'Verifica mate',
              classi: ['3AO'],
              scadenza: '2026-12-22T09:00:00.000Z',
            },
          ],
          'piano.ics'
        );
        expect(ok).toBe(true);
        expect(createSpy).toHaveBeenCalledTimes(1);
        const blobArg = (createSpy.mock.calls as any[][])[0][0] as Blob;
        expect(blobArg).toBeInstanceOf(Blob);
        expect(blobArg.type).toBe('text/calendar;charset=utf-8');
        expect(clickSpy).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1000);
        expect(revokeSpy).toHaveBeenCalledWith('blob:mock-ics');
      } finally {
        URL.createObjectURL = origCreate;
        URL.revokeObjectURL = origRevoke;
        vi.useRealTimers();
      }
    });
  });
});
