// WordCloudModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { useEffect, useMemo, useRef, useState } from 'react';
import { findCardsByCloudWord } from '../utils/cloud.ts';
import ModalShell from './ModalShell.tsx';

// Palette 100% basata su token theme-aware (AA in tema scuro e chiaro).
var WCCOLORS = [
  'var(--sb-primary-fg)',
  'var(--sb-info-fg)',
  'var(--sb-success-fg)',
  'var(--sb-warn-fg)',
  'var(--sb-danger-fg)',
  'var(--sb-text-1)',
  'var(--sb-text-2)',
];

function WordCloudModal(props: any) {
  var aperto = !!(props.showWordCloud && props.isProf);
  var cards = props.cards || [];
  var wcTarget = props.wcTarget;
  var setWcTarget = props.setWcTarget;
  var setShowWordCloud = props.setShowWordCloud;
  var buildWordCloud = props.buildWordCloud;
  var collectCloudStats = props.collectCloudStats;
  var [parolaSel, setParolaSel] = useState<string | null>(null);
  var [copiato, setCopiato] = useState(false);
  var copiaTimerRef = useRef<any>(null);

  useEffect(
    function () {
      setParolaSel(null);
    },
    [wcTarget, aperto]
  );

  useEffect(function () {
    return function () {
      if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
    };
  }, []);

  var parole = useMemo(
    function () {
      if (!aperto || typeof buildWordCloud !== 'function') return [];
      return buildWordCloud(cards, wcTarget || 'tutte') || [];
    },
    [aperto, buildWordCloud, cards, wcTarget]
  );
  var stats = useMemo(
    function () {
      if (!aperto || typeof collectCloudStats !== 'function') {
        return { cardCount: 0, commentCount: 0, studentCount: 0 };
      }
      return collectCloudStats(cards, wcTarget);
    },
    [aperto, collectCloudStats, cards, wcTarget]
  );
  var cardMatch = useMemo(
    function () {
      if (!aperto || !parolaSel) return [];
      return findCardsByCloudWord(cards, wcTarget || 'tutte', parolaSel);
    },
    [aperto, cards, wcTarget, parolaSel]
  );

  if (!aperto) return null;
  var maxFreq = parole.length > 0 ? parole[0][1] : 1;
  var aiCardClasses = props.aiCardClasses || [];

  function copiaParole() {
    var testo = parole
      .map(function (entry: any) {
        return entry[0] + ' (' + entry[1] + ')';
      })
      .join(', ');
    if (!testo) return;
    var nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.clipboard || typeof nav.clipboard.writeText !== 'function') return;
    setCopiato(true);
    if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
    copiaTimerRef.current = setTimeout(function () {
      setCopiato(false);
    }, 2000);
    Promise.resolve(nav.clipboard.writeText(testo)).catch(function () {
      if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
      setCopiato(false);
    });
  }
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowWordCloud(false);
      }}
      labelledBy="wordcloud-modal-title"
      maxWidth={660}
      zIndex={600}
      style={{ maxHeight: '85vh', overflowY: 'auto' }}
    >
      <div className="sb-modal-header" style={{ marginBottom: 16 }}>
        <div>
          <h3 id="wordcloud-modal-title" className="sb-modal-title">
            ☁️ Analisi parole per classe
          </h3>
          <p style={{ margin: '4px 0 0', color: 'var(--sb-text-3)', fontSize: 11 }}>
            Esamina i commenti per classe e individua i termini più ricorrenti nella discussione.
          </p>
        </div>
        <button
          type="button"
          aria-label="Chiudi"
          className="sb-modal-close"
          onClick={function () {
            setShowWordCloud(false);
          }}
        >
          ×
        </button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ fontSize: 11, color: 'var(--sb-text-3)', fontWeight: 700 }}>Filtro classi:</div>
        <button
          type="button"
          aria-pressed={(wcTarget || 'tutte') === 'tutte'}
          onClick={function () {
            setWcTarget('tutte');
          }}
          style={{
            padding: '4px 12px',
            borderRadius: 999,
            border: '1px solid ' + (wcTarget === 'tutte' ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
            background: wcTarget === 'tutte' ? 'var(--sb-primary-soft-bg)' : 'transparent',
            color: wcTarget === 'tutte' ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Tutte le classi
        </button>
        {aiCardClasses.map(function (cl: any) {
          return (
            <button
              type="button"
              key={cl}
              aria-pressed={wcTarget === 'classe_' + cl}
              onClick={function () {
                setWcTarget('classe_' + cl);
              }}
              style={{
                padding: '4px 12px',
                borderRadius: 999,
                border: '1px solid ' + (wcTarget === 'classe_' + cl ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                background: wcTarget === 'classe_' + cl ? 'var(--sb-primary-soft-bg)' : 'transparent',
                color: wcTarget === 'classe_' + cl ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                maxWidth: 160,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {cl}
            </button>
          );
        })}
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
          padding: '12px 16px',
          borderRadius: 16,
          background: 'var(--sb-surface)',
          border: '1px solid var(--sb-line)',
        }}
      >
        <span style={{ fontSize: 12, color: 'var(--sb-text-2)', fontWeight: 600 }}>{'Card: ' + stats.cardCount}</span>
        <span style={{ fontSize: 12, color: 'var(--sb-text-2)', fontWeight: 600 }}>
          {'Commenti: ' + stats.commentCount}
        </span>
        <span style={{ fontSize: 12, color: 'var(--sb-text-2)', fontWeight: 600 }}>
          {'Studenti: ' + stats.studentCount}
        </span>
      </div>
      {parole.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--sb-text-3)' }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>💬</div>
          <div style={{ fontSize: 13 }}>
            Nessun commento ancora. Le parole appariranno qui man mano che gli studenti commentano.
          </div>
        </div>
      ) : (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                justifyContent: 'center',
                alignItems: 'center',
                padding: '12px 0',
                minHeight: 160,
              }}
            >
              {parole.map(function (entry: any, i: number) {
                var parola = entry[0],
                  freq = entry[1];
                var size = Math.round(12 + (freq / maxFreq) * 26);
                var opacity = 0.78 + (freq / maxFreq) * 0.22;
                var color = WCCOLORS[i % WCCOLORS.length];
                var selezionata = parolaSel === parola;
                return (
                  <button
                    type="button"
                    key={parola}
                    aria-pressed={selezionata}
                    title={freq + ' occorrenze — clicca per vedere le card'}
                    className="fadein"
                    onClick={function () {
                      setParolaSel(selezionata ? null : parola);
                    }}
                    style={{
                      fontSize: size,
                      fontWeight: freq / maxFreq > 0.5 || selezionata ? 800 : 600,
                      color: selezionata ? 'var(--sb-primary-fg)' : color,
                      opacity: opacity,
                      lineHeight: 1.2,
                      cursor: 'pointer',
                      background: selezionata ? 'var(--sb-primary-soft-bg)' : 'transparent',
                      border: '1px solid ' + (selezionata ? 'var(--sb-primary-soft-border)' : 'transparent'),
                      transition: 'all .2s',
                      padding: '3px 8px',
                      minHeight: 28,
                      borderRadius: 999,
                      fontFamily: 'inherit',
                      animationDelay: i * 0.02 + 's',
                    }}
                  >
                    {parola}
                  </button>
                );
              })}
            </div>
          )}
          {parolaSel && (
            <div
              role="region"
              aria-label={'Card con la parola ' + parolaSel}
              style={{
                marginTop: 12,
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--sb-surface)',
                border: '1px solid var(--sb-primary-soft-border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: cardMatch.length > 0 ? 8 : 0,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--sb-primary-fg)' }}>
                  {'Card con «' + parolaSel + '» (' + cardMatch.length + ')'}
                </span>
                <button
                  type="button"
                  onClick={function () {
                    setParolaSel(null);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--sb-text-3)',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 700,
                    minHeight: 24,
                    padding: '2px 6px',
                  }}
                >
                  ✕ Pulisci
                </button>
              </div>
              {cardMatch.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {cardMatch.map(function (item) {
                    return (
                      <button
                        type="button"
                        key={item.card.id}
                        onClick={function () {
                          setShowWordCloud(false);
                          if (props.openCard) props.openCard(item.card);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '7px 11px',
                          borderRadius: 10,
                          background: 'var(--sb-bubble)',
                          border: '1px solid var(--sb-line)',
                          color: 'var(--sb-text-1)',
                          fontSize: 12.5,
                          fontWeight: 700,
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.card.titolo || 'Card senza titolo'}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: 'var(--sb-primary-fg)',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {item.count + '×'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {parole.length > 0 && (
            <div
              style={{
                marginTop: 16,
                paddingTop: 12,
                borderTop: '1px solid var(--sb-line)',
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                  {'Parole analizzate: ' + parole.length}
                </span>
                <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                  {'Parola più usata: ' + parole[0][0] + ' (' + parole[0][1] + 'x)'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={copiaParole}
                style={{ borderRadius: 999, minHeight: 28 }}
              >
                {copiato ? '✓ Copiato' : '📋 Copia parole'}
              </button>
            </div>
          )}
    </ModalShell>
  );
}

export default WordCloudModal;
