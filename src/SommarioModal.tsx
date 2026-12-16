// SommarioModal.tsx · ScuolaBoard
import { useState, useEffect, useRef } from 'react';
import ModalShell from './modals/ModalShell.tsx';

function SommarioModal__({ $ }: any) {
  var [expanded, setExpanded] = useState(false);
  var [copiato, setCopiato] = useState(false);
  var copiaTimerRef = useRef<any>(null);
  // reset espansione e stato copia quando cambia card
  var _showId = $.showSommario;
  useEffect(
    function () {
      setExpanded(false);
      setCopiato(false);
    },
    [_showId]
  );
  useEffect(function () {
    return function () {
      if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
    };
  }, []);
  if (!$.showSommario) return null;
  var card = $.cards.find(function (c: any) {
    return String(c.id) === String($.showSommario);
  });
  if (!card) return null;
  var res = $.sommarioResult[$.showSommario];
  var loading = $.sommarioLoading === $.showSommario;
  return (
    <ModalShell
      onClose={function () {
        $.setShowSommario(null);
      }}
      ariaLabel="Riassunto discussione"
      maxWidth={520}
      zIndex={600}
      style={{
        borderColor: 'var(--sb-success-soft-border)',
        padding: 26,
        maxHeight: '82vh',
        overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 10 }}>
        <div>
          <h3 style={{ margin: '0 0 4px', color: 'var(--sb-text-1)', fontSize: 16, fontWeight: 700 }}>
            📝 Riassunto discussione
          </h3>
          <p style={{ margin: 0, color: 'var(--sb-text-3)', fontSize: 11.5 }}>
            {'"' + card.titolo + '" · ' + (card.commenti || []).length + ' commenti'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {!loading && res && (
            <button
              aria-label="Copia riassunto"
              onClick={function () {
                var nav: any = typeof navigator !== 'undefined' ? navigator : null;
                if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
                  // cattura eventuale rifiuto clipboard in browser senza permesso
                  Promise.resolve(nav.clipboard.writeText(String(res))).catch(function () {});
                }
                setCopiato(true);
                if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
                copiaTimerRef.current = setTimeout(function () {
                  setCopiato(false);
                }, 2000);
              }}
              style={{
                background: 'var(--sb-btn-soft-bg)',
                border: '1px solid var(--sb-btn-soft-border)',
                borderRadius: 999,
                padding: '5px 12px',
                cursor: 'pointer',
                fontSize: 11,
                color: 'var(--sb-text-2)',
                fontWeight: 700,
              }}
            >
              {copiato ? '✓ Copiato' : '📋 Copia'}
            </button>
          )}
          <button
            onClick={function () {
              // force=true: la rigenerazione è ESPLICITA → ignora la cache
              // persistita (altrimenti non farebbe nulla se i commenti non sono cambiati).
              $.riassuntiCommentiRun(card, true);
            }}
            disabled={loading}
            style={{
              background: 'var(--sb-success-soft-bg)',
              border: '1px solid var(--sb-success-soft-border)',
              borderRadius: 999,
              padding: '5px 12px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: 11,
              color: 'var(--sb-success-fg)',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {loading ? '⏳' : '↻ Rigenera'}
          </button>
        </div>
      </div>
      {loading && (
        <div style={{ textAlign: 'center', padding: 30, color: 'var(--sb-text-2)' }}>
          <div style={{ fontSize: 28, animation: 'spin 1.5s linear infinite', display: 'inline-block' }}>⚙️</div>
          <div style={{ marginTop: 8, fontSize: 12 }}>Analisi in corso…</div>
        </div>
      )}
      {!loading &&
        res &&
        (function () {
          var isLong = String(res).length > 900;
          var text = !isLong || expanded ? res : String(res).slice(0, 900) + '…';
          return (
            <div>
              <div
                style={{
                  background: 'var(--sb-surface-2)',
                  border: '1px solid var(--sb-success-soft-border)',
                  borderRadius: 14,
                  padding: '14px 16px',
                  fontSize: 13,
                  color: 'var(--sb-text-1)',
                  lineHeight: 1.8,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {text}
              </div>
              {isLong && (
                <button
                  onClick={function () {
                    setExpanded(function (v: any) {
                      return !v;
                    });
                  }}
                  style={{
                    marginTop: 8,
                    background: 'var(--sb-success-soft-bg)',
                    border: '1px solid var(--sb-success-soft-border)',
                    borderRadius: 999,
                    padding: '6px 14px',
                    fontSize: 12,
                    color: 'var(--sb-success-fg)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {expanded ? '▲ Mostra meno' : '▼ Continua a leggere'}
                </button>
              )}
            </div>
          );
        })()}
      {!loading && res && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: '1px solid var(--sb-line)',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}
        >
          <span style={{ fontSize: 10, color: 'var(--sb-text-3)' }}>🤖</span>
          <span style={{ fontSize: 10, color: 'var(--sb-text-3)', fontStyle: 'italic' }}>
            Generato con IA – revisionato dal docente
          </span>
        </div>
      )}
      {!loading && !res && (
        <div style={{ textAlign: 'center', color: 'var(--sb-text-3)', padding: 20 }}>
          Clicca Rigenera per avviare l&apos;analisi
        </div>
      )}
      <button
        onClick={function () {
          $.setShowSommario(null);
        }}
        style={{
          width: '100%',
          marginTop: 14,
          padding: 10,
          background: 'var(--sb-btn-soft-bg)',
          color: 'var(--sb-text-2)',
          border: '1px solid var(--sb-btn-soft-border)',
          borderRadius: 12,
          fontSize: 13,
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        Chiudi
      </button>
    </ModalShell>
  );
}
export default SommarioModal__;
