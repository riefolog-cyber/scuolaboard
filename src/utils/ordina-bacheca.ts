// src/utils/ordina-bacheca.ts — ordinamento rapido della vista bacheca (puro, preserva le card fissate)
export type OrdineBacheca = 'priorita' | 'recenti' | 'commenti' | 'scadenza';

function tsData(val: any): number {
  if (!val) return 0;
  var t = new Date(val).getTime();
  return isNaN(t) ? 0 : t;
}

function tsScadenza(val: any): number {
  if (!val) return Number.POSITIVE_INFINITY;
  var t = new Date(val).getTime();
  return isNaN(t) ? Number.POSITIVE_INFINITY : t;
}

export function ordinaBacheca(cards: any[], modo: OrdineBacheca): any[] {
  if (!Array.isArray(cards) || modo === 'priorita') return cards || [];
  return cards.slice().sort(function (a: any, b: any) {
    var pa = a && a.pinned ? 1 : 0;
    var pb = b && b.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    if (modo === 'recenti') {
      return tsData(b && b.data) - tsData(a && a.data);
    }
    if (modo === 'commenti') {
      var ca = a && Array.isArray(a.commenti) ? a.commenti.length : 0;
      var cb = b && Array.isArray(b.commenti) ? b.commenti.length : 0;
      return cb - ca || tsData(b && b.data) - tsData(a && a.data);
    }
    if (modo === 'scadenza') {
      return tsScadenza(a && a.scadenza) - tsScadenza(b && b.scadenza);
    }
    return 0;
  });
}
