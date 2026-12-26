// AllegatiPanel.tsx · ScuolaBoard · pannello 📎 ALLEGATI della NuovaCardModal
//
// Estratto come QuizBuilder/OpzioniSondaggio: il gate "solo docente" è una riga
// nel genitore e non un `isProf && (...)` che avvolge 130 righe.
//
// Solo il docente vede questo pannello: le Firestore Rules vietano allo studente di
// scrivere il campo `allegati` in una proposta (vedi rules firestore.txt). Senza il
// gate lo studente caricherebbe i file e la creazione della card fallirebbe con
// permission-denied solo al salvataggio, perdendo anche il testo.
//
// L'`accept` del picker e il tetto per file vengono da src/allegati.ts (fonte unica
// con la validazione di handleAllegatiUpload): non riscriverli qui.
import { ACCETTA_ALLEGATI, MAX_ALLEGATO_KB, allegatoIcona } from '../allegati.ts';

function AllegatiPanel(props: any) {
  var form = props.form,
    allegatiUploading = props.allegatiUploading,
    handleAllegatiUpload = props.handleAllegatiUpload,
    handleRimuoviAllegato = props.handleRimuoviAllegato;
  var allegati = form.allegati || [];
  var kb = 0;
  allegati.forEach(function (a: any) {
    // Dimensione del FILE: gli allegati non consumano più il budget ~900KB della
    // card (il contenuto sta in `cards/{id}/allegati`, un documento per file),
    // quindi qui conta solo il tetto per singolo file.
    kb += Math.round((a.size || 0) / 1024);
  });

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <label className="u-label">📎 ALLEGATI</label>
        <span style={{ fontSize: 11, color: 'var(--sb-text-3)', fontWeight: 700 }}>
          {allegati.length
            ? allegati.length + ' file · ' + kb + ' KB · max ' + MAX_ALLEGATO_KB + 'KB per file'
            : 'Max ' + MAX_ALLEGATO_KB + 'KB per file'}
        </span>
      </div>
      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: 'var(--sb-surface)',
          border: '1px dashed var(--sb-line-strong)',
          borderRadius: 14,
          padding: '8px 12px',
          cursor: 'pointer',
          fontSize: 11.5,
          fontWeight: 700,
          color: 'var(--sb-text-2)',
        }}
      >
        📄{allegatiUploading ? 'Caricamento…' : '+ Aggiungi file'}
        <input
          type="file"
          accept={ACCETTA_ALLEGATI}
          multiple={true}
          style={{ display: 'none' }}
          disabled={allegatiUploading}
          onChange={function (e: any) {
            handleAllegatiUpload(e);
          }}
        />
      </label>
      {allegati.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
          {allegati.map(function (a: any, idx: number) {
            return (
              <div
                key={a.id || (a.name || a.nome || 'allegato') + '_' + idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'var(--sb-surface)',
                  border: '1px solid var(--sb-line)',
                  borderRadius: 12,
                  padding: '6px 10px',
                }}
              >
                <span style={{ fontSize: 16 }}>{allegatoIcona(a)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--sb-text-1)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {a.name || a.nome}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--sb-text-3)' }}>
                    {Math.round((a.size || 0) / 1024) + ' KB'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={'Rimuovi ' + (a.name || a.nome)}
                  onClick={function () {
                    handleRimuoviAllegato(a.id);
                  }}
                  style={{
                    background: 'var(--sb-danger-soft-bg)',
                    color: 'var(--sb-danger-fg)',
                    border: 'none',
                    borderRadius: 999,
                    width: 24,
                    height: 24,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
export default AllegatiPanel;
