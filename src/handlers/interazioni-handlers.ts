// handlers/interazioni-handlers.ts · ScuolaBoard · Like, reazioni, voti sondaggio, preferiti, pin e visibilità.
import { votiDi } from '../sondaggi.ts';
import type { HandlerCore } from './shared.ts';

export function createInterazioniHandlers(core: HandlerCore) {
  var ctx = core.ctx;
  var fbSave = core.fbSave;
  var fbFavSave = core.fbFavSave;
  var updateCard = core.updateCard;
  var esitoOttimistico = core.esitoOttimistico;
  var getCards = core.getCards;
  var getUser = core.getUser;
  var getMyName = core.getMyName;

  function togglePin(id: any) {
    var card = getCards().find(function (c: any) {
      return String(c.id) === String(id);
    });
    if (!card) return Promise.resolve(false);
    var ottimo = Object.assign({}, card, { pinned: !card.pinned });
    if (ctx.onOptimistic) ctx.onOptimistic(String(id), ottimo, ['pinned']);
    return esitoOttimistico(
      function () {
        return fbSave ? fbSave(ottimo) : null;
      },
      function () {
        if (ctx.onOptimistic) ctx.onOptimistic(String(id), null, []);
      }
    );
  }

  function toggleVisibile(card: any, e: any) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (!card) return Promise.resolve(false);
    return esitoOttimistico(function () {
      return fbSave ? fbSave(Object.assign({}, card, { visibile: card.visibile === false })) : null;
    });
  }

  return {
    togglePin: togglePin,
    toggleVisibile: toggleVisibile,

    togglePreferito: function (cardId: any) {
      var id = String(cardId);
      var preferiti = ctx.preferiti || [];
      var next =
        preferiti.indexOf(id) >= 0
          ? preferiti.filter(function (x: any) {
              return x !== id;
            })
          : preferiti.concat([id]);
      if (ctx.setPreferiti) ctx.setPreferiti(next);
      var messaggioOk = preferiti.indexOf(id) < 0 ? 'Aggiunto ai preferiti ★' : 'Rimosso dai preferiti';
      try {
        if (fbFavSave) {
          var p = fbFavSave((getUser() && getUser().uid) || '', next);
          if (p && typeof p.then === 'function') {
            p.then(function () {
              if (ctx.showToast)
                try {
                  ctx.showToast(messaggioOk, 'ok');
                } catch (e: any) {}
            }).catch(function () {
              // Scrittura negata: ripristina lo stato locale dei preferiti.
              if (ctx.setPreferiti) ctx.setPreferiti(preferiti);
            });
          } else if (ctx.showToast) {
            try {
              ctx.showToast(messaggioOk, 'ok');
            } catch (e: any) {}
          }
          return;
        }
      } catch (e: any) {}
      if (ctx.showToast)
        try {
          ctx.showToast(messaggioOk, 'ok');
        } catch (e: any) {}
    },

    toggleLike: function (cardId: any) {
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(cardId);
      });
      if (!card) return;
      if (ctx.setLikeAnimCard) ctx.setLikeAnimCard(cardId);
      window.setTimeout(function () {
        if (ctx.setLikeAnimCard) ctx.setLikeAnimCard(null);
      }, 400);
      var key = String(cardId);
      var vn = getMyName()(getUser());
      var inLikesBy = Array.isArray(card.likesBy) && card.likesBy.indexOf(vn) >= 0;
      var liked = Boolean(
        (ctx.myLikes && ctx.myLikes.current && ctx.myLikes.current.has(key)) || inLikesBy
      );
      if (liked) {
        if (ctx.myLikes && ctx.myLikes.current) ctx.myLikes.current.delete(key);
      } else {
        if (ctx.myLikes && ctx.myLikes.current) ctx.myLikes.current.add(key);
      }
      var likesBy = (card.likesBy || []).filter(function (n: any) {
        return n !== vn;
      });
      if (!liked) likesBy = likesBy.concat([vn]);
      var ottimo = Object.assign({}, card, { likes: Math.max(0, likesBy.length), likesBy: likesBy });
      if (ctx.onOptimistic) ctx.onOptimistic(cardId, ottimo, ['likes', 'likesBy']);
      return esitoOttimistico(
        function () {
          return updateCard(cardId, { likes: ottimo.likes, likesBy: ottimo.likesBy }, ottimo);
        },
        function () {
          if (ctx.myLikes && ctx.myLikes.current) {
            if (liked) ctx.myLikes.current.add(key);
            else ctx.myLikes.current.delete(key);
          }
          if (ctx.onOptimistic) ctx.onOptimistic(cardId, null, []);
        }
      );
    },

    toggleReazione: function (cardId: any, emoji: any) {
      if (!getUser()) return;
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(cardId);
      });
      if (!card) return;
      var vn = getMyName()(getUser());
      var reaz = card.reazioni ? Object.assign({}, card.reazioni) : {};
      var lista = reaz[emoji] ? reaz[emoji].slice() : [];
      var idx = lista.indexOf(vn);
      if (idx >= 0) lista.splice(idx, 1);
      else lista.push(vn);
      reaz[emoji] = lista;
      var ottimo = Object.assign({}, card, { reazioni: reaz });
      if (ctx.onOptimistic) ctx.onOptimistic(cardId, ottimo, ['reazioni']);
      return esitoOttimistico(
        function () {
          return updateCard(cardId, { reazioni: reaz }, ottimo);
        },
        function () {
          if (ctx.onOptimistic) ctx.onOptimistic(cardId, null, []);
        }
      );
    },

    vote: function (cid: any, oid: any) {
      if (!getUser()) return;
      var card = getCards().find(function (c: any) {
        return String(c.id) === String(cid);
      });
      if (!card) return;
      var vn = getMyName()(getUser());
      var nuoveOpzioni = card.opzioni.map(function (o: any) {
        var voti = votiDi(o).filter(function (v: any) {
          return v !== vn;
        });
        if (o.id === oid) voti = voti.concat([vn]);
        return Object.assign({}, o, { voti: voti });
      });
      var ottimo = Object.assign({}, card, { opzioni: nuoveOpzioni });
      if (ctx.onOptimistic) ctx.onOptimistic(cid, ottimo, ['opzioni']);
      return esitoOttimistico(
        function () {
          return updateCard(cid, { opzioni: nuoveOpzioni }, ottimo);
        },
        function () {
          if (ctx.onOptimistic) ctx.onOptimistic(cid, null, []);
        }
      ).then(function (ok) {
        if (ok && ctx.showToast) ctx.showToast('Voto registrato ✓', 'ok');
      });
    },
  };
}
