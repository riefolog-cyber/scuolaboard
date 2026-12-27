// backup-anno.ts · ScuolaBoard · Esportazione e backup didattico GDPR-safe della bacheca
// Non include MAI dati personali di studenti (commenti, voti, avvisiMancanti) né blob base64 pesanti.
import { etichettaClassi, escluseCoerenti } from '../card-classi.ts';
import { senzaAnnuncio } from '../avvisi-classe.ts';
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

function formatMarkdownLink(label: string, url: string): string {
  var cleanLabel = String(label || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .trim();
  var cleanUrl = String(url || '')
    .replace(/[\r\n]+/g, '')
    .trim()
    .replace(/ /g, '%20')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
  return '- [' + (cleanLabel || cleanUrl) + '](' + cleanUrl + ')';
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
            return formatMarkdownLink(l.label, l.url);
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

export interface BackupImportCard {
  titolo: string;
  tipo: string;
  testo: string;
  classi: string[];
  classiEscluse: string[];
  scadenza: string | null;
  pinned: boolean;
  links: Array<{ label: string; url: string }>;
  opzioni: Array<{ id: string; testo: string; voti: string[] }>;
  quizDomande: Array<{ tipo: string; testo: string; opzioni: string[]; corretta: any; ai: boolean }>;
}

var TIPI_BACKUP_VALIDI = new Set(['domanda', 'sondaggio', 'quiz', 'nota', 'avviso', 'materiale']);
var MAX_BACKUP_BYTES = 2 * 1024 * 1024;
var MAX_BACKUP_CARDS = 200;

export function parseBackupJson(
  rawText: string
): { ok: true; cards: BackupImportCard[]; annoOrigine: string } | { ok: false; errore: string } {
  var txt = String(rawText == null ? '' : rawText);
  if (!txt.trim()) return { ok: false, errore: 'Il file selezionato è vuoto.' };
  if (txt.length > MAX_BACKUP_BYTES) {
    return { ok: false, errore: 'File troppo grande (massimo 2 MB).' };
  }
  var parsed: any;
  try {
    parsed = JSON.parse(txt);
  } catch (_e) {
    return { ok: false, errore: 'File JSON non valido o danneggiato.' };
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.cards)) {
    return { ok: false, errore: 'Formato non riconosciuto: manca l’elenco "cards".' };
  }
  if (parsed.cards.length === 0) {
    return { ok: false, errore: 'Il backup non contiene alcuna card.' };
  }
  if (parsed.cards.length > MAX_BACKUP_CARDS) {
    return { ok: false, errore: 'Troppe card nel file (massimo ' + MAX_BACKUP_CARDS + ' per importazione).' };
  }

  var out: BackupImportCard[] = [];
  parsed.cards.forEach(function (c: any, idx: number) {
    if (!c || typeof c !== 'object') return;
    var titolo = String(c.titolo || '').trim().slice(0, 250);
    if (!titolo) return;

    var rawTipo = String(c.tipo || 'domanda').trim().toLowerCase();
    var tipo = TIPI_BACKUP_VALIDI.has(rawTipo) ? rawTipo : 'domanda';
    var testo = String(c.testo || '').trim().slice(0, 20000);
    var classi = Array.isArray(c.classi)
      ? c.classi.map(function (x: any) { return String(x || '').trim(); }).filter(Boolean)
      : [];
    var classiEscluseRaw = Array.isArray(c.classiEscluse)
      ? c.classiEscluse.map(function (x: any) { return String(x || '').trim(); }).filter(Boolean)
      : [];
    var classiEscluse = escluseCoerenti(classi, classiEscluseRaw);

    var scadenza: string | null = null;
    if (c.scadenza && typeof c.scadenza === 'string' && !isNaN(new Date(c.scadenza).getTime())) {
      scadenza = c.scadenza;
    }

    var links = estraiLinkSicuri(c);
    var opzioni =
      tipo === 'sondaggio' && Array.isArray(c.opzioni)
        ? c.opzioni
            .map(function (o: any, oIdx: number) {
              var testoOp =
                o && typeof o === 'object' ? String(o.testo || o.label || '').trim() : String(o == null ? '' : o).trim();
              if (!testoOp) return null;
              var oid =
                o && typeof o === 'object' && o.id ? String(o.id) : 'imp_o' + idx + '_' + oIdx;
              return { id: oid, testo: testoOp, voti: [] as string[] };
            })
            .filter(Boolean) as Array<{ id: string; testo: string; voti: string[] }>
        : [];

    var quizDomande =
      tipo === 'quiz' && Array.isArray(c.quizDomande)
        ? c.quizDomande
            .map(function (d: any) {
              if (!d || typeof d !== 'object') return null;
              var qTesto = String(d.testo || '').trim();
              if (!qTesto) return null;
              return {
                tipo: d.tipo ? String(d.tipo) : 'multipla',
                testo: qTesto,
                opzioni: Array.isArray(d.opzioni) ? d.opzioni.map(function (x: any) { return String(x || ''); }) : [],
                corretta: d.corretta !== undefined ? d.corretta : null,
                ai: d.ai === true,
              };
            })
            .filter(Boolean) as Array<{ tipo: string; testo: string; opzioni: string[]; corretta: any; ai: boolean }>
        : [];

    out.push({
      titolo: titolo,
      tipo: tipo,
      testo: testo,
      classi: classi,
      classiEscluse: classiEscluse,
      scadenza: scadenza,
      pinned: !!c.pinned,
      links: links,
      opzioni: opzioni,
      quizDomande: quizDomande,
    });
  });

  if (!out.length) {
    return { ok: false, errore: 'Nessuna card valida trovata nel file di backup.' };
  }

  return {
    ok: true,
    cards: out,
    annoOrigine: typeof parsed.anno === 'string' ? parsed.anno : '',
  };
}

export function buildCardDaBackup(
  item: BackupImportCard,
  opts: { id: string; ordine: number; anno: string; autore: string }
): any {
  var base: any = {
    id: opts.id,
    ordine: opts.ordine,
    tipo: item.tipo,
    titolo: item.titolo,
    testo: item.testo,
    classi: item.classi.slice(),
    classiEscluse: item.classiEscluse.slice(),
    scadenza: item.scadenza,
    pinned: item.pinned,
    links: item.links.slice(),
    commenti: [],
    likes: 0,
    likesBy: [],
    reazioni: {},
    allegati: [],
    immagini: [],
    copertina: null,
    copertinaThumb: null,
    data: new Date().toISOString().slice(0, 10),
    annoScolastico: opts.anno,
    autore: opts.autore,
    // Le card importate nascono sempre nascoste e senza annuncio alla classe.
    visibile: false,
  };
  if (item.tipo === 'sondaggio' && item.opzioni.length) {
    base.opzioni = item.opzioni.map(function (o) {
      return { id: o.id, testo: o.testo, voti: [] };
    });
  }
  if (item.tipo === 'quiz' && item.quizDomande.length) {
    base.quizDomande = item.quizDomande.slice();
  }
  return senzaAnnuncio(base);
}
