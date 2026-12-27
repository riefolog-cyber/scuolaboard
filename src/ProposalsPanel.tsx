// ProposalsPanel.tsx · ScuolaBoard
import { memo, useEffect, useMemo, useState } from 'react';
import { fbDel } from './app-utils.tsx';
import { etichettaClassi } from './card-classi.ts';

function ProposalsPanel__({ $ }: any) {
  var isStudente = !$.isProf && !$.simulaSt;
  var [filtroClasseProp, setFiltroClasseProp] = useState('tutte');
  var [confermaApprovaTutte, setConfermaApprovaTutte] = useState(false);

  var gruppiClasseProp = useMemo(
    function () {
      var map: Record<string, number> = {};
      ($.proposte || []).forEach(function (c: any) {
        var et = etichettaClassi(c);
        map[et] = (map[et] || 0) + 1;
      });
      return Object.keys(map).map(function (k) {
        return { label: k, count: map[k] };
      });
    },
    [$.proposte]
  );

  useEffect(
    function () {
      if (
        filtroClasseProp !== 'tutte' &&
        !gruppiClasseProp.some(function (g) {
          return g.label === filtroClasseProp;
        })
      ) {
        setFiltroClasseProp('tutte');
      }
    },
    [gruppiClasseProp, filtroClasseProp]
  );

  useEffect(
    function () {
      if (!confermaApprovaTutte) return;
      var t = setTimeout(function () {
        setConfermaApprovaTutte(false);
      }, 5000);
      return function () {
        clearTimeout(t);
      };
    },
    [confermaApprovaTutte]
  );

  var proposteVisibili = useMemo(
    function () {
      var all = $.proposte || [];
      if (filtroClasseProp === 'tutte') return all;
      return all.filter(function (c: any) {
        return etichettaClassi(c) === filtroClasseProp;
      });
    },
    [$.proposte, filtroClasseProp]
  );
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
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                marginBottom: 9,
              }}
            >
              <div
                style={{
                  fontWeight: 800,
                  color: 'var(--sb-warn-fg)',
                  fontSize: 11.5,
                  letterSpacing: 0.9,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>⏳ PROPOSTE IN ATTESA</span>
                <span
                  style={{
                    background: 'var(--sb-surface)',
                    border: '1px solid var(--sb-warn-soft-border)',
                    borderRadius: 999,
                    padding: '1px 7px',
                    fontSize: 10.5,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {$.proposte.length}
                </span>
              </div>
              {proposteVisibili.length >= 2 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {confermaApprovaTutte ? (
                    <>
                      <button
                        type="button"
                        aria-label={'Conferma approvazione di ' + proposteVisibili.length + ' proposte'}
                        onClick={function () {
                          setConfermaApprovaTutte(false);
                          var ids = proposteVisibili.map(function (c: any) {
                            return c.id;
                          });
                          if (typeof $.appCards === 'function') {
                            $.appCards(ids);
                          } else {
                            ids.forEach(function (id: any) {
                              $.appCard(id);
                            });
                          }
                        }}
                        style={{
                          background: 'var(--sb-success-soft-bg)',
                          color: 'var(--sb-success-fg)',
                          border: '1px solid var(--sb-success-soft-border)',
                          borderRadius: 999,
                          padding: '4px 11px',
                          cursor: 'pointer',
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        {'Conferma (' + proposteVisibili.length + ')?'}
                      </button>
                      <button
                        type="button"
                        aria-label="Annulla approvazione multipla"
                        onClick={function () {
                          setConfermaApprovaTutte(false);
                        }}
                        style={{
                          background: 'var(--sb-btn-soft-bg)',
                          color: 'var(--sb-text-2)',
                          border: '1px solid var(--sb-btn-soft-border)',
                          borderRadius: 999,
                          padding: '4px 10px',
                          cursor: 'pointer',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        Annulla
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      aria-label={'Approva tutte le ' + proposteVisibili.length + ' proposte'}
                      onClick={function () {
                        setConfermaApprovaTutte(true);
                      }}
                      style={{
                        background: 'var(--sb-success-soft-bg)',
                        color: 'var(--sb-success-fg)',
                        border: '1px solid var(--sb-success-soft-border)',
                        borderRadius: 999,
                        padding: '4px 11px',
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 800,
                      }}
                    >
                      {'✓ Approva tutte (' + proposteVisibili.length + ')'}
                    </button>
                  )}
                </div>
              )}
            </div>
            {gruppiClasseProp.length >= 2 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 9 }}>
                <button
                  type="button"
                  aria-pressed={filtroClasseProp === 'tutte'}
                  onClick={function () {
                    setFiltroClasseProp('tutte');
                    setConfermaApprovaTutte(false);
                  }}
                  style={{
                    background: filtroClasseProp === 'tutte' ? 'var(--sb-primary-soft-bg)' : 'var(--sb-surface)',
                    color: filtroClasseProp === 'tutte' ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                    border: '1px solid ' + (filtroClasseProp === 'tutte' ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {'Tutte (' + $.proposte.length + ')'}
                </button>
                {gruppiClasseProp.map(function (g) {
                  var active = filtroClasseProp === g.label;
                  return (
                    <button
                      key={g.label}
                      type="button"
                      aria-pressed={active}
                      onClick={function () {
                        setFiltroClasseProp(g.label);
                        setConfermaApprovaTutte(false);
                      }}
                      style={{
                        background: active ? 'var(--sb-primary-soft-bg)' : 'var(--sb-surface)',
                        color: active ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                        border: '1px solid ' + (active ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                        borderRadius: 999,
                        padding: '3px 10px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {g.label + ' (' + g.count + ')'}
                    </button>
                  );
                })}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {proposteVisibili.map(function (c: any) {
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
