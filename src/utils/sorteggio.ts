// src/utils/sorteggio.ts — estrazione casuale studente senza ripetizioni (100% client-side)
export interface EsitoSorteggio<T = any> {
  studente: T | null;
  nuoviEstratti: string[];
  riavviato: boolean;
}

export function chiaveStudente(s: any): string {
  if (!s) return '';
  return String(s.uid || s.email || (String(s.nome || '') + ' ' + String(s.cognome || '')).trim());
}

/**
 * Estrae uno studente casuale da `candidati` evitando ripetizioni con `giaEstratti`.
 * Quando tutti i candidati sono già stati estratti, azzera automaticamente il giro.
 */
export function estraiStudenteCasuale<T = any>(
  candidati: T[],
  giaEstratti: string[],
  rng: () => number = Math.random
): EsitoSorteggio<T> {
  if (!Array.isArray(candidati) || candidati.length === 0) {
    return { studente: null, nuoviEstratti: [], riavviato: false };
  }
  var usati = new Set((giaEstratti || []).map(String));
  var disponibili = candidati.filter(function (s) {
    var k = chiaveStudente(s);
    return k !== '' && !usati.has(k);
  });
  var riavviato = false;
  if (disponibili.length === 0) {
    disponibili = candidati.filter(function (s) {
      return chiaveStudente(s) !== '';
    });
    riavviato = true;
    usati = new Set<string>();
  }
  if (disponibili.length === 0) {
    return { studente: null, nuoviEstratti: [], riavviato: riavviato };
  }
  var raw = Number(rng());
  var safe = isNaN(raw) ? 0 : Math.max(0, Math.min(0.999999999, raw));
  var idx = Math.floor(safe * disponibili.length);
  var scelto = disponibili[idx];
  var chiave = chiaveStudente(scelto);
  var prossimi = riavviato ? [chiave] : Array.from(usati).concat([chiave]);
  return {
    studente: scelto,
    nuoviEstratti: prossimi,
    riavviato: riavviato,
  };
}
