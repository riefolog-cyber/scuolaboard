// AmmModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)

import { S as SGlobal } from '../app-utils.tsx';
function AmmModal(props: any) {
  if (!props.showAmm) return null;
  var showAmm = props.showAmm;
  var setShowAmm = props.setShowAmm;
  var S = props.S || SGlobal;
  var cards = props.cards || [];
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={function () {
        setShowAmm(null);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="amm-modal-title"
        style={{
          background: 'var(--sb-dialog-bg)',
          border: '1px solid var(--sb-warn-soft-border)',
          borderRadius: 20,
          padding: 26,
          maxWidth: 420,
          width: '100%',
          boxShadow: 'var(--sb-menu-shadow)',
        }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        <div style={{ fontSize: 36, textAlign: 'center', marginBottom: 8 }}>⚠️</div>
        <h3
          id="amm-modal-title"
          style={{
            margin: '0 0 4px',
            color: 'var(--sb-warn-fg)',
            fontSize: 16,
            fontWeight: 800,
            textAlign: 'center',
          }}
        >
          Ammonisci studente
        </h3>
        <p
          style={{
            color: 'var(--sb-text-2)',
            fontSize: 12,
            textAlign: 'center',
            marginBottom: 16,
          }}
        >
          Lo studente riceverà una notifica con la motivazione.
        </p>
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              fontSize: 11,
              color: 'var(--sb-text-3)',
              marginBottom: 6,
              fontWeight: 700,
            }}
          >
            STUDENTE
          </div>
          {showAmm.autore ? (
            <div
              style={{
                background: 'var(--sb-warn-soft-bg)',
                border: '1px solid var(--sb-warn-soft-border)',
                borderRadius: 8,
                padding: '8px 12px',
                color: 'var(--sb-warn-fg)',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {showAmm.autore}
            </div>
          ) : (
            <select
              id="amm-studente"
              aria-label="Seleziona studente"
              style={Object.assign({}, S.input, {
                fontSize: 12,
                color: 'var(--sb-text-1)',
                background: 'var(--sb-input-bg)',
                border: '1px solid var(--sb-input-border)',
              })}
            >
              <option value="">— Seleziona studente —</option>
              {(function () {
                var tuttiNomi = [
                  ...new Set(
                    cards.flatMap(function (c: any) {
                      return (c.commenti || []).flatMap(function (cm: any) {
                        return [cm.autore].concat(
                          (cm.risposte || []).map(function (r: any) {
                            return r.autore;
                          })
                        );
                      });
                    })
                  ),
                ]
                  .filter(function (n: any) {
                    return n && n !== 'Prof' && !String(n).startsWith('Prof');
                  })
                  .sort();
                if (tuttiNomi.length === 0 && props.studenti && props.studenti.length) {
                  tuttiNomi = props.studenti
                    .map(function (s: any) {
                      return ((s.nome || '') + (s.cognome ? ' ' + s.cognome : '')).trim();
                    })
                    .filter(function (n: any) {
                      return n;
                    })
                    .sort();
                }
                return tuttiNomi.map(function (n: any) {
                  return (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  );
                });
              })()}
            </select>
          )}
        </div>
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              color: 'var(--sb-text-3)',
              marginBottom: 6,
              fontWeight: 700,
            }}
          >
            MOTIVAZIONE
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {[
              'Commento non pertinente',
              'Linguaggio inappropriato',
              'Mancanza di rispetto',
              'Copia da un compagno',
              'Non partecipa alla discussione',
            ].map(function (m) {
              return (
                <button
                  key={m}
                  onClick={function () {
                    var el = document.getElementById('amm-input');
                    if (el) (el as any)['value'] = m;
                  }}
                  style={{
                    background: 'var(--sb-btn-soft-bg)',
                    border: '1px solid var(--sb-btn-soft-border)',
                    borderRadius: 20,
                    padding: '3px 10px',
                    cursor: 'pointer',
                    fontSize: 11,
                    color: 'var(--sb-text-2)',
                  }}
                >
                  {m}
                </button>
              );
            })}
          </div>
          <textarea
            id="amm-input"
            aria-label="Motivazione"
            rows={3}
            placeholder="Scrivi la motivazione…"
            style={Object.assign({}, S.input, {
              resize: 'none',
              fontSize: 12,
              background: 'var(--sb-input-bg)',
              color: 'var(--sb-text-1)',
              borderColor: 'var(--sb-input-border)',
            })}
          />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={function () {
              setShowAmm(null);
            }}
            style={{
              flex: 1,
              padding: 11,
              background: 'var(--sb-btn-soft-bg)',
              color: 'var(--sb-text-2)',
              border: '1px solid var(--sb-btn-soft-border)',
              borderRadius: 11,
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Annulla
          </button>
          <button
            onClick={function () {
              var el = document.getElementById('amm-input');
              var mot = el ? (el as any)['value'].trim() : '';
              var stud = document.getElementById('amm-studente');
              var autore = showAmm.autore || (stud ? (stud as any)['value'] : '');
              if (!mot || !autore) return;
              props.ammonisci(showAmm.cardId || 0, showAmm.cmId || 0, autore, mot);
            }}
            style={{
              flex: 2,
              padding: 11,
              background: 'linear-gradient(135deg,#f59e0b,#f97316)',
              color: '#fff',
              border: 'none',
              borderRadius: 11,
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ⚠️ Invia ammonizione
          </button>
        </div>
      </div>
    </div>
  );
}

export default AmmModal;
