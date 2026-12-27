// card-templates.ts · ScuolaBoard · Modelli rapidi didattici per NuovaCardModal
// Etichette scelte per evitare collisioni con i nomi accessibili dei toggle tipo (domanda/sondaggio/quiz).
export type CardTemplate = {
  id: string;
  icon: string;
  label: string;
  tipo: 'domanda' | 'sondaggio' | 'quiz';
  titolo: string;
  testo: string;
  opzioni?: string[];
  quizTimer?: number;
};

export const CARD_TEMPLATES: CardTemplate[] = [
  {
    id: 'compito',
    icon: '📝',
    label: 'Compito',
    tipo: 'domanda',
    titolo: 'Compito: ',
    testo: '📌 Consegna:\n- \n\n🎯 Obiettivo:\n- \n\n💡 Indicazioni:\n- ',
  },
  {
    id: 'lezione',
    icon: '📚',
    label: 'Lezione',
    tipo: 'domanda',
    titolo: 'Materiale lezione: ',
    testo: '📖 Argomento:\n\n🔑 Punti chiave:\n- \n- \n\n📎 Approfondimenti nei link/allegati.',
  },
  {
    id: 'sondaggio',
    icon: '📊',
    label: 'Votazione',
    tipo: 'sondaggio',
    titolo: 'Sondaggio di classe: ',
    testo: 'Esprimi la tua preferenza.',
    opzioni: ['Sì, d’accordo', 'No, preferisco altro', 'Indifferente'],
  },
  {
    id: 'verifica',
    icon: '🎯',
    label: 'Verifica',
    tipo: 'quiz',
    titolo: 'Quiz di verifica: ',
    testo: 'Rispondi alle domande nel tempo previsto. Rileggi prima di inviare.',
    quizTimer: 10,
  },
];

export function applicaTemplateCard(form: any, templateId: string): any {
  var tpl = CARD_TEMPLATES.find(function (t) {
    return t.id === templateId;
  });
  if (!tpl) return form;
  var next = Object.assign({}, form, {
    tipo: tpl.tipo,
    titolo: tpl.titolo,
    testo: tpl.testo,
  });
  if (tpl.opzioni) next.opzioni = tpl.opzioni.slice();
  if (tpl.quizTimer !== undefined) next.quizTimer = tpl.quizTimer;
  return next;
}
