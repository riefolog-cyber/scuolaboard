// TimerModal.tsx  ·  impostazione scadenza card (token theme-aware)
import { S as SGlobal } from '../app-utils.tsx';
import ModalShell from './ModalShell.tsx';

function TimerModal(props: any) {
  if (!props.showTimerModal || !props.showCard) return null;
  var showCard = props.showCard;
  var timerInput = props.timerInput;
  var setTimerInput = props.setTimerInput;
  var setShowTimerModal = props.setShowTimerModal;
  var S = props.S || SGlobal;
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setShowTimerModal(false);
      }}
      labelledBy="timer-modal-title"
      maxWidth={370}
      zIndex={400}
    >
      <div style={{ fontSize: 34, textAlign: 'center', marginBottom: 8 }}>⏰</div>
      <h3 id="timer-modal-title" className="sb-modal-title" style={{ margin: '0 0 6px', textAlign: 'center' }}>
        Imposta scadenza card
      </h3>
      <p style={{ color: 'var(--sb-text-3)', fontSize: 12.5, marginBottom: 16, textAlign: 'center' }}>
        Gli studenti vedranno un conto alla rovescia nella card.
      </p>
      <input
        type="datetime-local"
        aria-label="Data e ora di scadenza"
        value={timerInput}
        onInput={function (e: any) {
          setTimerInput(e.target.value);
        }}
        style={Object.assign({}, S.input, {
          marginBottom: 16,
          fontSize: 14,
          background: 'var(--sb-input-bg)',
          borderColor: 'var(--sb-input-border)',
          color: 'var(--sb-text-1)',
        })}
      />
      <div className="sb-modal-footer">
        {showCard.scadenza && (
          <button
            onClick={function () {
              props.setCardTimer(showCard.id, null);
              setShowTimerModal(false);
            }}
            style={{
              flex: 1,
              padding: 10,
              background: 'var(--sb-danger-soft-bg)',
              color: 'var(--sb-danger-fg)',
              border: '1px solid var(--sb-danger-soft-border)',
              borderRadius: 11,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🗑️ Rimuovi
          </button>
        )}
        <button
          onClick={function () {
            setShowTimerModal(false);
          }}
          className="btn btn-ghost"
          style={{ flex: 1, padding: 10, fontSize: 13 }}
        >
          Annulla
        </button>
        <button
          onClick={function () {
            if (timerInput) {
              props.setCardTimer(showCard.id, new Date(timerInput).toISOString());
              setShowTimerModal(false);
            }
          }}
          style={{
            flex: 2,
            padding: 10,
            background: timerInput ? 'linear-gradient(135deg, #b45309, #d97706)' : 'var(--sb-btn-soft-bg)',
            color: timerInput ? '#fff' : 'var(--sb-text-3)',
            border: 'none',
            borderRadius: 11,
            fontSize: 13,
            fontWeight: 800,
            cursor: timerInput ? 'pointer' : 'not-allowed',
          }}
        >
          ⏰ Imposta
        </button>
      </div>
    </ModalShell>
  );
}

export default TimerModal;
