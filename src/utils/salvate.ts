// utils/salvate.ts — segnalibri personali "Da rileggere" (solo client, per utente).
export function chiaveSalvate(uid: string | null | undefined): string {
  return 'sb_salvate_' + (uid ? String(uid) : 'anon');
}

export function leggiSalvate(uid: string | null | undefined): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    var raw = localStorage.getItem(chiaveSalvate(uid));
    if (!raw) return [];
    var parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    var visti = new Set<string>();
    var out: string[] = [];
    parsed.forEach(function (x) {
      var s = x !== null && x !== undefined ? String(x).trim() : '';
      if (s && !visti.has(s)) {
        visti.add(s);
        out.push(s);
      }
    });
    return out;
  } catch (e) {
    return [];
  }
}

export function salvaSalvate(uid: string | null | undefined, ids: string[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(chiaveSalvate(uid), JSON.stringify(ids));
  } catch (e) {}
}

export function toggleSalvata(uid: string | null | undefined, cardId: string | number): string[] {
  var id = String(cardId);
  var correnti = leggiSalvate(uid);
  var idx = correnti.indexOf(id);
  var next = idx >= 0 ? correnti.filter(function (x) { return x !== id; }) : correnti.concat([id]);
  salvaSalvate(uid, next);
  return next;
}

export function unioneSalvate(salvateLocali: string[], preferiti?: string[]): Set<string> {
  var set = new Set<string>();
  (salvateLocali || []).forEach(function (x) {
    if (x) set.add(String(x));
  });
  (preferiti || []).forEach(function (x) {
    if (x) set.add(String(x));
  });
  return set;
}
