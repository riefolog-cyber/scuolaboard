// DuplicaModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import ModalShell from './ModalShell.tsx';

function DuplicaModal(props: any) {
  if (!props.showDuplica) return null;
  var card = props.showDuplica;
  var CLASSI_LIST = props.CLASSI_LIST || [];
  var duplicaClassi = props.duplicaClassi || [];
  var setDuplicaClassi = props.setDuplicaClassi;
  var setShowDuplica = props.setShowDuplica;
  var confermaDuplica = props.confermaDuplica;

  function toggleCl(cl: any) {
    if (!setDuplicaClassi) return;
    setDuplicaClassi(function (p: any) {
      return p.indexOf(cl) >= 0
        ? p.filter(function (x: any) {
            return x !== cl;
          })
        : p.concat([cl]);
    });
  }

  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowDuplica && setShowDuplica(null);
      }}
      labelledBy="duplica-modal-title"
      maxWidth={440}
      tone="primary"
    >
      <div style={{ fontSize: 34, marginBottom: 8 }}>📋</div>
      <h3 id="duplica-modal-title" className="sb-modal-title" style={{ margin: '0 0 4px' }}>
        Duplica card
      </h3>
      <p style={{ color: 'var(--sb-text-2)', fontSize: 12, margin: '0 0 6px', lineHeight: 1.5 }}>
        {'"' + (card.titolo || '') + '"'}
      </p>
      <p style={{ color: 'var(--sb-text-3)', fontSize: 11, margin: '0 0 10px' }}>
        Seleziona le classi in cui duplicare la card (commenti e voti non vengono copiati)
      </p>
      {CLASSI_LIST.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <button
            type="button"
            onClick={function () {
              setDuplicaClassi && setDuplicaClassi(CLASSI_LIST.slice());
            }}
            style={{
              padding: '3px 10px',
              borderRadius: 999,
              border: '1px solid var(--sb-btn-soft-border)',
              background: 'var(--sb-btn-soft-bg)',
              color: 'var(--sb-text-2)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              minHeight: 24,
            }}
          >
            Tutte
          </button>
          <button
            type="button"
            onClick={function () {
              setDuplicaClassi && setDuplicaClassi([]);
            }}
            style={{
              padding: '3px 10px',
              borderRadius: 999,
              border: '1px solid var(--sb-btn-soft-border)',
              background: 'transparent',
              color: 'var(--sb-text-3)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              minHeight: 24,
            }}
          >
            Nessuna
          </button>
          <span
            style={{
              marginLeft: 'auto',
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--sb-text-3)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {duplicaClassi.length + '/' + CLASSI_LIST.length}
          </span>
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
        {CLASSI_LIST.map(function (cl: any) {
          var sel = duplicaClassi.indexOf(cl) >= 0;
          return (
            <button
              key={cl}
              type="button"
              aria-pressed={sel}
              onClick={function () {
                toggleCl(cl);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                background: sel ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                color: sel ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {cl}
            </button>
          );
        })}
      </div>
      <div className="sb-modal-footer">
        <button
          type="button"
          onClick={function () {
            setShowDuplica && setShowDuplica(null);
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
          disabled={!duplicaClassi.length}
          onClick={function () {
            confermaDuplica && confermaDuplica();
          }}
          style={{
            flex: 1,
            padding: 11,
            border: 'none',
            borderRadius: 999,
            fontSize: 14,
            fontWeight: 800,
            cursor: duplicaClassi.length ? 'pointer' : 'not-allowed',
            background: duplicaClassi.length ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
            color: duplicaClassi.length ? '#fff' : 'var(--sb-text-3)',
          }}
        >
          {'Duplica in ' + duplicaClassi.length + (duplicaClassi.length === 1 ? ' classe' : ' classi')}
        </button>
      </div>
    </ModalShell>
  );
}

export default DuplicaModal;
