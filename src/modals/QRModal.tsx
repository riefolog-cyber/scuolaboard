// QRModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import ModalShell from './ModalShell.tsx';

function QRModal(props: any) {
  if (!props.showQR) return null;
  var qrUrl = props.qrUrl;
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
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 14,
          display: 'inline-block',
          boxShadow: '0 8px 40px rgba(0,0,0,.4)',
        }}
      >
        <img src={qrUrl} alt="QR Code" style={{ width: 220, height: 220, display: 'block' }} />
      </div>
      <button
        onClick={function () {
          setShowQR(false);
        }}
        style={{
          marginTop: 20,
          padding: '10px 24px',
          background: 'var(--sb-accent-grad)',
          color: '#fff',
          border: 'none',
          borderRadius: 11,
          fontSize: 14,
          fontWeight: 800,
          cursor: 'pointer',
          width: '100%',
        }}
      >
        Chiudi
      </button>
    </ModalShell>
  );
}

export default QRModal;
