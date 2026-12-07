// card-tipo-tema.ts — linguaggio visivo per tipo di card (griglia, lista, dettaglio)
// Non cambia i dati: solo presentazione coerente (colore, etichetta, pattern).
//
// FONTE UNICA: colore, icona ed etichetta del tipo vivono SOLO qui. `badgeBg` e
// `tipoIcon` in utils/format.ts derivano da questo modulo (restano come alias per
// i punti non ancora migrati al tema). Una seconda tabella con gli stessi valori
// era una deriva in attesa di accadere: cambiare il colore del quiz in un punto
// e non nell'altro avrebbe fatto divergere la bacheca dalla ricerca e dalla stampa.

export type TipoCard = 'domanda' | 'sondaggio' | 'quiz' | string;

export type TemaTipo = {
  key: string;
  label: string;
  icon: string;
  /** Colore pieno del badge (il primary segue il token CSS del tema). */
  badge: string;
  /**
   * Fondo del chip con ETICHETTA BIANCA: è una variante più scura di `color`,
   * perché il colore pieno non regge il bianco (verde #22c55e ≈2,2:1, blu
   * #3b82f6 ≈3,7:1: sotto AA per testo da 11–12 px). Il modulo resta la fonte
   * unica, `grafica-testi.test.ts` verifica il contrasto di questi quattro
   * valori (non `card-tipo-tema.test.ts`, che controlla solo la fonte unica).
   */
  chipBg: string;
  color: string;
  soft: string;
  border: string;
  glow: string;
  gradient: string;
  pattern: string;
};

var TEMI: Record<string, TemaTipo> = {
  domanda: {
    key: 'domanda',
    label: 'DOMANDA',
    icon: '💬',
    badge: '#1e4e79',
    chipBg: '#1e4e79',
    color: '#3b82b6',
    soft: 'rgba(30,78,121,.20)',
    border: 'rgba(59,130,182,.42)',
    glow: 'rgba(30,78,121,.28)',
    gradient: 'linear-gradient(135deg, rgba(30,78,121,.22), rgba(59,130,182,.10))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(59,130,182,.20) 0, transparent 42%)',
  },
  sondaggio: {
    key: 'sondaggio',
    label: 'SONDAGGIO',
    icon: '🗳️',
    badge: '#8c5311',
    chipBg: '#8c5311',
    color: '#d98a2b',
    soft: 'rgba(140,83,17,.20)',
    border: 'rgba(217,138,43,.42)',
    glow: 'rgba(140,83,17,.28)',
    gradient: 'linear-gradient(135deg, rgba(140,83,17,.22), rgba(217,138,43,.10))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(217,138,43,.20) 0, transparent 42%)',
  },
  quiz: {
    key: 'quiz',
    label: 'QUIZ',
    icon: '🧩',
    badge: '#9e3623',
    chipBg: '#9e3623',
    color: '#d96045',
    soft: 'rgba(158,54,35,.20)',
    border: 'rgba(217,96,69,.42)',
    glow: 'rgba(158,54,35,.28)',
    gradient: 'linear-gradient(135deg, rgba(158,54,35,.24), rgba(217,96,69,.10))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(217,96,69,.22) 0, transparent 42%)',
  },
  nota: {
    key: 'nota',
    label: 'NOTA',
    icon: '📄',
    badge: '#235347',
    chipBg: '#235347',
    color: '#3d8b74',
    soft: 'rgba(35,83,71,.20)',
    border: 'rgba(61,139,116,.40)',
    glow: 'rgba(35,83,71,.26)',
    gradient: 'linear-gradient(135deg, rgba(35,83,71,.20), rgba(61,139,116,.10))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(61,139,116,.20) 0, transparent 42%)',
  },
};

export function temaTipo(t: TipoCard): TemaTipo {
  var k = String(t || 'nota').toLowerCase();
  if (k === 'quiz' || k === 'sondaggio' || k === 'domanda') return TEMI[k];
  return TEMI.nota;
}

export function etichettaTipo(t: TipoCard): string {
  var k = String(t || '').trim();
  if (!k) return 'NOTA';
  return k.toUpperCase();
}
