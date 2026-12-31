// handlers/classi-handlers.ts · ScuolaBoard · Gestione classi custom, nascoste e rinomina.
import { classeCorrenteOf, ANNO_LEGACY } from '../app-provider-helpers.ts';
import { escluseCoerenti } from '../card-classi.ts';
import { rinominaClasseCommenti } from '../commenti-classe.ts';
import type { HandlerCore } from './shared.ts';

export function createClassiHandlers(core: HandlerCore) {
  var ctx = core.ctx;
  var fbClassiSave = core.fbClassiSave;
  var fbSave = core.fbSave;
  var db = core.db;
  var getCards = core.getCards;

  return {
    addClasseCustom: function () {
      var v = String((ctx.newClasseInput || '').trim()).toUpperCase();
      if (!v) return;
      if ((ctx.CLASSI_LIST || []).indexOf(v) >= 0) {
        if (ctx.setAddingClasse) ctx.setAddingClasse(false);
        if (ctx.setNewClasseInput) ctx.setNewClasseInput('');
        return;
      }
      var isDefault = ((window.SB && window.SB.CLASSI_DEFAULT) || []).indexOf(v) >= 0;
      if (isDefault) {
        var nextNascoste = (ctx.classiNascoste || []).filter(function (c: any) {
          return c !== v;
        });
        if (ctx.setClassiNascoste) ctx.setClassiNascoste(nextNascoste);
        if (ctx.fbNascosteSave)
          try {
            ctx.fbNascosteSave(nextNascoste).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
          } catch (e: any) {}
      } else {
        var next = (ctx.classiCustom || []).concat([v]);
        if (ctx.setClassiCustom) ctx.setClassiCustom(next);
        if (fbClassiSave)
          try {
            fbClassiSave(next).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
          } catch (e: any) {}
      }
      if (ctx.setAddingClasse) ctx.setAddingClasse(false);
      if (ctx.setNewClasseInput) ctx.setNewClasseInput('');
    },

    removeClasseCustom: function (cl: any) {
      var isDefault = ((window.SB && window.SB.CLASSI_DEFAULT) || []).indexOf(cl) >= 0;
      if (isDefault) {
        var nextNascoste = (ctx.classiNascoste || []).concat([cl]);
        if (ctx.setClassiNascoste) ctx.setClassiNascoste(nextNascoste);
        try {
          if (ctx.fbNascosteSave)
            ctx.fbNascosteSave(nextNascoste).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
        } catch (e: any) {}
      } else {
        var next = (ctx.classiCustom || []).filter(function (c: any) {
          return c !== cl;
        });
        if (ctx.setClassiCustom) ctx.setClassiCustom(next);
        if (fbClassiSave)
          try {
            fbClassiSave(next).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
          } catch (e: any) {}
      }
    },

    apriRinomina: function (cl: any) {
      if (ctx.setRinominaClasse) ctx.setRinominaClasse(cl);
      if (ctx.setRinominaInput) ctx.setRinominaInput(cl);
      if (ctx.setRinominaConferma) ctx.setRinominaConferma(false);
    },

    eseguiRinomina: function () {
      var oldN = ctx.rinominaClasse;
      var newN = String((ctx.rinominaInput || '').trim()).toUpperCase();
      if (!newN || newN === oldN) {
        if (ctx.setRinominaClasse) ctx.setRinominaClasse(null);
        return;
      }
      if (!ctx.rinominaConferma) {
        if (ctx.setRinominaConferma) ctx.setRinominaConferma(true);
        return;
      }

      var isDefault = ((window.SB && window.SB.CLASSI_DEFAULT) || []).indexOf(oldN) >= 0;

      if (isDefault) {
        var isNewDefault = ((window.SB && window.SB.CLASSI_DEFAULT) || []).indexOf(newN) >= 0;
        var nextNascoste = (ctx.classiNascoste || [])
          .filter(function (c: any) {
            return c !== oldN && c !== newN;
          })
          .concat([oldN]);
        var nextCustom = (ctx.classiCustom || []).filter(function (c: any) {
          return c !== oldN && c !== newN;
        });
        if (!isNewDefault) nextCustom = nextCustom.concat([newN]);
        if (ctx.setClassiNascoste) ctx.setClassiNascoste(nextNascoste);
        if (ctx.setClassiCustom) ctx.setClassiCustom(nextCustom);
        try {
          if (ctx.fbNascosteSave)
            ctx.fbNascosteSave(nextNascoste).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
        } catch (e: any) {}
        if (fbClassiSave)
          try {
            fbClassiSave(nextCustom).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
          } catch (e: any) {}
      } else {
        var newIsDefault = ((window.SB && window.SB.CLASSI_DEFAULT) || []).indexOf(newN) >= 0;
        var seenCustom: Record<string, boolean> = {};
        var next = (ctx.classiCustom || [])
          .map(function (c: any) {
            return c === oldN ? newN : c;
          })
          .filter(function (c: any) {
            if (newIsDefault && c === newN) return false;
            if (seenCustom[c]) return false;
            seenCustom[c] = true;
            return true;
          });
        if (ctx.setClassiCustom) ctx.setClassiCustom(next);
        if (fbClassiSave)
          try {
            fbClassiSave(next).catch(function (e: any) {
              if (ctx.showToast)
                ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
            });
          } catch (e: any) {}
        if (newIsDefault) {
          var nextNascosteC = (ctx.classiNascoste || []).filter(function (c: any) {
            return c !== newN;
          });
          if (ctx.setClassiNascoste) ctx.setClassiNascoste(nextNascosteC);
          if (ctx.fbNascosteSave)
            try {
              ctx.fbNascosteSave(nextNascosteC).catch(function (e: any) {
                if (ctx.showToast)
                  ctx.showToast('Errore salvataggio classi: ' + (e && e.message ? e.message : 'permessi'), 'err');
              });
            } catch (e: any) {}
        }
      }

      var rinomina = function (lista: any) {
        var out: any[] = [];
        lista.forEach(function (x: any) {
          var v = x === oldN ? newN : x;
          if (out.indexOf(v) < 0) out.push(v);
        });
        return out;
      };
      var annoRinomina = ctx.annoScolastico;
      var toUpdate = (getCards() || []).filter(function (c: any) {
        if (annoRinomina && c.annoScolastico && c.annoScolastico !== annoRinomina) return false;
        return (
          (Array.isArray(c.classi) && c.classi.indexOf(oldN) >= 0) ||
          (Array.isArray(c.classiEscluse) && c.classiEscluse.indexOf(oldN) >= 0) ||
          rinominaClasseCommenti(c.commenti, oldN, newN) !== c.commenti
        );
      });
      toUpdate.forEach(function (c: any) {
        var patch: any = {};
        var nextClassi =
          Array.isArray(c.classi) && c.classi.indexOf(oldN) >= 0 ? rinomina(c.classi) : c.classi;
        var nextEscluse =
          Array.isArray(c.classiEscluse) && c.classiEscluse.indexOf(oldN) >= 0
            ? rinomina(c.classiEscluse)
            : c.classiEscluse;
        var classiCambiate = nextClassi !== c.classi;
        var escluseCambiate = nextEscluse !== c.classiEscluse;
        if (classiCambiate) patch.classi = nextClassi;
        if (Array.isArray(nextEscluse) && (classiCambiate || escluseCambiate)) {
          // Riallinea esclusioni con classi: evita "[newN] tranne [newN]" (card invisibile a tutti).
          patch.classiEscluse = escluseCoerenti(nextClassi, nextEscluse);
        }
        var commenti = rinominaClasseCommenti(c.commenti, oldN, newN);
        if (commenti !== c.commenti) patch.commenti = commenti;
        if (fbSave)
          try {
            var scrittura = fbSave(Object.assign({}, c, patch));
            // fbSave mostra già il toast d'errore; il catch evita unhandled rejection.
            if (scrittura && typeof scrittura.then === 'function') scrittura.catch(function () {});
          } catch (e: any) {}
      });
      try {
        if (db && db.collection && ctx.annoScolastico) {
          var anno = ctx.annoScolastico;
          db.collection('users')
            .where('role', '==', 'studente')
            .get()
            .then(function (snap: any) {
              snap.forEach(function (d: any) {
                try {
                  var data = d.data() || {};
                  var map = data.classiPerAnno || {};
                  var inQuestaClasse = classeCorrenteOf(data, anno, ANNO_LEGACY) === oldN;
                  if (!inQuestaClasse) return;
                  var nextMap = Object.assign({}, map);
                  nextMap[anno] = newN;
                  var patch: any = { classiPerAnno: nextMap };
                  if (anno === ANNO_LEGACY) patch.classe = newN;
                  d.ref.update(patch).catch(function (e: any) {
                    if (window.SB_DEBUG)
                      console.warn(
                        '[ScuolaBoard] rinomina: aggiornamento classe studente non permesso dalle rules:',
                        e && e.code ? e.code : e
                      );
                  });
                } catch (e: any) {}
              });
            })
            .catch(function (e: any) {
              if (window.SB_DEBUG)
                console.warn('[ScuolaBoard] rinomina: lettura studenti fallita:', e && e.code ? e.code : e);
            });
        }
      } catch (e: any) {}
      if (ctx.setRinominaClasse) ctx.setRinominaClasse(null);
      if (ctx.setRinominaConferma) ctx.setRinominaConferma(false);
    },
  };
}
