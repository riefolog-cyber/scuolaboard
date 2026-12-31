// useAvvisiClasse.ts · ScuolaBoard · Hook estratto da AppProvider per ritentativi e recupero annunci di classe.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import {
  annunciInSospeso,
  annunciaClasse,
  avvisiDaRecuperare,
  confermaAnnunci,
  confermaAnnuncio,
  confermaRecupero,
  creaRitentativiAvvisi,
} from '../avvisi-classe.ts';

export interface UseAvvisiClasseDeps {
  isProf: boolean;
  user: any;
  annoScolastico: string;
  cards: any[];
  cardsHookRef: MutableRefObject<{ cards: any[] }>;
  liveRef: MutableRefObject<{ annoScolastico: string; user: any }>;
  showToast: (_msg: string, _type?: string) => void;
}

export interface UseAvvisiClasseResult {
  mostraEsitoAnnuncio: (_esito: any) => void;
  riprovaAnnuncio: (_card: any) => void;
  riprovaTuttiAnnunci: () => void;
  eseguiAnnuncio: (_card: any) => Promise<any>;
  annunciSospesiDaRiprovare: any[];
  segnaleAnnunci: number;
}

export function useAvvisiClasse(deps: UseAvvisiClasseDeps): UseAvvisiClasseResult {
  var isProf = deps.isProf;
  var user = deps.user;
  var annoScolastico = deps.annoScolastico;
  var cards = deps.cards;
  var cardsHookRef = deps.cardsHookRef;
  var liveRef = deps.liveRef;
  var showToast = deps.showToast;

  var ritentativiRef = useRef<any>(null);
  if (!ritentativiRef.current) {
    ritentativiRef.current = creaRitentativiAvvisi({
      annuncia: function (card: any, forza: boolean) {
        return annunciaClasse({
          card: card,
          anno: card.annoScolastico || liveRef.current.annoScolastico,
          excludeUid: liveRef.current.user && liveRef.current.user.uid,
          forza: forza,
        });
      },
      cardCorrente: function (id: string) {
        var lista: any[] = (cardsHookRef.current.cards as any[]) || [];
        return lista.filter(function (c: any) {
          return String(c.id) === id;
        })[0];
      },
      onRecuperato: function (_card: any, esito: any) {
        var fb = confermaRecupero(esito);
        if (fb) showToast(fb.msg, fb.type);
      },
    });
  }
  var ritentativi = ritentativiRef.current;

  useEffect(
    function () {
      if (!isProf || !user || !user.uid) {
        ritentativi.ferma();
      }
      return function () {
        ritentativi.ferma();
      };
    },
    [ritentativi, isProf, user && user.uid]
  );

  function mostraEsitoAnnuncio(esito: any) {
    var fb = confermaAnnuncio(esito);
    if (fb) showToast(fb.msg, fb.type);
  }

  function riprovaAnnuncio(card: any) {
    if (!isProf || !card) return;
    // ritentativi.esegui non rigetta; il catch chiude la catena per regola AGENTS.
    ritentativi.esegui(card, { forza: true, riparti: true }).then(mostraEsitoAnnuncio).catch(function () {});
  }

  function riprovaTuttiAnnunci() {
    if (!isProf) return;
    var sospesi = annunciInSospeso(cards, Date.now());
    if (!sospesi.length) return;
    Promise.all(
      sospesi.map(function (c: any) {
        return ritentativi.esegui(c, { forza: true, riparti: true });
      })
    )
      .then(function (esiti: any) {
        var fb = confermaAnnunci(esiti);
        if (fb) showToast(fb.msg, fb.type);
      })
      // ritentativi.esegui non rigetta; il catch chiude la catena per regola AGENTS.
      .catch(function () {});
  }

  function eseguiAnnuncio(card: any) {
    return ritentativi.esegui(card);
  }

  useEffect(
    function () {
      if (!isProf || !user || !user.uid) return;
      if (!cards || !cards.length) return;
      avvisiDaRecuperare(cards, annoScolastico, Date.now()).forEach(function (c: any) {
        ritentativi.esegui(c);
      });
    },
    [isProf, user && user.uid, annoScolastico, cards]
  );

  var [tickSospesi, setTickSospesi] = useState(0);
  var haAnnunciPendenti = (cards || []).some(function (c: any) {
    return !!c && c.avvisiPendenti === true;
  });
  useEffect(
    function () {
      if (!haAnnunciPendenti) return undefined;
      var t = setInterval(function () {
        setTickSospesi(function (n) {
          return n + 1;
        });
      }, 30000);
      return function () {
        clearInterval(t);
      };
    },
    [haAnnunciPendenti]
  );

  var annunciSospesiDaRiprovare = useMemo(
    function () {
      return annunciInSospeso(cards, Date.now());
    },
    [cards, tickSospesi]
  );

  var segnaleAnnunci = haAnnunciPendenti ? tickSospesi : 0;

  return {
    mostraEsitoAnnuncio: mostraEsitoAnnuncio,
    riprovaAnnuncio: riprovaAnnuncio,
    riprovaTuttiAnnunci: riprovaTuttiAnnunci,
    eseguiAnnuncio: eseguiAnnuncio,
    annunciSospesiDaRiprovare: annunciSospesiDaRiprovare,
    segnaleAnnunci: segnaleAnnunci,
  };
}

export default useAvvisiClasse;
