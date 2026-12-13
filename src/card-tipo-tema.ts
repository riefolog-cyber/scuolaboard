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
    badge: '#1d4ed8',
    chipBg: '#1d4ed8',
    color: '#3b82f6',
    soft: 'rgba(37,99,235,.16)',
    border: 'rgba(59,130,246,.38)',
    glow: 'rgba(37,99,235,.26)',
    gradient: 'linear-gradient(135deg, rgba(37,99,235,.20), rgba(59,130,246,.08))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(59,130,246,.18) 0, transparent 42%)',
  },
  sondaggio: {
    key: 'sondaggio',
    label: 'SONDAGGIO',
    icon: '🗳️',
    badge: '#6d28d9',
    chipBg: '#6d28d9',
    color: '#8b5cf6',
    soft: 'rgba(109,40,217,.16)',
    border: 'rgba(139,92,246,.38)',
    glow: 'rgba(109,40,217,.26)',
    gradient: 'linear-gradient(135deg, rgba(109,40,217,.20), rgba(139,92,246,.08))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(139,92,246,.18) 0, transparent 42%)',
  },
  quiz: {
    key: 'quiz',
    label: 'QUIZ',
    icon: '🧩',
    badge: '#be123c',
    chipBg: '#be123c',
    color: '#f43f5e',
    soft: 'rgba(190,18,60,.16)',
    border: 'rgba(244,63,94,.38)',
    glow: 'rgba(190,18,60,.26)',
    gradient: 'linear-gradient(135deg, rgba(190,18,60,.22), rgba(244,63,94,.08))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(244,63,94,.20) 0, transparent 42%)',
  },
  nota: {
    key: 'nota',
    label: 'NOTA',
    icon: '📄',
    badge: '#0f766e',
    chipBg: '#0f766e',
    color: '#14b8a6',
    soft: 'rgba(15,118,110,.16)',
    border: 'rgba(20,184,166,.36)',
    glow: 'rgba(15,118,110,.24)',
    gradient: 'linear-gradient(135deg, rgba(15,118,110,.18), rgba(20,184,166,.08))',
    pattern: 'radial-gradient(circle at 85% 15%, rgba(20,184,166,.18) 0, transparent 42%)',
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
