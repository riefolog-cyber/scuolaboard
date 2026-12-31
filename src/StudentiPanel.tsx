// StudentiPanel.tsx  ·  pannello "Gestione Studenti" (assegnazione classi, ricerca live, KPI, export CSV).
import { useEffect, useMemo, useState } from 'react';
import { compareStudenti, sanitizeCsvCell } from './utils/format.ts';
import { scaricaFileTesto } from './utils/backup-anno.ts';
import { chiaveStudente, estraiStudenteCasuale } from './utils/sorteggio.ts';
import { generaGruppiCasuali, formatGruppiTesto } from './utils/gruppi.ts';
import { useCopyFeedback } from './hooks/useCopyFeedback.ts';

export const STUDENTI_PAGE_SIZE = 80;

function StudentiPanel(props: any) {
  var $ = props.$;
  var [filtro, setFiltro] = useState('');
  var [classeAttiva, setClasseAttiva] = useState<string>('tutte');
  var [limiteStudenti, setLimiteStudenti] = useState(STUDENTI_PAGE_SIZE);
  var [estratto, setEstratto] = useState<any>(null);
  var [giaEstratti, setGiaEstratti] = useState<string[]>([]);
  var [gruppiModo, setGruppiModo] = useState<'numero' | 'dimensione'>('numero');
  var [gruppiVal, setGruppiVal] = useState(3);
  var [gruppiGenerati, setGruppiGenerati] = useState<any[][] | null>(null);
  var copyEmail = useCopyFeedback(2000);
  var copyGruppi = useCopyFeedback(2000);
  var studenti = $.studenti || [];

  var stats = useMemo(
    function () {
      var classiSet = new Set<string>();
      var conteggiClassi: Record<string, number> = {};
      var daAssegnare = 0;
      studenti.forEach(function (s: any) {
        if (!s) return;
        if (s.classe) {
          var cl = String(s.classe);
          classiSet.add(cl);
          conteggiClassi[cl] = (conteggiClassi[cl] || 0) + 1;
        } else {
          daAssegnare++;
        }
      });
      var classiOrdinate = Array.from(classiSet).sort();
      return {
        totale: studenti.length,
        classiAttive: classiOrdinate.length,
        daAssegnare: daAssegnare,
        classiOrdinate: classiOrdinate,
        conteggiClassi: conteggiClassi,
      };
    },
    [studenti]
  );

  // Evita stati orfani se l'ultima riga della classe filtrata viene riassegnata.
  var classeEffettiva =
    classeAttiva === 'tutte' ||
    (classeAttiva === '_senza' ? stats.daAssegnare > 0 : !!stats.conteggiClassi[classeAttiva])
      ? classeAttiva
      : 'tutte';

  useEffect(
    function () {
      setLimiteStudenti(STUDENTI_PAGE_SIZE);
      setGruppiGenerati(null);
      copyGruppi.resetCopiato();
    },
    [filtro, classeEffettiva]
  );

  var gruppi = useMemo(
    function () {
      var q = filtro.trim().toLowerCase();
      var byClasse: Record<string, any[]> = {};
      studenti.forEach(function (s: any) {
        if (!s) return;
        if (classeEffettiva === '_senza' && s.classe) return;
        if (classeEffettiva !== 'tutte' && classeEffettiva !== '_senza' && String(s.classe || '') !== classeEffettiva) {
          return;
        }
        if (q) {
          var haystack = [s.nome || '', s.cognome || '', s.email || '', s.classe || '', s.uid || '']
            .join(' ')
            .toLowerCase();
          if (haystack.indexOf(q) < 0) return;
        }
        var cl = s.classe || 'Senza classe';
        if (!byClasse[cl]) byClasse[cl] = [];
        byClasse[cl].push(s);
      });
      return Object.keys(byClasse)
        .sort()
        .map(function (cl) {
          return { cl: cl, lista: byClasse[cl].slice().sort(compareStudenti) };
        });
    },
    [studenti, filtro, classeEffettiva]
  );

  var candidatiFiltrati = useMemo(
    function () {
      var list: any[] = [];
      gruppi.forEach(function (g) {
        g.lista.forEach(function (s: any) {
          list.push(s);
        });
      });
      return list;
    },
    [gruppi]
  );

  var estrattiVisibiliCount = useMemo(
    function () {
      var usati = new Set(giaEstratti);
      return candidatiFiltrati.filter(function (s) {
        return usati.has(chiaveStudente(s));
      }).length;
    },
    [candidatiFiltrati, giaEstratti]
  );

  // Disambigua le aria-label delle select solo in presenza di omonimi per nome.
  var nomiDuplicati = useMemo(
    function () {
      var conteggi: Record<string, number> = {};
      var dup = new Set<string>();
      studenti.forEach(function (s: any) {
        var key = String((s && s.nome) || '').trim().toLowerCase();
        if (!key) return;
        conteggi[key] = (conteggi[key] || 0) + 1;
        if (conteggi[key] === 2) dup.add(key);
      });
      return dup;
    },
    [studenti]
  );

  var gruppiVisibili = useMemo(
    function () {
      if (candidatiFiltrati.length <= limiteStudenti) {
        return gruppi.map(function (g) {
          return { cl: g.cl, lista: g.lista, totaleGruppo: g.lista.length };
        });
      }
      var rimasti = limiteStudenti;
      var out: Array<{ cl: string; lista: any[]; totaleGruppo: number }> = [];
      for (var i = 0; i < gruppi.length && rimasti > 0; i++) {
        var g = gruppi[i];
        var slice = g.lista.slice(0, rimasti);
        if (slice.length > 0) {
          out.push({ cl: g.cl, lista: slice, totaleGruppo: g.lista.length });
          rimasti -= slice.length;
        }
      }
      return out;
    },
    [gruppi, candidatiFiltrati.length, limiteStudenti]
  );

  return (
    <div style={{ flex: 1, padding: '24px 20px 40px', overflow: 'auto' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div
          className="surface-card"
          style={{
            padding: '20px 22px',
            marginBottom: 14,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              aria-hidden="true"
              style={{
                width: 42,
                height: 42,
                borderRadius: 8,
                background: 'var(--sb-accent-grad)',
                boxShadow: '0 6px 18px var(--sb-accent-glow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              🎓
            </div>
            <div>
              <h2
                style={{
                  fontSize: 21,
                  fontWeight: 900,
                  color: 'var(--sb-text-1)',
                  marginBottom: 4,
                }}
              >
                👥 Gestione Studenti
              </h2>
              <p style={{ fontSize: 13, color: 'var(--sb-text-3)', margin: 0 }}>
                Visualizza e gestisci gli studenti registrati, assegna classi e monitora le attività.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={function () {
                $.loadStudenti();
              }}
              className="btn btn-primary"
              style={{ padding: '9px 18px', fontWeight: 800, cursor: 'pointer' }}
            >
              🔄 Carica studenti
            </button>
            {studenti.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={candidatiFiltrati.length === 0}
                  onClick={function () {
                    var seen = new Set<string>();
                    var emails: string[] = [];
                    candidatiFiltrati.forEach(function (s: any) {
                      var mail = s && typeof s.email === 'string' ? s.email.trim() : '';
                      if (mail && !seen.has(mail)) {
                        seen.add(mail);
                        emails.push(mail);
                      }
                    });
                    if (emails.length === 0) {
                      if ($.showToast) $.showToast('Nessuna email valida negli studenti visibili', 'err');
                      return;
                    }
                    var testo = emails.join(', ');
                    if (copyEmail.copia(testo)) {
                      if ($.showToast) $.showToast('✉️ ' + emails.length + ' email copiate negli appunti');
                    } else if ($.showToast) {
                      $.showToast('Appunti non disponibili in questo browser', 'err');
                    }
                  }}
                  title="Copia gli indirizzi email degli studenti filtrati"
                  className="btn btn-ghost"
                  style={{ padding: '9px 14px', fontWeight: 700 }}
                >
                  {copyEmail.copiato ? '✓ Email copiate' : '✉️ Copia email'}
                </button>
                <button
                  type="button"
                  disabled={candidatiFiltrati.length === 0}
                  onClick={function () {
                    // Esporta gli studenti visibili (tutti o filtrati) in CSV con separatore ';' e BOM UTF-8.
                    var daEsportare = candidatiFiltrati;
                    var rows = [['Nome', 'Cognome', 'Classe', 'Email']];
                    daEsportare.forEach(function (s: any) {
                      rows.push([s.nome || '', s.cognome || '', s.classe || '', s.email || '']);
                    });
                    var csv = rows
                      .map(function (r) {
                        return r.map(sanitizeCsvCell).join(';');
                      })
                      .join('\r\n');
                    var suffissoClasse =
                      classeEffettiva === 'tutte'
                        ? ''
                        : classeEffettiva === '_senza'
                          ? '_senza-classe'
                          : '_' + classeEffettiva.replace(/[^a-zA-Z0-9_-]/g, '');
                    var filename =
                      'studenti_' + String($.annoScolastico || 'bacheca').replace(/\//g, '-') + suffissoClasse + '.csv';
                    if (!scaricaFileTesto('\uFEFF' + csv, filename, 'text/csv;charset=utf-8;')) {
                      if ($.showToast) $.showToast('Esportazione non riuscita in questo browser', 'err');
                    } else if ($.showToast) {
                      $.showToast('📥 Esportati ' + daEsportare.length + ' studenti in CSV');
                    }
                  }}
                  title={
                    classeEffettiva !== 'tutte' || filtro.trim()
                      ? 'Esporta ' + candidatiFiltrati.length + ' studenti filtrati'
                      : 'Esporta tutti gli studenti in CSV'
                  }
                  className="btn btn-ghost"
                  style={{ padding: '9px 16px', fontWeight: 700 }}
                >
                  {'📥 Esporta CSV' + (candidatiFiltrati.length > 0 ? ' (' + candidatiFiltrati.length + ')' : '')}
                </button>
              </>
            )}
          </div>
        </div>

        {studenti.length === 0 && (
          <div
            className="empty-state surface-card"
            style={{ padding: '48px 24px', borderRadius: 10, borderStyle: 'dashed' }}
          >
            <div className="empty-state-icon" style={{ fontSize: 52 }}>
              👥
            </div>
            <div className="empty-state-title">Nessuno studente caricato</div>
            <div className="empty-state-sub">
              Clicca "Carica studenti" per visualizzare l'elenco degli studenti registrati sulla piattaforma.
            </div>
          </div>
        )}

        {studenti.length > 0 && (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 10,
                marginBottom: 12,
              }}
            >
              {[
                {
                  key: 'tutte',
                  label: 'Iscritti totali',
                  icon: '👥',
                  val: stats.totale,
                  color: 'var(--sb-primary-fg)',
                  cliccabile: true,
                  attivo: classeEffettiva === 'tutte',
                  onClick: function () {
                    setClasseAttiva('tutte');
                  },
                },
                {
                  key: 'classi',
                  label: 'Classi attive',
                  icon: '🏫',
                  val: stats.classiAttive,
                  color: 'var(--sb-info-fg)',
                  cliccabile: false,
                  attivo: false,
                  onClick: null as any,
                },
                {
                  key: 'daAssegnare',
                  label: 'Da assegnare',
                  icon: stats.daAssegnare > 0 ? '⚠️' : '✅',
                  val: stats.daAssegnare,
                  color: stats.daAssegnare > 0 ? 'var(--sb-warn-fg)' : 'var(--sb-success-fg)',
                  cliccabile: stats.daAssegnare > 0,
                  attivo: classeEffettiva === '_senza',
                  onClick: function () {
                    setClasseAttiva(function (prev) {
                      return prev === '_senza' ? 'tutte' : '_senza';
                    });
                  },
                },
              ].map(function (k) {
                var stileCard = {
                  background: k.attivo ? 'var(--sb-primary-soft-bg)' : 'var(--sb-surface)',
                  border: '1px solid ' + (k.attivo ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                  borderRadius: 8,
                  padding: '12px 16px',
                  boxShadow: 'var(--sb-card-shadow)',
                  textAlign: 'left' as const,
                };
                var contenuto = (
                  <>
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 800,
                        color: k.color,
                        fontVariantNumeric: 'tabular-nums',
                        lineHeight: 1.15,
                      }}
                    >
                      {k.icon + ' ' + k.val}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--sb-text-3)', fontWeight: 600, marginTop: 2 }}>
                      {k.label}
                    </div>
                  </>
                );
                if (!k.cliccabile) {
                  return (
                    <div key={k.key} style={stileCard}>
                      {contenuto}
                    </div>
                  );
                }
                return (
                  <button
                    type="button"
                    key={k.key}
                    className="sb-kpi-filter-btn"
                    aria-pressed={k.attivo}
                    onClick={k.onClick}
                    style={Object.assign({}, stileCard, { cursor: 'pointer', width: '100%' })}
                  >
                    {contenuto}
                  </button>
                );
              })}
            </div>

            {(stats.classiOrdinate.length > 0 || stats.daAssegnare > 0) && (
              <div
                role="group"
                aria-label="Filtra per classe"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexWrap: 'wrap',
                  marginBottom: 12,
                }}
              >
                {[
                  { k: 'tutte', label: 'Tutte (' + stats.totale + ')', danger: false },
                ]
                  .concat(
                    stats.daAssegnare > 0
                      ? [{ k: '_senza', label: 'Senza classe (' + stats.daAssegnare + ')', danger: true }]
                      : []
                  )
                  .concat(
                    stats.classiOrdinate.map(function (cl) {
                      return { k: cl, label: cl + ' (' + stats.conteggiClassi[cl] + ')', danger: false };
                    })
                  )
                  .map(function (pill) {
                    var sel = classeEffettiva === pill.k;
                    return (
                      <button
                        type="button"
                        key={pill.k}
                        aria-pressed={sel}
                        onClick={function () {
                          setClasseAttiva(pill.k);
                        }}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border:
                            '1px solid ' +
                            (sel
                              ? pill.danger
                                ? 'var(--sb-danger-soft-border)'
                                : 'var(--sb-primary-soft-border)'
                              : 'var(--sb-line)'),
                          background: sel
                            ? pill.danger
                              ? 'var(--sb-danger-soft-bg)'
                              : 'var(--sb-primary-soft-bg)'
                            : 'var(--sb-surface)',
                          color: sel
                            ? pill.danger
                              ? 'var(--sb-danger-fg)'
                              : 'var(--sb-primary-fg)'
                            : 'var(--sb-text-2)',
                        }}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12,
                background: 'var(--sb-surface)',
                border: '1px solid var(--sb-line)',
                borderRadius: 8,
                padding: '6px 12px',
                boxShadow: 'var(--sb-card-shadow)',
              }}
            >
              <input
                type="search"
                aria-label="Filtra studenti"
                placeholder="🔍 Filtra per nome, cognome, email o classe…"
                value={filtro}
                onChange={function (e: any) {
                  setFiltro(e.target.value);
                }}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 13.5,
                  color: 'var(--sb-text-1)',
                  padding: '4px 2px',
                }}
              />
              {filtro && (
                <button
                  type="button"
                  aria-label="Pulisci filtro studenti"
                  onClick={function () {
                    setFiltro('');
                  }}
                  style={{
                    background: 'var(--sb-btn-soft-bg)',
                    border: '1px solid var(--sb-btn-soft-border)',
                    color: 'var(--sb-text-2)',
                    borderRadius: 6,
                    width: 26,
                    height: 26,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {candidatiFiltrati.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 14,
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-primary-soft-border)',
                  borderRadius: 10,
                  padding: '10px 14px',
                  boxShadow: 'var(--sb-card-shadow)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--sb-primary-fg)', letterSpacing: 0.6 }}>
                    🎲 SORTEGGIO
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--sb-text-3)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {'Estratti ' + estrattiVisibiliCount + '/' + candidatiFiltrati.length}
                  </span>
                  {estratto && (
                    <span
                      role="status"
                      aria-live="polite"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '3px 12px',
                        borderRadius: 6,
                        background: 'var(--sb-primary-soft-bg)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        color: 'var(--sb-primary-fg)',
                        fontSize: 13,
                        fontWeight: 800,
                      }}
                    >
                      {'✨ ' + (estratto.nome || '') + (estratto.cognome ? ' ' + estratto.cognome : '')}
                      {estratto.classe ? (
                        <span style={{ fontSize: 11, opacity: 0.85 }}>{'· ' + estratto.classe}</span>
                      ) : null}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {giaEstratti.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Reset giro sorteggio"
                      onClick={function () {
                        setGiaEstratti([]);
                        setEstratto(null);
                      }}
                      style={{ minHeight: 30, padding: '4px 12px' }}
                    >
                      ↺ Reset giro
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    aria-label="Estrai studente a sorte"
                    onClick={function () {
                      var res = estraiStudenteCasuale(candidatiFiltrati, giaEstratti);
                      setEstratto(res.studente);
                      setGiaEstratti(res.nuoviEstratti);
                    }}
                    style={{ minHeight: 30, padding: '4px 14px' }}
                  >
                    🎲 Estrai
                  </button>
                </div>
              </div>
            )}

            {candidatiFiltrati.length >= 2 && (
              <div
                style={{
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-line)',
                  borderRadius: 10,
                  padding: '10px 14px',
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--sb-text-2)', letterSpacing: 0.6 }}>
                    👥 GRUPPI DI LAVORO
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <select
                      aria-label="Modalità gruppi"
                      value={gruppiModo}
                      onChange={function (e: any) {
                        setGruppiModo(e.target.value === 'dimensione' ? 'dimensione' : 'numero');
                      }}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 6,
                        border: '1px solid var(--sb-line-strong)',
                        background: 'var(--sb-input-bg)',
                        color: 'var(--sb-text-1)',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      <option value="numero">N gruppi</option>
                      <option value="dimensione">Max per gruppo</option>
                    </select>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      aria-label="Valore gruppi"
                      value={gruppiVal}
                      onChange={function (e: any) {
                        var v = parseInt(e.target.value, 10);
                        setGruppiVal(isNaN(v) ? 2 : Math.max(2, Math.min(12, v)));
                      }}
                      style={{
                        width: 52,
                        padding: '4px 6px',
                        borderRadius: 6,
                        border: '1px solid var(--sb-line-strong)',
                        background: 'var(--sb-input-bg)',
                        color: 'var(--sb-text-1)',
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: 'center',
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      aria-label="Genera gruppi casuali"
                      onClick={function () {
                        setGruppiGenerati(
                          generaGruppiCasuali(candidatiFiltrati, { modo: gruppiModo, valore: gruppiVal })
                        );
                      }}
                      style={{ minHeight: 30, padding: '4px 12px' }}
                    >
                      🔀 Genera gruppi
                    </button>
                    {gruppiGenerati && gruppiGenerati.length > 0 && (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label="Copia gruppi negli appunti"
                          onClick={function () {
                            var labelClasse =
                              classeEffettiva === 'tutte'
                                ? ''
                                : classeEffettiva === '_senza'
                                  ? 'Senza classe'
                                  : classeEffettiva;
                            var ok = copyGruppi.copia(formatGruppiTesto(gruppiGenerati || [], labelClasse));
                            if (!ok && $.showToast) {
                              $.showToast('Copia non riuscita in questo browser', 'err');
                            }
                          }}
                          style={{ minHeight: 30, padding: '4px 10px' }}
                        >
                          {copyGruppi.copiato ? '✓ Copiati' : '📋 Copia'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label="Chiudi gruppi generati"
                          onClick={function () {
                            setGruppiGenerati(null);
                          }}
                          style={{ minHeight: 30, padding: '4px 8px' }}
                        >
                          ✕
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {gruppiGenerati && gruppiGenerati.length > 0 && (
                  <div
                    data-testid="gruppi-generati"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                      gap: 8,
                      marginTop: 10,
                    }}
                  >
                    {gruppiGenerati.map(function (gr, gi) {
                      return (
                        <div
                          key={gi}
                          style={{
                            background: 'var(--sb-bubble)',
                            border: '1px solid var(--sb-line-strong)',
                            borderRadius: 6,
                            padding: '8px 10px',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 11.5,
                              fontWeight: 800,
                              color: 'var(--sb-primary-fg)',
                              marginBottom: 4,
                            }}
                          >
                            {'Gruppo ' + (gi + 1) + ' (' + gr.length + ')'}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--sb-text-1)', lineHeight: 1.5 }}>
                            {gr
                              .map(function (s: any) {
                                return (((s && s.cognome) || '') + ' ' + ((s && s.nome) || '')).trim() || 'Studente';
                              })
                              .join(', ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {gruppi.length === 0 ? (
              <div
                style={{
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-line)',
                  borderRadius: 10,
                  padding: '28px 20px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--sb-text-2)', marginBottom: 10 }}>
                  Nessuno studente corrisponde alla ricerca
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={function () {
                    setFiltro('');
                    setClasseAttiva('tutte');
                  }}
                >
                  Mostra tutti
                </button>
              </div>
            ) : (
              <>
              {gruppiVisibili.map(function (g) {
                var cl = g.cl;
                var lista = g.lista;
                var totaleGruppo = g.totaleGruppo;
                var isSenza = cl === 'Senza classe';
                return (
                  <div
                    key={cl}
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 10,
                      padding: '16px 18px',
                      marginBottom: 14,
                      boxShadow: 'var(--sb-card-shadow)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        marginBottom: 12,
                        paddingBottom: 10,
                        borderBottom: '1px solid var(--sb-line)',
                      }}
                    >
                      <span
                        style={{
                          background: isSenza ? 'var(--sb-danger-soft-bg)' : 'var(--sb-primary-soft-bg)',
                          border:
                            '1px solid ' +
                            (isSenza ? 'var(--sb-danger-soft-border)' : 'var(--sb-primary-soft-border)'),
                          color: isSenza ? 'var(--sb-danger-fg)' : 'var(--sb-primary-fg)',
                          borderRadius: 6,
                          padding: '4px 13px',
                          fontSize: 12.5,
                          fontWeight: 800,
                        }}
                      >
                        {cl}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--sb-text-3)', fontWeight: 600 }}>
                        {totaleGruppo + (totaleGruppo !== 1 ? ' studenti' : ' studente')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {lista.map(function (s: any, idx: any) {
                        var kStud = chiaveStudente(s);
                        var isEstrattoCorrente = !!estratto && chiaveStudente(estratto) === kStud;
                        var isGiaEstratto = !isEstrattoCorrente && giaEstratti.indexOf(kStud) >= 0;
                        return (
                          <div
                            key={s.uid}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12,
                              padding: '8px 10px',
                              borderRadius: 8,
                              background: isEstrattoCorrente ? 'var(--sb-primary-soft-bg)' : 'var(--sb-bubble)',
                              border:
                                '1px solid ' +
                                (isEstrattoCorrente ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                              opacity: isGiaEstratto ? 0.72 : 1,
                              transition: 'background .18s ease, border-color .18s ease, opacity .18s ease',
                            }}
                          >
                            <div
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 6,
                                background: 'var(--sb-primary-soft-bg)',
                                border: '1px solid var(--sb-primary-soft-border)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 11,
                                fontWeight: 800,
                                color: 'var(--sb-primary-fg)',
                                flexShrink: 0,
                              }}
                            >
                              {idx + 1}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--sb-text-1)' }}>
                                {s.nome + ' ' + (s.cognome || '')}
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--sb-text-3)' }}>{s.email || s.uid}</div>
                            </div>
                            {$.isProf && (
                              <select
                                aria-label={
                                  'Assegna classe a ' +
                                  (function () {
                                    var nk = String(s.nome || '').trim().toLowerCase();
                                    return nk && nomiDuplicati.has(nk) && s.cognome
                                      ? String(s.nome).trim() + ' ' + String(s.cognome).trim()
                                      : s.nome || 'studente';
                                  })()
                                }
                                value={s.classe || ''}
                                onChange={function (e: any) {
                                  $.aggiornaClasseStudente(s.uid, e.target.value || null);
                                }}
                                style={{
                                  background: 'var(--sb-input-bg)',
                                  border: '1px solid var(--sb-input-border)',
                                  borderRadius: 6,
                                  padding: '5px 12px',
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  color: 'var(--sb-text-1)',
                                  cursor: 'pointer',
                                }}
                              >
                                <option value="">Nessuna</option>
                                {$.CLASSI_LIST.map(function (c: any) {
                                  return (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  );
                                })}
                              </select>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {candidatiFiltrati.length > limiteStudenti && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                    marginTop: 6,
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'var(--sb-surface)',
                    border: '1px solid var(--sb-line)',
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--sb-text-3)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {'Mostrati ' + Math.min(limiteStudenti, candidatiFiltrati.length) + ' di ' + candidatiFiltrati.length + ' studenti'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ borderRadius: 6, minHeight: 30 }}
                    onClick={function () {
                      setLimiteStudenti(function (n) {
                        return n + STUDENTI_PAGE_SIZE;
                      });
                    }}
                  >
                    {'Mostra altri ' + Math.min(STUDENTI_PAGE_SIZE, candidatiFiltrati.length - limiteStudenti)}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ borderRadius: 6, minHeight: 30 }}
                    onClick={function () {
                      setLimiteStudenti(candidatiFiltrati.length);
                    }}
                  >
                    Mostra tutti
                  </button>
                </div>
              )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
export default StudentiPanel;
