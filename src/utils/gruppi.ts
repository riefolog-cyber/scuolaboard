// utils/gruppi.ts — generazione pura e bilanciata di gruppi di lavoro casuali.
export interface OpzioniGruppi {
  modo: 'numero' | 'dimensione';
  valore: number;
}

export function generaGruppiCasuali<T>(
  studenti: T[],
  opts: OpzioniGruppi,
  rng: () => number = Math.random
): T[][] {
  if (!Array.isArray(studenti) || studenti.length === 0) return [];
  var copia = studenti.slice();
  for (var i = copia.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = copia[i];
    copia[i] = copia[j];
    copia[j] = tmp;
  }
  var val = Math.max(1, Math.floor(Number(opts && opts.valore) || 2));
  var n = copia.length;
  var numGruppi =
    opts && opts.modo === 'dimensione' ? Math.max(1, Math.ceil(n / val)) : Math.max(1, Math.min(n, val));
  var gruppi: T[][] = [];
  for (var g = 0; g < numGruppi; g++) gruppi.push([]);
  for (var k = 0; k < n; k++) {
    gruppi[k % numGruppi].push(copia[k]);
  }
  return gruppi;
}

export function formatGruppiTesto(gruppi: any[][], classeLabel?: string): string {
  var titolo = classeLabel ? 'Gruppi di lavoro (' + classeLabel + ')' : 'Gruppi di lavoro';
  var righe = gruppi.map(function (g, i) {
    var nomi = g
      .map(function (s: any) {
        return ((s && s.cognome) || '') + ' ' + ((s && s.nome) || '');
      })
      .map(function (x) {
        return x.trim() || 'Studente';
      });
    return 'Gruppo ' + (i + 1) + ' (' + g.length + '): ' + nomi.join(', ');
  });
  return titolo + '\n\n' + righe.join('\n');
}
