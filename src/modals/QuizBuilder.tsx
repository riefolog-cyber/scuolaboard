import { S as SGlobal } from '../app-utils.tsx';
// QuizBuilder.tsx  ·  estratto da NuovaCardModal (split God-file)
import { useRef, useState } from 'react';
import { importaQuizDaTesto, MAX_IMPORT_BYTES } from '../quiz-import.ts';

function QuizBuilder(props: any) {
  var form = props.form,
    setForm = props.setForm;
  var S = props.S || SGlobal;
  var setShowAiQuizGen = props.setShowAiQuizGen;
  // Stato locale del pannello (non nel FormContext): il file scelto e il messaggio
  // d'esito sono cosa del docente in questo momento, non della card.
  var [esitoImport, setEsitoImport] = useState<any>(null);
  var fileRef = useRef<any>(null);

  function importaDaFile(file: File) {
    if (typeof file.size === 'number' && file.size > MAX_IMPORT_BYTES) {
      setEsitoImport({
        errore: 'File troppo grande (' + Math.round(file.size / 1024) + ' KB): massimo ' + Math.round(MAX_IMPORT_BYTES / 1024) + ' KB',
      });
      return;
    }
    var lettore = new FileReader();
    lettore.onload = function () {
      var esito = importaQuizDaTesto(String(lettore.result || ''));
      if (esito.errore || !esito.domande.length) {
        setEsitoImport({ errore: esito.errore || 'Nessuna domanda trovata nel file' });
        return;
      }
      // Appende come fa aiConfirmaQuiz con l'IA. Nessun flag `ai`: un quiz importato
      // non è generato dall'IA, e dichiararlo sarebbe falso (AGENTS.md regola 3).
      setForm(function (p: any) {
        return Object.assign({}, p, { quizDomande: (p.quizDomande || []).concat(esito.domande) });
      });
      setEsitoImport({
        importate: esito.domande.length,
        scartate: esito.scartate,
        fonte: (esito as any).fonte,
        nomeFile: file.name,
      });
    };
    lettore.onerror = function () {
      setEsitoImport({ errore: 'Non sono riuscito a leggere il file' });
    };
    lettore.readAsText(file);
  }

  return (
    <div style={{ marginBottom: 10 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        <label className="u-label">🧩 DOMANDE QUIZ</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <label
            style={{
              background: 'var(--sb-btn-soft-bg)',
              border: '1px solid var(--sb-btn-soft-border)',
              borderRadius: 999,
              padding: '5px 12px',
              cursor: 'pointer',
              fontSize: 11,
              color: 'var(--sb-text-2)',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            📥 Importa da JSON/HTML
            <input
              type="file"
              aria-label="Importa quiz da file JSON o HTML"
              accept=".json,.html,.htm,.txt"
              style={{ display: 'none' }}
              ref={fileRef}
              onChange={function (e: any) {
                var f = e.target.files && e.target.files[0];
                if (f) importaDaFile(f);
                // Svuota il campo: senza, riselezionare lo stesso file non
                // riporterebbe l'evento change e l'import sembrerebbe non funzionare.
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={function () {
              setShowAiQuizGen(true);
            }}
            style={{
              background: 'var(--sb-primary-soft-bg)',
              border: '1px solid var(--sb-primary-soft-border)',
              borderRadius: 999,
              padding: '5px 12px',
              cursor: 'pointer',
              fontSize: 11,
              color: 'var(--sb-primary-fg)',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            ✨ Genera con AI
          </button>
          <label htmlFor="quiz-timer-input" style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
            ⏱ Timer (min):
          </label>
          <input
            id="quiz-timer-input"
            type="number"
            min={1}
            max={120}
            aria-label="Minuti del timer quiz"
            value={form.quizTimer || 10}
            onInput={function (e: any) {
              var raw = parseInt(e.target.value, 10);
              var clamped = isNaN(raw) ? 10 : Math.max(1, Math.min(120, raw));
              setForm(function (p: any) {
                return Object.assign({}, p, { quizTimer: clamped });
              });
            }}
            style={Object.assign({}, S.input, { width: 58, textAlign: 'center', padding: '4px 6px', borderRadius: 10 })}
          />
        </div>
      </div>
      {esitoImport && (
        <div
          role="status"
          style={{
            background: esitoImport.errore ? 'var(--sb-danger-soft-bg)' : 'var(--sb-success-soft-bg)',
            border: '1px solid ' + (esitoImport.errore ? 'var(--sb-danger-soft-border)' : 'var(--sb-success-soft-border)'),
            borderRadius: 12,
            padding: '7px 10px',
            marginBottom: 8,
            fontSize: 11,
            color: esitoImport.errore ? 'var(--sb-danger-fg)' : 'var(--sb-success-fg)',
            lineHeight: 1.5,
          }}
        >
          {esitoImport.errore ? (
            '⚠️ ' + esitoImport.errore
          ) : (
            <>
              <div>
                ✅ {esitoImport.importate} domande importate da <b>{esitoImport.nomeFile}</b>
                {esitoImport.fonte === 'html' ? ' (lette dal file HTML)' : ''}. Ora puoi modificarle e
                pubblicarle: sono domande native, quindi risposte, punteggio e classifica funzionano.
              </div>
              {esitoImport.scartate && esitoImport.scartate.length > 0 && (
                // Niente silenzio: se 3 domande su 12 non sono entrate, il docente
                // deve saperlo con il motivo, altrimenti crede che il file avesse 9 domande.
                <div style={{ marginTop: 3, color: 'var(--sb-text-2)' }}>
                  ⚠️ {esitoImport.scartate.length} scartate — la prima (n. {esitoImport.scartate[0].indice}):{' '}
                  {esitoImport.scartate[0].motivo}
                </div>
              )}
            </>
          )}
        </div>
      )}
      {(form.quizDomande || []).map(function (d: any, i: number) {
        return (
<div
              key={i}
              style={{
                background: d.ai === true ? 'rgba(var(--c-primary-rgb),.09)' : 'rgba(236,72,153,.07)',
                border: '1px solid ' + (d.ai === true ? 'rgba(var(--c-primary-rgb),.3)' : 'rgba(236,72,153,.2)'),
                borderRadius: 10,
                padding: '10px 12px',
                marginBottom: 8,
              }}
            >
              {d.ai === true && (
                // Il colore diverso della card della domanda è il segnale veloce per
                // l'insegnante: sa subito quali domande ha scritto lui e quali sono
                // uscite dall'IA, prima di pubblicare.
                <div style={{ fontSize: 9, color: 'var(--sb-primary-fg)', marginBottom: 5, fontStyle: 'italic' }}>
                  🤖 Generata con l'IA — da rivedere prima di pubblicare
                </div>
              )}
            {
              <div style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                {
                  <span
                    style={{
                      background: '#ec4899',
                      color: '#fff',
                      borderRadius: '50%',
                      width: 18,
                      height: 18,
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
                }
                {
                  <select
                    aria-label="Tipo di domanda"
                    value={d.tipo || 'multipla'}
                    onChange={function (e: any) {
                      setForm(function (p: any) {
                        var qs = p.quizDomande.slice();
                        qs[i] = Object.assign({}, qs[i], {
                          tipo: e.target.value,
                          corretta: '',
                          opzioni:
                            e.target.value === 'multipla'
                              ? ['', '', '', '']
                              : e.target.value === 'verofalso'
                                ? ['Vero', 'Falso']
                                : [],
                        });
                        return Object.assign({}, p, { quizDomande: qs });
                      });
                    }}
                    style={Object.assign({}, S.input, {
                      fontSize: 11,
                      padding: '3px 6px',
                      width: 'auto',
                      flex: 1,
                      color: 'var(--sb-text-1)',
                      background: 'var(--sb-input-bg)',
                    })}
                  >
                    {<option value="multipla">Scelta multipla</option>}
                    {<option value="verofalso">Vero/Falso</option>}
                    {<option value="aperta">Risposta aperta (AI)</option>}
                  </select>
                }
                {
                  <button
                    type="button"
                    aria-label="Rimuovi domanda"
                    onClick={function () {
                      setForm(function (p: any) {
                        return Object.assign({}, p, {
                          quizDomande: p.quizDomande.filter(function (_: any, j: number) {
                            return j !== i;
                          }),
                        });
                      });
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--sb-danger-fg)',
                      fontSize: 16,
                      minWidth: 24,
                      minHeight: 24,
                      flexShrink: 0,
                    }}
                  >
                    ×
                  </button>
                }
              </div>
            }
            {
              <input
                value={d.testo || ''}
                onInput={function (e: any) {
                  setForm(function (p: any) {
                    var qs = p.quizDomande.slice();
                    qs[i] = Object.assign({}, qs[i], { testo: e.target.value });
                    return Object.assign({}, p, { quizDomande: qs });
                  });
                }}
                placeholder="Testo della domanda…"
                aria-label="Testo della domanda"
                style={Object.assign({}, S.input, { marginBottom: 6, fontSize: 12 })}
              />
            }
            {d.tipo === 'multipla' && (
              <div>
                {(d.opzioni || ['', '', '', '']).map(function (op: any, j: number) {
                  return (
                    <div key={j} style={{ display: 'flex', gap: 5, marginBottom: 4, alignItems: 'center' }}>
                      {
                        <button
                          type="button"
                          aria-pressed={d.corretta === String(j)}
                          aria-label={'Segna come risposta corretta ' + (j + 1)}
                          onClick={function () {
                            setForm(function (p: any) {
                              var qs = p.quizDomande.slice();
                              qs[i] = Object.assign({}, qs[i], { corretta: String(j) });
                              return Object.assign({}, p, { quizDomande: qs });
                            });
                          }}
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            border: '2px solid ' + (d.corretta === String(j) ? '#22c55e' : 'var(--sb-line-strong)'),
                            background: d.corretta === String(j) ? '#22c55e' : 'transparent',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        />
                      }
                      {
                        <input
                          value={op}
                          onInput={function (e: any) {
                            setForm(function (p: any) {
                              var qs = p.quizDomande.slice();
                              var ops = (qs[i].opzioni || ['', '', '', '']).slice();
                              ops[j] = e.target.value;
                              qs[i] = Object.assign({}, qs[i], { opzioni: ops });
                              return Object.assign({}, p, { quizDomande: qs });
                            });
                          }}
                          placeholder={'Opzione ' + (j + 1)}
                          aria-label={'Opzione ' + (j + 1)}
                          style={Object.assign({}, S.input, { fontSize: 11, flex: 1 })}
                        />
                      }
                    </div>
                  );
                })}
                {
                  <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginTop: 2 }}>
                    ● = risposta corretta
                  </div>
                }
              </div>
            )}
            {d.tipo === 'verofalso' && (
              <div style={{ display: 'flex', gap: 8 }}>
                {['Vero', 'Falso'].map(function (vf) {
                  return (
                    <button
                      type="button"
                      aria-pressed={d.corretta === vf}
                      key={vf}
                      onClick={function () {
                        setForm(function (p: any) {
                          var qs = p.quizDomande.slice();
                          qs[i] = Object.assign({}, qs[i], { corretta: vf });
                          return Object.assign({}, p, { quizDomande: qs });
                        });
                      }}
                      style={{
                        flex: 1,
                        padding: '6px',
                        border: '2px solid ' + (d.corretta === vf ? 'var(--sb-success-fg)' : 'var(--sb-line-strong)'),
                        borderRadius: 8,
                        background: d.corretta === vf ? 'var(--sb-success-soft-bg)' : 'transparent',
                        color: d.corretta === vf ? 'var(--sb-success-fg)' : 'var(--sb-text-2)',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      {vf}
                    </button>
                  );
                })}
              </div>
            )}
            {d.tipo === 'aperta' && (
              <div style={{ fontSize: 11, color: 'var(--sb-text-3)', padding: '4px 0', fontStyle: 'italic' }}>
                ✨ L'AI valuterà punti di forza, lacune e suggerirà un'azione didattica
              </div>
            )}
          </div>
        );
      })}
      {
        <button
          type="button"
          onClick={function () {
            setForm(function (p: any) {
              return Object.assign({}, p, {
                quizDomande: (p.quizDomande || []).concat([
                  { tipo: 'multipla', testo: '', opzioni: ['', '', '', ''], corretta: '' },
                ]),
              });
            });
          }}
          style={{
            background: 'var(--sb-primary-soft-bg)',
            border: '1px dashed var(--sb-primary-soft-border)',
            borderRadius: 8,
            padding: '7px 12px',
            cursor: 'pointer',
            fontSize: 12,
            color: 'var(--sb-primary-fg)',
            width: '100%',
            fontWeight: 700,
          }}
        >
          + Aggiungi domanda
        </button>
      }
    </div>
  );
}
export default QuizBuilder;
