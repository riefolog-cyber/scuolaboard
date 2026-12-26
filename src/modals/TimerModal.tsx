// TimerModal.tsx  ·  impostazione scadenza card (token theme-aware)
import { S as SGlobal } from '../app-utils.tsx';
import ModalShell from './ModalShell.tsx';

function formatLocalDatetime(d: Date) {
  function pad(n: number) {
    return n < 10 ? '0' + n : String(n);
  }
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

var PRESET_SCADENZA = [
  { label: '+1 giorno', giorni: 1 },
  { label: '+3 giorni', giorni: 3 },
  { label: '+1 settimana', giorni: 7 },
];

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
      maxWidth={380}
      zIndex={400}
      tone="warn"
    >
      <div style={{ fontSize: 34, textAlign: 'center', marginBottom: 8 }}>⏰</div>
      <h3 id="timer-modal-title" className="sb-modal-title" style={{ margin: '0 0 6px', textAlign: 'center' }}>
        Imposta scadenza card
      </h3>
      <p style={{ color: 'var(--sb-text-3)', fontSize: 12.5, marginBottom: 14, textAlign: 'center' }}>
        Gli studenti vedranno un conto alla rovescia nella card.
      </p>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        {PRESET_SCADENZA.map(function (p) {
          return (
            <button
              key={p.label}
              type="button"
              onClick={function () {
                var d = new Date();
                d.setDate(d.getDate() + p.giorni);
                d.setHours(23, 59, 0, 0);
                setTimerInput(formatLocalDatetime(d));
              }}
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                border: '1px solid var(--sb-warn-soft-border)',
                background: 'var(--sb-warn-soft-bg)',
                color: 'var(--sb-warn-fg)',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                minHeight: 28,
              }}
            >
              {p.label}
            </button>
          );
        })}
      </div>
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
          borderRadius: 12,
        })}
      />
      <div className="sb-modal-footer">
        {showCard.scadenza && (
          <button
            type="button"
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
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🗑️ Rimuovi
          </button>
        )}
        <button
          type="button"
          onClick={function () {
            setShowTimerModal(false);
          }}
          className="btn btn-ghost"
          style={{ flex: 1, padding: 10, fontSize: 13, borderRadius: 999 }}
        >
          Annulla
        </button>
        <button
          type="button"
          disabled={!timerInput}
          onClick={function () {
            if (!timerInput) return;
            var dt = new Date(timerInput);
            if (!isNaN(dt.getTime())) {
              props.setCardTimer(showCard.id, dt.toISOString());
              setShowTimerModal(false);
            }
          }}
          style={{
            flex: 2,
            padding: 10,
            background: timerInput ? 'linear-gradient(135deg, #b45309, #d97706)' : 'var(--sb-btn-soft-bg)',
            color: timerInput ? '#fff' : 'var(--sb-text-3)',
            border: 'none',
            borderRadius: 999,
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
