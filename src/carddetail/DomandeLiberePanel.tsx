// DomandeLiberePanel.tsx · ScuolaBoard · domande libere all'AI (token theme-aware)
import { useEffect, useState } from 'react';
import BadgeAi from '../BadgeAi.tsx';
import { isDomandaPubblicata } from '../app-provider-helpers.ts';

function DomandeLiberePanel({ $, c }: any) {
  var vistaStudente = !$.isProf || $.simulaSt;
  var pubblicate = (c && Array.isArray(c.aiDomandePubbliche) ? c.aiDomandePubbliche : []).filter(function (dq: any) {
    return dq && (dq.q || dq.risposta);
  });
  var aiD = ($.aiMap && $.aiMap[String(c.id)]) || {};
  var domande = (aiD && aiD.domande) || [];
  var [confermaElimina, setConfermaElimina] = useState(false);

  // Annulla automaticamente la conferma inline dopo 5s o cambiando card.
  useEffect(
    function () {
      setConfermaElimina(false);
    },
    [c.id]
  );
  useEffect(
    function () {
      if (!confermaElimina) return;
      var t = setTimeout(function () {
        setConfermaElimina(false);
      }, 5000);
      return function () {
        clearTimeout(t);
      };
    },
    [confermaElimina]
  );
  return (
    <>
      {vistaStudente && pubblicate.length > 0 && (
        <div
          style={{
            marginBottom: 14,
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-primary-soft-border)',
            borderRadius: 10,
            padding: 13,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-text-3)', letterSpacing: 0.9, marginBottom: 8 }}>
            {"💬 DOMANDE ALL'AI · scelte dal docente (" + pubblicate.length + ')'}
          </div>
          {pubblicate.map(function (dq: any) {
            return (
              <div
                key={dq.id}
                style={{
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-line)',
                  borderRadius: 8,
                  padding: '9px 12px',
                  marginBottom: 6,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sb-primary-fg)', marginBottom: 4 }}>
                  ❓ {dq.q}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.55 }}>{dq.risposta}</div>
              </div>
            );
          })}
          <div style={{ marginTop: 6 }}>
            <BadgeAi separatore={false} />
          </div>
        </div>
      )}

      {$.isProf && !$.simulaSt && $.cardQOpen[String(c.id)] && (
        <div
          style={{
            marginBottom: 14,
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-primary-soft-border)',
            borderRadius: 10,
            padding: 13,
          }}
        >
          <textarea
            id="ai-q-textarea"
            aria-label="Fai una domanda all'AI su questa lezione"
            maxLength={1000}
            value={$.cardQ}
            onChange={function (e: any) {
              $.setCardQ(e.target.value);
            }}
            onKeyDown={function (e: any) {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !$.cardQLoad && $.cardQ.trim()) {
                e.preventDefault();
                $.runCardQ(c);
              }
            }}
            rows={2}
            placeholder="Fai una domanda all'AI su questa lezione… (Ctrl+Invio per inviare)"
            style={{
              width: '100%',
              padding: '9px 11px',
              background: 'var(--sb-input-bg)',
              border: '1px solid var(--sb-input-border)',
              borderRadius: 8,
              fontSize: 12.5,
              color: 'var(--sb-text-1)',
              resize: 'vertical',
              marginBottom: 8,
            }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={function () {
                $.runCardQ(c);
              }}
              disabled={$.cardQLoad || !$.cardQ.trim()}
              aria-busy={!!$.cardQLoad}
              aria-label={$.cardQLoad ? "Invio domanda all'AI in corso…" : undefined}
              style={{
                padding: '7px 16px',
                background: 'var(--sb-accent-grad)',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                fontSize: 12,
                fontWeight: 700,
                cursor: $.cardQLoad ? 'wait' : !$.cardQ.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              {$.cardQLoad ? '⏳' : "🤖 Chiedi all'AI"}
            </button>
            <button
              type="button"
              onClick={function () {
                setConfermaElimina(false);
                $.setCardQOpen(function (p: any) {
                  var n = Object.assign({}, p);
                  delete n[String(c.id)];
                  return n;
                });
                $.setCardQ('');
              }}
              className="btn btn-ghost btn-sm"
              style={{ borderRadius: 6 }}
            >
              Chiudi
            </button>
          </div>
          {$.cardQErr && (
            <div role="alert" style={{ color: 'var(--sb-danger-fg)', fontSize: 11.5, marginTop: 6 }}>
              {$.cardQErr}
            </div>
          )}
          {domande.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginBottom: 6,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-text-3)', letterSpacing: 0.9 }}>
                  {"💬 DOMANDE ALL'AI (" + domande.length + ')'}
                </span>
                {confermaElimina ? (
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={function () {
                        setConfermaElimina(false);
                        $.eliminaDomandeAI(c.id);
                      }}
                      style={{
                        background: 'var(--sb-danger-soft-bg)',
                        border: '1px solid var(--sb-danger-soft-border)',
                        borderRadius: 6,
                        padding: '3px 10px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--sb-danger-fg)',
                        fontWeight: 800,
                      }}
                    >
                      Conferma elimina
                    </button>
                    <button
                      type="button"
                      onClick={function () {
                        setConfermaElimina(false);
                      }}
                      style={{
                        background: 'var(--sb-btn-soft-bg)',
                        border: '1px solid var(--sb-btn-soft-border)',
                        borderRadius: 6,
                        padding: '3px 9px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--sb-text-2)',
                        fontWeight: 700,
                      }}
                    >
                      Annulla
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={function () {
                      setConfermaElimina(true);
                    }}
                    title="Elimina la cronologia delle domande all'AI"
                    style={{
                      background: 'var(--sb-danger-soft-bg)',
                      border: '1px solid var(--sb-danger-soft-border)',
                      borderRadius: 6,
                      padding: '3px 10px',
                      cursor: 'pointer',
                      fontSize: 11,
                      color: 'var(--sb-danger-fg)',
                      fontWeight: 700,
                    }}
                  >
                    🗑️ Elimina domande
                  </button>
                )}
              </div>
              {domande.map(function (dq: any) {
                var pubblicata = isDomandaPubblicata(c.aiDomandePubbliche, dq.id);
                return (
                  <div
                    key={dq.id}
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 8,
                      padding: '9px 12px',
                      marginBottom: 6,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sb-primary-fg)', marginBottom: 4 }}>
                      ❓ {dq.q}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.55 }}>{dq.risposta}</div>
                    <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                      {pubblicata ? (
                        <button
                          type="button"
                          onClick={function () {
                            $.nascondiDomandaAI(c, dq.id);
                          }}
                          title="Nascondi questa risposta agli studenti"
                          style={{
                            background: 'var(--sb-success-soft-bg)',
                            border: '1px solid var(--sb-success-soft-border)',
                            borderRadius: 6,
                            padding: '3px 10px',
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--sb-success-fg)',
                            fontWeight: 700,
                          }}
                        >
                          👁️ Visibile · nascondi
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={function () {
                            $.pubblicaDomandaAI(c, dq);
                          }}
                          title="Pubblica questa risposta agli studenti (sola lettura)"
                          style={{
                            background: 'var(--sb-primary-soft-bg)',
                            border: '1px solid var(--sb-primary-soft-border)',
                            borderRadius: 6,
                            padding: '3px 10px',
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--sb-primary-fg)',
                            fontWeight: 700,
                          }}
                        >
                          👁️ Pubblica agli studenti
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {$.isProf && !$.simulaSt && !$.cardQOpen[String(c.id)] && (
        <button
          type="button"
          onClick={function () {
            $.setCardQOpen(function (p: any) {
              var n = Object.assign({}, p);
              n[String(c.id)] = true;
              return n;
            });
          }}
          className="cd-pill"
          style={{
            background: 'var(--sb-primary-soft-bg)',
            border: '1px solid var(--sb-primary-soft-border)',
            color: 'var(--sb-primary-fg)',
            marginBottom: 12,
          }}
        >
          🤖 Fai una domanda all'AI
        </button>
      )}
    </>
  );
}
export default DomandeLiberePanel;
