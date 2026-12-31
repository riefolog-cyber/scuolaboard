// useUndoDelete.ts · ScuolaBoard · Hook estratto da AppProvider per l'undo delle eliminazioni card.
import { useCallback, useEffect, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { aggiungiToast, nuovoIdToast } from '../utils/toast.ts';
import { creaUndoEliminazioni } from '../undo-eliminazione.ts';
import { anteprimaTesto } from '../app-handlers.ts';
import { eliminabileSoloDaClasse } from '../card-classi.ts';

export interface UndoDeleteState {
  card: any;
  toastId: number;
}

export interface UseUndoDeleteDeps {
  cardsHookRef: MutableRefObject<{ cards: any[]; filterClasse: string }>;
  cards: any[];
  undoDelete: UndoDeleteState | null;
  setUndoDelete: Dispatch<SetStateAction<any>>;
  setShowCard: (_card: any) => void;
  setToasts: Dispatch<SetStateAction<any[]>>;
  chiudiToastBase: (_toastId: number) => void;
  setConfirmDel: (_val: any) => void;
  showToast: (_msg: string, _type?: string) => void;
  fbDel: (_cardId: any) => any;
}

export interface UseUndoDeleteResult {
  delCardWithUndo: (_id: any) => void;
  chiudiToast: (_toastId: any) => void;
  undoDeleteCard: (_toastId?: any) => void;
  chiediEliminazione: (_id: any) => void;
}

export function useUndoDelete(deps: UseUndoDeleteDeps): UseUndoDeleteResult {
  var cardsHookRef = deps.cardsHookRef;
  var undoDelete = deps.undoDelete;
  var setUndoDelete = deps.setUndoDelete;
  var setShowCard = deps.setShowCard;
  var setToasts = deps.setToasts;
  var chiudiToastBase = deps.chiudiToastBase;
  var setConfirmDel = deps.setConfirmDel;
  var showToast = deps.showToast;
  var fbDel = deps.fbDel;

  var undoEliminazioniRef = useRef<any>(null);
  if (!undoEliminazioniRef.current) {
    undoEliminazioniRef.current = creaUndoEliminazioni({
      elimina: function (cardId: any) {
        // fbDel mostra già il toast d'errore; il catch evita unhandled rejection.
        var p: any = fbDel(cardId);
        if (p && typeof p.catch === 'function') p.catch(function () {});
      },
      chiudiToast: function (toastId: number) {
        chiudiToastBase(toastId);
      },
      annullata: function (_cardId: any, toastId: number) {
        setUndoDelete(function (p: any) {
          return p && p.toastId === toastId ? null : p;
        });
        showToast('Eliminazione annullata ✓', 'ok');
      },
      eliminata: function (_cardId: any, toastId: number) {
        setUndoDelete(function (p: any) {
          return p && p.toastId === toastId ? null : p;
        });
      },
      errore: function (_cardId: any, e: any) {
        showToast('Non riesco a eliminare la card: ' + ((e && e.message) || 'errore sconosciuto'), 'err');
      },
    });
  }
  var undoEliminazioni = undoEliminazioniRef.current;

  useEffect(
    function () {
      return function () {
        undoEliminazioni.ferma();
      };
    },
    [undoEliminazioni]
  );

  var delCardWithUndo = useCallback(
    function (id: any) {
      var card = cardsHookRef.current.cards.find(function (c: any) {
        return String(c.id) === String(id);
      });
      if (!card) return;
      setShowCard(null);
      var toastId = nuovoIdToast();
      if (!undoEliminazioni.avvia(id, toastId)) return;
      var titolo = anteprimaTesto(card.titolo, 60);
      setUndoDelete({ card: card, toastId: toastId });
      setToasts(function (p: any[]) {
        return aggiungiToast(p, {
          id: toastId,
          msg: titolo ? 'Card eliminata: ' + titolo : 'Card eliminata',
          type: 'warn',
          undo: true,
        });
      });
    },
    [undoEliminazioni]
  );

  function chiudiToast(toastId: any) {
    if (undoEliminazioni.annulla(toastId)) return;
    chiudiToastBase(toastId);
  }

  function undoDeleteCard(toastId?: any) {
    var id = toastId != null ? toastId : undoDelete && undoDelete.toastId;
    if (id == null) return;
    undoEliminazioni.annulla(id);
  }

  // useCallback con deps [] perché legge cards e filterClasse dal ref live.
  var chiediEliminazione = useCallback(function (id: any) {
    var hook = cardsHookRef.current;
    var card = hook.cards.find(function (c: any) {
      return String(c.id) === String(id);
    });
    if (!card) return;
    if (eliminabileSoloDaClasse(card, hook.filterClasse)) {
      setConfirmDel({ type: 'card', id: id, soloDaClasse: hook.filterClasse });
      return;
    }
    delCardWithUndo(id);
  }, []);

  return {
    delCardWithUndo: delCardWithUndo,
    chiudiToast: chiudiToast,
    undoDeleteCard: undoDeleteCard,
    chiediEliminazione: chiediEliminazione,
  };
}

export default useUndoDelete;
