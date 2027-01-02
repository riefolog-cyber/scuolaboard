// hooks/useCardSave.ts · ScuolaBoard · logica di creazione/modifica card estratta da AppProvider.
// Gestisce guard dimensione (1 MiB), allegati in sottocollezione, immagini full-size in
// sottocollezione (P0-1 con fallback inline pre-pubblicazione rules) e avvio annuncio classe.
import { salvaAllegati, eliminaAllegati, metadati } from '../allegati-card-servizio.ts';
import { salvaImmagini, eliminaImmagini } from '../immagini-card-servizio.ts';
import { conAnnuncioInCoda } from '../avvisi-classe.ts';
import {
  buildOpzioni,
  buildQuizDomande,
  cleanLinks,
  cleanImmagini,
  buildEditCard,
  buildNewCard,
  cardJsonSize,
  CARD_SIZE_LIMIT,
} from '../app-provider-helpers.ts';

export interface UseCardSaveDeps {
  form: any;
  setForm: (_v: any) => void;
  form0: any;
  user: any;
  isProf: boolean;
  editMode: any;
  setEditMode: (_v: any) => void;
  classeCorrente: string | null;
  annoScolastico: string;
  nextOrd: { current: number };
  myName: (_u: any) => string;
  fbSave: (_card: any) => Promise<any>;
  showToast: (_msg: string, _kind?: string) => void;
  setShowModal: (_v: boolean) => void;
  setBozzaAttiva: (_v: boolean) => void;
  ritentativi: { esegui: (_card: any) => Promise<any> };
  mostraEsitoAnnuncio: (_esito: any) => void;
}

export function useCardSave(deps: UseCardSaveDeps) {
  function addCard() {
    var {
      form,
      setForm,
      form0,
      user,
      isProf,
      editMode,
      setEditMode,
      classeCorrente,
      annoScolastico,
      nextOrd,
      myName,
      fbSave,
      showToast,
      setShowModal,
      setBozzaAttiva,
      ritentativi,
      mostraEsitoAnnuncio,
    } = deps;
    if (!form.titolo.trim() || !user) return;
    var opzioni = buildOpzioni(form);
    var quizDomande = buildQuizDomande(form);
    var links = cleanLinks(form);
    var immagini = cleanImmagini(form);
    var SB = window.SB || {};

    function guardSize(card: any): boolean {
      var size = cardJsonSize(card);
      if (size > CARD_SIZE_LIMIT) {
        showToast(
          'Card troppo grande (' +
            Math.round(size / 1024) +
            'KB, max ~' +
            Math.round(CARD_SIZE_LIMIT / 1024) +
            'KB): riduci le immagini',
          'err'
        );
        return false;
      }
      return true;
    }

    function soloMetadati(card: any) {
      return Object.assign({}, card, {
        allegati: (card.allegati || []).map(function (al: any) {
          return metadati(al);
        }),
      });
    }

    function salvaConAllegati(card: any, precedenti: any[] | null, immaginiPrecedenti?: any[] | null) {
      return salvaAllegati(card.id, card.allegati || []).then(function (esito: any) {
        if (!esito.ok) {
          var motivo = esito.motivo || 'motivo non noto';
          console.warn('[ScuolaBoard] allegati non salvati:', motivo);
          showToast('Allegati non salvati: ' + motivo + '. La card non è stata salvata.', 'err');
          return null;
        }
        var promessaImm = isProf
          ? salvaImmagini(card.id, { copertina: card.copertina, immagini: card.immagini })
          : Promise.resolve({ ok: false, copertinaId: null, immaginiMeta: [], codice: 'studente' });
        return promessaImm.then(function (imgEsito: any) {
          var cardFinale: any = Object.assign({}, card, { allegati: esito.allegati });
          var imgRimossi: string[] = [];
          if (
            imgEsito &&
            imgEsito.ok &&
            (imgEsito.copertinaId ||
              (imgEsito.immaginiMeta || []).some(function (x: any) {
                return x && !x.url && x.id;
              }))
          ) {
            cardFinale.copertina = null;
            cardFinale.copertinaId = imgEsito.copertinaId;
            cardFinale.immagini = imgEsito.immaginiMeta;
            imgRimossi = (immaginiPrecedenti || [])
              .filter(function (im: any) {
                return (
                  im &&
                  im.id &&
                  !imgEsito.immaginiMeta.some(function (n: any) {
                    return String(n.id) === String(im.id);
                  })
                );
              })
              .map(function (im: any) {
                return String(im.id);
              });
          } else if (
            imgEsito &&
            !imgEsito.ok &&
            imgEsito.codice &&
            imgEsito.codice !== 'studente' &&
            imgEsito.codice !== 'unsupported' &&
            imgEsito.codice !== 'no-db'
          ) {
            console.warn(
              '[ScuolaBoard] immagini in sottocollezione non salvate, uso fallback inline:',
              imgEsito.motivo || imgEsito.codice
            );
          }
          var rimossi = (precedenti || [])
            .filter(function (al: any) {
              return (
                al &&
                al.id &&
                !esito.allegati.some(function (n: any) {
                  return String(n.id) === String(al.id);
                })
              );
            })
            .map(function (al: any) {
              return al.id;
            });
          return fbSave(cardFinale).then(function () {
            if (rimossi.length) eliminaAllegati(card.id, rimossi).catch(function () {});
            if (imgRimossi.length) eliminaImmagini(card.id, imgRimossi).catch(function () {});
            return cardFinale;
          });
        });
      });
    }

    if (editMode) {
      var c = buildEditCard(editMode, form, links, immagini, opzioni, quizDomande);
      if (!guardSize(soloMetadati(c))) return;
      salvaConAllegati(c, editMode.allegati, editMode.immagini)
        .then(function (finale: any) {
          if (!finale) return;
          setEditMode(null);
          setShowModal(false);
          showToast('Card aggiornata ✓', 'ok');
        })
        // fbSave ha già mostrato il toast d'errore: il catch marca la catena come gestita.
        .catch(function () {});
    } else {
      var newCard = buildNewCard({
        form: form,
        myName: myName,
        user: user,
        isProf: isProf,
        classeCorrente: classeCorrente,
        annoScolastico: annoScolastico,
        ordine: nextOrd.current,
        opzioni: opzioni,
        quizDomande: quizDomande,
        links: links,
        immagini: immagini,
      });
      if (!guardSize(soloMetadati(newCard))) return;
      if (isProf) newCard = conAnnuncioInCoda(newCard);
      nextOrd.current++;
      salvaConAllegati(newCard, null)
        .then(function (finale: any) {
          if (!finale) return;
          try {
            if (user && user.uid && SB.LS && SB.LS.draft) SB.LS.draft.rm(user.uid);
            setBozzaAttiva(false);
          } catch (e) {}
          if (isProf) ritentativi.esegui(finale).then(mostraEsitoAnnuncio).catch(function () {});
          setShowModal(false);
          setForm(Object.assign({}, form0));
          showToast(isProf ? 'Card pubblicata ✓' : 'Proposta inviata al prof ✓', 'ok');
        })
        // fbSave/ritentativi gestiscono già gli errori: il catch evita unhandled rejection.
        .catch(function () {});
    }
  }

  return { addCard: addCard };
}
