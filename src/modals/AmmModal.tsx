// AmmModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { useMemo, useState } from 'react';
import { S as SGlobal } from '../app-utils.tsx';
import ModalShell from './ModalShell.tsx';

var MOTIVAZIONI_RAPIDE = [
  'Commento non pertinente',
  'Linguaggio inappropriato',
  'Mancanza di rispetto',
  'Copia da un compagno',
  'Non partecipa alla discussione',
];

function AmmModal(props: any) {
  var showAmm = props.showAmm;
  var cards = props.cards || [];
  var studenti = props.studenti;
  var [errore, setErrore] = useState('');

  var tuttiNomi = useMemo(
    function () {
      if (!showAmm || showAmm.autore) return [];
      var nomi = [
        ...new Set(
          cards.flatMap(function (c: any) {
            return (c.commenti || []).flatMap(function (cm: any) {
              return [cm.autore].concat(
                (cm.risposte || []).map(function (r: any) {
                  return r.autore;
                })
              );
            });
          })
        ),
      ]
        .filter(function (n: any) {
          return n && n !== 'Prof' && !String(n).startsWith('Prof');
        })
        .sort();
      if (nomi.length === 0 && studenti && studenti.length) {
        nomi = studenti
          .map(function (s: any) {
            return ((s.nome || '') + (s.cognome ? ' ' + s.cognome : '')).trim();
          })
          .filter(function (n: any) {
            return n;
          })
          .sort();
      }
      return nomi;
    },
    [showAmm, cards, studenti]
  );

  if (!showAmm) return null;
  var setShowAmm = props.setShowAmm;
  var S = props.S || SGlobal;

  function chiudi() {
    setErrore('');
    setShowAmm(null);
  }

  return (
    <ModalShell
      open={true}
      onClose={chiudi}
      labelledBy="amm-modal-title"
      maxWidth={420}
      tone="warn"
      style={{ padding: 26 }}
    >
      <div style={{ fontSize: 36, textAlign: 'center', marginBottom: 8 }}>⚠️</div>
      <h3
        id="amm-modal-title"
        className="sb-modal-title"
        style={{
          margin: '0 0 4px',
          color: 'var(--sb-warn-fg)',
          textAlign: 'center',
        }}
      >
        Ammonisci studente
      </h3>
      <p
        style={{
          color: 'var(--sb-text-2)',
          fontSize: 12,
          textAlign: 'center',
          marginBottom: 16,
        }}
      >
        Lo studente riceverà una notifica con la motivazione.
      </p>
      <div style={{ marginBottom: 12 }}>
        <div
          style={{
            fontSize: 11,
            color: 'var(--sb-text-3)',
            marginBottom: 6,
            fontWeight: 700,
          }}
        >
          STUDENTE
        </div>
        {showAmm.autore ? (
          <div
            style={{
              background: 'var(--sb-warn-soft-bg)',
              border: '1px solid var(--sb-warn-soft-border)',
              borderRadius: 12,
              padding: '8px 12px',
              color: 'var(--sb-warn-fg)',
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {showAmm.autore}
          </div>
        ) : (
          <select
            id="amm-studente"
            aria-label="Seleziona studente"
            onChange={function () {
              if (errore) setErrore('');
            }}
            style={Object.assign({}, S.input, {
              fontSize: 12,
              color: 'var(--sb-text-1)',
              background: 'var(--sb-input-bg)',
              border: '1px solid var(--sb-input-border)',
              borderRadius: 12,
            })}
          >
            <option value="">— Seleziona studente —</option>
            {tuttiNomi.map(function (n: any) {
              return (
                <option key={n} value={n}>
                  {n}
                </option>
              );
            })}
          </select>
        )}
      </div>
      <div style={{ marginBottom: errore ? 10 : 16 }}>
        <div
          style={{
            fontSize: 11,
            color: 'var(--sb-text-3)',
            marginBottom: 6,
            fontWeight: 700,
          }}
        >
          MOTIVAZIONE
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {MOTIVAZIONI_RAPIDE.map(function (m) {
            return (
              <button
                key={m}
                type="button"
                onClick={function () {
                  var el = document.getElementById('amm-input');
                  if (el) (el as any)['value'] = m;
                  if (errore) setErrore('');
                }}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  borderRadius: 999,
                  padding: '4px 11px',
                  cursor: 'pointer',
                  fontSize: 11,
                  color: 'var(--sb-text-2)',
                  minHeight: 26,
                }}
              >
                {m}
              </button>
            );
          })}
        </div>
        <textarea
          id="amm-input"
          aria-label="Motivazione"
          maxLength={300}
          rows={3}
          onInput={function () {
            if (errore) setErrore('');
          }}
          placeholder="Scrivi la motivazione…"
          style={Object.assign({}, S.input, {
            resize: 'none',
            fontSize: 12,
            background: 'var(--sb-input-bg)',
            color: 'var(--sb-text-1)',
            borderColor: 'var(--sb-input-border)',
            borderRadius: 12,
          })}
        />
      </div>
      {errore && (
        <div
          role="alert"
          style={{
            marginBottom: 12,
            padding: '8px 12px',
            borderRadius: 12,
            background: 'var(--sb-danger-soft-bg)',
            border: '1px solid var(--sb-danger-soft-border)',
            color: 'var(--sb-danger-fg)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          {errore}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={chiudi}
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
          onClick={function () {
            var el = document.getElementById('amm-input');
            var mot = el ? String((el as any)['value'] || '').trim() : '';
            var stud = document.getElementById('amm-studente');
            var autore = showAmm.autore || (stud ? String((stud as any)['value'] || '').trim() : '');
            if (!autore) {
              setErrore('Seleziona prima uno studente.');
              return;
            }
            if (!mot) {
              setErrore('Inserisci una motivazione.');
              return;
            }
            setErrore('');
            props.ammonisci(showAmm.cardId || 0, showAmm.cmId || 0, autore, mot);
          }}
          style={{
            flex: 2,
            padding: 11,
            background: 'linear-gradient(135deg, #b45309, #92400e)',
            color: '#fff',
            border: 'none',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          ⚠️ Invia ammonizione
        </button>
      </div>
    </ModalShell>
  );
}

export default AmmModal;
