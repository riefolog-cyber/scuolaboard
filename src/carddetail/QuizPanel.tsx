// QuizPanel.tsx · ScuolaBoard · pannello estratto da CardDetail
import { Fragment } from 'react';
import BadgeAi from '../BadgeAi.tsx';
import { sanitizeCsvCell } from '../utils/format.ts';
import { scaricaFileTesto } from '../utils/backup-anno.ts';
import { useCopyFeedback } from '../hooks/useCopyFeedback.ts';
// Unico criterio di "risposta giusta" per punteggio, pannello prof e pannello studente.
import { rispostaGiusta, testoRisposta, quizTotale } from '../quiz-corretta.ts';

// Genera il contenuto CSV sicuro (anti Formula Injection) dei risultati quiz ordinati per %.
export function buildQuizRisultatiCsv(risProf: any[]): string {
  var rows: any[][] = [['Studente', 'Punteggio', 'Totale', 'Percentuale', 'Valutato AI', 'Data']];
  var ordinati = (risProf || []).slice().sort(function (a: any, b: any) {
    return ((b.punteggio || {}).pct || 0) - ((a.punteggio || {}).pct || 0);
  });
  ordinati.forEach(function (r: any) {
    var pt = r.punteggio || {};
    rows.push([
      r.studente || '',
      pt.score != null ? pt.score : 0,
      pt.totale != null ? pt.totale : 0,
      (pt.pct || 0) + '%',
      r.aiValutato ? 'Sì' : 'No',
      r.data || '',
    ]);
  });
  return rows
    .map(function (r) {
      return r.map(sanitizeCsvCell).join(';');
    })
    .join('\r\n');
}

// Calcola la percentuale di risposte corrette per ogni domanda chiusa (multipla / vero-falso).
export function calcolaAccuratezzaDomande(
  domande: any[],
  risposte: any[]
): Array<{ indice: number; testo: string; corrette: number; totale: number; pct: number }> {
  var out: Array<{ indice: number; testo: string; corrette: number; totale: number; pct: number }> = [];
  (domande || []).forEach(function (d: any, di: number) {
    if (!d || d.tipo === 'aperta') return;
    var corrette = 0;
    var totale = 0;
    (risposte || []).forEach(function (r: any) {
      if (!r || !r.risposte) return;
      var risp = r.risposte[di];
      if (risp === undefined || risp === null || risp === '') return;
      totale++;
      if (rispostaGiusta(d, risp)) corrette++;
    });
    out.push({
      indice: di,
      testo: String(d.testo || ''),
      corrette: corrette,
      totale: totale,
      pct: totale > 0 ? Math.round((corrette / totale) * 100) : 0,
    });
  });
  return out;
}

// Un quiz contiene domande generate dall'IA se ALMENO una ce n'è. Basta il badge a
// livello di quiz: segnalare ogni singola domanda renderebbe il pannello illeggibile,
// e la regola di AGENTS.md chiede che il contenuto IA sia contrassegnato — qui
// l'unità di contenuto che lo studente consuma è il quiz stesso.
// Le card create prima di questa marcatura non hanno il campo `ai` e restano senza
// badge: non sono state generate dall'IA e dichiararlo sarebbe falso.
// Costruisce un riepilogo testuale GDPR-safe (senza nomi studente) pronto per il ripasso in classe.
export function buildRiepilogoRipassoQuiz(
  titolo: string,
  accuratezza: Array<{ indice: number; testo: string; corrette: number; totale: number; pct: number }>,
  sogliaPct = 50
): string {
  var conRisposte = (accuratezza || []).filter(function (item) {
    return item && item.totale > 0;
  });
  var nome = String(titolo || 'Quiz').trim() || 'Quiz';
  if (!conRisposte.length) {
    return 'Riepilogo ripasso — ' + nome + '\nNessuna risposta chiusa registrata.';
  }
  var critiche = conRisposte
    .filter(function (item) {
      return item.pct < sogliaPct;
    })
    .slice()
    .sort(function (a, b) {
      return a.pct - b.pct || a.indice - b.indice;
    });
  if (!critiche.length) {
    var media = Math.round(
      conRisposte.reduce(function (acc, item) {
        return acc + item.pct;
      }, 0) / conRisposte.length
    );
    return (
      'Riepilogo ripasso — ' +
      nome +
      '\nNessuna domanda sotto il ' +
      sogliaPct +
      '% (media domande chiuse: ' +
      media +
      '%).'
    );
  }
  var lines = [
    'Riepilogo ripasso — ' + nome,
    'Domande sotto il ' + sogliaPct + '% di risposte corrette (dati aggregati, senza nomi):',
  ];
  critiche.forEach(function (item) {
    lines.push(
      '- D' +
        (item.indice + 1) +
        ' (' +
        item.pct +
        '%, ' +
        item.corrette +
        '/' +
        item.totale +
        '): ' +
        String(item.testo || '').trim()
    );
  });
  return lines.join('\n');
}

function haDomandeAi(domande: any[]): boolean {
  return (domande || []).some(function (d: any) {
    return d && d.ai === true;
  });
}

function QuizPanel({ $, c }: any) {
  var copyRipasso = useCopyFeedback();
  // Tratta come quiz ogni card che ha domande salvate (c.quizDomande non vuote),
  // anche se tipo non è esattamente 'quiz': card create/modificate tempo fa
  // possono avere quizDomande orfane con tipo diverso (bug fixato in
  // buildEditCard) — il dettaglio le mostrava solo tramite Modifica.
  return (
    c.quizDomande &&
    c.quizDomande.length > 0 && (
      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            color: 'var(--sb-primary-fg)',
            letterSpacing: 1,
            marginBottom: 8,
          }}
        >
          {'🧩 QUIZ · ' + c.quizDomande.length + ' domande'}
          {/* Il timer è REALE (scorre e, a zero, consegna da solo). `qSecondi` esiste
              solo per lo studente: il prof non risponde e non ha un orologio. */}
          {$.qSecondi && $.qSecondi[String(c.id)] != null
            ? ' ⏱ ' +
              Math.floor(($.qSecondi[String(c.id)] || 0) / 60) +
              ':' +
              String($.qSecondi[String(c.id)] % 60).padStart(2, '0')
            : c.quizTimer
              ? ' ⏱ ' + c.quizTimer + ' min'
              : ''}
        </div>
        {haDomandeAi(c.quizDomande) && <BadgeAi separatore={false} />}
        {$.isProf && !$.simulaSt
          ? (function () {
              // ── VISTA PROF: RISULTATI + classifica + valutazione aperte ──
              var risProf = ($.quizRisposte || []).filter(function (r: any) {
                return String(r.cardId) === String(c.id);
              });
              var domProf = c.quizDomande || [];
              var haAperte = domProf.some(function (d: any) {
                return d.tipo === 'aperta';
              });
              // "Tutte valutate" vuol dire che non c'è più NULLA da fare: le valutazioni
              // fallite restano in `aiErrori` e il bottone torna utilizzabile (prima un
              // fallimento silenzioso metteva il docente davanti a "✓ Tutte valutate"
              // con il bottone disabilitato, e l'unica uscita era cancellare le risposte
              // della classe intera).
              var errorCount = risProf.reduce(function (n: number, r: any) {
                return n + ((r.aiErrori || []).length ? r.aiErrori.length : 0);
              }, 0);
              var daValutare = risProf.filter(function (r: any) {
                return !r.aiValutato || (r.aiErrori || []).length;
              }).length;
              var tutteValutate = risProf.length > 0 && daValutare === 0;
              var pendingCount = risProf.filter(function (r: any) {
                return !r.aiValutato;
              }).length;
              var accuratezza = risProf.length > 0 ? calcolaAccuratezzaDomande(domProf, risProf) : [];
              return (
                <div>
                  <div
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-text-2)', letterSpacing: 1 }}>
                        {'📊 RISULTATI (' + risProf.length + ' studenti)'}
                      </div>
                      <button
                        type="button"
                        onClick={function (e: any) {
                          e.stopPropagation();
                          $.confirmResetRisposte(c.id);
                        }}
                        style={{
                          background: 'var(--sb-danger-soft-bg)',
                          border: '1px solid var(--sb-danger-soft-border)',
                          borderRadius: 999,
                          padding: '4px 11px',
                          cursor: 'pointer',
                          fontSize: 11,
                          color: 'var(--sb-danger-fg)',
                          fontWeight: 700,
                        }}
                        title="Cancella tutte le risposte al quiz"
                      >
                        🗑️ Reset
                      </button>
                      {risProf.length > 0 && (
                        <button
                          type="button"
                          aria-label="Esporta risultati quiz in CSV"
                          title="Esporta risultati quiz in CSV"
                          onClick={function (e: any) {
                            e.stopPropagation();
                            var csv = buildQuizRisultatiCsv(risProf);
                            var slug = String(c.titolo || c.id || 'quiz')
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '_')
                              .replace(/^_|_$/g, '')
                              .slice(0, 40);
                            if (
                              !scaricaFileTesto(
                                '\uFEFF' + csv,
                                'risultati_quiz_' + (slug || 'quiz') + '.csv',
                                'text/csv;charset=utf-8;'
                              ) &&
                              $.showToast
                            ) {
                              $.showToast('Esportazione CSV non riuscita in questo browser', 'err');
                            }
                          }}
                          style={{
                            background: 'var(--sb-info-soft-bg)',
                            border: '1px solid var(--sb-info-soft-border)',
                            borderRadius: 999,
                            padding: '4px 11px',
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--sb-info-fg)',
                            fontWeight: 700,
                          }}
                        >
                          📥 CSV
                        </button>
                      )}
                    </div>
                    {haAperte && (
                      <button
                        type="button"
                        onClick={function () {
                          $.valutaAperteProfAI(c, risProf);
                        }}
                        disabled={$.qLoading || (tutteValutate && !errorCount)}
                        style={{
                          fontSize: 11,
                          padding: '6px 14px',
                          background: tutteValutate
                            ? 'var(--sb-success-soft-bg)'
                            : $.qLoading
                              ? 'var(--sb-btn-soft-bg)'
                              : 'var(--sb-accent-grad)',
                          border: tutteValutate ? '1px solid var(--sb-success-soft-border)' : 'none',
                          borderRadius: 999,
                          cursor: $.qLoading || (tutteValutate && !errorCount) ? 'not-allowed' : 'pointer',
                          color: tutteValutate ? 'var(--sb-success-fg)' : $.qLoading ? 'var(--sb-text-3)' : '#fff',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        {$.qLoading ? (
                          <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⚙️</span>
                        ) : (
                          '🤖'
                        )}
                        {$.qLoading
                          ? 'Valutazione in corso…'
                          : errorCount > 0
                            ? '↻ Riprova (' + errorCount + ' non riuscite)'
                            : tutteValutate
                              ? '✓ Tutte valutate'
                              : 'Valuta risposte aperte con AI' + (pendingCount > 0 ? ' (' + pendingCount + ')' : '')}
                      </button>
                    )}
                    {errorCount > 0 && (
                      // Dillo esplicitamente: prima un fallimento era invisibile e il
                      // punteggio restava quello senza quelle risposte.
                      <div style={{ fontSize: 10, color: 'var(--sb-warn-fg)', marginTop: 6, lineHeight: 1.5 }}>
                        ⚠️ {errorCount} valutazioni non sono riuscite (throttle o rete): non entrano nel
                        punteggio finché non le rilanci. Il voto dell'IA è un riscontro, non un voto.
                      </div>
                    )}
                  </div>
                  {risProf.length === 0 && (
                    <div
                      style={{ fontSize: 11, color: 'var(--sb-text-3)', textAlign: 'center', padding: '6px 0' }}
                    >
                      Nessuno ha ancora risposto
                    </div>
                  )}
                  {accuratezza.length > 0 && (function () {
                    var critiche = accuratezza.filter(function (item) {
                      return item.totale > 0 && item.pct < 50;
                    });
                    return (
                    <div
                      style={{
                        borderRadius: 14,
                        background: 'var(--sb-surface)',
                        border: '1px solid var(--sb-line)',
                        padding: '11px 13px',
                        marginBottom: 10,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 800,
                              color: 'var(--sb-text-3)',
                              letterSpacing: 0.9,
                            }}
                          >
                            📈 ANDAMENTO PER DOMANDA
                          </span>
                          {critiche.length > 0 && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                color: 'var(--sb-danger-fg)',
                                background: 'var(--sb-danger-soft-bg)',
                                border: '1px solid var(--sb-danger-soft-border)',
                                borderRadius: 999,
                                padding: '2px 8px',
                              }}
                            >
                              {'⚠️ ' + critiche.length + ' da ripassare (<50%)'}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label="Copia riepilogo ripasso quiz"
                          title="Copia riepilogo aggregato senza nomi studente"
                          onClick={function (e: any) {
                            e.stopPropagation();
                            var testo = buildRiepilogoRipassoQuiz(c.titolo || 'Quiz', accuratezza);
                            if (copyRipasso.copia(testo)) {
                              if ($.showToast) $.showToast('Riepilogo ripasso copiato ✓', 'ok');
                            } else if ($.showToast) {
                              $.showToast('Appunti non disponibili in questo browser', 'warn');
                            }
                          }}
                          style={{
                            background: 'var(--sb-btn-soft-bg)',
                            border: '1px solid var(--sb-btn-soft-border)',
                            color: 'var(--sb-text-2)',
                            borderRadius: 999,
                            padding: '3px 10px',
                            fontSize: 10.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {copyRipasso.copiato ? '✓ Copiato' : '📋 Copia ripasso'}
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {accuratezza.map(function (item) {
                          var isCritica = item.totale > 0 && item.pct < 50;
                          var barCol =
                            item.pct >= 75
                              ? 'var(--c-success, #4ade80)'
                              : item.pct >= 50
                                ? 'var(--c-warn, #facc15)'
                                : 'var(--c-danger, #f87171)';
                          return (
                            <div key={item.indice}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 800,
                                    color: isCritica ? 'var(--sb-danger-fg)' : 'var(--sb-text-2)',
                                    width: 28,
                                    flexShrink: 0,
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {'D' + (item.indice + 1)}
                                </span>
                                <div
                                  style={{
                                    flex: 1,
                                    height: 7,
                                    borderRadius: 999,
                                    background: 'var(--sb-track-bg)',
                                    overflow: 'hidden',
                                  }}
                                  title={item.testo}
                                >
                                  <div
                                    style={{
                                      height: '100%',
                                      width: item.pct + '%',
                                      borderRadius: 999,
                                      background: barCol,
                                      transition: 'width .3s ease',
                                    }}
                                  />
                                </div>
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: isCritica ? 'var(--sb-danger-fg)' : 'var(--sb-text-2)',
                                    width: 66,
                                    textAlign: 'right',
                                    flexShrink: 0,
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {item.pct + '% (' + item.corrette + '/' + item.totale + ')'}
                                </span>
                              </div>
                              {isCritica && (
                                <div
                                  style={{
                                    marginLeft: 36,
                                    marginTop: 2,
                                    fontSize: 10.5,
                                    color: 'var(--sb-danger-fg)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    minWidth: 0,
                                  }}
                                >
                                  <span style={{ fontWeight: 800, flexShrink: 0 }}>Da ripassare:</span>
                                  <span
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                      color: 'var(--sb-text-2)',
                                    }}
                                  >
                                    {item.testo}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })()}
                  {risProf
                    .slice()
                    .sort(function (a: any, b: any) {
                      return ((b.punteggio || {}).pct || 0) - ((a.punteggio || {}).pct || 0);
                    })
                    .map(function (r: any, ri: number) {
                      var colore =
                        ((r.punteggio || {}).pct || 0) >= 75
                          ? 'var(--sb-success-fg)'
                          : ((r.punteggio || {}).pct || 0) >= 50
                            ? 'var(--sb-warn-fg)'
                            : 'var(--sb-danger-fg)';
                      return (
                        <div
                          key={ri}
                          style={{
                            borderRadius: 12,
                            background: 'var(--sb-surface)',
                            border: '1px solid var(--sb-line)',
                            padding: '12px 14px',
                            marginBottom: 10,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--sb-text-1)' }}>{r.studente}</div>
                              <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>{$.timeAgo(r.data)}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: 900, fontSize: 20, color: colore }}>
                                {((r.punteggio || {}).pct || 0) + '%'}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                                {((r.punteggio || {}).score || 0) + ' / ' + ((r.punteggio || {}).totale || 0) + ' pt'}
                              </div>
                              {haAperte && !r.aiValutato && (
                                <div style={{ fontSize: 11, color: 'var(--sb-warn-fg)', fontWeight: 700, marginTop: 2 }}>
                                  ⏳ attende valutazione AI
                                </div>
                              )}
                              {haAperte && r.aiValutato && (
                                <div style={{ fontSize: 11, color: 'var(--sb-success-fg)', fontWeight: 700, marginTop: 2 }}>
                                  ✓ valutato con AI
                                </div>
                              )}
                            </div>
                          </div>
                          {domProf.some(function (d: any) {
                            return d.tipo !== 'aperta';
                          }) && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: haAperte ? 8 : 0 }}>
                              {domProf.map(function (d: any, di: number) {
                                if (d.tipo === 'aperta') return null;
                                var risp = r.risposte && r.risposte[di];
                                // STESSA regola del punteggio (src/quiz-corretta.ts). Qui
                                // il confronto era `risp === d.corretta`: numero contro
                                // stringa, quindi segnava ❌ anche le risposte giuste
                                // mentre il punteggio le contava — due pannelli che si
                                // contraddicevano. E sui vero/falso mostrava "0"/"1"
                                // invece di "Vero"/"Falso".
                                var corretta = rispostaGiusta(d, risp);
                                var rispTxt = testoRisposta(d, risp);
                                return (
                                  <div
                                    key={di}
                                    // data-testid: il test d'integrazione verifica che i
                                    // segni dicano la stessa cosa del punteggio, e per
                                    // farlo deve poterli leggere senza dipendere dagli stili.
                                    data-testid="segno-risposta"
                                    style={{
                                      background: corretta ? 'var(--sb-success-soft-bg)' : 'var(--sb-danger-soft-bg)',
                                      border: '1px solid ' + (corretta ? 'var(--sb-success-soft-border)' : 'var(--sb-danger-soft-border)'),
                                      borderRadius: 999,
                                      padding: '3px 9px',
                                      fontSize: 11,
                                      color: corretta ? 'var(--sb-success-fg)' : 'var(--sb-danger-fg)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 4,
                                    }}
                                  >
                                    <span>{corretta ? '✓' : '✗'}</span>
                                    <span style={{ color: 'var(--sb-text-2)' }}>{'D' + (di + 1) + ':'}</span>
                                    <span>{rispTxt}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {haAperte && r.aiValutato && (
                            <div>
                              {domProf.map(function (d: any, di: number) {
                                if (d.tipo !== 'aperta') return null;
                                // `aiScores` è indicizzato dall'indice ASSOLUTO della domanda
                                // (`aiScores[out.idx]` in useQuiz). I due fallback che c'erano
                                // prima (di+1 e "la prima aperta") potevano attribuire a una
                                // domanda il giudizio di un'altra, in silenzio.
                                var s = (r.aiScores || {})[di] || null;
                                var risposta = r.risposte && r.risposte[di];
                                return <Fragment key={di}>{$.ValutazioneApertaAI(s, risposta, di, d, true)}</Fragment>;
                              })}
                            </div>
                          )}
                          {haAperte && !r.aiValutato && (
                            <div>
                              {domProf.map(function (d: any, di: number) {
                                if (d.tipo !== 'aperta') return null;
                                var risposta = r.risposte && r.risposte[di];
                                return (
                                  <div
                                    key={di}
                                    style={{
                                      background: 'var(--sb-surface-2)',
                                      border: '1px solid var(--sb-line)',
                                      borderRadius: 12,
                                      padding: '8px 10px',
                                      marginBottom: 6,
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: 11,
                                        fontWeight: 800,
                                        color: 'var(--sb-text-2)',
                                        marginBottom: 4,
                                      }}
                                    >
                                      {'D' + (di + 1) + ' (aperta): ' + d.testo}
                                    </div>
                                    {risposta ? (
                                      <div
                                        style={{
                                          fontSize: 12,
                                          color: 'var(--sb-text-2)',
                                          fontStyle: 'italic',
                                          lineHeight: 1.6,
                                        }}
                                      >
                                        {'"' + risposta + '"'}
                                      </div>
                                    ) : (
                                      <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                                        (nessuna risposta)
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  {/* ANTEPRIMA DOMANDE (sempre visibile al prof) */}
                  <div style={{ marginTop: 14 }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: 'var(--sb-primary-fg)',
                        letterSpacing: 1,
                        marginBottom: 8,
                      }}
                    >
                      {'📝 DOMANDE (' + domProf.length + ')'}
                    </div>
                    {domProf.map(function (d: any, di: number) {
                      return (
                        <div
                          key={di}
                          style={{
                            background: 'var(--sb-primary-soft-bg)',
                            border: '1px solid var(--sb-primary-soft-border)',
                            borderRadius: 10,
                            padding: '9px 12px',
                            marginBottom: 6,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <span
                              style={{
                                background: 'var(--sb-accent-solid)',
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
                              {di + 1}
                            </span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--sb-text-1)' }}>
                              {d.testo}
                            </span>
                          </div>
                          {(d.tipo === 'multipla' || d.tipo === 'verofalso') && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                              {(d.opzioni || []).map(function (opt: any, oi: number) {
                                var isCorretta = String(d.corretta) === String(oi);
                                return (
                                  <span
                                    key={oi}
                                    style={{
                                      background: isCorretta ? 'var(--sb-success-soft-bg)' : 'var(--sb-surface)',
                                      border:
                                        '1px solid ' + (isCorretta ? 'var(--sb-success-soft-border)' : 'var(--sb-line)'),
                                      borderRadius: 999,
                                      padding: '2px 8px',
                                      fontSize: 11,
                                      color: isCorretta ? 'var(--sb-success-fg)' : 'var(--sb-text-2)',
                                      fontWeight: isCorretta ? 700 : 500,
                                    }}
                                  >
                                    {opt}
                                    {isCorretta ? ' ✓' : ''}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                          {d.tipo === 'aperta' && (
                            <div
                              style={{ fontSize: 11, color: 'var(--sb-text-3)', fontStyle: 'italic', marginTop: 2 }}
                            >
                              Risposta aperta (AI)
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()
          : (function () {
              // Le risposte INTERATTIVE vivono in qRisposte (mappa per cardId),
              // mentre quizRisposte è l'ARRAY dal listener quiz_risposte.
              var risposteUtente = ($.qRisposte && $.qRisposte[String(c.id)]) || {};
              // Risposta già inviata: cerca il doc dello studente corrente
              // nell'array quizRisposte (dal listener). NON usiamo c.risposte:
              // le Firestore Rules vietano allo studente di scriverlo.
              var miaRisposta: any = null;
              ($.quizRisposte || []).forEach(function (r: any) {
                if (r.studente === $.myName($.user)) miaRisposta = r;
              });
              // Badge di chiusura: mostra "Quiz completato" sia quando il
              // doc dal listener è arrivato (miaRisposta) sia subito dopo
              // l'invio (qInviati per card) — feedback immediato senza aspettare il
              // roundtrip Firestore (che prima falliva per permission-denied).
              // `qInviati` è per cardId: con il vecchio booleano globale,aprendo un
              // secondo quiz il bottone ricompariva pur avendo già consegnato.
              var giaRisposto =
                (miaRisposta && miaRisposta.risposte) ||
                ($.qInviati && $.qInviati[String(c.id)] === true) ||
                $.qInviato;
              return giaRisposto ? (
                <div>
                  <div
                    style={{
                      background: 'var(--sb-success-soft-bg)',
                      border: '1px solid var(--sb-success-soft-border)',
                      borderRadius: 10,
                      padding: '10px 14px',
                    }}
                  >
                    <div style={{ fontWeight: 800, color: 'var(--sb-success-fg)', marginBottom: 6, fontSize: 12 }}>
                      ✅ Quiz completato
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--sb-text-2)' }}>
                      Punteggio:{' '}
                      <strong>
                        {(miaRisposta || {}).punteggio && miaRisposta.punteggio.score != null
                          ? miaRisposta.punteggio.score
                          : 0}
                        /{quizTotale(c.quizDomande)}
                      </strong>
                    </div>
                  </div>
                  {/* ── RIEPILOGO: esiti + valutazione AI del prof ── */}
                  {miaRisposta && miaRisposta.risposte && (
                    <div style={{ marginTop: 12 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          color: 'var(--sb-text-3)',
                          letterSpacing: 1,
                          marginBottom: 8,
                        }}
                      >
                        📋 ESITO
                      </div>
                      {c.quizDomande.map(function (d: any, di: number) {
                        var risp = miaRisposta.risposte[di];
                        if (d.tipo === 'aperta') {
                          var s = (miaRisposta.aiScores || {})[di] || null;
                          return (
                            <div
                              key={di}
                              style={{
                                background: 'var(--sb-surface)',
                                border: '1px solid var(--sb-line)',
                                borderRadius: 10,
                                padding: '9px 12px',
                                marginBottom: 8,
                              }}
                            >
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: 'var(--sb-text-2)',
                                  marginBottom: 4,
                                }}
                              >
                                {'D' + (di + 1) + ' (aperta): ' + d.testo}
                              </div>
                              {risp ? (
                                <div
                                  style={{
                                    fontSize: 12,
                                    color: 'var(--sb-text-2)',
                                    fontStyle: 'italic',
                                    lineHeight: 1.6,
                                    marginBottom: 6,
                                  }}
                                >
                                  {'"' + risp + '"'}
                                </div>
                              ) : (
                                <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>(nessuna risposta)</div>
                              )}
                              {miaRisposta.aiValutato && s ? (
                                <Fragment key={di}>{$.ValutazioneApertaAI(s, risp, di, d, !!$.isProf)}</Fragment>
                              ) : (
                                <div style={{ fontSize: 11, color: 'var(--sb-warn-fg)', fontWeight: 700 }}>
                                  ⏳ attende la valutazione del prof
                                </div>
                              )}
                            </div>
                          );
                        }
                        var corretta = rispostaGiusta(d, risp);
                        var rispTxt = testoRisposta(d, risp);
                        return (
                          <div
                            key={di}
                            style={{
                              background: corretta ? 'var(--sb-success-soft-bg)' : 'var(--sb-danger-soft-bg)',
                              border: '1px solid ' + (corretta ? 'var(--sb-success-soft-border)' : 'var(--sb-danger-soft-border)'),
                              borderRadius: 12,
                              padding: '8px 12px',
                              marginBottom: 6,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <span style={{ fontSize: 14, flexShrink: 0 }}>{corretta ? '✅' : '❌'}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sb-text-1)' }}>
                                {di + 1 + '. ' + d.testo}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--sb-text-2)', marginTop: 2 }}>
                                La tua risposta: <strong style={{ color: 'var(--sb-text-1)' }}>{rispTxt}</strong>
                                {!corretta && d.corretta != null && d.corretta !== '' && (
                                  <span style={{ color: 'var(--sb-success-fg)' }}>
                                    {' — corretta: ' +
                                      (d.opzioni && d.opzioni[d.corretta] ? d.opzioni[d.corretta] : d.corretta)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  {c.quizDomande.map(function (d: any, di: number) {
                    var rispostaUtente = risposteUtente[di];
                    return (
                      <div
                        key={di}
                        style={{
                          background: 'var(--sb-surface)',
                          border: '1px solid var(--sb-line)',
                          borderRadius: 10,
                          padding: '10px 14px',
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--sb-text-1)', marginBottom: 8 }}>
                          {di + 1 + '. ' + d.testo}
                        </div>
                        {(d.opzioni || []).map(function (opt: any, oi: number) {
                          var sel = rispostaUtente === oi;
                          return (
                            <button
                              type="button"
                              key={oi}
                              onClick={function () {
                                var nuovo = Object.assign({}, risposteUtente);
                                nuovo[di] = oi;
                                $.setQRisposte(function (p: any) {
                                  var nr = Object.assign({}, p);
                                  nr[String(c.id)] = nuovo;
                                  return nr;
                                });
                              }}
                              style={{
                                display: 'block',
                                width: '100%',
                                textAlign: 'left',
                                padding: '8px 12px',
                                marginBottom: 5,
                                borderRadius: 12,
                                border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                                background: sel ? 'var(--sb-primary-soft-bg)' : 'var(--sb-surface-2)',
                                color: sel ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: sel ? 700 : 500,
                              }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                        {d.tipo === 'aperta' && (
                          <textarea
                            value={typeof rispostaUtente === 'string' ? rispostaUtente : ''}
                            onInput={function (e: any) {
                              var nuovo = Object.assign({}, risposteUtente);
                              nuovo[di] = e.target.value;
                              $.setQRisposte(function (p: any) {
                                var nr = Object.assign({}, p);
                                nr[String(c.id)] = nuovo;
                                return nr;
                              });
                            }}
                            placeholder="Scrivi qui la tua risposta…"
                            aria-label={'Risposta aperta alla domanda ' + (di + 1)}
                            maxLength={2000}
                            rows={3}
                            style={{
                              width: '100%',
                              background: 'var(--sb-input-bg)',
                              border: '1px solid var(--sb-input-border)',
                              borderRadius: 12,
                              padding: '8px 10px',
                              color: 'var(--sb-text-1)',
                              fontSize: 13,
                              fontFamily: 'inherit',
                              resize: 'vertical',
                              boxSizing: 'border-box',
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                  {!$.isProf &&
                    (function () {
                      var complete = c.quizDomande.every(function (q: any, qi: number) {
                        var r = risposteUtente[qi];
                        if (q.tipo === 'aperta') return typeof r === 'string' && r.trim().length > 0;
                        return r !== undefined && r !== null;
                      });
                      return (
                        <div>
                          {(Object.keys(risposteUtente).length > 0 || ($.qBozzaRipristinata && $.qBozzaRipristinata[String(c.id)])) && (
                            <div
                              style={{
                                fontSize: 11,
                                color: 'var(--sb-text-3)',
                                marginBottom: 6,
                                marginTop: 2,
                              }}
                            >
                              {$.qBozzaRipristinata && $.qBozzaRipristinata[String(c.id)]
                                ? '💾 Risposte ripristinate dalla bozza locale (salvataggio automatico attivo)'
                                : '💾 Risposte salvate automaticamente su questo dispositivo'}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={function () {
                              $.inviaRisposteQuiz(c.id);
                            }}
                            disabled={!complete}
                            style={{
                              width: '100%',
                              padding: 11,
                              marginTop: 4,
                              background: complete ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
                              border: 'none',
                              borderRadius: 999,
                              color: complete ? '#fff' : 'var(--sb-text-3)',
                              fontSize: 13,
                              fontWeight: 800,
                              cursor: complete ? 'pointer' : 'not-allowed',
                            }}
                          >
                            Invia risposte
                          </button>
                        </div>
                      );
                    })()}
                </div>
              );
            })()}
      </div>
    )
  );
}
export default QuizPanel;
