// useCardLifecycle.ts · ScuolaBoard · Hook estratto da AppProvider per ciclo di vita card e import backup JSON.
import type { MutableRefObject } from 'react';
import { copiaAllegati } from '../allegati-card-servizio.ts';
import { caricaImmagini, copiaImmagini } from '../immagini-card-servizio.ts';
import { conAnnuncioInCoda } from '../avvisi-classe.ts';
import { senzaClasse } from '../card-classi.ts';
import {
  buildCopiaAnno,
  buildDuplicaCopia,
  buildEditForm,
  notifyProposalAuthor,
} from '../app-provider-helpers.ts';
import { buildCardDaBackup, type BackupImportCard } from '../utils/backup-anno.ts';

export interface UseCardLifecycleDeps {
  db: any;
  cards: any[];
  nextOrd: MutableRefObject<number>;
  annoScolastico: string;
  user: any;
  isProf: boolean;
  myName: (_u: any) => string;
  modals: any;
  duplicaClassi: string[];
  setDuplicaClassi: (_v: string[]) => void;
  copiaAnnoTarget: string;
  setCopiaAnnoTarget: (_v: string) => void;
  showCard: any;
  setShowCard: (_c: any) => void;
  setEditMode: (_c: any) => void;
  setForm: (_f: any) => void;
  setRifiutaInput: (_v: string) => void;
  normalizeLinks: (_c: any) => any[];
  fbSave: (_card: any) => Promise<any>;
  showToast: (_msg: string, _type?: string) => void;
  eseguiAnnuncio: (_card: any) => Promise<any>;
  mostraEsitoAnnuncio: (_esito: any) => void;
}

export interface UseCardLifecycleResult {
  apriDuplica: (_card: any, _e: any) => void;
  confermaDuplica: () => void;
  confermaCopiaAnno: () => void;
  editCard: (_card: any) => void;
  delCard: (_id: any) => void;
  togliDaClasse: (_id: any, _classe: string) => void;
  appCard: (_id: any) => void;
  appCards: (_ids: any[]) => void;
  rifiutaConMot: (_id: any, _mot: any) => void;
  importaBackupCards: (_items: BackupImportCard[]) => Promise<{ importate: number; errori: number }>;
}

export function useCardLifecycle(deps: UseCardLifecycleDeps): UseCardLifecycleResult {
  var db = deps.db;
  var cards = deps.cards;
  var nextOrd = deps.nextOrd;
  var modals = deps.modals;
  var duplicaClassi = deps.duplicaClassi;
  var setDuplicaClassi = deps.setDuplicaClassi;
  var copiaAnnoTarget = deps.copiaAnnoTarget;
  var setCopiaAnnoTarget = deps.setCopiaAnnoTarget;
  var showCard = deps.showCard;
  var setShowCard = deps.setShowCard;
  var setEditMode = deps.setEditMode;
  var setForm = deps.setForm;
  var setRifiutaInput = deps.setRifiutaInput;
  var normalizeLinks = deps.normalizeLinks;
  var fbSave = deps.fbSave;
  var showToast = deps.showToast;
  var eseguiAnnuncio = deps.eseguiAnnuncio;
  var mostraEsitoAnnuncio = deps.mostraEsitoAnnuncio;

  function apriDuplica(card: any, e: any) {
    e.stopPropagation();
    modals.setShowDuplica(card);
    setDuplicaClassi([]);
  }

  function confermaDuplica() {
    if (!modals.showDuplica || !duplicaClassi.length) return;
    var sorgente = modals.showDuplica;
    duplicaClassi.forEach(function (cl) {
      var newId = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      var copia = buildDuplicaCopia(sorgente, cl, newId, nextOrd.current++);
      Promise.all([
        copiaAllegati(sorgente.id, newId, sorgente.allegati),
        copiaImmagini(sorgente.id, newId, sorgente),
      ])
        .then(function (ris: any[]) {
          var esito = ris[0];
          var imgEsito = ris[1];
          var extraImg =
            imgEsito && imgEsito.ok && (imgEsito.copertinaId || (imgEsito.immaginiMeta || []).length)
              ? { copertina: null, copertinaId: imgEsito.copertinaId, immagini: imgEsito.immaginiMeta }
              : {};
          var finale = Object.assign({}, copia, extraImg, { allegati: esito.ok ? esito.allegati : [] });
          if (!esito.ok && (sorgente.allegati || []).length) {
            showToast(
              'Copia salvata senza allegati: ' + (esito.motivo || 'non è stato possibile copiare i file'),
              'warn'
            );
          }
          return fbSave(finale);
        })
        // fbSave mostra già il toast d'errore: il catch evita unhandled rejection.
        .catch(function () {});
    });
    modals.setShowDuplica(null);
    setDuplicaClassi([]);
  }

  function confermaCopiaAnno() {
    if (!modals.showCopiaAnno || !copiaAnnoTarget) return;
    var sorgente = modals.showCopiaAnno;
    var newId = Date.now() + '_ca_' + Math.random().toString(36).slice(2, 5);
    var copia = buildCopiaAnno(sorgente, newId, nextOrd.current++, copiaAnnoTarget);
    Promise.all([
      copiaAllegati(sorgente.id, newId, sorgente.allegati),
      copiaImmagini(sorgente.id, newId, sorgente),
    ])
      .then(function (ris: any[]) {
        var esito = ris[0];
        var imgEsito = ris[1];
        var extraImg =
          imgEsito && imgEsito.ok && (imgEsito.copertinaId || (imgEsito.immaginiMeta || []).length)
            ? { copertina: null, copertinaId: imgEsito.copertinaId, immagini: imgEsito.immaginiMeta }
            : {};
        var finale = Object.assign({}, copia, extraImg, { allegati: esito.ok ? esito.allegati : [] });
        if (!esito.ok && (sorgente.allegati || []).length) {
          showToast(
            'Card copiata senza allegati: ' + (esito.motivo || 'non è stato possibile copiare i file'),
            'warn'
          );
        }
        return fbSave(finale).then(function () {
          showToast("Card copiata nell'anno " + copiaAnnoTarget, 'ok');
        });
      })
      .catch(function () {});
    modals.setShowCopiaAnno(null);
    setCopiaAnnoTarget('');
  }

  function editCard(card: any) {
    setShowCard(null);
    setEditMode(card);
    setForm(buildEditForm(card, normalizeLinks));
    var mancaCover = !!(card && card.copertinaId && !card.copertina);
    var mancaGalleria = !!((card && card.immagini) || []).some(function (x: any) {
      return x && !x.url && x.id;
    });
    if (card && card.id != null && (mancaCover || mancaGalleria)) {
      caricaImmagini(card.id)
        .then(function (lette) {
          if (!lette.copertina && !Object.keys(lette.mappa || {}).length) return;
          setForm(function (prev: any) {
            if (!prev) return prev;
            var nextImm = (prev.immagini || []).map(function (x: any) {
              if (!x || x.url || !x.id) return x;
              var u = lette.mappa[String(x.id)];
              return u ? Object.assign({}, x, { url: u }) : x;
            });
            return Object.assign({}, prev, {
              copertina: prev.copertina || lette.copertina || null,
              immagini: nextImm,
            });
          });
        })
        // caricaImmagini non rigetta mai: il catch marca la catena come gestita.
        .catch(function () {});
    }
    modals.setShowModal(true);
  }

  function delCard(id: any) {
    modals.setConfirmDel({ type: 'card', id: id });
  }

  function togliDaClasse(id: any, classe: string) {
    var card = cards.find(function (c: any) {
      return String(c.id) === String(id);
    });
    if (!card || !classe) return;
    var patch: any = senzaClasse(card, classe);
    fbSave(Object.assign({}, card, patch))
      .then(function () {
        showToast('Card tolta da ' + classe + ' ✓', 'ok');
        if (showCard && String(showCard.id) === String(id)) {
          setShowCard(Object.assign({}, showCard, patch));
        }
      })
      .catch(function (e: any) {
        console.error('[ScuolaBoard] togliDaClasse:', e && e.code);
      });
  }

  function appCard(id: any) {
    var c = cards.find(function (x: any) {
      return x.id === id;
    });
    if (c) {
      var approvata = conAnnuncioInCoda(Object.assign({}, c, { proposta: false, visibile: true }));
      fbSave(approvata)
        .then(function () {
          notifyProposalAuthor(db, c, 'Proposta approvata: ' + c.titolo);
          // eseguiAnnuncio non rigetta (gestisce gli esiti interni): il catch marca la catena come gestita.
          eseguiAnnuncio(approvata).then(mostraEsitoAnnuncio).catch(function () {});
          showToast('Proposta approvata ✓', 'ok');
        })
        // fbSave ha già mostrato il toast d'errore; niente falso successo.
        .catch(function () {});
    }
  }

  function appCards(ids: any[]) {
    if (!Array.isArray(ids) || !ids.length) return;
    var ops: Promise<boolean>[] = [];
    ids.forEach(function (id: any) {
      var c = cards.find(function (x: any) {
        return x.id === id && x.proposta === true;
      });
      if (!c) return;
      var approvata = conAnnuncioInCoda(Object.assign({}, c, { proposta: false, visibile: true }));
      var p = fbSave(approvata)
        .then(function () {
          notifyProposalAuthor(db, c, 'Proposta approvata: ' + c.titolo);
          // eseguiAnnuncio non rigetta (gestisce gli esiti interni): il catch marca la catena come gestita.
          eseguiAnnuncio(approvata).then(mostraEsitoAnnuncio).catch(function () {});
          return true;
        })
        // fbSave ha già mostrato il toast d'errore; il conteggio finale esclude le fallite.
        .catch(function () {
          return false;
        });
      ops.push(p);
    });
    if (ops.length > 0) {
      Promise.all(ops)
        .then(function (esiti) {
          var ok = esiti.filter(Boolean).length;
          if (ok > 0) {
            showToast(ok === 1 ? 'Proposta approvata ✓' : ok + ' proposte approvate ✓', 'ok');
          }
        })
        .catch(function () {});
    }
  }

  function rifiutaConMot(id: any, mot: any) {
    var c = cards.find(function (x: any) {
      return x.id === id;
    });
    if (!c) {
      modals.setShowRifiutaModal(null);
      setRifiutaInput('');
      return;
    }
    fbSave(Object.assign({}, c, { proposta: 'rifiutata', motivazioneRifiuto: mot || '' }))
      .then(function () {
        notifyProposalAuthor(db, c, 'Proposta rifiutata: ' + c.titolo + (mot ? ' (' + mot + ')' : ''));
        modals.setShowRifiutaModal(null);
        setRifiutaInput('');
        showToast('Proposta rifiutata', 'warn');
      })
      // fbSave ha già mostrato il toast d'errore: la modale resta aperta per non perdere la motivazione.
      .catch(function () {});
  }

  async function importaBackupCards(items: BackupImportCard[]): Promise<{ importate: number; errori: number }> {
    if (!deps.isProf || !Array.isArray(items) || !items.length) return { importate: 0, errori: 0 };
    var autore = deps.myName(deps.user) || 'Prof';
    var importate = 0;
    var errori = 0;
    for (var i = 0; i < items.length; i++) {
      var newId = Date.now() + '_imp_' + i + '_' + Math.random().toString(36).slice(2, 6);
      var card = buildCardDaBackup(items[i], {
        id: newId,
        ordine: nextOrd.current++,
        anno: deps.annoScolastico,
        autore: autore,
      });
      try {
        await fbSave(card);
        importate++;
      } catch (_e) {
        errori++;
      }
    }
    if (importate > 0 && errori === 0) {
      showToast('📥 Importate ' + importate + ' card (nascoste, nessun avviso inviato)', 'ok');
    } else if (importate > 0 && errori > 0) {
      showToast('Importate ' + importate + ' card (' + errori + ' errori)', 'warn');
    } else {
      showToast('Importazione non riuscita', 'err');
    }
    return { importate: importate, errori: errori };
  }

  return {
    apriDuplica: apriDuplica,
    confermaDuplica: confermaDuplica,
    confermaCopiaAnno: confermaCopiaAnno,
    editCard: editCard,
    delCard: delCard,
    togliDaClasse: togliDaClasse,
    appCard: appCard,
    appCards: appCards,
    rifiutaConMot: rifiutaConMot,
    importaBackupCards: importaBackupCards,
  };
}

export default useCardLifecycle;
