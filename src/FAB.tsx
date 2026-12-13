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
        bottom: 26,
        right: 26,
        zIndex: 100,
        width: 56,
        height: 56,
        borderRadius: 18,
        border: 'none',
        background: 'var(--sb-accent-grad)',
        color: '#fff',
        fontSize: 28,
        fontWeight: 700,
        cursor: 'pointer',
        boxShadow: '0 12px 30px var(--sb-accent-glow), 0 1px 0 rgba(255,255,255,.24) inset',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'transform var(--t-base), box-shadow var(--t-fast)',
      }}
      title={$.isProf ? 'Nuova card' : 'Proponi card'}
    >
      +
    </button>
  );
}
export default FAB__;
