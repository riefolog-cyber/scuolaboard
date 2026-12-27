// handlers/shared.ts · ScuolaBoard · Helper e core condiviso per gli handler dell'app.
import type { AppHandlersContext } from '../types.ts';

// Anteprima del testo di un commento/risposta per il messaggio di notifica:
// whitespace unificato, taglio al confine di parola e puntini di sospensione.
export function anteprimaTesto(testo: unknown, max = 60): string {
  var s = String(testo == null ? '' : testo)
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= max) return s;
  var taglio = s.slice(0, max);
  var spazio = taglio.lastIndexOf(' ');
  if (spazio > max * 0.5) taglio = taglio.slice(0, spazio);
  return taglio + '…';
}

// Messaggio di notifica con anteprima. Se il testo è vuoto NON aggiunge ": ".
export function msgConAnteprima(base: string, testo: unknown): string {
  var ant = anteprimaTesto(testo);
  return ant ? base + ': ' + ant : base;
}

export interface HandlerCore {
  ctx: AppHandlersContext;
  fbClassiSave: AppHandlersContext['fbClassiSave'];
  fbSave: AppHandlersContext['fbSave'];
  fbFavSave: AppHandlersContext['fbFavSave'];
  db: any;
  cardServices: any;
  saveCard: (_card: any) => Promise<any>;
  updateCard: (_id: any, _patch: any, _fallbackCard: any) => Promise<any>;
  esitoOttimistico: (_esegui: () => any, _annulla?: () => void) => Promise<boolean>;
  getCards: () => any[];
  getUser: () => any;
  getShowCard: () => any;
  getNc: () => any;
  getReplyTesto: () => string;
  getMyName: () => (_u: any) => string;
}

export function createHandlerCore(ctx: AppHandlersContext = {}): HandlerCore {
  var fbClassiSave = ctx.fbClassiSave;
  var fbSave = ctx.fbSave;
  var fbFavSave = ctx.fbFavSave;
  var db = ctx.db || (window.SB && window.SB.db);
  var cardServices = (window.SB && window.SB.services) || {};

  function saveCard(card: any) {
    if (card.titolo && String(card.titolo).length > 250) {
      if (window.SB_DEBUG) console.warn('[ScuolaBoard] saveCard rejected: titolo > 250 chars');
      return Promise.reject(new Error('Titolo troppo lungo (max 250 caratteri).'));
    }
    if (!card.ordine && cardServices.createCardWithOrder) return cardServices.createCardWithOrder(card);
    if (cardServices.saveCard) return cardServices.saveCard(card);
    if (fbSave) return fbSave(card);
    return db.collection('cards').doc(String(card.id)).set(card);
  }

  function updateCard(id: any, patch: any, fallbackCard: any) {
    if (cardServices.updateCard) return cardServices.updateCard(id, patch, fallbackCard);
    try {
      return db
        .collection('cards')
        .doc(String(id))
        .update(patch)
        .catch(function () {
          if (fbSave && fallbackCard) return fbSave(fallbackCard);
          return Promise.reject(new Error('update failed'));
        });
    } catch (e) {
      return Promise.reject(e);
    }
  }

  // Scrittura ottimistica: la promise restituita risolve sempre (true/false)
  // e in caso di errore esegue `annulla` per togliere l'overlay non confermato.
  function esitoOttimistico(esegui: () => any, annulla?: () => void): Promise<boolean> {
    function annullaSePossibile() {
      if (typeof annulla !== 'function') return;
      try {
        annulla();
      } catch (e: any) {}
    }
    var p: any;
    try {
      p = esegui();
    } catch (e: any) {
      annullaSePossibile();
      return Promise.resolve(false);
    }
    return Promise.resolve(p).then(
      function () {
        return true;
      },
      function () {
        annullaSePossibile();
        return false;
      }
    );
  }

  return {
    ctx: ctx,
    fbClassiSave: fbClassiSave,
    fbSave: fbSave,
    fbFavSave: fbFavSave,
    db: db,
    cardServices: cardServices,
    saveCard: saveCard,
    updateCard: updateCard,
    esitoOttimistico: esitoOttimistico,
    getCards: function () {
      return ctx.cards || [];
    },
    getUser: function () {
      return ctx.user || null;
    },
    getShowCard: function () {
      return ctx.showCard;
    },
    getNc: function () {
      return ctx.nc || {};
    },
    getReplyTesto: function () {
      return ctx.replyTesto || '';
    },
    getMyName: function () {
      return (
        ctx.myName ||
        function () {
          return '?';
        }
      );
    },
  };
}
