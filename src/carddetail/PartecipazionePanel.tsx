// PartecipazionePanel.tsx · ScuolaBoard · pannello estratto da CardDetail
import { memo, useEffect, useMemo, useState } from 'react';
import { classeContestoCommenti, commentiVisibili, mostraTuttiCommenti } from '../commenti-classe.ts';
import { votantiDi } from '../sondaggi.ts';
import { sanitizeCsvCell } from '../utils/format.ts';

// Helper puro per esportare il riepilogo partecipazione in CSV (OWASP Formula Injection safe).
export function buildPartecipazioneCsv(opts: {
  commentiV: any[];
  likers: string[];
  votanti: string[];
  totPart: string[];
}): string {
  var conteggioCommenti: Record<string, number> = {};
  function contaRicorsivo(lista: any[]) {
    (lista || []).forEach(function (item: any) {
      var autore = item && item.autore;
      if (autore && autore !== 'Prof') {
        conteggioCommenti[autore] = (conteggioCommenti[autore] || 0) + 1;
      }
      if (item && Array.isArray(item.risposte) && item.risposte.length > 0) {
        contaRicorsivo(item.risposte);
      }
    });
  }
  contaRicorsivo(opts.commentiV || []);

  var setLike = new Set(opts.likers || []);
  var setVoto = new Set(opts.votanti || []);
  var ordinati = (opts.totPart || []).slice().sort(function (a, b) {
    return String(a).localeCompare(String(b), 'it');
  });

  var righe = ['Studente;Commenti;Like;Voto sondaggio'];
  ordinati.forEach(function (nome) {
    righe.push(
      [
        sanitizeCsvCell(nome),
        sanitizeCsvCell(conteggioCommenti[nome] || 0),
        sanitizeCsvCell(setLike.has(nome) ? 'Sì' : 'No'),
        sanitizeCsvCell(setVoto.has(nome) ? 'Sì' : 'No'),
      ].join(';')
    );
  });
  return righe.join('\r\n');
}

function PartecipazionePanel({ $, c }: any) {
  var [confermaEliminaId, setConfermaEliminaId] = useState<string | null>(null);

  // Ripristina automaticamente la conferma inline cambiando card o dopo 5s.
  useEffect(
    function () {
      setConfermaEliminaId(null);
    },
    [c.id]
  );
  useEffect(
    function () {
      if (!confermaEliminaId) return;
      var t = setTimeout(function () {
        setConfermaEliminaId(null);
      }, 5000);
      return function () {
        clearTimeout(t);
      };
    },
    [confermaEliminaId]
  );
  // I commenti sono indipendenti per classe: conteggi e nomi dei commentatori
  // seguono ciò che chi guarda vede davvero (studente/prof filtrato: solo la
  // propria classe + legacy; docente su 'tutte': tutto). I nomi restano comunque
  // visibili solo al docente (sotto).
  var contestoCommenti = classeContestoCommenti($);
  var tuttiCommentiFlag = mostraTuttiCommenti($);
  var { commentiV, commentatori, votanti, likers, totPart } = useMemo(
    function () {
      var commV = commentiVisibili(c.commenti, contestoCommenti, tuttiCommentiFlag);
      var comm = [
        ...new Set(
          commV.flatMap(function (cm: any) {
            return [cm.autore].concat(
              (cm.risposte || []).map(function (r: any) {
                return r.autore;
              })
            );
          })
        ),
      ].filter(function (n) {
        return n && n !== 'Prof';
      });
      var vot = votantiDi(c);
      var lik = c.likesBy || [];
      return {
        commentiV: commV,
        commentatori: comm,
        votanti: vot,
        likers: lik,
        totPart: [...new Set(comm.concat(vot).concat(lik))],
      };
    },
    [c, contestoCommenti, tuttiCommentiFlag]
  );
  var ammCard = useMemo(
    function () {
      var list: any[] = [];
      Object.keys($.ammonizioniMap || {}).forEach(function (nome: string) {
        ($.ammonizioniMap[nome] || []).forEach(function (a: any) {
          if (String(a.cardId) === String(c.id)) list.push(Object.assign({}, a, { nome: nome }));
        });
      });
      return list;
    },
    [$.ammonizioniMap, c.id]
  );

  function esportaCsv() {
    try {
      var csv = '\uFEFF' + buildPartecipazioneCsv({
        commentiV: commentiV,
        likers: likers,
        votanti: votanti,
        totPart: totPart,
      });
      var slugBase = String((c && (c.titolo || c.id)) || 'card')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40);
      var filename = 'partecipazione_' + (slugBase || 'card') + '.csv';
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (_e) {
      if ($.showToast) $.showToast('Errore esportazione CSV', 'err');
    }
  }

  return (
    <div
      style={{
        background: 'var(--sb-surface)',
        border: '1px solid var(--sb-line)',
        borderRadius: 16,
        padding: '12px 14px',
        marginBottom: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 6,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            color: 'var(--sb-text-3)',
            letterSpacing: 1,
          }}
        >
          📋 PARTECIPAZIONE
        </div>
        {$.isProf && !$.simulaSt && totPart.length > 0 && (
          <button
            type="button"
            aria-label="Esporta partecipazione in CSV"
            onClick={esportaCsv}
            style={{
              background: 'var(--sb-bubble)',
              border: '1px solid var(--sb-line)',
              borderRadius: 999,
              padding: '3px 10px',
              minHeight: 24,
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--sb-text-2)',
              cursor: 'pointer',
            }}
          >
            📥 CSV
          </button>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <div
          style={{
            flex: 1,
            minWidth: 70,
            textAlign: 'center',
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-line)',
            borderRadius: 14,
            padding: '10px 8px',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--sb-primary-fg)', fontVariantNumeric: 'tabular-nums' }}>
            {totPart.length}
          </div>
          <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>Partecipanti</div>
        </div>
        <div
          style={{
            flex: 1,
            minWidth: 70,
            textAlign: 'center',
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-line)',
            borderRadius: 14,
            padding: '10px 8px',
          }}
        >
          <div
            style={{ fontSize: 18, fontWeight: 800, color: 'var(--c-success, #4ade80)', fontVariantNumeric: 'tabular-nums' }}
          >
            {commentiV.length}
          </div>
          <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>Commenti</div>
        </div>
        {c.opzioni && (
          <div
            style={{
              flex: 1,
              minWidth: 70,
              textAlign: 'center',
              background: 'var(--sb-bubble)',
              border: '1px solid var(--sb-line)',
              borderRadius: 14,
              padding: '10px 8px',
            }}
          >
            <div
              style={{ fontSize: 18, fontWeight: 800, color: 'var(--c-warn, #fbbf24)', fontVariantNumeric: 'tabular-nums' }}
            >
              {votanti.length}
            </div>
            <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>Votanti</div>
          </div>
        )}
        <div
          style={{
            flex: 1,
            minWidth: 70,
            textAlign: 'center',
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-line)',
            borderRadius: 14,
            padding: '10px 8px',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--sb-info-fg)', fontVariantNumeric: 'tabular-nums' }}>
            {likers.length}
          </div>
          <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>Like</div>
        </div>
      </div>
      {commentatori.length > 0 && $.isProf && !$.simulaSt && (
        <div style={{ marginTop: 6, fontSize: 11, color: 'var(--sb-text-3)' }}>
          <span style={{ fontWeight: 700, color: 'var(--sb-text-3)' }}>💬 Chi ha commentato: </span>
          {commentatori.join(', ')}
        </div>
      )}
      {likers.length > 0 && $.isProf && !$.simulaSt && (
        <div style={{ marginTop: 3, fontSize: 11, color: 'var(--sb-text-3)' }}>
          <span style={{ fontWeight: 700, color: 'var(--sb-text-3)' }}>👍 Chi ha messo like: </span>
          {likers.join(', ')}
        </div>
      )}
      {votanti.length > 0 && $.isProf && !$.simulaSt && (
        <div style={{ marginTop: 3, fontSize: 11, color: 'var(--sb-text-3)' }}>
          <span style={{ fontWeight: 700, color: 'var(--sb-text-3)' }}>🗳️ Chi ha votato: </span>
          {votanti.join(', ')}
        </div>
      )}
      {$.isProf && !$.simulaSt && ammCard.length > 0 && (
        <div
          style={{
            marginTop: 8,
            background: 'var(--sb-warn-soft-bg)',
            border: '1px solid var(--sb-warn-soft-border)',
            borderRadius: 12,
            padding: '8px 10px',
          }}
        >
          {/* `--c-warn`, non l'ambra con alpha: #b45309 nel tema chiaro, #fbbf24
              nello scuro. L'alpha su un fondo panna dava 1,66:1 (axe). */}
          <div style={{ fontWeight: 700, color: 'var(--c-warn, #fbbf24)', fontSize: 11, marginBottom: 4 }}>
            ⚠️ Ammoniti in questa card:
          </div>
          {ammCard.map(function (a: any) {
            return (
              <div
                key={a.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  marginBottom: 2,
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--c-warn, #fbbf24)', flex: 1 }}>
                  {a.nome + ' — ' + a.motivazione + (a.modificata ? ' ✎' : '')}
                </span>
                {$.isProf && !$.simulaSt && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      aria-label={'Modifica ammonizione di ' + a.nome}
                      onClick={function () {
                        $.setEditAmm({ nome: a.nome, id: a.id, motivazione: a.motivazione });
                      }}
                      style={{
                        background: 'var(--sb-surface)',
                        border: '1px solid var(--sb-warn-soft-border)',
                        borderRadius: 999,
                        padding: '2px 7px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--c-warn, #fbbf24)',
                      }}
                    >
                      ✏️
                    </button>
                    {confermaEliminaId === String(a.id) ? (
                      <>
                        <button
                          type="button"
                          aria-label={'Conferma rimozione ammonizione di ' + a.nome}
                          onClick={function () {
                            setConfermaEliminaId(null);
                            $.eliminaAmm(a.nome, a.id);
                          }}
                          style={{
                            background: 'var(--sb-danger-soft-bg)',
                            border: '1px solid var(--sb-danger-soft-border)',
                            borderRadius: 999,
                            padding: '2px 8px',
                            minHeight: 24,
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--sb-danger-fg)',
                            fontWeight: 700,
                          }}
                        >
                          Conferma
                        </button>
                        <button
                          type="button"
                          aria-label="Annulla rimozione ammonizione"
                          onClick={function () {
                            setConfermaEliminaId(null);
                          }}
                          style={{
                            background: 'var(--sb-surface)',
                            border: '1px solid var(--sb-line)',
                            borderRadius: 999,
                            padding: '2px 8px',
                            minHeight: 24,
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--sb-text-2)',
                          }}
                        >
                          Annulla
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={'Rimuovi ammonizione di ' + a.nome}
                        onClick={function () {
                          setConfermaEliminaId(String(a.id));
                        }}
                        style={{
                          background: 'var(--sb-danger-soft-bg)',
                          border: '1px solid var(--sb-danger-soft-border)',
                          borderRadius: 999,
                          padding: '2px 7px',
                          minHeight: 24,
                          cursor: 'pointer',
                          fontSize: 11,
                          color: 'var(--sb-danger-fg)',
                          fontWeight: 700,
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
export default memo(PartecipazionePanel);
