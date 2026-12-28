// piano-settimana.ts · ScuolaBoard · Selezione e formattazione scadenze imminenti (100% client-side, GDPR-safe).
// Nessun nome di studente né commento finisce nell'output: solo data, titolo, tipo e classe.
import { etichettaClassi } from '../card-classi.ts';

export const MS_GIORNO = 24 * 60 * 60 * 1000;

export interface VocePianoSettimana {
  id: string;
  titolo: string;
  tipo: string;
  classiLabel: string;
  scadenzaIso: string;
  scadenzaMs: number;
}

function normalizzaGiorni(giorni?: number): number {
  if (typeof giorni !== 'number' || !Number.isFinite(giorni) || giorni <= 0) return 7;
  return giorni;
}

function formatDataOraIt(ms: number): string {
  try {
    return new Date(ms).toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return '';
  }
}

export function selezionaPianoSettimana(cards: any[], nowMs?: number, giorni?: number): VocePianoSettimana[] {
  if (!Array.isArray(cards) || cards.length === 0) return [];
  var refNow = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
  var windowDays = normalizzaGiorni(giorni);
  var limiteMs = refNow + windowDays * MS_GIORNO;

  var voci: VocePianoSettimana[] = [];
  for (var i = 0; i < cards.length; i++) {
    var c = cards[i];
    if (!c || c.proposta || c.visibile === false || !c.scadenza) continue;
    var scadMs = new Date(c.scadenza).getTime();
    if (!Number.isFinite(scadMs) || scadMs < refNow || scadMs > limiteMs) continue;
    voci.push({
      id: String(c.id || i),
      titolo: String(c.titolo || ''),
      tipo: String(c.tipo || ''),
      classiLabel: etichettaClassi(c),
      scadenzaIso: String(c.scadenza),
      scadenzaMs: scadMs,
    });
  }

  voci.sort(function (a, b) {
    if (a.scadenzaMs !== b.scadenzaMs) return a.scadenzaMs - b.scadenzaMs;
    return a.titolo.localeCompare(b.titolo, 'it');
  });

  return voci;
}

export function formatPianoSettimanaTesto(
  voci: VocePianoSettimana[],
  opts?: { anno?: string; ambito?: string; giorni?: number }
): string {
  if (!Array.isArray(voci) || voci.length === 0) return '';
  var windowDays = normalizzaGiorni(opts && opts.giorni);
  var dettagli: string[] = [];
  if (opts && opts.anno) dettagli.push(String(opts.anno));
  if (opts && opts.ambito) dettagli.push(String(opts.ambito));
  var header =
    'PIANO DELLA SETTIMANA — prossimi ' +
    windowDays +
    ' giorni' +
    (dettagli.length ? ' (' + dettagli.join(' · ') + ')' : '');

  var righe: string[] = [header, ''];
  voci.forEach(function (v) {
    var dataTxt = formatDataOraIt(v.scadenzaMs);
    var tipoTxt = v.tipo ? v.tipo.toUpperCase() : 'CARD';
    righe.push('- ' + dataTxt + ' · ' + v.titolo + ' [' + tipoTxt + ' · ' + v.classiLabel + ']');
  });
  return righe.join('\n');
}
