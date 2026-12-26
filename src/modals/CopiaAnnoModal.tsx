// CopiaAnnoModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import ModalShell from './ModalShell.tsx';

function CopiaAnnoModal(props: any) {
  if (!props.showCopiaAnno) return null;
  var card = props.showCopiaAnno;
  var ANNI = props.ANNI_DISPONIBILI || [];
  var copiaAnnoTarget = props.copiaAnnoTarget || '';
  var setCopiaAnnoTarget = props.setCopiaAnnoTarget;
  var setShowCopiaAnno = props.setShowCopiaAnno;
  var confermaCopiaAnno = props.confermaCopiaAnno;

  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowCopiaAnno && setShowCopiaAnno(null);
      }}
      labelledBy="copia-anno-title"
      maxWidth={420}
      tone="primary"
    >
      <div style={{ fontSize: 34, marginBottom: 8 }}>📅</div>
      <h3 id="copia-anno-title" className="sb-modal-title" style={{ margin: '0 0 4px' }}>
        Copia in altro anno
      </h3>
      <p style={{ color: 'var(--sb-text-2)', fontSize: 12, margin: '0 0 6px', lineHeight: 1.5 }}>
        {'"' + (card.titolo || '') + '"'}
      </p>
      <p style={{ color: 'var(--sb-text-3)', fontSize: 11, margin: '0 0 12px' }}>
        La copia sarà creata nascosta nel nuovo anno, senza commenti e voti
      </p>
      <label htmlFor="copia-anno-select" className="u-label" style={{ display: 'block', marginBottom: 6 }}>
        ANNO SCOLASTICO
      </label>
      <select
        id="copia-anno-select"
        aria-label="Anno scolastico di destinazione"
        value={copiaAnnoTarget}
        onChange={function (e: any) {
          setCopiaAnnoTarget && setCopiaAnnoTarget(e.target.value);
        }}
        style={{
          width: '100%',
          padding: '10px 12px',
          border: '1px solid var(--sb-input-border)',
          borderRadius: 12,
          fontSize: 13,
          background: 'var(--sb-input-bg)',
          color: 'var(--sb-text-1)',
          marginBottom: 18,
        }}
      >
        <option value="" disabled style={{ color: 'var(--sb-text-3)' }}>
          Seleziona anno…
        </option>
        {ANNI.map(function (a: any) {
          return (
            <option key={a} value={a} style={{ background: 'var(--sb-dialog-bg)', color: 'var(--sb-text-1)' }}>
              {a}
            </option>
          );
        })}
      </select>
      <div className="sb-modal-footer">
        <button
          type="button"
          onClick={function () {
            setShowCopiaAnno && setShowCopiaAnno(null);
          }}
          style={{
            flex: 1,
            padding: 11,
            background: 'var(--sb-btn-soft-bg)',
            color: 'var(--sb-text-2)',
            border: '1px solid var(--sb-btn-soft-border)',
            borderRadius: 999,
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Annulla
        </button>
        <button
          type="button"
          disabled={!copiaAnnoTarget}
          onClick={function () {
            confermaCopiaAnno && confermaCopiaAnno();
          }}
          style={{
            flex: 1,
            padding: 11,
            border: 'none',
            borderRadius: 999,
            fontSize: 14,
            fontWeight: 800,
            cursor: copiaAnnoTarget ? 'pointer' : 'not-allowed',
            background: copiaAnnoTarget ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
            color: copiaAnnoTarget ? '#fff' : 'var(--sb-text-3)',
          }}
        >
          Copia
        </button>
      </div>
    </ModalShell>
  );
}

export default CopiaAnnoModal;
