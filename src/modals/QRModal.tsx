// QRModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { useEffect, useState } from 'react';
import { urlImmagineSicura } from '../utils/format.ts';
import ModalShell from './ModalShell.tsx';

function QRModal(props: any) {
  var [copiato, setCopiato] = useState(false);

  useEffect(
    function () {
      if (!copiato) return;
      var t = setTimeout(function () {
        setCopiato(false);
      }, 2000);
      return function () {
        clearTimeout(t);
      };
    },
    [copiato]
  );

  if (!props.showQR) return null;
  var safeQr = urlImmagineSicura(props.qrUrl);
  var setShowQR = props.setShowQR;
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowQR(false);
      }}
      labelledBy="qr-modal-title"
      maxWidth={380}
      style={{ padding: 28, textAlign: 'center' }}
    >
      <div style={{ fontSize: 40, marginBottom: 12 }}>◆</div>
      <h3 id="qr-modal-title" className="sb-modal-title" style={{ margin: '0 0 4px' }}>
        QR Code Bacheca
      </h3>
      <p style={{ color: 'var(--sb-text-3)', fontSize: 12, margin: '0 0 20px' }}>
        Scannerizza per accedere alla bacheca dal tuo dispositivo
      </p>
      {safeQr && (
        <div
          style={{
            background: '#fff',
            borderRadius: 16,
            padding: 14,
            display: 'inline-block',
            boxShadow: '0 8px 40px rgba(0,0,0,.4)',
          }}
        >
          <img src={safeQr} alt="QR Code" style={{ width: 220, height: 220, display: 'block' }} />
        </div>
      )}
      <div className="sb-modal-footer" style={{ marginTop: 20 }}>
        <button
          type="button"
          onClick={function () {
            try {
              var link = window.location.origin + window.location.pathname;
              if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(link).catch(function () {});
              }
              setCopiato(true);
            } catch (e) {}
          }}
          style={{
            flex: 1,
            padding: '10px 14px',
            background: copiato ? 'var(--sb-success-soft-bg)' : 'var(--sb-btn-soft-bg)',
            color: copiato ? 'var(--sb-success-fg)' : 'var(--sb-text-2)',
            border: '1px solid ' + (copiato ? 'var(--sb-success-soft-border)' : 'var(--sb-btn-soft-border)'),
            borderRadius: 11,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {copiato ? '✓ Link copiato' : '🔗 Copia link'}
        </button>
        <button
          onClick={function () {
            setShowQR(false);
          }}
          style={{
            flex: 1,
            padding: '10px 14px',
            background: 'var(--sb-accent-grad)',
            color: '#fff',
            border: 'none',
            borderRadius: 11,
            fontSize: 14,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          Chiudi
        </button>
      </div>
    </ModalShell>
  );
}

export default QRModal;
