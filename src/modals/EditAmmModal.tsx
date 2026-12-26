// EditAmmModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)

import { S as SGlobal } from '../app-utils.tsx';
import ModalShell from './ModalShell.tsx';
function EditAmmModal(props: any) {
  if (!props.editAmm) return null;
  var editAmm = props.editAmm;
  var setEditAmm = props.setEditAmm;
  var S = props.S || SGlobal;
  function salva() {
    var val = ((document.getElementById('editamm-input') || {}) as any)['value'];
    if (val) val = String(val).trim();
    if (val) {
      props.modificaAmm(editAmm.nome, editAmm.id, val);
      // FIX (bug E2E): la modale si chiude da sola dopo il salvataggio,
      // come tutte le altre modali di conferma. Prima restava aperta
      // e l'overlay z-600 bloccava i click sull'intera UI.
      setEditAmm(null);
    }
  }
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setEditAmm(null);
      }}
      labelledBy="edit-amm-title"
      maxWidth={380}
      zIndex={600}
      tone="warn"
    >
      <h3 id="edit-amm-title" className="sb-modal-title" style={{ margin: '0 0 4px', color: 'var(--sb-warn-fg)', fontSize: 15 }}>
        ✏️ Modifica ammonizione
      </h3>
      <p style={{ color: 'var(--sb-text-2)', fontSize: 11, marginBottom: 14 }}>{'Studente: ' + editAmm.nome}</p>
      <textarea
        key={String(editAmm.nome) + '-' + String(editAmm.id)}
        id="editamm-input"
        aria-label="Motivazione ammonizione"
        maxLength={300}
        rows={3}
        defaultValue={editAmm.motivazione}
        onKeyDown={function (e: any) {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            salva();
          }
        }}
        placeholder="Scrivi la motivazione… (Ctrl+Invio per salvare)"
        style={Object.assign({}, S.input, { resize: 'none', fontSize: 12, marginBottom: 12, borderRadius: 12 })}
      />
      <div className="sb-modal-footer">
        <button
          type="button"
          onClick={function () {
            setEditAmm(null);
          }}
          style={{
            flex: 1,
            padding: 10,
            background: 'var(--sb-btn-soft-bg)',
            color: 'var(--sb-text-2)',
            border: '1px solid var(--sb-btn-soft-border)',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Annulla
        </button>
        <button
          type="button"
          onClick={salva}
          style={{
            flex: 2,
            padding: 10,
            background: 'linear-gradient(135deg, #b45309, #92400e)',
            color: '#fff',
            border: 'none',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          ✓ Salva modifica
        </button>
      </div>
    </ModalShell>
  );
}

export default EditAmmModal;
