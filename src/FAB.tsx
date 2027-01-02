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
        width: 54,
        height: 54,
        borderRadius: 16,
        border: '1px solid var(--sb-line-strong)',
        background: 'var(--sb-accent-grad)',
        color: '#fff',
        fontSize: 28,
        fontWeight: 700,
        cursor: 'pointer',
        boxShadow: '0 10px 24px -6px var(--sb-accent-glow)',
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
