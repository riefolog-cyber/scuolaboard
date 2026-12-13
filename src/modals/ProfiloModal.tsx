// ProfiloModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { haVotato } from '../sondaggi.ts';
import { urlImmagineSicura } from '../utils/format.ts';
import ModalShell from './ModalShell.tsx';

function ProfiloModal(props: any) {
  if (!props.showProfilo || props.isProf) return null;
  var user = props.user;
  var cards = props.cards || [];
  var preferiti = props.preferiti || [];
  var setShowProfilo = props.setShowProfilo;
  var myName = props.myName;
  function c(n: any) {
    return n || 0;
  }
  var vn = myName(user);
  var mieCard = cards.filter(function (c: any) {
    return !c.proposta && c.visibile !== false;
  });
  var meiCommenti = 0;
  mieCard.forEach(function (c: any) {
    (c.commenti || []).forEach(function (cm: any) {
      if (cm.autore === vn) meiCommenti++;
      (cm.risposte || []).forEach(function (r: any) {
        if (r.autore === vn) meiCommenti++;
      });
    });
  });
  var meiLike = mieCard.filter(function (c: any) {
    return (c.likesBy || []).indexOf(vn) >= 0;
  }).length;
  var meiVoti = mieCard.filter(function (c: any) {
    // `haVotato` (sondaggi.ts): con un'opzione senza `voti` questa `some`
    // lanciava al RENDER, quindi il profilo non si apriva e l'ErrorBoundary
    // mostrava «Qualcosa è andato storto» al posto dell'intera app.
    return (
      Array.isArray(c.opzioni) &&
      c.opzioni.some(function (o: any) {
        return haVotato(o, vn);
      })
    );
  }).length;
  var meiPref = preferiti.length;
  var totCard = mieCard.length;
  var pctComm = totCard > 0 ? Math.round((meiCommenti / totCard) * 10) / 10 : 0;
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowProfilo(false);
      }}
      ariaLabel="Profilo studente"
      maxWidth={380}
      zIndex={400}
      style={{ padding: 28 }}
    >
          {
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              {urlImmagineSicura(user.photoURL) && (
                <img
                  src={urlImmagineSicura(user.photoURL)}
                  alt=""
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    border: '3px solid rgba(var(--c-primary-rgb),.5)',
                    marginBottom: 10,
                    display: 'block',
                    margin: '0 auto 10px',
                  }}
                />
              )}
              {<div style={{ fontWeight: 800, color: 'var(--sb-text-1)', fontSize: 17 }}>{user.nome + ' ' + user.cognome}</div>}
              {/* Solo la classe dell'ANNO SELEZIONATO (props.classeCorrente):
                  il campo piatto legacy mostrava la classe di un altro anno. */}
              {props.classeCorrente && (
                <span
                  style={{
                    background: 'var(--sb-primary-soft-bg)',
                    color: 'var(--sb-primary-fg)',
                    border: '1px solid var(--sb-primary-soft-border)',
                    borderRadius: 999,
                    padding: '2px 11px',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {props.classeCorrente}
                </span>
              )}
            </div>
          }
          {
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {[
                { v: c(meiCommenti), l: 'Commenti scritti', i: '💬', c: 'var(--sb-primary-fg)' },
                { v: c(meiLike), l: 'Like dati', i: '👍', c: 'var(--sb-info-fg)' },
                { v: c(meiVoti), l: 'Sondaggi votati', i: '🗳️', c: 'var(--sb-success-fg)' },
                { v: c(meiPref), l: 'Preferiti', i: '★', c: 'var(--sb-warn-fg)' },
              ].map(function (s: any) {
                return (
                  <div
                    key={s.l}
                    style={{
                      background: 'var(--sb-bubble)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 14,
                      padding: '12px 14px',
                      textAlign: 'center',
                    }}
                  >
                    {<div style={{ fontSize: 26, fontWeight: 800, color: s.c, fontVariantNumeric: 'tabular-nums' }}>{s.v}</div>}
                    {
                      <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginTop: 2 }}>
                        {s.i + ' ' + s.l}
                      </div>
                    }
                  </div>
                );
              })}
            </div>
          }
          {meiCommenti > 0 && (
            <div
              style={{
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 14,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--sb-text-2)',
              }}
            >
              Media di {<span style={{ color: 'var(--sb-primary-fg)', fontWeight: 800 }}>{pctComm}</span>} commenti per card
            </div>
          )}
          {
            <button
              onClick={function () {
                setShowProfilo(false);
              }}
              style={{
                width: '100%',
                padding: 11,
                background: 'var(--sb-accent-grad)',
                color: '#fff',
                border: 'none',
                borderRadius: 11,
                fontSize: 14,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Chiudi
            </button>
          }
    </ModalShell>
  );
}

export default ProfiloModal;
