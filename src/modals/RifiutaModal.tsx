// RifiutaModal.tsx  ·  rifiuto proposta studente (token theme-aware)
import { S as SGlobal } from '../app-utils.tsx';
import ModalShell from './ModalShell.tsx';

function RifiutaModal(props: any) {
  if (!props.showRifiutaModal) return null;
  var setShowRifiutaModal = props.setShowRifiutaModal;
  var rifiutaInput = props.rifiutaInput;
  var setRifiutaInput = props.setRifiutaInput;
  var S = props.S || SGlobal;
  var showRifiutaModal = props.showRifiutaModal;
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowRifiutaModal(null);
        setRifiutaInput('');
      }}
      labelledBy="rifiuta-modal-title"
      maxWidth={380}
      tone="danger"
    >
      <div style={{ fontSize: 34, textAlign: 'center', marginBottom: 8 }}>❌</div>
      <h3
        id="rifiuta-modal-title"
        className="sb-modal-title"
        style={{ margin: '0 0 6px', color: 'var(--sb-danger-fg)', textAlign: 'center' }}
      >
        Rifiuta proposta
      </h3>
      <p
        style={{
          color: 'var(--sb-text-2)',
          fontSize: 13,
          marginBottom: 14,
          textAlign: 'center',
          lineHeight: 1.5,
        }}
      >
        {showRifiutaModal && showRifiutaModal.titolo}
      </p>
      <label htmlFor="rifiuta-mot-input" className="u-label" style={{ display: 'block', marginBottom: 6 }}>
        MOTIVAZIONE (opzionale)
      </label>
      <textarea
        id="rifiuta-mot-input"
        maxLength={500}
        value={rifiutaInput}
        aria-label="Motivazione del rifiuto"
        onChange={function (e: any) {
          setRifiutaInput(e.target.value);
        }}
        rows={3}
        placeholder="Es. Argomento già trattato, fuori tema…"
        style={Object.assign({}, S.input, {
          resize: 'vertical',
          marginBottom: 16,
          background: 'var(--sb-input-bg)',
          borderColor: 'var(--sb-input-border)',
          color: 'var(--sb-text-1)',
          borderRadius: 8,
        })}
      />
      <div className="sb-modal-footer" style={{ gap: 10 }}>
        <button
          type="button"
          onClick={function () {
            setShowRifiutaModal(null);
            setRifiutaInput('');
          }}
          className="btn btn-ghost"
          style={{ flex: 1, padding: 11, fontSize: 13, borderRadius: 8 }}
        >
          Annulla
        </button>
        <button
          type="button"
          onClick={function () {
            if (typeof props.rifiutaConMot === 'function') {
              props.rifiutaConMot(showRifiutaModal.id, rifiutaInput);
            }
          }}
          style={{
            flex: 2,
            padding: 11,
            background: 'linear-gradient(135deg, #b91c1c, #dc2626)',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 13.5,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          ❌ Rifiuta
        </button>
      </div>
    </ModalShell>
  );
}

export default RifiutaModal;
