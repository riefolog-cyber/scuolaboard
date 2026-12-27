// app-handlers.ts  ·  ScuolaBoard  ·  Action handlers factory (pattern UMD)
// Il ctx è tipizzato strutturalmente: i campi opzionali sono quelli forniti
// da AppProvider al momento della creazione.
import { classeCorrenteOf, ANNO_LEGACY } from './app-provider-helpers.ts';
import type { AppHandlersContext } from './types.ts';
import { annunciabileAllaClasse } from './avvisi-classe.ts';
import { classiDi, escluseDi } from './card-classi.ts';
import { votiDi } from './sondaggi.ts';
import {
  classeContestoCommenti,
  classePerNuovaRisposta,
  classePerNuovoCommento,
  listaCommenti,
  rinominaClasseCommenti,
  trovaCommento,
} from './commenti-classe.ts';
import {
  MAX_ALLEGATO_KB,
  eContenutoPericoloso,
  estensioneConsentita,
  estensioneDi,
  haEstensioneDoppia,
  mimeConsentito,
} from './allegati.ts';

// Anteprima del testo di un commento/risposta per il messaggio di notifica:
// whitespace unificato (un commento multilinea non deve rompere la riga
// dell'elenco notifiche), taglio al confine di parola e puntini di sospensione.
// Così chi riceve l'avviso capisce subito SE vale l'apertura, senza aprire la card.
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

// Messaggio di notifica con anteprima. Se il testo è vuoto NON aggiunge ": ":
// il messaggio resta pulito ("Luca ha commentato", non "Luca ha commentato: ").
function msgConAnteprima(base: string, testo: unknown): string {
  var ant = anteprimaTesto(testo);
  return ant ? base + ': ' + ant : base;
}

var SB: any = window.SB || {};
window.SB = SB;

export function createAppHandlers(ctx: AppHandlersContext = {}) {
  var fbClassiSave = ctx.fbClassiSave;
  var fbSave = ctx.fbSave;
  var fbFavSave = ctx.fbFavSave;
  var db = ctx.db || (window.SB && window.SB.db);
  var cardServices = (window.SB && window.SB.services) || {};

  function saveCard(card: any) {
    // Input length cap difensivo: titolo card <= 200. La motivazione ammonizioni
    // è capped in ammonisci() (mostra toast). Se vuoi UX visibile qui, passare
    // ctx.showToast via closure o spostare il check al livello UI.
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

  // Una scrittura già applicata in modo OTTIMISTICO (like, reazione, voto,
  // fissaggio) ha la UI aggiornata prima del round-trip: quello che non deve fare
  // è mentire sull'esito, lasciare una rejection senza gestore o tenere la card in
  // uno stato che Firestore non ha. La promise restituita risolve sempre
  // (`true`/`false`): i gestori di click non hanno un `.catch` e una rejection non
  // gestita fa uscire `vitest` con 1 (AGENTS.md, «Il verde non basta»).
  // `updateCard` ha già il suo fallback su `fbSave`, che mostra lui il toast
  // d'errore.
  //
  // `annulla` scatta quando la scrittura fallisce e deve TOGLIERE l'overlay
  // ottimistico (`onOptimistic(id, null, [])`): l'overlay si pota solo quando lo
  // snapshot del server converge ai valori del patch, e un patch rifiutato non
  // converge mai — quindi senza questo la card continuerebbe a mostrare il
  // like/il voto/il fissaggio che il server non ha, fino al reload.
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
      annullaSePossibile(); // guasto sincrono: niente da salvare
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

  function getCards() {
    return ctx.cards || [];
  }
  function getUser() {
    return ctx.user || null;
  }
  function getShowCard() {
    return ctx.showCard;
  }

  // Fissa/sblocca una card in cima alla griglia (solo docente: `pinned` è fra i
  // campi che le rules negano allo studente). È una scrittura ottimistica come
  // like/voti, quindi ha gli stessi due obblighi. Sta QUI e non in AppProvider
  // perché lì c'era `try { fbSave(ottimo) } catch (e) {}`: un try/catch sincrono
  // non prende una rejection, quindi la promise restava senza gestore (vitest esce
  // con 1, in produzione «Uncaught (in promise)») e la card restava fissata in cima
  // anche quando Firestore aveva negato — l'overlay non si sarebbe mai potato.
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

  // Mostra/nasconde una card (solo docente). Qui non c'è overlay da annullare —
  // lo stato arriva dallo snapshot — ma la promise di `fbSave` rigetta quando
  // Firestore nega o la sessione è scaduta: senza un gestore resta non gestita
  // (vitest esce con 1, in produzione «Uncaught (in promise)»). `fbSave` mostra già
  // lui il toast d'errore, quindi l'esito non serve a nessuno: la promise va solo
  // marcata come gestita.
  function toggleVisibile(card: any, e: any) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (!card) return Promise.resolve(false);
    return esitoOttimistico(function () {
      return fbSave ? fbSave(Object.assign({}, card, { visibile: card.visibile === false })) : null;
    });
  }

  function getNc() {
    return ctx.nc || {};
  }
  function getReplyTesto() {
    return ctx.replyTesto || '';
  }
  function getMyName() {
    return (
      ctx.myName ||
      function () {
        return '?';
      }
    );
  }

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
        // Ri-aggiungere una classe PREDEFINITA nascosta (es. col tasto ×) =
        // toglierla da classiNascoste. Aggiungerla a classiCustom non avrebbe
        // effetto: CLASSI_LIST scarta i nomi che sono già in CLASSI_DEFAULT.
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
        // Rinomina classe PREDEFINITA. La vecchia va nascosta. La nuova va
        // gestita nel canale giusto:
        //  - se è anch'essa predefinita → va RI-MOSTRATA (tolta da nascoste) e
        //    NON aggiunta a classiCustom: CLASSI_LIST scarta i nomi già in
        //    CLASSI_DEFAULT, quindi finirebbe in lista e sparirebbe comunque.
        //  - se è un nome nuovo (custom) → aggiunta alla lista custom.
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
        // Rinomina classe CUSTOM. Se il nuovo nome è una classe PREDEFINITA,
        // non può restare in classiCustom (CLASSI_LIST lo scarterebbe perché il
        // nome è già in CLASSI_DEFAULT): va tolto da lì e, se era nascosta, va
        // ri-mostrata (tolta da classiNascoste) — stesso fix del ramo isDefault.
        var newIsDefault = ((window.SB && window.SB.CLASSI_DEFAULT) || []).indexOf(newN) >= 0;
        var next = (ctx.classiCustom || [])
          .map(function (c: any) {
            return c === oldN ? newN : c;
          })
          .filter(function (c: any) {
            return !newIsDefault || c !== newN;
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

      // `classiEscluse` segue la rinomina come `classi`: se la 3A diventa 3B e
      // l'esclusione restasse scritta "3A", la card tolta a quel gruppo tornerebbe
      // visibile agli stessi studenti (ora 3B); e se un giorno nascesse una nuova
      // 3A, erediterebbe un'esclusione che nessuno le ha chiesto. Un'esclusione è
      // un dato della classe, quindi cambia nome con lei — come `classiPerAnno`
      // degli studenti, poche righe sotto.
      var rinomina = function (lista: any) {
        return lista.map(function (x: any) {
          return x === oldN ? newN : x;
        });
      };
      // La classe di una card è quella dell'ANNO della card: la 3A del 2025/26 non
      // è la 3A del 2026/27 (stessi nomi, persone diverse). Riscrivere anche le
      // card degli anni passati falserebbe il record storico — e le loro
      // esclusioni tornerebbero a valere per un gruppo che non è quello di allora.
      // È la stessa scelta già fatta per `classiPerAnno` degli studenti (poche
      // righe sotto): solo l'anno corrente. Le card senza `annoScolastico` sono
      // legacy e `cards.ts` le mostra nell'anno corrente, quindi seguono la
      // rinomina.
      var annoRinomina = ctx.annoScolastico;
      var toUpdate = (getCards() || []).filter(function (c: any) {
        if (annoRinomina && c.annoScolastico && c.annoScolastico !== annoRinomina) return false;
        return (
          (Array.isArray(c.classi) && c.classi.indexOf(oldN) >= 0) ||
          (Array.isArray(c.classiEscluse) && c.classiEscluse.indexOf(oldN) >= 0) ||
          // I commenti sono discussioni firmate con il nome della classe: se
          // restassero «3A» dopo la rinomina, la 3B non vedrebbe più i propri
          // commenti (commentiVisibili confronta il nome) e una futura 3A li
          // erediterebbe. La riscrittura è ricorsiva sulle risposte.
          rinominaClasseCommenti(c.commenti, oldN, newN) !== c.commenti
        );
      });
      toUpdate.forEach(function (c: any) {
        var patch: any = {};
        if (Array.isArray(c.classi) && c.classi.indexOf(oldN) >= 0) patch.classi = rinomina(c.classi);
        if (Array.isArray(c.classiEscluse) && c.classiEscluse.indexOf(oldN) >= 0)
          patch.classiEscluse = rinomina(c.classiEscluse);
        var commenti = rinominaClasseCommenti(c.commenti, oldN, newN);
        if (commenti !== c.commenti) patch.commenti = commenti;
        if (fbSave)
          try {
            var scrittura = fbSave(Object.assign({}, c, patch));
            // Il `try/catch` qui prende solo un guasto SINCRONO: una card non
            // salvata torna come promise rifiutata, e `fbSave` ha già mostrato il
            // toast d'errore. Senza questo `.catch` ogni card non salvata resta una
            // rejection non gestita (in test: vitest esce 1, AGENTS.md).
            if (scrittura && typeof scrittura.then === 'function') scrittura.catch(function () {});
          } catch (e: any) {}
      });
      try {
        // NB: niente `return` qui dentro — deve comunque eseguire il cleanup
        // della modale in fondo alla funzione (setRinominaClasse/Conferma).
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
                  // Rinomina per-anno: lo studente appartiene alla classe rinominata
                  // SOLO se la sua classe per l'anno corrente (stessa funzione usata
                  // da UI, filtro card ed elenco studenti: mappa per-anno, con il
                  // campo piatto legacy valido solo per l'anno legacy) è oldN.
                  var inQuestaClasse = classeCorrenteOf(data, anno, ANNO_LEGACY) === oldN;
                  if (!inQuestaClasse) return;
                  // Cambia SOLO la casella dell'anno corrente: gli anni scolastici
                  // precedenti restano intatti come record storico.
                  var nextMap = Object.assign({}, map);
                  nextMap[anno] = newN;
                  // Il campo piatto `classe` è la classe dell'ANNO LEGACY: lo
                  // aggiorniamo solo se stiamo rinominando quell'anno, altrimenti
                  // resta il record storico (prima veniva sovrascritto sempre e
                  // l'elenco dell'anno vecchio mostrava classi di altri anni).
                  // rules firestore.txt consente al prof l'update di classe/classiPerAnno/
                  // rimosso sui doc users (match /users/{uid} → isProf && affectedKeys
                  // hasOnly). Se fallisce (es. regole non ancora pubblicate in console)
                  // logghiamo per diagnosi senza crash.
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
            // Il try/catch qui fuori cattura solo errori SINCRONI: una rejection
            // della query non lo attraversa. Senza questo catch la rinomina
            // falliva in silenzio — la classe risultava rinominata nella lista
            // del prof ma non sugli studenti, che al reload tornavano a quella
            // vecchia senza che nulla lo segnalasse.
            .catch(function (e: any) {
              if (window.SB_DEBUG)
                console.warn('[ScuolaBoard] rinomina: lettura studenti fallita:', e && e.code ? e.code : e);
            });
        }
      } catch (e: any) {}
      if (ctx.setRinominaClasse) ctx.setRinominaClasse(null);
      if (ctx.setRinominaConferma) ctx.setRinominaConferma(false);
    },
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
          // Il toast aspetta la PROMESSA: prima confermava "Aggiunto ai
          // preferiti" mentre la scrittura era ancora in corso, quindi se
          // Firestore negava (rules, rete) la stella restava accesa e il
          // preferito spariva al reload. fbFavSave mostra già l'errore nel suo
          // safety-net: qui il catch vuoto serve solo a non duplicarlo.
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
      var key = String(cardId),
        liked = ctx.myLikes && ctx.myLikes.current && ctx.myLikes.current.has(key);
      if (liked) {
        if (ctx.myLikes && ctx.myLikes.current) ctx.myLikes.current.delete(key);
      } else {
        if (ctx.myLikes && ctx.myLikes.current) ctx.myLikes.current.add(key);
      }
      var vn = getMyName()(getUser());
      var likesBy = (card.likesBy || []).filter(function (n: any) {
        return n !== vn;
      });
      if (!liked) likesBy = likesBy.concat([vn]);
      var ottimo = Object.assign({}, card, { likes: (card.likes || 0) + (liked ? -1 : 1), likesBy: likesBy });
      // Ottimistic UI: riflette subito contatore + likeBy, prima del round-trip.
      if (ctx.onOptimistic) ctx.onOptimistic(cardId, ottimo, ['likes', 'likesBy']);
      // Restituisce la Promise in modo che i chiamanti possano fare await/then;
      // l'esito non rigetta mai (vedi `esitoOttimistico`).
      return esitoOttimistico(
        function () {
          return updateCard(cardId, { likes: ottimo.likes, likesBy: ottimo.likesBy }, ottimo);
        },
        // Scrittura negata: togli il like ottimistico e ripristina myLikes.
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
        // `votiDi` (sondaggi.ts) e non `.voti.filter`: il campo è opzionale e
        // su un'opzione legacy questo `filter` lanciava dentro l'onClick, quindi
        // il voto non veniva salvato e nessun toast lo diceva.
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
        // Il voto ottimistico non deve sopravvivere a una scrittura negata:
        // altrimenti lo studente legge la sua scelta fatta, e il docente non la
        // vede mai.
        function () {
          if (ctx.onOptimistic) ctx.onOptimistic(cid, null, []);
        }
      ).then(function (ok) {
        // Il toast ASPETTA l'esito: prima confermava «Voto registrato ✓» a
        // scrittura ancora in volo, quindi con la sessione scaduta o la rete giù
        // l'utente leggeva confermato un voto che Firestore non aveva (stessa
        // regola del preferito, AGENTS.md 13/14).
        if (ok && ctx.showToast) ctx.showToast('Voto registrato ✓', 'ok');
      });
    },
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
      // Testo catturato SUBITO (sincrono): le notifiche partono dentro il
      // .then di saveCard, quando ctx.nc è già stato svuotato da setNc —
      // leggerlo lì darebbe un'anteprima vuota (o null) nel messaggio.
      var testoCommento = getNc().testo;
      // NB: il testo va salvato RAW (senza escapeForPrompt): l'escaping serve
      // solo quando si costruisce il prompt per l'AI (ai-services lo rifà al
      // momento della chiamata). Escapare qui corromperebbe il testo con
      // backslash davanti ad apostrofi/virgolette in tutta la UI.
      var cmIdNew = Date.now();
      // Commenti indipendenti per classe (vedi src/commenti-classe.ts): il
      // commento nasce nella classe di chi scrive (studente: la sua classe;
      // prof: la classe filtrata, oppure globale se guarda 'tutte'). I ctx dei
      // test vecchi non hanno questi campi → contesto null → commento legacy,
      // visibile a tutti come prima.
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
      // Ottimistic UI: il commento appare subito, Firestore conferma dietro.
      if (ctx.onOptimistic) ctx.onOptimistic(card.id, nextCard, ['commenti']);
      saveCard(nextCard)
        .then(function () {
          try {
            var SBn: any = (window as any).SB;
            var dbN: any = (window as any).db;
            if (!SBn || !dbN) return;
            // Ogni nuovo commento notifica: 1) tutti i prof (se autore non è prof), 2) autore della card se diverso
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
            // Notifica anche ai compagni di classe della card (se card ha classi target).
            // tipo 'risposta' + cmId: l'id deterministico della notifica diventa
            // risposta_<cardId>_<cmId>, un avviso DISTINTO per ogni commento. Prima
            // di questo fix era nuova_card_<cardId>: il PRIMO commento della classe
            // sembrava "già avvisato" dalla pubblicazione della card e i compagni
            // non ricevevano niente (dedupe in lettura, useNotifiche).
            // Proposte e card nascoste non si annunciano alla classe: gli studenti
            // non le vedono (`cards.ts`) e l'avviso sarebbe un invito ad aprire una
            // card che per loro non esiste.
            if (SBn.notifyClasse && annunciabileAllaClasse(card)) {
              SBn.notifyClasse({
                // Fan-out SOLO alla classe del commento: le altre classi che
                // vedono la stessa card hanno una discussione indipendente e
                // non devono ricevere l'avviso. Senza contesto (commento
                // globale del docente, o ctx legacy dei test) si avvisa come
                // prima tutta la card.
                classi: contestoCom ? [contestoCom] : classiDi(card),
                // Le classi a cui il docente ha tolto la card non vanno avvisate:
                // senza questo, lo studente escluso riceve l'invito ad aprire un
                // commento su una card che la sua bacheca non gli mostra — la
                // notifica tradirebbe il gesto del docente (stessa regola di
                // `annunciaClasse`, che passa `escluseDi(card)` da sempre).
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
        // Toast e azzeramento del campo SOLO dopo la conferma di scrittura. Prima
        // erano due righe sincrone DOPO la catena: partivano subito, insieme al
        // click, e dicevano "Commento inviato ✓" anche quando le Rules negavano la
        // scrittura (o la rete era giù), col campo svuotato: lo studente perdeva
        // quello che aveva scritto. È lo stesso difetto corretto sul percorso di
        // modifica card, mai applicato qui.
        .then(function () {
          if (ctx.setNc) ctx.setNc({ testo: '' });
          if (ctx.showToast) ctx.showToast('Commento inviato ✓', 'ok');
        })
        // Scrittura negata: fbSave ha già mostrato il toast d'errore
        // (app-utils.tsx) — un secondo messaggio sarebbe doppio — e il testo NON
        // viene azzerato, così lo studente lo ritrova e può riprovare. Va tolto
        // anche l'overlay: si pota solo quando lo snapshot converge ai valori del
        // patch, e un patch rifiutato non converge mai. Senza questo annullamento
        // il commento respinto resterebbe sullo schermo per sempre, con un toast
        // che dice il contrario.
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
      // Testo salvato RAW: l'escaping per l'AI avviene solo in ai-services al
      // momento di costruire il prompt (vedi addCom).
      // La risposta eredita la classe del padre (vedi commenti-classe.ts): il
      // thread resta unito anche se il docente risponde con un altro filtro.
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
            // Risposta: notifica SEMPRE 1) autore parent, 2) prof (se studente risponde), 3) classe
            // `padreRep` è la stessa ricerca, già fatta con `trovaCommento`
            // (ricorsiva sulle risposte, in commenti-classe.ts). La copia
            // scritta a mano qui sotto guardava il solo primo livello e serviva
            // al caso "il padre è una RISPOSTA": due implementazioni della
            // stessa regola, e la seconda non poteva che divergere.
            var parent = padreRep;
            var destAutore = parent ? parent.autore : null;
            if (parent && parent.autoreUid) {
              // Fast path: nessuna scansione di collection('users') per i commenti con autoreUid.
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
                  // fallback: se autore non trovato (nome legacy), notifica comunque ai prof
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
                      // Catena ANNIDATA: il `.catch` che chiude il `get()`
                      // esterno (più sotto) copre quello, non questa. Senza
                      // questo catch il fallback "notifica ai prof" — che
                      // scatta proprio sui dati legacy, cioè in produzione —
                      // poteva rigettare senza gestore.
                      .catch(function () {});
                  }
                })
                .catch(function () {});
            } else if (user.role !== 'prof') {
              // risposta a thread senza parent chiaro -> notifica prof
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
            // anche fan-out alla classe del THREAD (per compagni). tipo 'risposta'
            // + cmId della RISPOSTA: come in addCom, ogni intervento è un avviso
            // distinto, non una riedizione di nuova_card_<cardId>. La classe è
            // quella del padre (o del contesto): le altre classi della stessa
            // card hanno una discussione indipendente e non vanno avvisate.
            // Stessa regola di addCom: una proposta o una card nascosta non si
            // annuncia alla classe, che non può aprirla.
            // La classe del thread è quella della risposta (ereditata dal
            // padre) oppure, senza, quella del contesto; senza nessuna delle
            // due si avvisa tutta la card, come prima. La stessa espressione
            // era scritta due volte (test e valore): bastava cambiarne una.
            var classeRisposta = (nuova && (nuova as any).classe) || contestoRep || null;
            if (SBn2.notifyClasse && annunciabileAllaClasse(card))
              SBn2.notifyClasse({
                classi: classeRisposta ? [classeRisposta] : classiDi(card),
                // Stessa regola di addCom: l'esclusione della classe viaggia col
                // fan-out, altrimenti lo studente escluso riceve l'avviso di una
                // card che per lui non esiste.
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
        // Stessa regola di addCom: la conferma arriva dalla promise, non dal click.
        .then(function () {
          if (ctx.setReplyTo) ctx.setReplyTo(null);
          if (ctx.setReplyTesto) ctx.setReplyTesto('');
          if (ctx.showToast) ctx.showToast('Risposta inviata ✓', 'ok');
        })
        // fbSave ha già mostrato l'errore: il testo resta. E l'overlay va tolto,
        // altrimenti la risposta respinta resta appesa al thread per sempre (vedi
        // addCom).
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
      // Cancellazione ottimistica: se Firestore nega, l'overlay va ANNULLATO. Si
      // pota solo quando lo snapshot converge ai valori del patch, e un patch
      // rifiutato non converge mai: senza questo il commento restava sparito
      // dalla card fino al reload, cioè una UI che dice "eliminato" a torto.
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
      // Stessa regola di executeDelRisposta: la scrittura negata deve togliere
      // l'overlay, altrimenti il commento eliminato resta invisibile per sempre.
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
                // notifyAmm è un callback che avvia una promise indipendente e
                // ritorna undefined: il .catch(errAmm) più sotto protegge la
                // promise di addAmmonizione, NON questa. La notifica all'autore
                // è un extra (l'ammonizione è già salvata), quindi il catch è
                // vuoto e commentato: segna la promise come gestita senza
                // duplicare il messaggio d'errore dell'ammonizione.
                .catch(function (e: any) {
                  if (window.SB_DEBUG)
                    console.warn('[ScuolaBoard] ammonizione: notifica all\'autore non riuscita:', e && e.code);
                });
          }
        } catch (e) {}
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
      if (ctx.setShowAmm) ctx.setShowAmm(null);
    },
    // `_currentForm` non si usa più: gli allegati non consumano il MiB della card
    // (vivono in cards/{id}/allegati, un documento per file), quindi non c'è più
    // un budget complessivo da controllare qui. Il parametro resta perché la firma
    // è condivisa con AppProvider e con i test.
    handleAllegatiUpload: function (e: any, _currentForm: any, setForm: any, setAllegatiUploading: any, showToast: any) {
      // DOM lib: e.target.files è FileList → cast esplicito per ottenere File[]
      // (con React any-globale, Array.from() su un valore non tipizzato dà unknown[])
      var files = Array.from((e && e.target && e.target.files) || []) as File[];
      if (!files.length) return;
      setAllegatiUploading(true);
      // Formati, limiti e blocco SVG vivono in src/allegati.ts (fonte unica: da lì
      // deriva anche l'attributo `accept` del picker, che non può più divergere).
      // Il tetto per file resta quello: ogni allegato ha il suo documento da 1 MiB.
      var maxSize = MAX_ALLEGATO_KB * 1024;
      var promises = files.map(function (file) {
        var ext = estensioneDi(file.name);
        // Controllo estensione doppia (es. file.pdf.exe)
        if (haEstensioneDoppia(file.name)) {
          showToast('Nome file non valido (estensione doppia): ' + file.name, 'warn');
          return Promise.resolve(null);
        }
        // MIME ed estensione in OR, non in AND: alcuni browser non dichiarano il tipo
        // dei .md/.htm, quindi va bene che uno solo dei due sia noto. Entrambi sconosciuti
        // ⇒ rifiutato. (La validazione resta comunque di sola UI: vedi rules firestore.txt.)
        if (!mimeConsentito(file.type) && !estensioneConsentita(ext)) {
          showToast('Tipo file non supportato: ' + file.name + ' (' + file.type + ')', 'warn');
          return Promise.resolve(null);
        }
        if (file.size > maxSize) {
          showToast(
            'File ' + file.name + ' troppo grande (max ' + MAX_ALLEGATO_KB + 'KB per Firestore)',
            'warn'
          );
          return Promise.resolve(null);
        }
        // SVG non consentito come allegato: <img>/<object>/<iframe> con
        // data:image/svg+xml eseguono gli script incorporati (stored XSS).
        if (eContenutoPericoloso(file.name, file.type)) {
          showToast('File non consentito per motivi di sicurezza: ' + file.name, 'warn');
          return Promise.resolve(null);
        }
        return new Promise(function (resolve) {
          var reader = new FileReader();
          reader.onloadend = function () {
            resolve({
              id: Date.now() + '_' + Math.random().toString(36).slice(2, 8),
              name: file.name,
              type: file.type,
              size: file.size,
              url: reader.result,
            });
          };
          reader.onerror = function () {
            resolve(null);
          };
          reader.readAsDataURL(file);
        });
      });
      Promise.all(promises).then(function (results: any) {
        var valid = results.filter(function (r: any) {
          return r !== null;
        });
        // Nessun budget complessivo da controllare: il contenuto va in un documento
        // per file (cards/{id}/allegati), non nel documento della card. Resta il
        // tetto per singolo file, già verificato sopra.
        if (valid.length) {
          setForm(function (p: any) {
            return Object.assign({}, p, { allegati: (p.allegati || []).concat(valid) });
          });
        }
        setAllegatiUploading(false);
        e.target.value = '';
      })
        // Se la callback qui sopra lancia (es. un allegato malformato), senza
        // questo `.catch` `setAllegatiUploading(false)`
        // non viene MAI chiamato: lo spinner del pannello allegati resta appeso
        // per sempre e l'unica via d'uscita è ricaricare la pagina. In più la
        // promise derivata resterebbe rifiutata senza gestore (unhandled
        // rejection ⇒ `vitest run` esce con codice 1 anche con tutti i test verdi).
        // NB: qui `e` non è più l'evento DOM ma l'errore, quindi l'input non si
        // tocca: il file picker verrà comunque svuotato al prossimo click.
        .catch(function (err: any) {
          console.error('[ScuolaBoard] handleAllegatiUpload fallito:', (err && err.message) || err);
          setAllegatiUploading(false);
          showToast('Caricamento allegati fallito', 'err');
        });
    },
    // Scritture ottimistiche della card in bacheca: pubblicate qui perché
    // condividono `esitoOttimistico` (annullamento dell'overlay quando Firestore
    // nega) e perché così sono verificabili con i test unitari dei gestori.
    togglePin: togglePin,
    toggleVisibile: toggleVisibile,
    handleRimuoviAllegato: function (allegatoId: any, setForm: any) {
      setForm(function (p: any) {
        var allegati = p.allegati || [];
        return Object.assign({}, p, {
          allegati: allegati.filter(function (a: any) {
            return a.id !== allegatoId;
          }),
        });
      });
    },
  };
}
