// AIPanel.tsx · ScuolaBoard · pannello analisi AI della card (token theme-aware)
import { useEffect, useState } from 'react';
import BadgeAi from '../BadgeAi.tsx';
import { useCopyFeedback } from '../hooks/useCopyFeedback.ts';

export function formatCardAiTesto(cRes: any, titolo?: string): string {
  if (!cRes || typeof cRes !== 'object') return '';
  var sezioni: string[] = [];
  if (cRes.sintesi) sezioni.push('SINTESI\n' + String(cRes.sintesi));
  if (cRes.dinamica) sezioni.push('DINAMICA\n' + String(cRes.dinamica));
  if (cRes.spunto) sezioni.push('SPUNTO DIDATTICO\n' + String(cRes.spunto));
  if (Array.isArray(cRes.domande_stimolo) && cRes.domande_stimolo.length > 0) {
    sezioni.push(
      'SPUNTI PER RIFLETTERE\n' +
        cRes.domande_stimolo
          .map(function (d: any, i: number) {
            return i + 1 + '. ' + String(d);
          })
          .join('\n')
    );
  }
  if (sezioni.length === 0) return '';
  var parti: string[] = [];
  if (titolo && String(titolo).trim()) parti.push('ANALISI AI — ' + String(titolo).trim());
  parti.push.apply(parti, sezioni);
  parti.push('---\n🤖 Supporto IA – revisionato dal docente');
  return parti.join('\n\n');
}

function AIPanel({ $, c }: any) {
  var aiD = ($.aiMap && $.aiMap[String(c.id)]) || {};
  var cRes = c.aiAnalisi || (aiD && aiD.analisi);
  var manuallyClosed = $.cardAiOpen === 'closed_' + String(c.id);
  var manuallyOpen = $.cardAiOpen === String(c.id);
  var cOpen = manuallyOpen && !manuallyClosed;
  var cLoad = $.cardAiLoad != null && String($.cardAiLoad) === String(c.id);
  var isStudent = !$.isProf || $.simulaSt;
  var isProfActive = $.isProf && !$.simulaSt;
  var [confermaElimina, setConfermaElimina] = useState(false);
  var { copiato, copia, resetCopiato } = useCopyFeedback(2000);

  // Ripristina automaticamente lo stato di conferma dopo 5s o cambiando card.
  useEffect(
    function () {
      setConfermaElimina(false);
      resetCopiato();
    },
    [c.id, cOpen, resetCopiato]
  );

  function copiaAnalisiCard() {
    var ok = copia(formatCardAiTesto(cRes, c.titolo));
    if (!ok && $.showToast) {
      $.showToast('Appunti non disponibili in questo browser', 'warn');
    }
  }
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

  var lastAnalisi = cRes && cRes.data ? new Date(cRes.data).getTime() : 0;
  var newCount = cRes
    ? (c.commenti || []).filter(function (cm: any) {
        return new Date(cm.data || 0).getTime() > lastAnalisi;
      }).length
    : 0;
  return (
    <>
      {((isProfActive && cOpen) || (isStudent && cRes && cOpen)) && (
        <div
          className="ai-panel open"
          style={{
            border: '1px solid var(--sb-primary-soft-border)',
            background: 'var(--sb-bubble)',
            padding: '12px 15px',
            marginBottom: 14,
            borderRadius: 10,
          }}
        >
          {cLoad && (
            <div
              role="status"
              aria-live="polite"
              style={{ textAlign: 'center', padding: '10px 0', color: 'var(--sb-text-3)', fontSize: 12.5 }}
            >
              ⚙️ Analisi in corso…
            </div>
          )}
          {!cLoad && cRes && (
            <>
              {isProfActive && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginBottom: 10,
                    paddingBottom: 8,
                    borderBottom: '1px solid var(--sb-line)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                      Aggiornata il {$.fmtDT(cRes.data)}
                    </span>
                    {newCount > 0 && (
                      <span
                        style={{
                          background: 'var(--sb-warn-soft-bg)',
                          color: 'var(--sb-warn-fg)',
                          borderRadius: 6,
                          padding: '1px 8px',
                          fontSize: 11,
                          fontWeight: 800,
                          border: '1px solid var(--sb-warn-soft-border)',
                        }}
                      >
                        {'⚠️ ' + newCount + ' nuovi comm.'}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      aria-label="Copia analisi AI"
                      onClick={copiaAnalisiCard}
                      style={{
                        background: 'var(--sb-btn-soft-bg)',
                        border: '1px solid var(--sb-btn-soft-border)',
                        borderRadius: 6,
                        padding: '4px 11px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--sb-text-2)',
                        fontWeight: 700,
                      }}
                    >
                      {copiato ? '✓ Copiato' : '📋 Copia'}
                    </button>
                    <button
                      type="button"
                      onClick={function () {
                        setConfermaElimina(false);
                        $.runCardAI(c, $.cards, null);
                      }}
                      style={{
                        background: 'var(--sb-primary-soft-bg)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        borderRadius: 6,
                        padding: '4px 11px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--sb-primary-fg)',
                        fontWeight: 700,
                      }}
                    >
                      ↻ Rigenera
                    </button>
                    {confermaElimina ? (
                      <>
                        <button
                          type="button"
                          onClick={function (e: any) {
                            e.stopPropagation();
                            setConfermaElimina(false);
                            $.eliminaAnalisiAI(c.id);
                          }}
                          style={{
                            background: 'var(--sb-danger-soft-bg)',
                            border: '1px solid var(--sb-danger-soft-border)',
                            borderRadius: 6,
                            padding: '4px 11px',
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
                          onClick={function (e: any) {
                            e.stopPropagation();
                            setConfermaElimina(false);
                          }}
                          style={{
                            background: 'var(--sb-btn-soft-bg)',
                            border: '1px solid var(--sb-btn-soft-border)',
                            borderRadius: 6,
                            padding: '4px 10px',
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--sb-text-2)',
                            fontWeight: 700,
                          }}
                        >
                          Annulla
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={function (e: any) {
                          e.stopPropagation();
                          setConfermaElimina(true);
                        }}
                        title="Elimina l'analisi AI"
                        style={{
                          background: 'var(--sb-danger-soft-bg)',
                          border: '1px solid var(--sb-danger-soft-border)',
                          borderRadius: 6,
                          padding: '4px 11px',
                          cursor: 'pointer',
                          fontSize: 11,
                          color: 'var(--sb-danger-fg)',
                          fontWeight: 700,
                        }}
                      >
                        🗑️ Elimina analisi
                      </button>
                    )}
                  </div>
                </div>
              )}

              {cRes.sintesi && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-primary-fg)', letterSpacing: 0.8, marginBottom: 3 }}>
                    📋 SINTESI
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.6 }}>{cRes.sintesi}</div>
                </div>
              )}
              {cRes.dinamica && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-info-fg)', letterSpacing: 0.8, marginBottom: 3 }}>
                    💬 DINAMICA
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.6 }}>{cRes.dinamica}</div>
                </div>
              )}
              {cRes.spunto && (
                <div
                  style={{
                    background: 'var(--sb-success-soft-bg)',
                    borderRadius: 8,
                    padding: '9px 12px',
                    border: '1px solid var(--sb-success-soft-border)',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-success-fg)', letterSpacing: 0.8, marginBottom: 3 }}>
                    💡 SPUNTO DIDATTICO
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.6, fontStyle: 'italic' }}>
                    {cRes.spunto}
                  </div>
                </div>
              )}
              {cRes.domande_stimolo && cRes.domande_stimolo.length > 0 && (
                <div style={{ marginBottom: 4 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-primary-fg)', letterSpacing: 0.5, marginBottom: 6 }}>
                    💭 SPUNTI PER RIFLETTERE
                    {isProfActive && (
                      <span style={{ color: 'var(--sb-text-3)', fontWeight: 600 }}> · visibili agli studenti</span>
                    )}
                  </div>
                  {cRes.domande_stimolo.map(function (d: any, i: number) {
                    return (
                      <div key={i} style={{ display: 'flex', gap: 7, marginBottom: 5, alignItems: 'flex-start' }}>
                        <span
                          style={{
                            background: 'var(--sb-accent-solid)',
                            color: '#fff',
                            borderRadius: '50%',
                            width: 19,
                            height: 19,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 10,
                            fontWeight: 800,
                            flexShrink: 0,
                          }}
                        >
                          {i + 1}
                        </span>
                        <span style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.5 }}>{d}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              <BadgeAi />
            </>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {isProfActive && (
          <button
            type="button"
            onClick={function (e: any) {
              e.stopPropagation();
              if (cRes) {
                $.setCardAiOpen(cOpen ? 'closed_' + String(c.id) : String(c.id));
              } else {
                $.runCardAI(c, $.cards, null);
              }
            }}
            className="cd-pill"
            style={{
              background: cOpen ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
              border: '1px solid ' + (cOpen || cRes ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
              color: 'var(--sb-primary-fg)',
            }}
          >
            {cLoad ? '⚙️ …' : '🤖 ' + (cRes ? (cOpen ? '▲ chiudi' : '▼ AI') : '+ AI')}
          </button>
        )}
        {isStudent && cRes && (
          <button
            type="button"
            onClick={function (e: any) {
              e.stopPropagation();
              $.setCardAiOpen(cOpen ? 'closed_' + String(c.id) : String(c.id));
            }}
            className="cd-pill"
            style={{
              background: 'var(--sb-primary-soft-bg)',
              border: '1px solid var(--sb-primary-soft-border)',
              color: 'var(--sb-primary-fg)',
            }}
          >
            {'🤖 ' + (cOpen ? '▲ chiudi' : '▼ Analisi AI')}
          </button>
        )}
      </div>
    </>
  );
}
export default AIPanel;
