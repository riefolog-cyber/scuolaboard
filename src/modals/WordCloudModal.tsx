// WordCloudModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import ModalShell from './ModalShell.tsx';

function WordCloudModal(props: any) {
  if (!props.showWordCloud || !props.isProf) return null;
  var cards = props.cards || [];
  var wcTarget = props.wcTarget;
  var setWcTarget = props.setWcTarget;
  var setShowWordCloud = props.setShowWordCloud;
  var WCCOLORS = [
    '#a5b4fc',
    '#c084fc',
    '#67e8f9',
    'var(--c-success, #4ade80)',
    'var(--c-warn, #fbbf24)',
    'var(--c-danger, #f87171)',
    '#fb923c',
    '#e879f9',
    '#34d399',
    '#60a5fa',
  ];
  var parole = props.buildWordCloud(cards, wcTarget || 'tutte') || []; // Fallback a "tutte"
  var maxFreq = parole.length > 0 ? parole[0][1] : 1;
  var aiCardClasses = props.aiCardClasses || [];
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
          aria-label="Chiudi"
          className="sb-modal-close"
          onClick={function () {
            setShowWordCloud(false);
          }}
        >
          ×
        </button>
      </div>
          {
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16, alignItems: 'center' }}>
              {<div style={{ fontSize: 11, color: 'var(--sb-text-3)', fontWeight: 700 }}>Filtro classi:</div>}
              {
                <button
                  onClick={function () {
                    setWcTarget('tutte');
                  }}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 20,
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
              }
              {aiCardClasses.map(function (cl: any) {
                return (
                  <button
                    key={cl}
                    onClick={function () {
                      setWcTarget('classe_' + cl);
                    }}
                    style={{
                      padding: '3px 10px',
                      borderRadius: 20,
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
          }
          {(function () {
            var stats = props.collectCloudStats(cards, wcTarget);
            return (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 16,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-line)',
                }}
              >
                {<span style={{ fontSize: 12, color: 'var(--sb-text-2)' }}>{'Card: ' + stats.cardCount}</span>}
                {
                  <span style={{ fontSize: 12, color: 'var(--sb-text-2)' }}>
                    {'Commenti: ' + stats.commentCount}
                  </span>
                }
                {
                  <span style={{ fontSize: 12, color: 'var(--sb-text-2)' }}>
                    {'Studenti: ' + stats.studentCount}
                  </span>
                }
              </div>
            );
          })()}
          {parole.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--sb-text-3)' }}>
              {<div style={{ fontSize: 40, marginBottom: 8 }}>💬</div>}
              {
                <div style={{ fontSize: 13 }}>
                  Nessun commento ancora. Le parole appariranno qui man mano che gli studenti commentano.
                </div>
              }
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
                minHeight: 200,
              }}
            >
              {parole.map(function (entry: any, i: number) {
                var parola = entry[0],
                  freq = entry[1];
                var size = Math.round(12 + (freq / maxFreq) * 28);
                var opacity = 0.45 + (freq / maxFreq) * 0.55;
                var color = WCCOLORS[i % WCCOLORS.length];
                return (
                  <span
                    key={parola}
                    title={freq + ' occorrenze'}
                    className="fadein"
                    style={{
                      fontSize: size,
                      fontWeight: freq / maxFreq > 0.5 ? 800 : 600,
                      color: color,
                      opacity: opacity,
                      lineHeight: 1.2,
                      cursor: 'default',
                      transition: 'all .2s',
                      padding: '2px 4px',
                      borderRadius: 4,
                      animationDelay: i * 0.02 + 's',
                    }}
                  >
                    {parola}
                  </span>
                );
              })}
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
              }}
            >
              {
                <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                  {'Parole analizzate: ' + parole.length}
                </span>
              }
              {
                <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                  {'Parola più usata: ' + parole[0][0] + ' (' + parole[0][1] + 'x)'}
                </span>
              }
            </div>
          )}
    </ModalShell>
  );
}

export default WordCloudModal;
