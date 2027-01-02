// modals/cerca-utils.ts · ScuolaBoard · costanti, tipi e helper puri della Command Palette (CercaModal).

export type FiltroTipoPalette = '' | 'nota' | 'domanda' | 'sondaggio' | 'quiz' | 'scadenza';

export var FILTRI_TIPO_PALETTE: Array<{ k: Exclude<FiltroTipoPalette, ''>; label: string }> = [
  { k: 'nota', label: '#nota' },
  { k: 'domanda', label: '#domanda' },
  { k: 'sondaggio', label: '#sondaggio' },
  { k: 'quiz', label: '#quiz' },
  { k: 'scadenza', label: '#scadenza' },
];

export interface AzioneRapida {
  id: string;
  icona: string;
  titolo: string;
  sottotitolo: string;
  chiavi: string;
  esegui: () => void;
}

/** TRUE se la card rispetta il filtro rapido di tipo scelto nella palette. */
export function corrispondeFiltroTipo(card: any, filtroTipo: FiltroTipoPalette): boolean {
  if (!filtroTipo) return true;
  if (filtroTipo === 'scadenza') return !!card && !!card.scadenza;
  return !!card && card.tipo === filtroTipo;
}

/** Filtra le azioni rapide in base alla query normalizzata (vuota = tutte). */
export function filtraAzioniRapide(
  azioni: AzioneRapida[],
  queryNorm: string,
  normFn: (_s: string) => string
): AzioneRapida[] {
  if (!queryNorm) return azioni;
  return azioni.filter(function (a) {
    return normFn(a.titolo + ' ' + a.sottotitolo + ' ' + a.chiavi).indexOf(queryNorm) >= 0;
  });
}
