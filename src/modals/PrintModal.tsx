// PrintModal.tsx  ·  ScuolaBoard  ·  Stampa / PDF della bacheca
// Mostra un'anteprima "foglio" delle card VISIBILI (la griglia applica già i
// filtri classe/anno) e stampa con window.print(). I pulsanti e il backdrop
// sono nascosti alla stampa dalla regola @media print (classe .print-area).
import { useEffect, useRef, useState } from 'react';
import { etichettaClassi } from '../card-classi.ts';
import {
  buildBackupMarkdown,
  buildBackupJson,
  parseBackupJson,
  scaricaFileTesto,
  type BackupImportCard,
} from '../utils/backup-anno.ts';
import { useCopyFeedback } from '../hooks/useCopyFeedback.ts';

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
  var [importPreview, setImportPreview] = useState<{
    cards: BackupImportCard[];
    annoOrigine: string;
    nomeFile: string;
  } | null>(null);
  var [importErr, setImportErr] = useState<string | null>(null);
  var [importing, setImporting] = useState(false);
  var fileInputRef = useRef<HTMLInputElement | null>(null);

  // Blocca lo scroll di sfondo e consente la chiusura con Escape mentre l'anteprima è aperta.
  useEffect(
    function () {
      if (!props.showStampa) {
        resetCopiato();
        setImportPreview(null);
        setImportErr(null);
        setImporting(false);
        return;
      }
      var prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          props.setShowStampa(false);
        }
      }
      document.addEventListener('keydown', onKeyDown);
      return function () {
        document.body.style.overflow = prev;
        document.removeEventListener('keydown', onKeyDown);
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
    scaricaFileTesto(md, 'scuolaboard-' + annoSlug() + '.md', 'text/markdown;charset=utf-8');
  }

  function esportaBackupJson() {
    if (!cards.length) return;
    var json = buildBackupJson(cards, { anno: props.annoScolastico, ambito: filtri.join(', ') });
    scaricaFileTesto(json, 'scuolaboard-backup-' + annoSlug() + '.json', 'application/json;charset=utf-8');
  }

  function gestisciFileBackup(e: any) {
    var file = e && e.target && e.target.files ? e.target.files[0] : null;
    if (e && e.target) e.target.value = '';
    if (!file) return;
    setImportErr(null);
    setImportPreview(null);
    var leggi: Promise<string> =
      typeof file.text === 'function'
        ? file.text()
        : new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function () {
              resolve(String(reader.result || ''));
            };
            reader.onerror = function () {
              reject(new Error('Errore lettura file'));
            };
            reader.readAsText(file);
          });
    leggi
      .then(function (txt) {
        var res = parseBackupJson(txt);
        if (!res.ok) {
          setImportErr(res.errore);
          return;
        }
        setImportPreview({ cards: res.cards, annoOrigine: res.annoOrigine, nomeFile: String(file.name || 'backup.json') });
      })
      .catch(function () {
        setImportErr('Impossibile leggere il file selezionato.');
      });
  }

  function confermaImportazione() {
    if (!importPreview || typeof props.importaBackupCards !== 'function' || importing) return;
    setImporting(true);
    Promise.resolve(props.importaBackupCards(importPreview.cards))
      .then(function () {
        setImportPreview(null);
      })
      .catch(function () {
        setImportErr('Importazione non riuscita.');
      })
      .finally(function () {
        setImporting(false);
      });
  }

  return (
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
            borderRadius: 14,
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
                  borderRadius: 10,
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
            borderRadius: 11,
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
            borderRadius: 11,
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
            borderRadius: 11,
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
              borderRadius: 11,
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
              onClick={function () {
                if (fileInputRef.current) fileInputRef.current.click();
              }}
              className="print-hide"
              style={{
                padding: '10px 18px',
                background: 'var(--sb-btn-soft-bg)',
                border: '1px solid var(--sb-btn-soft-border)',
                borderRadius: 11,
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
              borderRadius: 10,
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
              borderRadius: 10,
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
                  borderRadius: 999,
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
                onClick={function () {
                  setImportPreview(null);
                }}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  color: 'var(--sb-text-2)',
                  borderRadius: 999,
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
            borderRadius: 11,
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
  );
}

export default PrintModal;