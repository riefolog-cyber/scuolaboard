// quiz-draft.ts · ScuolaBoard · Salvataggio automatico locale delle risposte quiz in corso.
// La chiave usa il prefisso `sb_quiz_`, già ripulito da `logout()` in src/auth.ts.

export function chiaveBozzaQuiz(uid: any, cardId: any): string {
  if (!uid || cardId == null || cardId === '') return '';
  return 'sb_quiz_' + String(uid) + '_' + String(cardId);
}

export function sanificaRisposteQuiz(raw: any): Record<string, number | string> {
  var out: Record<string, number | string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(raw).forEach(function (k) {
    if (!/^(?:[0-9]|[1-9][0-9])$/.test(k)) return;
    var v = raw[k];
    if (typeof v === 'number' && isFinite(v)) {
      out[k] = v;
    } else if (typeof v === 'string') {
      var trimmed = v.slice(0, 2000);
      if (trimmed.length > 0) out[k] = trimmed;
    }
  });
  return out;
}

export function leggiBozzaQuiz(uid: any, cardId: any): Record<string, number | string> | null {
  var key = chiaveBozzaQuiz(uid, cardId);
  if (!key || typeof localStorage === 'undefined') return null;
  try {
    var raw = localStorage.getItem(key);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    var clean = sanificaRisposteQuiz(parsed);
    return Object.keys(clean).length > 0 ? clean : null;
  } catch (e) {
    return null;
  }
}

export function rimuoviBozzaQuiz(uid: any, cardId: any): void {
  var key = chiaveBozzaQuiz(uid, cardId);
  if (!key || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch (e) {}
}

export function salvaBozzaQuiz(uid: any, cardId: any, risposte: any): void {
  var key = chiaveBozzaQuiz(uid, cardId);
  if (!key || typeof localStorage === 'undefined') return;
  var clean = sanificaRisposteQuiz(risposte);
  if (Object.keys(clean).length === 0) {
    rimuoviBozzaQuiz(uid, cardId);
    return;
  }
  try {
    localStorage.setItem(key, JSON.stringify(clean));
  } catch (e) {}
}
