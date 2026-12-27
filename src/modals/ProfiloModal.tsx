// ProfiloModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { useMemo } from 'react';
import { haVotato } from '../sondaggi.ts';
import { visibileAClasse } from '../card-classi.ts';
import { scaricaScadenzeIcs } from '../utils/ical.ts';
import { urlImmagineSicura } from '../utils/format.ts';
import ModalShell from './ModalShell.tsx';

function ProfiloModal(props: any) {
  var aperto = !!(props.showProfilo && !props.isProf);
  var user = props.user;
  var cards = props.cards || [];
  var preferiti = props.preferiti || [];
  var quizRisposte = Array.isArray(props.quizRisposte) ? props.quizRisposte : [];
  var setShowProfilo = props.setShowProfilo;
  var myName = props.myName;
  function c(n: any) {
    return n || 0;
  }
  var statistiche = useMemo(
    function () {
      if (!aperto || !user || typeof myName !== 'function') {
        return {
          meiCommenti: 0,
          meiLike: 0,
          meiVoti: 0,
          meiPref: 0,
          pctComm: 0,
          quizSvolti: 0,
          mediaQuizPct: null as number | null,
          prossimeScadenze: [] as any[],
          sondaggiDaVotare: 0,
          quizDaCompletare: [] as any[],
        };
      }
      var vn = myName(user);
      var mieCard = cards.filter(function (cd: any) {
        return !cd.proposta && cd.visibile !== false;
      });
      var cardClasse = props.classeCorrente
        ? mieCard.filter(function (cd: any) {
            return visibileAClasse(cd, props.classeCorrente);
          })
        : mieCard;
      var cardClasseIds = new Set(
        cardClasse.map(function (cd: any) {
          return String(cd.id);
        })
      );
      var meiCommenti = 0;
      cardClasse.forEach(function (cd: any) {
        (cd.commenti || []).forEach(function (cm: any) {
          if (cm.autore === vn) meiCommenti++;
          (cm.risposte || []).forEach(function (r: any) {
            if (r.autore === vn) meiCommenti++;
          });
        });
      });
      var meiLike = cardClasse.filter(function (cd: any) {
        return (cd.likesBy || []).indexOf(vn) >= 0;
      }).length;
      var meiVoti = cardClasse.filter(function (cd: any) {
        return (
          Array.isArray(cd.opzioni) &&
          cd.opzioni.some(function (o: any) {
            return haVotato(o, vn);
          })
        );
      }).length;
      var now = Date.now();
      var prossimeScadenze = cardClasse
        .map(function (cd: any) {
          var ts = cd.scadenza ? new Date(cd.scadenza).getTime() : NaN;
          return { cd: cd, ts: ts };
        })
        .filter(function (x: any) {
          return !isNaN(x.ts) && x.ts >= now;
        })
        .sort(function (a: any, b: any) {
          return a.ts - b.ts;
        })
        .slice(0, 3)
        .map(function (x: any) {
          return x.cd;
        });
      var sondaggiDaVotare = cardClasse.filter(function (cd: any) {
        return (
          cd.tipo === 'sondaggio' &&
          Array.isArray(cd.opzioni) &&
          cd.opzioni.length > 0 &&
          !cd.opzioni.some(function (o: any) {
            return haVotato(o, vn);
          })
        );
      }).length;
      var mieRisposteQuiz = quizRisposte.filter(function (r: any) {
        if (!r || r.studente !== vn) return false;
        return cardClasseIds.size === 0 ? true : cardClasseIds.has(String(r.cardId));
      });
      var quizSvoltiIds = new Set(
        mieRisposteQuiz.map(function (r: any) {
          return String(r.cardId);
        })
      );
      var quizDaCompletare = cardClasse
        .filter(function (cd: any) {
          var isQuiz = cd.tipo === 'quiz' || (Array.isArray(cd.quizDomande) && cd.quizDomande.length > 0);
          return isQuiz && !quizSvoltiIds.has(String(cd.id));
        })
        .slice(0, 3);
      var quizSvolti = mieRisposteQuiz.length;
      var mediaQuizPct =
        quizSvolti > 0
          ? Math.round(
              mieRisposteQuiz.reduce(function (acc: number, r: any) {
                return acc + (r.punteggio && typeof r.punteggio.pct === 'number' ? r.punteggio.pct : 0);
              }, 0) / quizSvolti
            )
          : null;
      var totCard = cardClasse.length;
      var pctComm = totCard > 0 ? Math.round((meiCommenti / totCard) * 10) / 10 : 0;
      return {
        meiCommenti: meiCommenti,
        meiLike: meiLike,
        meiVoti: meiVoti,
        meiPref: preferiti.length,
        pctComm: pctComm,
        quizSvolti: quizSvolti,
        mediaQuizPct: mediaQuizPct,
        prossimeScadenze: prossimeScadenze,
        sondaggiDaVotare: sondaggiDaVotare,
        quizDaCompletare: quizDaCompletare,
      };
    },
    [aperto, user, cards, preferiti.length, myName, quizRisposte, props.classeCorrente]
  );
  if (!aperto) return null;
  var meiCommenti = statistiche.meiCommenti;
  var meiLike = statistiche.meiLike;
  var meiVoti = statistiche.meiVoti;
  var meiPref = statistiche.meiPref;
  var pctComm = statistiche.pctComm;
  var quizSvolti = statistiche.quizSvolti;
  var mediaQuizPct = statistiche.mediaQuizPct;
  var prossimeScadenze = statistiche.prossimeScadenze;
  var sondaggiDaVotare = statistiche.sondaggiDaVotare;
  var quizDaCompletare = statistiche.quizDaCompletare;
  var safePhotoUrl = urlImmagineSicura(user && user.photoURL);
  var nomeCompleto =
    [user && user.nome, user && user.cognome].filter(Boolean).join(' ') ||
    (typeof myName === 'function' ? myName(user) : 'Studente');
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
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        {safePhotoUrl && (
          <img
            src={safePhotoUrl}
            alt=""
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              border: '3px solid rgba(var(--c-primary-rgb),.5)',
              display: 'block',
              margin: '0 auto 10px',
            }}
          />
        )}
        <div style={{ fontWeight: 800, color: 'var(--sb-text-1)', fontSize: 17 }}>{nomeCompleto}</div>
        {/* Solo la classe dell'ANNO SELEZIONATO (props.classeCorrente):
            il campo piatto legacy mostrava la classe di un altro anno. */}
        {props.classeCorrente && (
          <span
            style={{
              background: 'var(--sb-primary-soft-bg)',
              color: 'var(--sb-primary-fg)',
              border: '1px solid var(--sb-primary-soft-border)',
              borderRadius: 6,
              padding: '2px 11px',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {props.classeCorrente}
          </span>
        )}
      </div>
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
                      borderRadius: 8,
                      padding: '12px 14px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 26, fontWeight: 800, color: s.c, fontVariantNumeric: 'tabular-nums' }}>{s.v}</div>
                    <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginTop: 2 }}>
                      {s.i + ' ' + s.l}
                    </div>
                  </div>
                );
              })}
            </div>
          {meiCommenti > 0 && (
            <div
              style={{
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 8,
                padding: '10px 14px',
                marginBottom: quizSvolti > 0 ? 10 : 14,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--sb-text-2)',
              }}
            >
              Media di <span style={{ color: 'var(--sb-primary-fg)', fontWeight: 800 }}>{pctComm}</span> commenti per card
            </div>
          )}
          {quizSvolti > 0 && (
            <div
              style={{
                background: 'var(--sb-success-soft-bg)',
                border: '1px solid var(--sb-success-soft-border)',
                borderRadius: 8,
                padding: '10px 14px',
                marginBottom: 14,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--sb-text-2)',
              }}
            >
              {'🧩 Quiz completati: '}
              <strong style={{ color: 'var(--sb-success-fg)' }}>{quizSvolti}</strong>
              {' · Media: '}
              <strong style={{ color: 'var(--sb-success-fg)' }}>{mediaQuizPct + '%'}</strong>
            </div>
          )}
          {sondaggiDaVotare > 0 && (
            <div
              style={{
                background: 'var(--sb-warn-soft-bg)',
                border: '1px solid var(--sb-warn-soft-border)',
                borderRadius: 8,
                padding: '9px 14px',
                marginBottom: prossimeScadenze.length > 0 ? 10 : 14,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--sb-warn-fg)',
                fontWeight: 700,
              }}
            >
              {'🗳️ ' +
                sondaggiDaVotare +
                (sondaggiDaVotare === 1 ? ' sondaggio ancora da votare' : ' sondaggi ancora da votare')}
            </div>
          )}
          {quizDaCompletare.length > 0 && (
            <div
              style={{
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 10,
                padding: '10px 12px',
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--sb-primary-fg)', marginBottom: 8 }}>
                {'🧩 Quiz da completare (' + quizDaCompletare.length + ')'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {quizDaCompletare.map(function (cd: any) {
                  return (
                    <button
                      type="button"
                      key={cd.id}
                      onClick={function () {
                        setShowProfilo(false);
                        if (typeof props.openCard === 'function') props.openCard(cd);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '6px 9px',
                        borderRadius: 6,
                        border: '1px solid var(--sb-line-strong)',
                        background: 'var(--sb-surface)',
                        color: 'var(--sb-text-1)',
                        fontSize: 12,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 700,
                        }}
                      >
                        {cd.titolo || 'Quiz'}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-primary-fg)', flexShrink: 0 }}>
                        Apri →
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {prossimeScadenze.length > 0 && (
            <div
              style={{
                background: 'var(--sb-bubble)',
                border: '1px solid var(--sb-line)',
                borderRadius: 8,
                padding: '10px 12px',
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--sb-text-1)' }}>
                  📅 Prossime scadenze
                </span>
                <button
                  type="button"
                  aria-label="Esporta le tue scadenze in calendario (.ics)"
                  onClick={function () {
                    var ok = scaricaScadenzeIcs(prossimeScadenze, 'scuolaboard-mie-scadenze.ics');
                    if (ok && typeof props.showToast === 'function') props.showToast('📅 Scadenze esportate (.ics)');
                  }}
                  style={{
                    background: 'var(--sb-primary-soft-bg)',
                    border: '1px solid var(--sb-primary-soft-border)',
                    color: 'var(--sb-primary-fg)',
                    borderRadius: 6,
                    padding: '2px 9px',
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  📅 .ics
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {prossimeScadenze.map(function (cd: any) {
                  var dataBreve = '';
                  try {
                    dataBreve = new Date(cd.scadenza).toLocaleDateString('it-IT', {
                      day: '2-digit',
                      month: 'short',
                    });
                  } catch (_e) {}
                  return (
                    <button
                      type="button"
                      key={cd.id}
                      onClick={function () {
                        setShowProfilo(false);
                        if (typeof props.openCard === 'function') props.openCard(cd);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '6px 9px',
                        borderRadius: 6,
                        border: '1px solid var(--sb-line)',
                        background: 'var(--sb-surface)',
                        color: 'var(--sb-text-1)',
                        fontSize: 12,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 600,
                        }}
                      >
                        {cd.titolo || 'Scadenza'}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: 'var(--sb-warn-fg)',
                          flexShrink: 0,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {dataBreve}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={function () {
              setShowProfilo(false);
            }}
            style={{
              width: '100%',
              padding: 11,
              background: 'var(--sb-accent-grad)',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Chiudi
          </button>
    </ModalShell>
  );
}

export default ProfiloModal;
