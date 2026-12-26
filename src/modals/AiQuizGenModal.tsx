// AiQuizGenModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { useEffect } from 'react';
import { S as SGlobal } from '../app-utils.tsx';

function AiQuizGenModal(props: any) {
  var show = !!props.showAiQuizGen;
  var aqg = props.aqg || {};
  var isLoading = !!aqg.loading;
  var setShowAiQuizGen = props.setShowAiQuizGen;

  useEffect(
    function () {
      if (!show || isLoading || typeof setShowAiQuizGen !== 'function') return;
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setShowAiQuizGen(false);
        }
      }
      document.addEventListener('keydown', onKeyDown);
      return function () {
        document.removeEventListener('keydown', onKeyDown);
      };
    },
    [show, isLoading, setShowAiQuizGen]
  );

  if (!show) return null;
  var S = props.S || SGlobal;
  var setAqg = props.setAqg;
  function saqg(patch: any) {
    setAqg(function (p: any) {
      return Object.assign({}, p, patch);
    });
  }
  // Le domande scartate sono già note quando l'anteprima arriva: il pulsante
  // deve dire quante ne entreranno DAVVERO, altrimenti promette «Aggiungi 2» e
  // ne importa 1 (era la seconda metà del difetto: il conteggio arrivava tardi).
  var scartate = aqg.scartate || [];
  var importabili = Math.max(0, (aqg.anteprima ? aqg.anteprima.length : 0) - scartate.length);
  // Se TUTTE le domande generate sono state scartate non c'è niente da importare:
  // `aiConfirmaQuiz` rifiuta e mette un errore nella modale. Il pulsante però
  // diceva «Aggiungi 0 domande al quiz» e restava premibile, cioè invitava a un
  // gesto che non può riuscire (stessa regola del banner: non promettere quello
  // che non succede).
  var bloccato = aqg.regenIdx !== null || importabili === 0;
  return (
    <div
      className="sb-sheet-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onPointerDown={function (e: any) {
        if (e.target === e.currentTarget) e.currentTarget.dataset.sbDismiss = '1';
        else delete e.currentTarget.dataset.sbDismiss;
      }}
      onClick={function (e: any) {
        if (e.currentTarget.dataset.sbDismiss !== '1') return;
        delete e.currentTarget.dataset.sbDismiss;
        if (!aqg.loading) {
          props.setShowAiQuizGen(false);
        }
      }}
    >
      {
        <div
          className="modal-inner"
          role="dialog"
          aria-modal="true"
          aria-label="Genera quiz con AI"
          style={{
            background: 'var(--sb-dialog-bg)',
            borderRadius: 24,
            padding: 24,
            width: '100%',
            maxWidth: 580,
            maxHeight: '90vh',
            overflowY: 'auto',
            border: '1px solid var(--sb-line-strong)',
            boxShadow: 'var(--sb-panel-shadow)',
          }}
          onClick={function (e: any) {
            e.stopPropagation();
          }}
        >
          {
            <div
              className="sb-mobile-handle"
              style={{
                width: 32,
                height: 3,
                background: 'var(--sb-line-strong)',
                borderRadius: 4,
                margin: '0 auto 16px',
              }}
            />
          }
          {
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              {
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    background: 'var(--sb-accent-grad)',
                    boxShadow: '0 4px 14px var(--sb-accent-glow)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    flexShrink: 0,
                  }}
                >
                  ✨
                </div>
              }
              {
                <div>
                  {<div style={{ fontWeight: 800, color: 'var(--sb-text-1)', fontSize: 15 }}>Genera Quiz con AI</div>}
                  {
                    <div style={{ color: 'var(--sb-text-3)', fontSize: 11 }}>
                      {aqg.anteprima
                        ? 'Anteprima — modifica o rigenera'
                        : 'Incolla un testo, scegli il tipo e il numero di domande'}
                    </div>
                  }
                </div>
              }
              {!aqg.loading && (
                <button
                  type="button"
                  aria-label="Chiudi generatore quiz"
                  className="sb-modal-close"
                  onClick={function () {
                    props.setShowAiQuizGen(false);
                  }}
                  style={{
                    marginLeft: 'auto',
                    background: 'none',
                    border: 'none',
                    color: 'var(--sb-text-3)',
                    fontSize: 20,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              )}
            </div>
          }
          {!aqg.anteprima && (
            <>
              {
                <textarea
                  value={aqg.testo}
                  aria-label="Testo sorgente per generare il quiz"
                  onInput={function (e: any) {
                    saqg({ testo: e.target.value });
                  }}
                  rows={7}
                  placeholder="Incolla qui il testo sorgente: capitolo del libro, articolo, appunti di lezione…"
                  style={Object.assign({}, S.input, {
                    resize: 'vertical',
                    marginBottom: 12,
                    fontSize: 12,
                    lineHeight: 1.65,
                  })}
                />
              }
              {
                <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                  {
                    <div style={{ flex: 2, minWidth: 160 }}>
                      {
                        <label className="u-label" style={{ display: 'block', marginBottom: 6 }}>
                          TIPO DI DOMANDE
                        </label>
                      }
                      {
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                          {[
                            { v: 'multipla', i: '🔘', l: 'Scelta multipla' },
                            { v: 'verofalso', i: '☑️', l: 'Vero / Falso' },
                            { v: 'aperta', i: '✍️', l: 'Risposta aperta' },
                    // NON esiste un tipo "misto": il prompt lo passava al modello e il risultato
                    // non era gestito da nessuna parte (QuizBuilder non mostrava le opzioni e lo
                    // studente non poteva consegnare). La scelta la fa il validatore di
                    // quiz-import.ts sul contenuto della domanda.
                          ].map(function (t) {
                            var sel = aqg.tipo === t.v;
                            return (
                              <button
                                type="button"
                                key={t.v}
                                aria-pressed={sel}
                                onClick={function () {
                                  saqg({ tipo: t.v });
                                }}
                                style={{
                                  padding: '7px 10px',
                                  border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                                  borderRadius: 999,
                                  background: sel ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                                  color: sel ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                                  fontSize: 11,
                                  fontWeight: sel ? 800 : 500,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                }}
                              >
                                {t.i + ' ' + t.l}
                              </button>
                            );
                          })}
                        </div>
                      }
                    </div>
                  }
                  {
                    <div style={{ flex: 1, minWidth: 100 }}>
                      {
                        <label className="u-label" style={{ display: 'block', marginBottom: 6 }}>
                          N° DOMANDE
                        </label>
                      }
                      {
                        <input
                          type="number"
                          min={1}
                          max={10}
                          aria-label="Numero di domande"
                          value={aqg.numDom}
                          onInput={function (e: any) {
                            var v = Math.max(1, Math.min(10, parseInt(e.target.value) || 4));
                            saqg({ numDom: v });
                          }}
                          style={Object.assign({}, S.input, {
                            fontSize: 22,
                            fontWeight: 800,
                            textAlign: 'center',
                            padding: '10px 8px',
                            height: 72,
                            color: 'var(--sb-primary-fg)',
                          })}
                        />
                      }
                      {
                        <div
                          style={{ fontSize: 11, color: 'var(--sb-text-3)', textAlign: 'center', marginTop: 3 }}
                        >
                          min 1 — max 10
                        </div>
                      }
                    </div>
                  }
                </div>
              }
              {aqg.err && (
                <div
                  role="alert"
                  style={{
                    background: 'var(--sb-danger-soft-bg)',
                    border: '1px solid var(--sb-danger-soft-border)',
                    borderRadius: 12,
                    padding: '9px 12px',
                    color: 'var(--sb-danger-fg)',
                    fontSize: 12,
                    marginBottom: 10,
                  }}
                >
                  {aqg.err}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={function () {
                    props.setShowAiQuizGen(false);
                  }}
                  style={{
                    flex: 1,
                    padding: 11,
                    background: 'var(--sb-btn-soft-bg)',
                    color: 'var(--sb-text-2)',
                    border: '1px solid var(--sb-btn-soft-border)',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={props.aiGeneraQuiz}
                  disabled={aqg.loading || !aqg.testo.trim()}
                  style={{
                    flex: 2,
                    padding: 11,
                    background:
                      aqg.loading || !aqg.testo.trim()
                        ? 'var(--sb-btn-soft-bg)'
                        : 'var(--sb-accent-grad)',
                    color: aqg.loading || !aqg.testo.trim() ? 'var(--sb-text-3)' : '#fff',
                    border: 'none',
                    borderRadius: 999,
                    fontSize: 14,
                    fontWeight: 800,
                    cursor: aqg.loading || !aqg.testo.trim() ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  {aqg.loading ? (
                    <>
                      <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⚙️</span>{' '}
                      Generazione in corso…
                    </>
                  ) : (
                    '✨ Genera ' + aqg.numDom + ' domande'
                  )}
                </button>
              </div>
            </>
          )}
          {aqg.anteprima && (
            <>
              <div
                style={{
                  background: 'var(--sb-success-soft-bg)',
                  border: '1px solid var(--sb-success-soft-border)',
                  borderRadius: 12,
                  padding: '9px 12px',
                  marginBottom: 14,
                  fontSize: 12,
                  color: 'var(--sb-success-fg)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                ✅ Generate <strong>{aqg.anteprima.length}</strong> domande — controlla, modifica o rigenera singole
                domande, poi conferma.
              </div>
              {scartate.length > 0 && (
                <div
                  role="status"
                  style={{
                    background: 'var(--sb-warn-soft-bg)',
                    border: '1px solid var(--sb-warn-soft-border)',
                    borderRadius: 12,
                    padding: '9px 12px',
                    marginBottom: 12,
                    fontSize: 12,
                    color: 'var(--sb-warn-fg)',
                  }}
                >
                  {'⚠️ ' +
                    (scartate.length === 1
                      ? '1 domanda non sarà importata'
                      : scartate.length + ' domande non saranno importate') +
                    ': ' +
                    scartate
                      .map(function (s: any) {
                        return 'domanda ' + s.indice + ' — ' + s.motivo;
                      })
                      .join(' · ')}
                </div>
              )}
              {aqg.anteprima.map(function (d: any, i: number) {
                var isRegen = aqg.regenIdx === i;
                var tipoStile =
                  d.tipo === 'multipla'
                    ? { bg: 'var(--sb-primary-soft-bg)', fg: 'var(--sb-primary-fg)', bd: 'var(--sb-primary-soft-border)' }
                    : d.tipo === 'verofalso'
                      ? { bg: 'var(--sb-success-soft-bg)', fg: 'var(--sb-success-fg)', bd: 'var(--sb-success-soft-border)' }
                      : { bg: 'var(--sb-warn-soft-bg)', fg: 'var(--sb-warn-fg)', bd: 'var(--sb-warn-soft-border)' };
                var tipoLabel = d.tipo === 'multipla' ? 'Multipla' : d.tipo === 'verofalso' ? 'Vero/Falso' : 'Aperta';
                return (
                  <div
                    key={i}
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 14,
                      padding: '12px 14px',
                      marginBottom: 8,
                      opacity: isRegen ? 0.5 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                      <span
                        style={{
                          background: 'var(--c-primary, #6366f1)',
                          color: '#fff',
                          borderRadius: '50%',
                          width: 20,
                          height: 20,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {i + 1}
                      </span>
                      <span
                        style={{
                          background: tipoStile.bg,
                          color: tipoStile.fg,
                          borderRadius: 999,
                          padding: '2px 9px',
                          fontSize: 11,
                          fontWeight: 700,
                          border: '1px solid ' + tipoStile.bd,
                        }}
                      >
                        {tipoLabel}
                      </span>
                      <div style={{ flex: 1 }} />
                      <button
                        type="button"
                        onClick={function () {
                          props.aiRigenDomanda(i);
                        }}
                        disabled={isRegen || aqg.regenIdx !== null}
                        title="Rigenera questa domanda"
                        style={{
                          background: 'var(--sb-primary-soft-bg)',
                          border: '1px solid var(--sb-primary-soft-border)',
                          borderRadius: 999,
                          padding: '3px 10px',
                          cursor: isRegen || aqg.regenIdx !== null ? 'not-allowed' : 'pointer',
                          fontSize: 11,
                          color: 'var(--sb-primary-fg)',
                          fontWeight: 700,
                        }}
                      >
                        {isRegen ? '⏳' : '↻ Rigenera'}
                      </button>
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        color: 'var(--sb-text-1)',
                        lineHeight: 1.6,
                        marginBottom: d.tipo !== 'aperta' ? 8 : 0,
                        fontWeight: 600,
                      }}
                    >
                      {d.testo}
                    </div>
                    {d.tipo === 'multipla' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {(d.opzioni || []).map(function (op: any, j: number) {
                          var isCorr = String(d.corretta) === String(j);
                          return (
                            <div
                              key={j}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 7,
                                background: isCorr ? 'var(--sb-success-soft-bg)' : 'var(--sb-surface-2)',
                                borderRadius: 10,
                                padding: '6px 10px',
                                border: '1px solid ' + (isCorr ? 'var(--sb-success-soft-border)' : 'var(--sb-line)'),
                              }}
                            >
                              <span
                                style={{
                                  width: 16,
                                  height: 16,
                                  borderRadius: '50%',
                                  border: '2px solid ' + (isCorr ? 'var(--sb-success-fg)' : 'var(--sb-line-strong)'),
                                  background: isCorr ? 'var(--sb-success-fg)' : 'transparent',
                                  flexShrink: 0,
                                }}
                              />
                              <span style={{ fontSize: 12, color: isCorr ? 'var(--sb-success-fg)' : 'var(--sb-text-2)' }}>
                                {op}
                              </span>
                              {isCorr && (
                                <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--sb-success-fg)', fontWeight: 700 }}>
                                  ✓ corretta
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {d.tipo === 'verofalso' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        {['Vero', 'Falso'].map(function (vf) {
                          var isCorr = d.corretta === vf;
                          return (
                            <div
                              key={vf}
                              style={{
                                flex: 1,
                                padding: '6px 10px',
                                borderRadius: 10,
                                border: '1px solid ' + (isCorr ? 'var(--sb-success-soft-border)' : 'var(--sb-line)'),
                                background: isCorr ? 'var(--sb-success-soft-bg)' : 'var(--sb-surface-2)',
                                color: isCorr ? 'var(--sb-success-fg)' : 'var(--sb-text-2)',
                                fontSize: 12,
                                fontWeight: isCorr ? 800 : 400,
                                textAlign: 'center',
                              }}
                            >
                              {vf + (isCorr ? ' ✓' : '')}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {d.tipo === 'aperta' && (
                      <div style={{ fontSize: 11, color: 'var(--sb-text-3)', fontStyle: 'italic' }}>
                        ✨ Risposta libera — valutata dall'AI al momento della correzione
                      </div>
                    )}
                  </div>
                );
              })}
              {aqg.err && (
                <div
                  role="alert"
                  style={{
                    background: 'var(--sb-danger-soft-bg)',
                    border: '1px solid var(--sb-danger-soft-border)',
                    borderRadius: 12,
                    padding: '9px 12px',
                    color: 'var(--sb-danger-fg)',
                    fontSize: 12,
                    marginBottom: 10,
                  }}
                >
                  {aqg.err}
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  marginTop: 6,
                  paddingTop: 14,
                  borderTop: '1px solid var(--sb-line)',
                }}
              >
                <button
                  type="button"
                  onClick={function () {
                    saqg({ anteprima: null });
                  }}
                  style={{
                    flex: 1,
                    padding: 11,
                    background: 'var(--sb-btn-soft-bg)',
                    color: 'var(--sb-text-2)',
                    border: '1px solid var(--sb-btn-soft-border)',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ← Modifica testo
                </button>
                <button
                  type="button"
                  onClick={props.aiConfirmaQuiz}
                  disabled={bloccato}
                  style={{
                    flex: 2,
                    padding: 11,
                    background: bloccato ? 'var(--sb-btn-soft-bg)' : 'linear-gradient(135deg,#22c55e,#16a34a)',
                    color: bloccato ? 'var(--sb-text-3)' : '#fff',
                    border: 'none',
                    borderRadius: 999,
                    fontSize: 14,
                    fontWeight: 800,
                    cursor: bloccato ? 'not-allowed' : 'pointer',
                  }}
                >
                  {importabili === 0
                    ? 'Nessuna domanda importabile'
                    : '✅ Aggiungi ' + importabili + (importabili === 1 ? ' domanda al quiz' : ' domande al quiz')}
                </button>
              </div>
            </>
          )}
        </div>
      }
    </div>
  );
}

export default AiQuizGenModal;
