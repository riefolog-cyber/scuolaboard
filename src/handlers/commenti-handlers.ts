// handlers/commenti-handlers.ts · ScuolaBoard · Commenti, risposte, eliminazione e ammonizioni.
import { annunciabileAllaClasse } from '../avvisi-classe.ts';
import { classiDi, escluseDi } from '../card-classi.ts';
import {
  classeContestoCommenti,
  classePerNuovaRisposta,
  classePerNuovoCommento,
  listaCommenti,
  trovaCommento,
} from '../commenti-classe.ts';
import { msgConAnteprima, type HandlerCore } from './shared.ts';

export function createCommentiHandlers(core: HandlerCore) {
  var ctx = core.ctx;
  var db = core.db;
  var cardServices = core.cardServices;
  var saveCard = core.saveCard;
  var esitoOttimistico = core.esitoOttimistico;
  var getCards = core.getCards;
  var getUser = core.getUser;
  var getShowCard = core.getShowCard;
  var getNc = core.getNc;
  var getReplyTesto = core.getReplyTesto;
  var getMyName = core.getMyName;

  return {
    addCom: function () {
      var user = getUser();
      if (!user || !getNc().testo.trim()) return;
      if (getNc().testo.length > 2000) {
        if (ctx.showToast) ctx.showToast('Commento troppo lungo (max 2000 caratteri).', 'warn');
        return;
      }
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(getShowCard() && getShowCard().id);
      });
      if (!card) return;
      var testoCommento = getNc().testo;
      var cmIdNew = Date.now();
      var contestoCom = classeContestoCommenti(ctx);
      var classeCom = classePerNuovoCommento(contestoCom);
      var nextCard = Object.assign({}, card, {
        commenti: listaCommenti(card).concat([
          {
            id: cmIdNew,
            autore: getMyName()(user),
            autoreUid: user.uid || null,
            testo: getNc().testo.trim(),
            data: new Date().toISOString(),
            risposte: [],
            classe: classeCom,
          },
        ]),
      });
      if (ctx.onOptimistic) ctx.onOptimistic(card.id, nextCard, ['commenti']);
      saveCard(nextCard)
        .then(function () {
          try {
            var SBn: any = (window as any).SB;
            var dbN: any = (window as any).db;
            if (!SBn || !dbN) return;
            if (user.role !== 'prof') {
              dbN
                .collection('users')
                .where('role', '==', 'prof')
                .get()
                .then(function (snap: any) {
                  snap.forEach(function (d: any) {
                    SBn.notifyUser(d.id, {
                      tipo: 'risposta',
                      cardId: card.id,
                      cmId: cmIdNew,
                      titolo: card.titolo,
                      msg: msgConAnteprima(getMyName()(user) + ' ha commentato', testoCommento),
                      annoScolastico: card.annoScolastico,
                    });
                  });
                })
                .catch(function () {});
            }
            if (SBn.notifyClasse && annunciabileAllaClasse(card)) {
              SBn.notifyClasse({
                classi: contestoCom ? [contestoCom] : classiDi(card),
                classiEscluse: escluseDi(card),
                annoScolastico: card.annoScolastico,
                cardId: card.id,
                cmId: cmIdNew,
                tipo: 'risposta',
                titolo: card.titolo,
                msg: msgConAnteprima(getMyName()(user) + ' ha commentato', testoCommento),
                excludeUid: user.uid,
              });
            }
          } catch (e) {}
        })
        .then(function () {
          if (ctx.setNc) ctx.setNc({ testo: '' });
          if (ctx.showToast) ctx.showToast('Commento inviato ✓', 'ok');
        })
        .catch(function () {
          if (ctx.onOptimistic) ctx.onOptimistic(card.id, null, []);
        });
    },

    addReply: function (cmId: any) {
      var user = getUser();
      if (!user || !getReplyTesto().trim()) return;
      if (getReplyTesto().length > 2000) {
        if (ctx.showToast) ctx.showToast('Risposta troppo lunga (max 2000 caratteri).', 'warn');
        return;
      }
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(getShowCard() && getShowCard().id);
      });
      if (!card) return;
      var contestoRep = classeContestoCommenti(ctx);
      var padreRep = trovaCommento(listaCommenti(card), cmId);
      var nuova = {
        id: Date.now(),
        autore: getMyName()(user),
        autoreUid: user.uid || null,
        testo: getReplyTesto().trim(),
        data: new Date().toISOString(),
        risposte: [],
        classe: classePerNuovaRisposta(padreRep, contestoRep),
      };
      function ins(lista: any) {
        return lista.map(function (item: any) {
          if (String(item.id) === String(cmId))
            return Object.assign({}, item, { risposte: (item.risposte || []).concat([nuova]) });
          if (item.risposte && item.risposte.length) return Object.assign({}, item, { risposte: ins(item.risposte) });
          return item;
        });
      }
      var nextCard = Object.assign({}, card, { commenti: ins(listaCommenti(card)) });
      if (ctx.onOptimistic) ctx.onOptimistic(card.id, nextCard, ['commenti']);
      saveCard(nextCard)
        .then(function () {
          try {
            var SBn2: any = (window as any).SB;
            var dbN2: any = (window as any).db;
            if (!SBn2 || !dbN2) return;
            var parent = padreRep;
            var destAutore = parent ? parent.autore : null;
            if (parent && parent.autoreUid) {
              if (String(parent.autoreUid) !== String(user.uid)) {
                SBn2.notifyUser(String(parent.autoreUid), {
                  tipo: 'risposta',
                  cardId: card.id,
                  cmId: cmId,
                  titolo: card.titolo,
                  msg: msgConAnteprima(getMyName()(user) + ' ha risposto al tuo commento', nuova.testo),
                  annoScolastico: card.annoScolastico,
                });
              }
            } else if (destAutore && destAutore !== getMyName()(user)) {
              dbN2
                .collection('users')
                .get()
                .then(function (snap: any) {
                  var found = false;
                  snap.forEach(function (d: any) {
                    var ud = d.data() || {};
                    var name = ud.displayName || ((ud.nome || '') + ' ' + (ud.cognome || '')).trim() || ud.email;
                    if (name === destAutore || (SBn2.safeDocId && SBn2.safeDocId(name) === destAutore)) {
                      found = true;
                      SBn2.notifyUser(d.id, {
                        tipo: 'risposta',
                        cardId: card.id,
                        cmId: cmId,
                        titolo: card.titolo,
                        msg: msgConAnteprima(getMyName()(user) + ' ha risposto al tuo commento', nuova.testo),
                        annoScolastico: card.annoScolastico,
                      });
                    }
                  });
                  if (!found && user.role !== 'prof') {
                    dbN2
                      .collection('users')
                      .where('role', '==', 'prof')
                      .get()
                      .then(function (s2: any) {
                        s2.forEach(function (d: any) {
                          SBn2.notifyUser(d.id, {
                            tipo: 'risposta',
                            cardId: card.id,
                            cmId: cmId,
                            titolo: card.titolo,
                            msg: msgConAnteprima(getMyName()(user) + ' ha risposto', nuova.testo),
                            annoScolastico: card.annoScolastico,
                          });
                        });
                      })
                      .catch(function () {});
                  }
                })
                .catch(function () {});
            } else if (user.role !== 'prof') {
              dbN2
                .collection('users')
                .where('role', '==', 'prof')
                .get()
                .then(function (s2: any) {
                  s2.forEach(function (d: any) {
                    SBn2.notifyUser(d.id, {
                      tipo: 'risposta',
                      cardId: card.id,
                      cmId: cmId,
                      titolo: card.titolo,
                      msg: msgConAnteprima(getMyName()(user) + ' ha risposto', nuova.testo),
                      annoScolastico: card.annoScolastico,
                    });
                  });
                })
                .catch(function () {});
            }
            var classeRisposta = (nuova && (nuova as any).classe) || contestoRep || null;
            if (SBn2.notifyClasse && annunciabileAllaClasse(card))
              SBn2.notifyClasse({
                classi: classeRisposta ? [classeRisposta] : classiDi(card),
                classiEscluse: escluseDi(card),
                annoScolastico: card.annoScolastico,
                cardId: card.id,
                cmId: nuova.id,
                tipo: 'risposta',
                titolo: card.titolo,
                msg: msgConAnteprima(getMyName()(user) + ' ha risposto', nuova.testo),
                excludeUid: user.uid,
              });
          } catch (e) {}
        })
        .then(function () {
          if (ctx.setReplyTo) ctx.setReplyTo(null);
          if (ctx.setReplyTesto) ctx.setReplyTesto('');
          if (ctx.showToast) ctx.showToast('Risposta inviata ✓', 'ok');
        })
        .catch(function () {
          if (ctx.onOptimistic) ctx.onOptimistic(card.id, null, []);
        });
    },

    executeDelReply: function (cmId: any, rId: any, cardId: any) {
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(cardId);
      });
      if (!card) return;
      function rem(lista: any) {
        return lista.map(function (item: any) {
          if (String(item.id) === String(cmId))
            return Object.assign({}, item, {
              risposte: (item.risposte || []).filter(function (r: any) {
                return String(r.id) !== String(rId);
              }),
            });
          if (item.risposte && item.risposte.length) return Object.assign({}, item, { risposte: rem(item.risposte) });
          return item;
        });
      }
      var ottimo = Object.assign({}, card, { commenti: rem(listaCommenti(card)) });
      if (ctx.onOptimistic) ctx.onOptimistic(cardId, ottimo, ['commenti']);
      return esitoOttimistico(
        function () {
          return saveCard(ottimo);
        },
        function () {
          if (ctx.onOptimistic) ctx.onOptimistic(cardId, null, []);
        }
      );
    },

    executeDelCom: function (cid: any, cmid: any) {
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(cid);
      });
      if (!card) return;
      var ottimo = Object.assign({}, card, {
        commenti: listaCommenti(card).filter(function (cm: any) {
          return String(cm.id) !== String(cmid);
        }),
      });
      if (ctx.onOptimistic) ctx.onOptimistic(cid, ottimo, ['commenti']);
      return esitoOttimistico(
        function () {
          return saveCard(ottimo);
        },
        function () {
          if (ctx.onOptimistic) ctx.onOptimistic(cid, null, []);
        }
      );
    },

    ammonisci: function (cardId: any, cmId: any, autore: any, motivazione: any) {
      if (!ctx.isProf) return;
      if (String(motivazione || '').length > 300) {
        if (ctx.showToast) ctx.showToast('Motivazione troppo lunga (max 300 caratteri).', 'warn');
        return;
      }
      var nuova = {
        id: Date.now(),
        cardId: String(cardId),
        cmId: String(cmId),
        autore: autore,
        motivazione: motivazione,
        data: new Date().toISOString(),
      };
      function errAmm(e: any) {
        if (ctx.showToast)
          ctx.showToast('Errore salvataggio ammonizione: ' + (e && e.message ? e.message : 'errore'), 'err');
      }
      var notifyAmm = function () {
        try {
          if ((window as any).SB && (window as any).SB.notifyUser) {
            var dbA = (window as any).db;
            if (dbA)
              dbA
                .collection('users')
                .get()
                .then(function (snap: any) {
                  snap.forEach(function (d: any) {
                    var ud = d.data() || {};
                    var name = ud.displayName || ((ud.nome || '') + ' ' + (ud.cognome || '')).trim() || ud.email;
                    if (name === autore) {
                      (window as any).SB.notifyUser(d.id, {
                        tipo: 'ammonizione',
                        cardId: cardId,
                        cmId: cmId,
                        titolo: 'Ammonizione',
                        msg: 'Hai ricevuto un ammonimento: ' + motivazione,
                        annoScolastico: null,
                      });
                    }
                  });
                })
                .catch(function (e: any) {
                  if (window.SB_DEBUG)
                    console.warn('[ScuolaBoard] ammonizione: notifica all\'autore non riuscita:', e && e.code);
                });
          }
        } catch (e) {}
        if (ctx.setAmmonizioniMap) {
          ctx.setAmmonizioniMap(function (prev: any) {
            var next = Object.assign({}, prev || {});
            var arr = Array.isArray(next[autore]) ? next[autore].slice() : [];
            arr.push(nuova);
            next[autore] = arr;
            return next;
          });
        }
        if (ctx.setShowAmm) ctx.setShowAmm(null);
      };
      if (cardServices.addAmmonizione) {
        cardServices.addAmmonizione(autore, nuova).then(notifyAmm).catch(errAmm);
      } else {
        try {
          if (db && db.collection) {
            db.collection('ammonizioni')
              .doc(autore)
              .set(
                { lista: firebase.firestore.FieldValue.arrayUnion(nuova), aggiornato: new Date().toISOString() },
                { merge: true }
              )
              .then(notifyAmm)
              .catch(errAmm);
          }
        } catch (e: any) {
          errAmm(e);
        }
      }
    },
  };
}
