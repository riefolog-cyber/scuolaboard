// StudentiPanel.tsx  ·  pannello "Gestione Studenti" (assegnazione classi, export CSV).
import { compareStudenti } from './utils/format.ts';

function StudentiPanel(props: any) {
  var $ = props.$;
  return (
    <div style={{ flex: 1, padding: '24px 20px 40px', overflow: 'auto' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div
          className="surface-card"
          style={{
            borderRadius: 18,
            padding: '20px 22px',
            marginBottom: 18,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div>
            <h2
              style={{
                fontSize: 21,
                fontWeight: 900,
                color: 'var(--sb-text-1)',
                marginBottom: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              👥 Gestione Studenti
            </h2>
            <p style={{ fontSize: 13, color: 'var(--sb-text-3)', margin: 0 }}>
              Visualizza e gestisci gli studenti registrati, assegna classi e monitora le attività.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={function () {
                $.loadStudenti();
              }}
              className="btn btn-primary"
              style={{ padding: '9px 18px', fontWeight: 800, cursor: 'pointer' }}
            >
              🔄 Carica studenti
            </button>
            {$.studenti.length > 0 && (
              <button
                onClick={function () {
                  // Esporta gli studenti caricati (anno selezionato) in CSV con separatore ';' e BOM UTF-8.
                  var rows = [['Nome', 'Cognome', 'Classe', 'Email']];
                  $.studenti.forEach(function (s: any) {
                    rows.push([s.nome || '', s.cognome || '', s.classe || '', s.email || '']);
                  });
                  var csv = rows
                    .map(function (r) {
                      return r
                        .map(function (c) {
                          return '"' + String(c).replace(/"/g, '""') + '"';
                        })
                        .join(';');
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
                style={{ padding: '9px 16px', fontWeight: 700 }}
              >
                📥 Esporta CSV
              </button>
            )}
          </div>
        </div>

        {$.studenti.length === 0 && (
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

        {$.studenti.length > 0 &&
          (function () {
            var byClasse: any = {};
            $.studenti.forEach(function (s: any) {
              var cl = s.classe || 'Senza classe';
              if (!byClasse[cl]) byClasse[cl] = [];
              byClasse[cl].push(s);
            });
            var classiOrd = Object.keys(byClasse).sort();
            return classiOrd.map(function (cl) {
              var lista = byClasse[cl].slice().sort(compareStudenti);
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
                        border: '1px solid ' + (isSenza ? 'var(--sb-danger-soft-border)' : 'var(--sb-primary-soft-border)'),
                        color: isSenza ? 'var(--sb-danger-fg)' : 'var(--sb-primary-fg)',
                        borderRadius: 9,
                        padding: '4px 12px',
                        fontSize: 13,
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
                      return (
                        <div
                          key={s.uid}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '8px 10px',
                            borderRadius: 11,
                            background: 'var(--sb-bubble)',
                            border: '1px solid var(--sb-line)',
                          }}
                        >
                          <div
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 9,
                              background: 'var(--sb-accent-solid)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 11,
                              fontWeight: 800,
                              color: '#fff',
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
                                borderRadius: 8,
                                padding: '5px 9px',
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
            });
          })()}
      </div>
    </div>
  );
}
export default StudentiPanel;
