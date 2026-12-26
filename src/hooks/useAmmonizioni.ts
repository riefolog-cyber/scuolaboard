// useAmmonizioni.ts · ScuolaBoard · hook di dominio: ammonizioni (stato,
// listener Firestore, modifica/eliminazione). Dipendenze: { user, myName }
import { useState, useEffect, useCallback } from 'react';

var db = window.db;

type AmmDep = { user: any; myName: (_u: any) => string };
type Amm = { id: string; motivazione?: string; modificata?: boolean };

function useAmmonizioni(deps: AmmDep) {
  var user = deps.user;
  var myName = deps.myName;

  // Ammonizioni
  var [ammonizioni, setAmmonizioni] = useState<Amm[]>([]);
  var [ammonizioniMap, setAmmonizioniMap] = useState<Record<string, Amm[]>>({});

  // Listener ammonizioni
  useEffect(
    function () {
      if (!user) {
        setAmmonizioni([]);
        setAmmonizioniMap({});
        return;
      }
      var active = true;
      var u5: (() => void) | null = null;
      if (user.role === 'studente') {
        u5 = db
          .collection('ammonizioni')
          .doc(myName(user))
          .onSnapshot(
            function (doc: any) {
              if (active && doc && doc.exists) {
                setAmmonizioni(doc.data().lista || []);
              }
            },
            function () {
              // Evita errori non gestiti in console se la lettura viene negata o offline.
            }
          );
      } else if (user.role === 'prof') {
        db.collection('ammonizioni')
          .get()
          .then(function (snap: any) {
            if (!active) return;
            var m: Record<string, Amm[]> = {};
            snap.forEach(function (doc: any) {
              m[doc.id] = doc.data().lista || [];
            });
            setAmmonizioniMap(m);
          })
          .catch(function () {});
      }
      return function () {
        active = false;
        if (u5) u5();
      };
    },
    [user]
  );

  var modificaAmm = useCallback(
    function (nome: string, id: string, mot: string) {
      var pulita = String(mot || '').trim().slice(0, 300);
      if (!pulita) return;
      var prevLista = ammonizioniMap[nome] || [];
      var lista = prevLista.map(function (a: Amm) {
        return a.id === id ? Object.assign({}, a, { motivazione: pulita, modificata: true }) : a;
      });
      setAmmonizioniMap(function (prev) {
        return Object.assign({}, prev, { [nome]: lista });
      });
      // Safety-net: in caso di errore Firestore ripristina lo stato precedente e
      // marca la promise come gestita (niente unhandled rejection).
      var p = db
        .collection('ammonizioni')
        .doc(nome)
        .set({ lista: lista, aggiornato: new Date().toISOString() }, { merge: true });
      if (p && typeof p.catch === 'function') {
        p.catch(function (_e: any) {
          setAmmonizioniMap(function (prev) {
            return Object.assign({}, prev, { [nome]: prevLista });
          });
        });
      }
    },
    [ammonizioniMap]
  );

  var eliminaAmm = useCallback(
    function (nome: string, id: string) {
      if (confirm('Eliminare?')) {
        var prevLista = ammonizioniMap[nome] || [];
        var lista = prevLista.filter(function (a: Amm) {
          return a.id !== id;
        });
        setAmmonizioniMap(function (prev) {
          return Object.assign({}, prev, { [nome]: lista });
        });
        var p = db
          .collection('ammonizioni')
          .doc(nome)
          .set({ lista: lista, aggiornato: new Date().toISOString() }, { merge: true });
        if (p && typeof p.catch === 'function') {
          p.catch(function (_e: any) {
            setAmmonizioniMap(function (prev) {
              return Object.assign({}, prev, { [nome]: prevLista });
            });
          });
        }
      }
    },
    [ammonizioniMap]
  );

  return {
    ammonizioni: ammonizioni,
    setAmmonizioni: setAmmonizioni,
    ammonizioniMap: ammonizioniMap,
    setAmmonizioniMap: setAmmonizioniMap,
    modificaAmm: modificaAmm,
    eliminaAmm: eliminaAmm,
  };
}
export default useAmmonizioni;
