// FAB.tsx · ScuolaBoard
import { FORM0 } from './app-utils.tsx';

function FAB__({ $ }: any) {
  if ($.simulaSt) return null;
  return (
    <button
      className="fab-btn"
      aria-label={$.isProf ? 'Nuova card' : 'Proponi card'}
      onClick={function () {
        if ($.apriNuovaCard) $.apriNuovaCard();
        else {
          $.setEditMode(null);
          $.setForm(Object.assign({}, FORM0));
          $.setShowModal(true);
        }
      }}
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 100,
        height: 52,
        padding: '0 20px',
        borderRadius: 999,
        border: 'none',
        background: 'var(--sb-accent-grad)',
        color: '#fff',
        fontSize: 14,
        fontWeight: 800,
        letterSpacing: '0.01em',
        cursor: 'pointer',
        boxShadow: '0 14px 34px var(--sb-accent-glow)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: 'transform var(--t-base), box-shadow var(--t-fast)',
      }}
      title={$.isProf ? 'Nuova card' : 'Proponi card'}
    >
      <span style={{ fontSize: 20, lineHeight: 1, fontWeight: 700 }}>+</span>
      <span>{$.isProf ? 'Nuova card' : 'Proponi'}</span>
    </button>
  );
}
export default FAB__;
