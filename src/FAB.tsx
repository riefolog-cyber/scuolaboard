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
        borderRadius: 10,
        border: '2px solid var(--sb-line-strong)',
        background: 'var(--sb-accent-solid)',
        color: '#fff',
        fontSize: 28,
        fontWeight: 800,
        cursor: 'pointer',
        boxShadow: '5px 5px 0 rgba(0, 0, 0, .55)',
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
