// SommarioModal.tsx · ScuolaBoard
import { useState, useEffect } from 'react';
import BadgeAi from './BadgeAi.tsx';
import ModalShell from './modals/ModalShell.tsx';
import { plurale } from './utils/format.ts';
import { useCopyFeedback } from './hooks/useCopyFeedback.ts';
import { scaricaFileTesto } from './utils/backup-anno.ts';

export function formatSommarioMarkdown(titolo: string, testo: string): string {
  var pulito = String(testo || '').trim();
  if (!pulito) return '';
  return (
    '# Riassunto discussione: ' +
    (titolo || 'Card') +
    '\n\n' +
    pulito +
    '\n\n---\n_🤖 Supporto IA – revisionato dal docente_'
  );
}

function SommarioModal__({ $ }: any) {
  var [expanded, setExpanded] = useState(false);
  var { copiato, copia, resetCopiato } = useCopyFeedback(2000);
  // reset espansione e stato copia quando cambia card
  var _showId = $.showSommario;
  useEffect(
    function () {
      setExpanded(false);
      resetCopiato();
    },
    [_showId, resetCopiato]
  );
  if (!$.showSommario) return null;
  var card = $.cards.find(function (c: any) {
    return String(c.id) === String($.showSommario);
  });
  if (!card) return null;
  var res = $.sommarioResult[$.showSommario];
  var loading = $.sommarioLoading === $.showSommario;
  var resStr = res ? String(res) : '';
  var isLong = resStr.length > 900;
  var summaryText = !isLong || expanded ? resStr : resStr.slice(0, 900) + '…';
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
            {'"' + card.titolo + '" · ' + plurale((card.commenti || []).length, 'commento', 'commenti')}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {!loading && res && (
            <>
              <button
                type="button"
                aria-label="Copia riassunto"
                onClick={function () {
                  var ok = copia(String(res));
                  if (!ok && $.showToast) {
                    $.showToast('Appunti non disponibili in questo browser', 'warn');
                  }
                }}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  borderRadius: 6,
                  padding: '5px 12px',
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
                aria-label="Esporta riassunto in Markdown"
                onClick={function () {
                  var md = formatSommarioMarkdown(card.titolo || '', String(res));
                  if (!md) return;
                  var slug =
                    String(card.titolo || 'riassunto')
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-+|-+$/g, '') || 'riassunto';
                  if (
                    !scaricaFileTesto(md, 'riassunto-' + slug + '.md', 'text/markdown;charset=utf-8') &&
                    $.showToast
                  ) {
                    $.showToast('Esportazione non riuscita in questo browser', 'err');
                  }
                }}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  borderRadius: 6,
                  padding: '5px 10px',
                  cursor: 'pointer',
                  fontSize: 11,
                  color: 'var(--sb-text-2)',
                  fontWeight: 700,
                }}
              >
                {'📄 .md'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={function () {
              // force=true: la rigenerazione è ESPLICITA → ignora la cache
              // persistita (altrimenti non farebbe nulla se i commenti non sono cambiati).
              $.riassuntiCommentiRun(card, true);
            }}
            disabled={loading}
            style={{
              background: 'var(--sb-success-soft-bg)',
              border: '1px solid var(--sb-success-soft-border)',
              borderRadius: 6,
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
        <div
          role="status"
          aria-live="polite"
          style={{ textAlign: 'center', padding: 30, color: 'var(--sb-text-2)' }}
        >
          <div style={{ fontSize: 28, animation: 'spin 1.5s linear infinite', display: 'inline-block' }}>⚙️</div>
          <div style={{ marginTop: 8, fontSize: 12 }}>Analisi in corso…</div>
        </div>
      )}
      {!loading && res && (
        <div>
          <div
            style={{
              background: 'var(--sb-surface-2)',
              border: '1px solid var(--sb-success-soft-border)',
              borderRadius: 10,
              padding: '14px 16px',
              fontSize: 13,
              color: 'var(--sb-text-1)',
              lineHeight: 1.8,
              whiteSpace: 'pre-wrap',
            }}
          >
            {summaryText}
          </div>
          {isLong && (
            <button
              type="button"
              onClick={function () {
                setExpanded(function (v: any) {
                  return !v;
                });
              }}
              style={{
                marginTop: 8,
                background: 'var(--sb-success-soft-bg)',
                border: '1px solid var(--sb-success-soft-border)',
                borderRadius: 6,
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
      )}
      {!loading && res && <BadgeAi />}
      {!loading && !res && (
        <div style={{ textAlign: 'center', color: 'var(--sb-text-3)', padding: 20 }}>
          Clicca Rigenera per avviare l&apos;analisi
        </div>
      )}
      <button
        type="button"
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
          borderRadius: 8,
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
