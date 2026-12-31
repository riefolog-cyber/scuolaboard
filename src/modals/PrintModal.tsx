// PrintModal.tsx  ·  ScuolaBoard  ·  Stampa / PDF della bacheca
// Mostra un'anteprima "foglio" delle card VISIBILI (la griglia applica già i
// filtri classe/anno) e stampa con window.print(). I pulsanti e il backdrop
// sono nascosti alla stampa dalla regola @media print (classe .print-area).
import { useEffect, useState } from 'react';
import { etichettaClassi } from '../card-classi.ts';
import { buildBackupMarkdown, buildBackupJson, scaricaFileTesto } from '../utils/backup-anno.ts';
import { selezionaPianoSettimana, formatPianoSettimanaTesto } from '../utils/piano-settimana.ts';
import { scaricaScadenzeIcs } from '../utils/ical.ts';
import { useCopyFeedback } from '../hooks/useCopyFeedback.ts';
import { useBackupImport } from '../hooks/useBackupImport.ts';
import FocusTrap from './focusTrap.tsx';

function fmtData(d: any) {
  try {
    return new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch (e) {
    return '';
  }
}

function PrintModal(props: any) {
  // ATTENZIONE: nessun early-return prima degli hook (regola React: stesso
  // numero di hook a ogni render). Il return null arriva DOPO tutti gli hook.
  var { copiato, copia, resetCopiato } = useCopyFeedback(2000);
  var copyPiano = useCopyFeedback(2000);
  var [giorniPiano, setGiorniPiano] = useState<7 | 14>(7);
  var {
    importPreview,
    importErr,
    importing,
    fileInputRef,
    resetImport,
    annullaPreview,
    apriPicker,
    gestisciFileBackup,
    confermaImportazione,
  } = useBackupImport(props.importaBackupCards);

  // Blocca lo scroll di sfondo e consente la chiusura con Escape mentre l'anteprima è aperta.
  useEffect(
    function () {
      if (!props.showStampa) {
        resetCopiato();
        copyPiano.resetCopiato();
        setGiorniPiano(7);
        resetImport();
        return;
      }
      var prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopImmediatePropagation();
          e.stopPropagation();
          props.setShowStampa(false);
        }
      }
      document.addEventListener('keydown', onKeyDown, true);
      return function () {
        document.body.style.overflow = prev;
        document.removeEventListener('keydown', onKeyDown, true);
      };
    },
    [props.showStampa, props.setShowStampa]
  );

  if (!props.showStampa) return null;

  // Il foglio è un documento che finisce in classe: proposte non ancora
  // approvate e card nascoste restano fuori. `visibleSorted` è già filtrato per
  // anno/classe, ma NON per lo stato di pubblicazione.
  var tutte = props.visibleSorted || props.cards || [];
  var cards = tutte.filter(function (c: any) {
    return c && !c.proposta && c.visibile !== false;
  });
  var fuori = tutte.length - cards.length;
  var filtri: string[] = [];
  var fc = String(props.filterClasse || '');
  if (fc === '_solo') filtri.push('solo prof');
  else if (fc && fc !== 'tutte') filtri.push('classe ' + fc);
  if (props.isProf && !props.simulaSt && filtri.length === 0) filtri.push('tutte le classi');

  var pianoNowMs = Date.now();
  var piano14 = selezionaPianoSettimana(cards, pianoNowMs, 14);
  var pianoVoci = giorniPiano === 14 ? piano14 : selezionaPianoSettimana(cards, pianoNowMs, 7);

  function copiaPianoSettimana() {
    var testo = formatPianoSettimanaTesto(pianoVoci, {
      anno: props.annoScolastico,
      ambito: filtri.join(', '),
      giorni: giorniPiano,
    });
    if (!testo) return;
    copyPiano.copia(testo);
  }

  function esportaPianoIcs() {
    if (!pianoVoci.length) return;
    var byId = new Map<string, any>();
    cards.forEach(function (c: any, i: number) {
      byId.set(String(c.id || i), c);
    });
    var cardsPiano: any[] = [];
    pianoVoci.forEach(function (v) {
      var match = byId.get(v.id);
      if (match) cardsPiano.push(match);
    });
    var baseUrl =
      typeof window !== 'undefined' && window.location ? window.location.origin + window.location.pathname : '';
    var ok = scaricaScadenzeIcs(cardsPiano, 'scuolaboard-piano-' + giorniPiano + 'g-' + annoSlug() + '.ics', {
      calName: 'ScuolaBoard — Piano ' + giorniPiano + 'g (' + (props.annoScolastico || '') + ')',
      baseUrl: baseUrl,
    });
    if (!ok && props.showToast) {
      props.showToast('Esportazione calendario non riuscita in questo browser', 'err');
    }
  }

  function copiaTestoBacheca() {
    if (!cards.length) return;
    var righe: string[] = [
      'SCUOLABOARD — BACHECA (' + (props.annoScolastico || '') + (filtri.length ? ' · ' + filtri.join(', ') : '') + ')',
      '',
    ];
    cards.forEach(function (c: any, i: number) {
      var cc = etichettaClassi(c);
      righe.push(i + 1 + '. ' + (c.titolo || '') + ' [' + (c.tipo || '').toUpperCase() + ' · ' + cc + ']');
      if (c.testo) righe.push('   ' + String(c.testo).replace(/\s+/g, ' ').trim());
    });
    copia(righe.join('\n'));
  }

  function annoSlug(): string {
    return (
      String(props.annoScolastico || 'bacheca')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'bacheca'
    );
  }

  function esportaMarkdown() {
    if (!cards.length) return;
    var md = buildBackupMarkdown(cards, { anno: props.annoScolastico, ambito: filtri.join(', ') });
    if (!scaricaFileTesto(md, 'scuolaboard-' + annoSlug() + '.md', 'text/markdown;charset=utf-8') && props.showToast) {
      props.showToast('Esportazione non riuscita in questo browser', 'err');
    }
  }

  function esportaBackupJson() {
    if (!cards.length) return;
    var json = buildBackupJson(cards, { anno: props.annoScolastico, ambito: filtri.join(', ') });
    if (
      !scaricaFileTesto(json, 'scuolaboard-backup-' + annoSlug() + '.json', 'application/json;charset=utf-8') &&
      props.showToast
    ) {
      props.showToast('Esportazione non riuscita in questo browser', 'err');
    }
  }

  return (
    <FocusTrap>
      <div
        role="dialog"
      aria-modal="true"
      aria-label="Anteprima stampa"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 400,
        display: 'flex',
        flexDirection: 'column',
      }}
      onClick={function () {
        props.setShowStampa(false);
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 18px',
          background: 'var(--sb-dialog-bg)',
          borderBottom: '1px solid var(--sb-line)',
        }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        <span style={{ fontSize: 18 }}>🖨️</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--sb-text-1)', letterSpacing: 0.3 }}>ANTEPRIMA STAMPA</div>
          <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
            {cards.length + ' card · ' + (props.annoScolastico || '') + (filtri.length ? ' · ' + filtri.join(', ') : '')}
          </div>
        </div>
        <button
          type="button"
          className="sb-modal-close"
          aria-label="Chiudi anteprima stampa"
          onClick={function () {
            props.setShowStampa(false);
          }}
        >
          ✕
        </button>
      </div>

      {/* Scrollabile: la parte .print-area è l'unica visibile alla stampa */}
      <div style={{ flex: 1, overflow: 'auto', padding: '18px' }} onClick={function (e: any) {
        e.stopPropagation();
      }}>
        <div
          className="print-area"
          style={{
            background: '#fff',
            color: '#0f172a',
            maxWidth: 800,
            margin: '0 auto',
            borderRadius: 8,
            padding: '36px 40px',
            boxShadow: '0 12px 40px rgba(0,0,0,.4)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
            <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 1 }}>
              SCUOLABOARD — BACHECA
            </div>
            <div style={{ fontSize: 11, color: '#64748b', textAlign: 'right' }}>
              {'Anno ' + (props.annoScolastico || '')}
              <br />
              {new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <div
            style={{
              fontSize: 12,
              color: '#475569',
              marginBottom: 20,
              paddingBottom: 12,
              borderBottom: '2px solid #0f172a',
            }}
          >
            {filtri.length > 0 ? filtri.join(', ') : 'Tutte le card visibili'}
          </div>
          {fuori > 0 && (
            <div
              className="print-hide"
              style={{ fontSize: 11, color: '#64748b', marginTop: -10, marginBottom: 16 }}
            >
              {fuori + ' card fuori dal foglio (proposte non approvate o nascoste).'}
            </div>
          )}

          {piano14.length > 0 && (
            <section
              aria-label="Piano della settimana"
              style={{
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                borderRadius: 6,
                padding: '12px 14px',
                marginBottom: 16,
                breakInside: 'avoid',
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: 0.4, color: '#0f172a' }}>
                    📅 PIANO DELLA SETTIMANA
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#3730a3',
                      background: '#e0e7ff',
                      borderRadius: 6,
                      padding: '2px 8px',
                    }}
                  >
                    {pianoVoci.length + ' in scadenza'}
                  </span>
                </div>
                <div className="print-hide" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    aria-pressed={giorniPiano === 7}
                    onClick={function () {
                      setGiorniPiano(7);
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid ' + (giorniPiano === 7 ? '#3730a3' : '#cbd5e1'),
                      background: giorniPiano === 7 ? '#3730a3' : '#fff',
                      color: giorniPiano === 7 ? '#fff' : '#334155',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    7 giorni
                  </button>
                  <button
                    type="button"
                    aria-pressed={giorniPiano === 14}
                    onClick={function () {
                      setGiorniPiano(14);
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid ' + (giorniPiano === 14 ? '#3730a3' : '#cbd5e1'),
                      background: giorniPiano === 14 ? '#3730a3' : '#fff',
                      color: giorniPiano === 14 ? '#fff' : '#334155',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    14 giorni
                  </button>
                  <button
                    type="button"
                    aria-label="Copia piano della settimana per registro"
                    disabled={pianoVoci.length === 0}
                    onClick={copiaPianoSettimana}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      color: '#0f172a',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: pianoVoci.length === 0 ? 'not-allowed' : 'pointer',
                      opacity: pianoVoci.length === 0 ? 0.5 : 1,
                    }}
                  >
                    {copyPiano.copiato ? '✓ Copiato' : '📋 Copia per registro'}
                  </button>
                  <button
                    type="button"
                    aria-label="Scarica calendario .ics del piano della settimana"
                    disabled={pianoVoci.length === 0}
                    onClick={esportaPianoIcs}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      color: '#0f172a',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: pianoVoci.length === 0 ? 'not-allowed' : 'pointer',
                      opacity: pianoVoci.length === 0 ? 0.5 : 1,
                    }}
                  >
                    📅 Scarica .ics
                  </button>
                </div>
              </div>
              {pianoVoci.length === 0 ? (
                <div style={{ fontSize: 11.5, color: '#475569' }}>
                  Nessuna scadenza nei prossimi 7 giorni (usa &quot;14 giorni&quot; per ampliare).
                </div>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5, color: '#1e293b', lineHeight: 1.55 }}>
                  {pianoVoci.map(function (v) {
                    var oraTxt: string;
                    try {
                      oraTxt = new Date(v.scadenzaMs).toLocaleString('it-IT', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                    } catch (e) {
                      oraTxt = fmtData(v.scadenzaIso);
                    }
                    return (
                      <li key={v.id} style={{ marginBottom: 2 }}>
                        <span style={{ color: '#475569', fontWeight: 700 }}>{oraTxt}</span>
                        {' · '}
                        <strong style={{ color: '#0f172a' }}>{v.titolo}</strong>
                        <span style={{ color: '#475569' }}>
                          {' [' + (v.tipo ? v.tipo.toUpperCase() : 'CARD') + ' · ' + v.classiLabel + ']'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {cards.length === 0 && (
            <div style={{ fontSize: 13, color: '#475569', textAlign: 'center', padding: '30px 0' }}>
              Nessuna card da stampare.
            </div>
          )}

          {cards.map(function (c: any, i: number) {
            // Stessa etichetta della bacheca: il foglio non deve dire «TUTTE» né
            // nascondere che la card è stata tolta a una classe (card-classi.ts).
            var cc = etichettaClassi(c);
            return (
              <div
                key={c.id}
                className="print-card"
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  padding: '12px 16px',
                  marginBottom: 12,
                  breakInside: 'avoid',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>
                      {(i + 1) + '. ' + c.titolo}
                    </div>
                    <div style={{ fontSize: 11, marginTop: 3 }}>
                      <span style={{ fontWeight: 800, color: '#3730a3' }}>
                        {(props.tipoIcon ? props.tipoIcon(c.tipo) : '') + ' ' + (c.tipo || '').toUpperCase()}
                      </span>
                      <span style={{ color: '#64748b' }}>{' · ' + cc}</span>
                    </div>
                    {c.testo && (
                      <div style={{ fontSize: 12, color: '#334155', marginTop: 6, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                        {c.testo}
                      </div>
                    )}
                    {c.quizDomande && c.quizDomande.length > 0 && (
                      <div style={{ fontSize: 11, color: '#be185d', marginTop: 6, fontWeight: 700 }}>
                        {'🧩 ' + c.quizDomande.length + ' domande'}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11, color: '#64748b', flexWrap: 'wrap' }}>
                  {c.scadenza && <span>{'⏰ Scade il ' + fmtData(c.scadenza)}</span>}
                  <span>{'👍 ' + (c.likes || 0)}</span>
                  <span>{'💬 ' + ((c.commenti || []).length || 0)}</span>
                  {c.autore && <span>{'✍️ ' + c.autore}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 8,
          padding: '12px 14px',
          background: 'var(--sb-dialog-bg)',
          borderTop: '1px solid var(--sb-line)',
        }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          onClick={function () {
            props.setShowStampa(false);
          }}
          className="print-hide"
          style={{
            padding: '10px 20px',
            background: 'var(--sb-btn-soft-bg)',
            border: '1px solid var(--sb-btn-soft-border)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 700,
            color: 'var(--sb-text-2)',
          }}
        >
          Annulla
        </button>
        <button
          type="button"
          aria-label="Copia testo bacheca"
          disabled={cards.length === 0}
          onClick={copiaTestoBacheca}
          className="print-hide"
          style={{
            padding: '10px 18px',
            background: 'var(--sb-btn-soft-bg)',
            border: '1px solid var(--sb-btn-soft-border)',
            borderRadius: 6,
            cursor: cards.length === 0 ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 700,
            color: 'var(--sb-text-1)',
            opacity: cards.length === 0 ? 0.5 : 1,
          }}
        >
          {copiato ? '✓ Copiato' : '📋 Copia testo'}
        </button>
        <button
          type="button"
          aria-label="Esporta bacheca in Markdown"
          disabled={cards.length === 0}
          onClick={esportaMarkdown}
          className="print-hide"
          style={{
            padding: '10px 18px',
            background: 'var(--sb-btn-soft-bg)',
            border: '1px solid var(--sb-btn-soft-border)',
            borderRadius: 6,
            cursor: cards.length === 0 ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 700,
            color: 'var(--sb-text-1)',
            opacity: cards.length === 0 ? 0.5 : 1,
          }}
        >
          {'📄 Esporta .md'}
        </button>
        {props.isProf && !props.simulaSt && (
          <button
            type="button"
            aria-label="Scarica backup bacheca in JSON"
            disabled={cards.length === 0}
            onClick={esportaBackupJson}
            className="print-hide"
            style={{
              padding: '10px 18px',
              background: 'var(--sb-btn-soft-bg)',
              border: '1px solid var(--sb-btn-soft-border)',
              borderRadius: 6,
              cursor: cards.length === 0 ? 'not-allowed' : 'pointer',
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--sb-text-1)',
              opacity: cards.length === 0 ? 0.5 : 1,
            }}
          >
            {'💾 Backup .json'}
          </button>
        )}
        {props.isProf && !props.simulaSt && typeof props.importaBackupCards === 'function' && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              aria-label="Seleziona file backup JSON"
              style={{ display: 'none' }}
              onChange={gestisciFileBackup}
            />
            <button
              type="button"
              aria-label="Importa backup bacheca da JSON"
              onClick={apriPicker}
              className="print-hide"
              style={{
                padding: '10px 18px',
                background: 'var(--sb-btn-soft-bg)',
                border: '1px solid var(--sb-btn-soft-border)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--sb-text-1)',
              }}
            >
              {'📥 Importa .json'}
            </button>
          </>
        )}
        {importErr && (
          <div
            role="alert"
            className="print-hide"
            style={{
              flexBasis: '100%',
              background: 'var(--sb-danger-soft-bg)',
              border: '1px solid var(--sb-danger-soft-border)',
              color: 'var(--sb-danger-fg)',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {importErr}
          </div>
        )}
        {importPreview && (
          <div
            role="status"
            className="print-hide"
            style={{
              flexBasis: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              background: 'var(--sb-primary-soft-bg)',
              border: '1px solid var(--sb-primary-soft-border)',
              color: 'var(--sb-primary-fg)',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span>
              {'Pronte ' +
                importPreview.cards.length +
                " card da importare nell'anno " +
                (props.annoScolastico || '') +
                ' come nascoste (nessun avviso inviato)'}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                disabled={importing}
                onClick={confermaImportazione}
                style={{
                  background: 'var(--sb-accent-grad)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 6,
                  padding: '5px 12px',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: importing ? 'wait' : 'pointer',
                }}
              >
                {importing ? 'Importazione…' : 'Conferma importazione'}
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={annullaPreview}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  color: 'var(--sb-text-2)',
                  borderRadius: 6,
                  padding: '5px 12px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Annulla
              </button>
            </div>
          </div>
        )}
        <button
          type="button"
          disabled={cards.length === 0}
          onClick={function () {
            window.print();
          }}
          className="print-hide"
          style={{
            padding: '10px 22px',
            background: 'var(--sb-accent-grad)',
            border: 'none',
            borderRadius: 6,
            cursor: cards.length === 0 ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 800,
            color: '#fff',
            opacity: cards.length === 0 ? 0.5 : 1,
            boxShadow: '0 4px 16px rgba(var(--c-primary-rgb),.35)',
          }}
        >
          🖨️ Stampa / Salva PDF
        </button>
      </div>
    </div>
    </FocusTrap>
  );
}

export default PrintModal;