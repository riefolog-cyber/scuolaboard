// backup-anno.ts · ScuolaBoard · Esportazione e backup didattico GDPR-safe della bacheca
// Non include MAI dati personali di studenti (commenti, voti, avvisiMancanti) né blob base64 pesanti.
import { etichettaClassi } from '../card-classi.ts';
import { sbSafeUrl } from './format.ts';

function estraiLinkSicuri(c: any): Array<{ label: string; url: string }> {
  var raw = Array.isArray(c && c.links) ? c.links : c && c.link ? [{ label: c.link, url: c.link }] : [];
  var out: Array<{ label: string; url: string }> = [];
  raw.forEach(function (l: any) {
    if (!l || typeof l !== 'object') return;
    var url = String(l.url || '').trim();
    if (!url || !sbSafeUrl(url)) return;
    out.push({ label: String(l.label || url), url: url });
  });
  return out;
}

export function buildBackupMarkdown(cards: any[], opts?: { anno?: string; ambito?: string }): string {
  var list = Array.isArray(cards) ? cards : [];
  var anno = (opts && opts.anno) || '';
  var ambito = (opts && opts.ambito) || '';
  var metaParts: string[] = [];
  if (anno) metaParts.push('Anno ' + anno);
  if (ambito) metaParts.push(ambito);
  metaParts.push(list.length + ' card');

  var sezioni: string[] = ['# ScuolaBoard — Bacheca', '_' + metaParts.join(' · ') + '_'];

  list.forEach(function (c: any, i: number) {
    if (!c) return;
    var titolo = String(c.titolo || 'Senza titolo');
    var blocchi: string[] = ['## ' + (i + 1) + '. ' + titolo];

    var info: string[] = [
      '**Tipo:** ' + String(c.tipo || 'nota'),
      '**Classi:** ' + etichettaClassi(c),
    ];
    if (c.scadenza) info.push('**Scadenza:** ' + String(c.scadenza));
    if (c.pinned) info.push('**Fissata**');
    var nCom = Array.isArray(c.commenti) ? c.commenti.length : 0;
    if (nCom > 0) info.push('**Commenti:** ' + nCom);
    blocchi.push(info.join(' · '));

    if (c.testo) blocchi.push(String(c.testo).trim());

    var links = estraiLinkSicuri(c);
    if (links.length) {
      blocchi.push(
        links
          .map(function (l) {
            return '- [' + l.label + '](' + l.url + ')';
          })
          .join('\n')
      );
    }

    if (c.tipo === 'sondaggio' && Array.isArray(c.opzioni) && c.opzioni.length) {
      blocchi.push(
        '### Opzioni sondaggio\n\n' +
          c.opzioni
            .map(function (o: any) {
              return '- ' + String(typeof o === 'object' && o ? o.testo || o.label || '' : o);
            })
            .join('\n')
      );
    }

    if (Array.isArray(c.quizDomande) && c.quizDomande.length) {
      blocchi.push(
        '### Domande quiz\n\n' +
          c.quizDomande
            .map(function (d: any, idx: number) {
              return idx + 1 + '. ' + String((d && d.testo) || '');
            })
            .join('\n')
      );
    }

    sezioni.push(blocchi.join('\n\n'));
  });

  return sezioni.join('\n\n');
}

export function buildBackupJson(cards: any[], opts?: { anno?: string; ambito?: string }): string {
  var list = (Array.isArray(cards) ? cards : []).filter(Boolean);
  var payload = {
    schemaVersion: 1,
    esportatoIl: new Date().toISOString(),
    anno: (opts && opts.anno) || '',
    ambito: (opts && opts.ambito) || '',
    totaleCard: list.length,
    cards: list.map(function (c: any) {
      return {
        id: c.id != null ? String(c.id) : '',
        titolo: String(c.titolo || ''),
        tipo: String(c.tipo || 'nota'),
        testo: String(c.testo || ''),
        classi: Array.isArray(c.classi) ? c.classi.slice() : [],
        classiEscluse: Array.isArray(c.classiEscluse) ? c.classiEscluse.slice() : [],
        scadenza: c.scadenza || null,
        pinned: !!c.pinned,
        links: estraiLinkSicuri(c),
        opzioni: Array.isArray(c.opzioni)
          ? c.opzioni.map(function (o: any) {
              if (o && typeof o === 'object') {
                return {
                  id: o.id != null ? o.id : '',
                  testo: String(o.testo || o.label || ''),
                };
              }
              return String(o == null ? '' : o);
            })
          : [],
        quizDomande: Array.isArray(c.quizDomande)
          ? c.quizDomande.map(function (d: any) {
              return {
                tipo: d && d.tipo ? String(d.tipo) : 'multipla',
                testo: d && d.testo ? String(d.testo) : '',
                opzioni: Array.isArray(d && d.opzioni) ? d.opzioni.slice() : [],
                corretta: d && d.corretta !== undefined ? d.corretta : null,
                ai: !!(d && d.ai === true),
              };
            })
          : [],
        nCommenti: Array.isArray(c.commenti) ? c.commenti.length : 0,
      };
    }),
  };
  return JSON.stringify(payload, null, 2);
}

export function scaricaFileTesto(contenuto: string, nomeFile: string, mime: string): boolean {
  if (!contenuto || typeof document === 'undefined') return false;
  try {
    var blob = new Blob([contenuto], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nomeFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    return true;
  } catch (_e) {
    return false;
  }
}
