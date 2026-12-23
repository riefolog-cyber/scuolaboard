// StudentiPanel.tsx  ·  pannello "Gestione Studenti" (assegnazione classi, ricerca live, KPI, export CSV).
import { useMemo, useState } from 'react';
import { compareStudenti, sanitizeCsvCell } from './utils/format.ts';
import { chiaveStudente, estraiStudenteCasuale } from './utils/sorteggio.ts';

function StudentiPanel(props: any) {
  var $ = props.$;
  var [filtro, setFiltro] = useState('');
  var [estratto, setEstratto] = useState<any>(null);
  var [giaEstratti, setGiaEstratti] = useState<string[]>([]);
  var studenti = $.studenti || [];

  var stats = useMemo(
    function () {
      var classiSet = new Set<string>();
      var daAssegnare = 0;
      studenti.forEach(function (s: any) {
        if (s && s.classe) classiSet.add(String(s.classe));
        else daAssegnare++;
      });
      return {
        totale: studenti.length,
        classiAttive: classiSet.size,
        daAssegnare: daAssegnare,
      };
    },
    [studenti]
  );

  var gruppi = useMemo(
    function () {
      var q = filtro.trim().toLowerCase();
      var byClasse: Record<string, any[]> = {};
      studenti.forEach(function (s: any) {
        if (!s) return;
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
    [studenti, filtro]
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

  return (
    <div style={{ flex: 1, padding: '24px 20px 40px', overflow: 'auto' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div
          className="surface-card"
          style={{
            borderRadius: 18,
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
                borderRadius: 12,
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
              style={{ padding: '9px 18px', fontWeight: 800, cursor: 'pointer', borderRadius: 999 }}
            >
              🔄 Carica studenti
            </button>
            {studenti.length > 0 && (
              <button
                type="button"
                onClick={function () {
                  // Esporta gli studenti caricati (anno selezionato) in CSV con separatore ';' e BOM UTF-8.
                  var rows = [['Nome', 'Cognome', 'Classe', 'Email']];
                  studenti.forEach(function (s: any) {
                    rows.push([s.nome || '', s.cognome || '', s.classe || '', s.email || '']);
                  });
                  var csv = rows
                    .map(function (r) {
                      return r.map(sanitizeCsvCell).join(';');
                    })
                    .join('\r\n');
                  try {
                    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'studenti_' + String($.annoScolastico || 'bacheca').replace(/\//g, '-') + '.csv';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    setTimeout(function () {
                      URL.revokeObjectURL(url);
                    }, 1000);
                  } catch (e) {
                    if ($.showToast) $.showToast('Esportazione non riuscita in questo browser', 'err');
                  }
                }}
                className="btn btn-ghost"
                style={{ padding: '9px 16px', fontWeight: 700, borderRadius: 999 }}
              >
                📥 Esporta CSV
              </button>
            )}
          </div>
        </div>

        {studenti.length === 0 && (
          <div
            className="empty-state surface-card"
            style={{ padding: '48px 24px', borderRadius: 18, borderStyle: 'dashed' }}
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
                { label: 'Iscritti totali', icon: '👥', val: stats.totale, color: 'var(--sb-primary-fg)' },
                { label: 'Classi attive', icon: '🏫', val: stats.classiAttive, color: 'var(--sb-info-fg)' },
                {
                  label: 'Da assegnare',
                  icon: stats.daAssegnare > 0 ? '⚠️' : '✅',
                  val: stats.daAssegnare,
                  color: stats.daAssegnare > 0 ? 'var(--sb-warn-fg)' : 'var(--sb-success-fg)',
                },
              ].map(function (k) {
                return (
                  <div
                    key={k.label}
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 14,
                      padding: '12px 16px',
                      boxShadow: 'var(--sb-card-shadow)',
                    }}
                  >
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
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12,
                background: 'var(--sb-surface)',
                border: '1px solid var(--sb-line)',
                borderRadius: 14,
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
                    borderRadius: 999,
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
                  borderRadius: 16,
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
                        borderRadius: 999,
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

            {gruppi.length === 0 ? (
              <div
                style={{
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-line)',
                  borderRadius: 16,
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
                  }}
                >
                  Mostra tutti
                </button>
              </div>
            ) : (
              gruppi.map(function (g) {
                var cl = g.cl;
                var lista = g.lista;
                var isSenza = cl === 'Senza classe';
                return (
                  <div
                    key={cl}
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 16,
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
                          borderRadius: 999,
                          padding: '4px 13px',
                          fontSize: 12.5,
                          fontWeight: 800,
                        }}
                      >
                        {cl}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--sb-text-3)', fontWeight: 600 }}>
                        {lista.length + (lista.length !== 1 ? ' studenti' : ' studente')}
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
                              borderRadius: 12,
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
                                borderRadius: 999,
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
                                aria-label={'Assegna classe a ' + (s.nome || 'studente')}
                                value={s.classe || ''}
                                onChange={function (e: any) {
                                  $.aggiornaClasseStudente(s.uid, e.target.value || null);
                                }}
                                style={{
                                  background: 'var(--sb-input-bg)',
                                  border: '1px solid var(--sb-input-border)',
                                  borderRadius: 999,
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
              })
            )}
          </>
        )}
      </div>
    </div>
  );
}
export default StudentiPanel;
