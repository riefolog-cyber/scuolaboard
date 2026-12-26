// useCardAIActions.ts · ScuolaBoard · azioni docente sui risultati AI della card
import { aggiungiDomandaPubblicata, rimuoviDomandaPubblicata } from '../app-provider-helpers.ts';
import type { ToastFn } from '../types.ts';

export interface UseCardAIActionsDeps {
  db: any;
  cards: any[];
  isProf: boolean;
  simulaSt: boolean;
  showCard: any;
  setShowCard: (_card: any) => void;
  setAiMap: (_updater: any) => void;
  setCardAiOpen: (_val: any) => void;
  showToast: ToastFn;
}

export function useCardAIActions(deps: UseCardAIActionsDeps) {
  var { db, cards, isProf, simulaSt, showCard, setShowCard, setAiMap, setCardAiOpen, showToast } = deps;

  function eliminaAnalisiAI(cardId: any) {
    var id = String(cardId);
    var card = cards.find(function (c: any) {
      return String(c.id) === String(id);
    });
    if (!card) return;
    Promise.all([
      db.collection('cards').doc(id).update({ aiAnalisi: null }),
      db
        .collection('ai_results')
        .doc(id)
        .delete()
        .catch(function () {}),
    ])
      .then(function () {
        if (window.aiCacheInvalidate) window.aiCacheInvalidate();
        setAiMap(function (prev: any) {
          var next = Object.assign({}, prev);
          delete next[id];
          return next;
        });
        if (showCard && String(showCard.id) === String(id)) {
          setShowCard(Object.assign({}, showCard, { aiAnalisi: null }));
        }
        setCardAiOpen('closed_' + id);
        showToast('Analisi AI eliminata', 'ok');
      })
      .catch(function (e: any) {
        console.error('[ScuolaBoard] eliminaAnalisiAI:', e);
        showToast('Errore eliminazione analisi AI', 'err');
      });
  }

  function eliminaDomandeAI(cardId: any) {
    var id = String(cardId);
    db.collection('ai_results')
      .doc(id)
      .set({ domande: [] }, { merge: true })
      .then(function () {
        if (window.aiCacheInvalidate) window.aiCacheInvalidate();
        setAiMap(function (prev: any) {
          var next = Object.assign({}, prev);
          next[id] = Object.assign({}, next[id] || {}, { domande: [] });
          return next;
        });
        showToast("Cronologia domande all'AI eliminata", 'ok');
      })
      .catch(function (e: any) {
        console.error('[ScuolaBoard] eliminaDomandeAI:', e);
        showToast('Errore eliminazione domande AI', 'err');
      });
  }

  function salvaPubblicate(card: any, next: any[], okMsg: string, errMsg: string) {
    var id = String(card.id);
    db.collection('cards')
      .doc(id)
      .update({ aiDomandePubbliche: next })
      .then(function () {
        if (showCard && String(showCard.id) === String(id)) {
          setShowCard(Object.assign({}, showCard, { aiDomandePubbliche: next }));
        }
        showToast(okMsg, 'ok');
      })
      .catch(function (e: any) {
        console.error('[ScuolaBoard] pubblicaDomandaAI:', e);
        showToast(errMsg, 'err');
      });
  }

  function pubblicaDomandaAI(card: any, dq: any) {
    if (!isProf || simulaSt || !card || !dq) return;
    var next = aggiungiDomandaPubblicata(card.aiDomandePubbliche, dq);
    salvaPubblicate(card, next, 'Risposta pubblicata agli studenti ✓', 'Errore pubblicazione risposta');
  }

  function nascondiDomandaAI(card: any, dqId: any) {
    if (!isProf || simulaSt || !card) return;
    var next = rimuoviDomandaPubblicata(card.aiDomandePubbliche, dqId);
    salvaPubblicate(card, next, 'Risposta nascosta agli studenti', 'Errore aggiornamento');
  }

  return {
    eliminaAnalisiAI: eliminaAnalisiAI,
    eliminaDomandeAI: eliminaDomandeAI,
    pubblicaDomandaAI: pubblicaDomandaAI,
    nascondiDomandaAI: nascondiDomandaAI,
  };
}

export default useCardAIActions;
