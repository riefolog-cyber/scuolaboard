// ConfirmDelModal.tsx  ·  conferma eliminazione (token theme-aware)
import ModalShell from './ModalShell.tsx';

function ConfirmDelModal(props: any) {
  var confirmDel = props.confirmDel;
  var setConfirmDel = props.setConfirmDel;
  var delCardWithUndo = props.delCardWithUndo;
  var executeDelCom = props.executeDelCom;
  var executeDelReply = props.executeDelReply;
  var resetRisposte = props.resetRisposte;
  var togliDaClasse = props.togliDaClasse;
  if (!confirmDel) return null;
  var isComment = confirmDel.type === 'comment';
  var isReply = confirmDel.type === 'reply';
  var isQuizReset = confirmDel.type === 'quiz_reset';
  var soloDa = confirmDel.soloDaClasse || null;
  var modalTitle = isQuizReset
    ? 'Reset risposte quiz'
    : 'Elimina ' + (isComment ? 'commento' : isReply ? 'risposta' : 'card');
  var modalMessage = isQuizReset
    ? "Vuoi davvero eliminare TUTTE le risposte al quiz? L'operazione è irreversibile."
    : soloDa
      ? 'Questa card vale per più classi. Vuoi toglierla solo dalla classe ' +
        soloDa +
        ' o eliminarla del tutto?'
      : 'Vuoi davvero eliminare ' +
        (isComment ? 'questo commento' : isReply ? 'questa risposta' : 'questa card') +
        (isComment || isReply ? "? L'operazione è irreversibile." : "? L'azione può essere annullata entro 5 secondi.");
  var confirmAction = function () {
    if (isQuizReset) {
      resetRisposte(confirmDel.cardId);
    } else if (isComment) {
      executeDelCom(confirmDel.cardId, confirmDel.id);
    } else if (isReply) {
      executeDelReply(confirmDel.cmId, confirmDel.id, confirmDel.cardId);
    } else {
      delCardWithUndo(confirmDel.id);
    }
    setConfirmDel(null);
  };
  var soloDaClasseAction = function () {
    togliDaClasse(confirmDel.id, soloDa);
    setConfirmDel(null);
  };
  return (
    <ModalShell
      open={true}
      onClose={function () {
        setConfirmDel(null);
      }}
      labelledBy="confirm-del-title"
      maxWidth={380}
      tone="danger"
    >
      <div style={{ fontSize: 32, textAlign: 'center', marginBottom: 8 }}>⚠️</div>
      <h3
        id="confirm-del-title"
        className="sb-modal-title"
        style={{ margin: '0 0 8px', color: 'var(--sb-danger-fg)', textAlign: 'center' }}
      >
        {modalTitle}
      </h3>
      <p
        style={{
          color: 'var(--sb-text-2)',
          fontSize: 13,
          marginBottom: 18,
          textAlign: 'center',
          lineHeight: 1.55,
        }}
      >
        {modalMessage}
      </p>
      <div className="sb-modal-footer" style={{ gap: 10 }}>
        <button
          type="button"
          onClick={function () {
            setConfirmDel(null);
          }}
          className="btn btn-ghost"
          style={{ flex: 1, padding: 11, fontSize: 13, borderRadius: 999 }}
        >
          Annulla
        </button>
        <button
          type="button"
          onClick={confirmAction}
          style={{
            flex: 2,
            padding: 11,
            background: 'linear-gradient(135deg, #b91c1c, #dc2626)',
            color: '#fff',
            border: 'none',
            borderRadius: 999,
            fontSize: 13.5,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {soloDa ? '🗑️ Elimina da tutte' : '🗑️ Elimina'}
        </button>
      </div>
      {soloDa && (
        <button
          type="button"
          onClick={soloDaClasseAction}
          style={{
            marginTop: 10,
            width: '100%',
            padding: 11,
            background: 'var(--sb-primary-soft-bg)',
            color: 'var(--sb-primary-fg)',
            border: '1px solid var(--sb-primary-soft-border)',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          Solo dalla classe {soloDa}
        </button>
      )}
    </ModalShell>
  );
}

export default ConfirmDelModal;
