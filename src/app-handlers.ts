// app-handlers.ts  ·  ScuolaBoard  ·  Compositore degli action handler (src/handlers/*)
import type { AppHandlersContext } from './types.ts';
import { anteprimaTesto, createHandlerCore } from './handlers/shared.ts';
import { createClassiHandlers } from './handlers/classi-handlers.ts';
import { createInterazioniHandlers } from './handlers/interazioni-handlers.ts';
import { createCommentiHandlers } from './handlers/commenti-handlers.ts';
import { createAllegatiHandlers } from './handlers/allegati-handlers.ts';

export { anteprimaTesto };

var SB: any = window.SB || {};
window.SB = SB;

export function createAppHandlers(ctx: AppHandlersContext = {}) {
  var core = createHandlerCore(ctx);
  var classi = createClassiHandlers(core);
  var interazioni = createInterazioniHandlers(core);
  var commenti = createCommentiHandlers(core);
  var allegati = createAllegatiHandlers();

  return {
    addClasseCustom: classi.addClasseCustom,
    removeClasseCustom: classi.removeClasseCustom,
    apriRinomina: classi.apriRinomina,
    eseguiRinomina: classi.eseguiRinomina,
    togglePreferito: interazioni.togglePreferito,
    // Wrapper espliciti richiesti dalla guardia statica src/rules-scritture-studente.test.ts.
    toggleLike: function (cardId: any) {
      return interazioni.toggleLike(cardId);
    },
    toggleReazione: function (cardId: any, emoji: any) {
      return interazioni.toggleReazione(cardId, emoji);
    },
    vote: function (cid: any, oid: any) {
      return interazioni.vote(cid, oid);
    },
    addCom: function () {
      return commenti.addCom();
    },
    addReply: function (cmId: any) {
      return commenti.addReply(cmId);
    },
    executeDelReply: function (cmId: any, rId: any, cardId: any) {
      return commenti.executeDelReply(cmId, rId, cardId);
    },
    executeDelCom: function (cid: any, cmid: any) {
      return commenti.executeDelCom(cid, cmid);
    },
    ammonisci: commenti.ammonisci,
    handleAllegatiUpload: allegati.handleAllegatiUpload,
    togglePin: interazioni.togglePin,
    toggleVisibile: interazioni.toggleVisibile,
    handleRimuoviAllegato: allegati.handleRimuoviAllegato,
  };
}
