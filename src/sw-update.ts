// sw-update.ts · ScuolaBoard · Rilevamento aggiornamenti del Service Worker (PWA)
// Permette di mostrare un avviso discreto "Nuova versione disponibile" ai docenti
// che lasciano la scheda aperta in aula tutto il giorno.
var updateReady = false;
var listeners = new Set<() => void>();

function notificaAggiornamento(): void {
  if (updateReady) return;
  updateReady = true;
  listeners.forEach(function (cb) {
    try {
      cb();
    } catch (_e) {}
  });
}

export function getSwUpdateReady(): boolean {
  return updateReady;
}

export function subscribeSwUpdate(cb: () => void): () => void {
  listeners.add(cb);
  return function () {
    listeners.delete(cb);
  };
}

export function attaccaListenerSw(reg: any, swContainer?: any): void {
  if (!reg) return;
  var sw = swContainer || (typeof navigator !== 'undefined' ? navigator.serviceWorker : null);
  var hasController = !!(sw && sw.controller);

  if (reg.waiting && hasController) {
    notificaAggiornamento();
    return;
  }

  if (typeof reg.addEventListener === 'function') {
    reg.addEventListener('updatefound', function () {
      var installing = reg.installing;
      if (!installing || typeof installing.addEventListener !== 'function') return;
      installing.addEventListener('statechange', function () {
        if (installing.state === 'installed' && sw && sw.controller) {
          notificaAggiornamento();
        }
      });
    });
  }

  if (hasController && sw && typeof sw.addEventListener === 'function') {
    sw.addEventListener(
      'controllerchange',
      function () {
        notificaAggiornamento();
      },
      { once: true }
    );
  }
}
