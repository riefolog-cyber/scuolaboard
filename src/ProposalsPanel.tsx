// ProposalsPanel.tsx · ScuolaBoard
import { memo, useMemo } from 'react';
import { fbDel } from './app-utils.tsx';

function ProposalsPanel__({ $ }: any) {
  var isStudente = !$.isProf && !$.simulaSt;
  var myName = isStudente && $.user ? $.myName($.user) : '';
  var myPending = useMemo(
    function () {
      if (!isStudente) return [];
      return ($.cards || []).filter(function (c: any) {
        return c.proposta === true && c.autore === myName;
      });
    },
    [isStudente, $.cards, myName]
  );
  var myRejected = useMemo(
    function () {
      if (!isStudente) return [];
      return ($.cards || []).filter(function (c: any) {
        return c.proposta === 'rifiutata' && c.autore === myName;
      });
    },
    [isStudente, $.cards, myName]
  );
  var prefCards = useMemo(
    function () {
      if ($.isProf || $.simulaSt || !($.preferiti || []).length) return [];
      return ($.visible || []).filter(function (c: any) {
        return $.preferiti.indexOf(String(c.id)) >= 0;
      });
    },
    [$.isProf, $.simulaSt, $.preferiti, $.visible]
  );
  var panelStyle = function (bg: string, border: string) {
    return {
      margin: '10px auto 0',
      maxWidth: 1500,
      padding: '12px 16px',
      background: bg,
      border: '1px solid ' + border,
      borderRadius: 16,
      boxShadow: 'var(--sb-card-shadow)',
    };
  };
  var wrapStyle = { padding: '0 18px' };
  return (
    <>
      {myPending.length > 0 && (
          <div style={wrapStyle} role="region" aria-label="Le tue proposte in attesa">
            <div style={panelStyle('var(--sb-primary-soft-bg)', 'var(--sb-primary-soft-border)')}>
              <div
                style={{
                  fontWeight: 800,
                  color: 'var(--sb-primary-fg)',
                  fontSize: 11.5,
                  marginBottom: 9,
                  letterSpacing: 0.9,
                }}
              >
                ⏳ LE TUE PROPOSTE IN ATTESA
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {myPending.map(function (c: any) {
                    return (
                      <div
                        key={c.id}
                        className="proposal-item"
                        style={{
                          background: 'var(--sb-surface)',
                          border: '1px solid var(--sb-line)',
                          borderRadius: 12,
                          padding: '10px 13px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <span style={{ flex: 1, fontSize: 13.5, color: 'var(--sb-text-1)', fontWeight: 700 }}>
                          {c.titolo}
                        </span>
                        <span
                          style={{
                            background: 'var(--sb-primary-soft-bg)',
                            color: 'var(--sb-primary-fg)',
                            borderRadius: 999,
                            padding: '3px 10px',
                            fontSize: 11,
                            fontWeight: 800,
                            border: '1px solid var(--sb-primary-soft-border)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ⏳ In attesa
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

      {myRejected.length > 0 && (
          <div style={wrapStyle} role="region" aria-label="Proposte rifiutate">
            <div style={panelStyle('var(--sb-danger-soft-bg)', 'var(--sb-danger-soft-border)')}>
              <div
                style={{
                  fontWeight: 800,
                  color: 'var(--sb-danger-fg)',
                  fontSize: 11.5,
                  marginBottom: 9,
                  letterSpacing: 0.9,
                }}
              >
                ❌ PROPOSTE RIFIUTATE
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {myRejected.map(function (c: any) {
                    return (
                      <div
                        key={c.id}
                        className="proposal-item"
                        style={{
                          background: 'var(--sb-surface)',
                          border: '1px solid var(--sb-danger-soft-border)',
                          borderRadius: 12,
                          padding: '10px 13px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            marginBottom: c.motivazioneRifiuto ? 8 : 0,
                          }}
                        >
                          <span
                            style={{
                              flex: 1,
                              fontSize: 13.5,
                              color: 'var(--sb-text-3)',
                              fontWeight: 600,
                              textDecoration: 'line-through',
                            }}
                          >
                            {c.titolo}
                          </span>
                          <button
                            type="button"
                            onClick={function () {
                              // fbDel mostra già il toast d'errore; il catch evita unhandled rejection.
                              var p = fbDel(c.id);
                              if (p && typeof p.catch === 'function') p.catch(function () {});
                            }}
                            style={{
                              background: 'var(--sb-danger-soft-bg)',
                              color: 'var(--sb-danger-fg)',
                              border: '1px solid var(--sb-danger-soft-border)',
                              borderRadius: 999,
                              padding: '5px 12px',
                              cursor: 'pointer',
                              fontSize: 11.5,
                              fontWeight: 800,
                            }}
                          >
                            ✕ Ho capito
                          </button>
                        </div>
                        {c.motivazioneRifiuto && (
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--sb-text-2)',
                              fontStyle: 'italic',
                              background: 'var(--sb-bubble)',
                              border: '1px solid var(--sb-line)',
                              borderRadius: 12,
                              padding: '7px 10px',
                              lineHeight: 1.5,
                            }}
                          >
                            {'💬 ' + c.motivazioneRifiuto}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

      {$.isProf && !$.simulaSt && $.proposte.length > 0 && (
        <div style={wrapStyle} role="region" aria-label="Proposte in attesa di approvazione">
          <div style={panelStyle('var(--sb-warn-soft-bg)', 'var(--sb-warn-soft-border)')}>
            <div
              style={{
                fontWeight: 800,
                color: 'var(--sb-warn-fg)',
                fontSize: 11.5,
                marginBottom: 9,
                letterSpacing: 0.9,
              }}
            >
              ⏳ PROPOSTE IN ATTESA
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {$.proposte.map(function (c: any) {
                return (
                  <div
                    key={c.id}
                    className="proposal-item"
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 12,
                      padding: '10px 13px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <button
                      type="button"
                      title="Apri anteprima della proposta"
                      onClick={function () {
                        if ($.openCard) $.openCard(c);
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        textAlign: 'left',
                        flex: 1,
                        fontSize: 13.5,
                        color: 'var(--sb-text-1)',
                        fontWeight: 700,
                        fontFamily: 'inherit',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--sb-warn-fg)',
                          fontWeight: 800,
                          marginRight: 8,
                          background: 'var(--sb-warn-soft-bg)',
                          padding: '2px 9px',
                          borderRadius: 999,
                          border: '1px solid var(--sb-warn-soft-border)',
                        }}
                      >
                        {c.autore || 'Studente'}
                      </span>
                      {c.titolo}
                    </button>
                    <button
                      type="button"
                      aria-label="Accetta proposta"
                      title="Accetta proposta"
                      onClick={function () {
                        $.appCard(c.id);
                      }}
                      style={{
                        background: 'var(--sb-success-soft-bg)',
                        color: 'var(--sb-success-fg)',
                        border: '1px solid var(--sb-success-soft-border)',
                        borderRadius: 999,
                        padding: '6px 13px',
                        cursor: 'pointer',
                        fontSize: 13,
                        fontWeight: 800,
                      }}
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      aria-label="Rifiuta proposta"
                      title="Rifiuta proposta"
                      onClick={function () {
                        $.setShowRifiutaModal({ id: c.id, titolo: c.titolo });
                      }}
                      style={{
                        background: 'var(--sb-danger-soft-bg)',
                        color: 'var(--sb-danger-fg)',
                        border: '1px solid var(--sb-danger-soft-border)',
                        borderRadius: 999,
                        padding: '6px 12px',
                        cursor: 'pointer',
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {prefCards.length > 0 && (
        <div style={wrapStyle} role="region" aria-label="Card preferite">
          <div style={panelStyle('var(--sb-warn-soft-bg)', 'var(--sb-warn-soft-border)')}>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                color: 'var(--sb-warn-fg)',
                marginBottom: 9,
                letterSpacing: 0.9,
              }}
            >
              ★ I TUOI PREFERITI
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {prefCards.map(function (c: any) {
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={function () {
                      $.openCard(c);
                    }}
                    className="proposal-item"
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-warn-soft-border)',
                      borderRadius: 999,
                      padding: '6px 14px',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--sb-warn-fg)',
                      fontWeight: 800,
                      maxWidth: 240,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.titolo}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!$.isProf && $.showBanner && $.newCardsBanner.length > 0 && (
        <div style={wrapStyle} role="region" aria-label="Nuove card in bacheca">
          <div
            style={{
              margin: '10px auto 0',
              maxWidth: 1500,
              background: 'var(--sb-primary-soft-bg)',
              border: '1px solid var(--sb-primary-soft-border)',
              borderRadius: 16,
              padding: '13px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: 'var(--sb-card-shadow)',
            }}
          >
            <span style={{ fontSize: 20 }}>🔔</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, color: 'var(--sb-notifica-nonletta)', fontSize: 14 }}>
                {'+' + $.newCardsBanner.length + ($.newCardsBanner.length > 1 ? ' nuove card!' : ' nuova card!')}
              </div>
              <div style={{ fontSize: 12, color: 'var(--sb-text-2)', marginTop: 2, lineHeight: 1.45 }}>
                {$.newCardsBanner
                  .map(function (c: any) {
                    return c.titolo;
                  })
                  .join(' · ')}
              </div>
            </div>
            <button
              type="button"
              onClick={function () {
                $.newCardsBanner.forEach(function (c: any) {
                  $.markSeen(c.id);
                });
                $.setShowBanner(false);
                $.setNewCardsBanner([]);
              }}
              className="btn btn-ghost btn-sm"
              style={{ borderRadius: 999 }}
            >
              ✓ Visto
            </button>
          </div>
        </div>
      )}
    </>
  );
}

var MemoProposalsPanel = memo(ProposalsPanel__);

// Wrapper funzionale: preserva sia la memoizzazione interna sia i consumer/smoke test
// che si aspettano un export default di tipo function.
function ProposalsPanel(props: any) {
  return <MemoProposalsPanel {...props} />;
}

export default ProposalsPanel;
