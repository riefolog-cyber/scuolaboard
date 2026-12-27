// ical.ts · ScuolaBoard · Esportazione scadenze in formato iCalendar (RFC 5545), GDPR-safe.
// Non include MAI commenti, nomi di studenti, voti o avvisiMancanti.
import { etichettaClassi } from '../card-classi.ts';
import { sbSafeUrl } from './format.ts';
import { scaricaFileTesto } from './backup-anno.ts';

function stripControlChars(s: string): string {
  var out = '';
  for (var i = 0; i < s.length; i++) {
    var code = s.charCodeAt(i);
    if (code === 10 || (code >= 32 && code !== 127)) out += s.charAt(i);
  }
  return out;
}

export function escapeIcsText(val: any): string {
  return stripControlChars(String(val == null ? '' : val).replace(/\r\n|\r/g, '\n'))
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function formatIcsDateUtc(d: Date): string {
  var pad = function (n: number) {
    return String(n).padStart(2, '0');
  };
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  );
}

export function buildIcsCalendar(cards: any[], opts?: { calName?: string; baseUrl?: string }): string {
  var valide = (Array.isArray(cards) ? cards : []).filter(function (c: any) {
    return c && c.scadenza && !isNaN(new Date(c.scadenza).getTime());
  });
  if (!valide.length) return '';

  var calName = (opts && opts.calName) || 'ScuolaBoard — Scadenze';
  var baseUrlOrig = opts && opts.baseUrl ? String(opts.baseUrl).trim() : '';
  var baseUrlPulito = stripControlChars(baseUrlOrig);
  var baseUrlSicuro =
    baseUrlOrig &&
    baseUrlOrig === baseUrlPulito &&
    !/[\r\n]/.test(baseUrlOrig) &&
    /^https?:\/\//i.test(baseUrlOrig) &&
    sbSafeUrl(baseUrlOrig)
      ? baseUrlOrig
      : '';
  var stamp = formatIcsDateUtc(new Date());

  var lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ScuolaBoard//Bacheca Scolastica//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + escapeIcsText(calName),
  ];

  valide.forEach(function (c: any) {
    var start = new Date(c.scadenza);
    var end = new Date(start.getTime() + 30 * 60 * 1000);
    var id = c.id != null ? String(c.id) : 'card';
    var titolo = String(c.titolo || 'Scadenza').trim();

    var descParts: string[] = ['Classi: ' + etichettaClassi(c)];
    if (c.testo) descParts.push(String(c.testo).trim());
    var links = Array.isArray(c.links) ? c.links : [];
    var linkLines: string[] = [];
    links.forEach(function (l: any) {
      if (!l || typeof l !== 'object') return;
      var u = String(l.url || '').trim();
      if (!u || !sbSafeUrl(u)) return;
      linkLines.push((l.label ? String(l.label).trim() + ': ' : '') + u);
    });
    if (linkLines.length) descParts.push('Link:\n' + linkLines.join('\n'));

    lines.push('BEGIN:VEVENT');
    lines.push('UID:scuolaboard-card-' + escapeIcsText(id) + '@scuolaboard.local');
    lines.push('DTSTAMP:' + stamp);
    lines.push('DTSTART:' + formatIcsDateUtc(start));
    lines.push('DTEND:' + formatIcsDateUtc(end));
    lines.push('SUMMARY:' + escapeIcsText('[ScuolaBoard] ' + titolo));
    lines.push('DESCRIPTION:' + escapeIcsText(descParts.join('\n\n')));
    if (baseUrlSicuro) {
      var sep = baseUrlSicuro.indexOf('?') >= 0 ? '&' : '?';
      lines.push('URL:' + baseUrlSicuro + sep + 'card=' + encodeURIComponent(id));
    }
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function scaricaScadenzeIcs(
  cards: any[],
  nomeFile: string,
  opts?: { calName?: string; baseUrl?: string }
): boolean {
  var ics = buildIcsCalendar(cards, opts);
  if (!ics) return false;
  return scaricaFileTesto(ics, nomeFile, 'text/calendar;charset=utf-8');
}
