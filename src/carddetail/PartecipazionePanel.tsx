// PartecipazionePanel.tsx · ScuolaBoard · pannello estratto da CardDetail
import { useMemo } from 'react';
import { classeContestoCommenti, commentiVisibili, mostraTuttiCommenti } from '../commenti-classe.ts';
import { votantiDi } from '../sondaggi.ts';

function PartecipazionePanel({ $, c }: any) {
  // I commenti sono indipendenti per classe: conteggi e nomi dei commentatori
  // seguono ciò che chi guarda vede davvero (studente/prof filtrato: solo la
  // propria classe + legacy; docente su 'tutte': tutto). I nomi restano comunque
  // visibili solo al docente (sotto). Voti e like restano totali: sono strutture
  // condivise, isolarli richiede un altro formato (non in questo cambio).
  var commentiV = commentiVisibili(c.commenti, classeContestoCommenti($), mostraTuttiCommenti($));
  var commentatori = [
    ...new Set(
      commentiV.flatMap(function (cm: any) {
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
  // `votantiDi` (sondaggi.ts): con un'opzione senza `voti` questo `flatMap`
  // inseriva `undefined` nell'insieme, quindi il pannello contava un
  // partecipante in più che non sapeva nominare (nessun errore: solo un numero
  // sbagliato accanto a un elenco di nomi più corto).
  var votanti = votantiDi(c);
  var likers = c.likesBy || [];
  var totPart = [...new Set(commentatori.concat(votanti).concat(likers))];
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
          fontSize: 11,
          fontWeight: 800,
          color: 'var(--sb-text-3)',
          letterSpacing: 1,
          marginBottom: 6,
        }}
      >
        📋 PARTECIPAZIONE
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
      {ammCard.length > 0 && (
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
                    <button
                      type="button"
                      aria-label={'Rimuovi ammonizione di ' + a.nome}
                      onClick={function () {
                        $.eliminaAmm(a.nome, a.id);
                      }}
                      style={{
                        background: 'var(--sb-danger-soft-bg)',
                        border: '1px solid var(--sb-danger-soft-border)',
                        borderRadius: 999,
                        padding: '2px 7px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--sb-danger-fg)',
                        fontWeight: 700,
                      }}
                    >
                      ×
                    </button>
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
export default PartecipazionePanel;
