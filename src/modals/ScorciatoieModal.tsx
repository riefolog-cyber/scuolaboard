// ScorciatoieModal.tsx  ·  guida rapida alle scorciatoie da tastiera (aperta con ?)
import ModalShell from './ModalShell.tsx';

var SCORCIATOIE: Array<{ tasti: string[]; descrizione: string; soloProf?: boolean }> = [
  { tasti: ['Ctrl', 'K'], descrizione: 'Apri ricerca rapida e Command Palette (⌘ + K su Mac)' },
  { tasti: ['/'], descrizione: 'Apri ricerca rapida (fuori dai campi di testo)' },
  { tasti: ['N'], descrizione: 'Crea una nuova card (fuori dai campi di testo)', soloProf: true },
  { tasti: ['?'], descrizione: 'Apri o chiudi questa guida scorciatoie' },
  { tasti: ['↑', '↓'], descrizione: 'Spostati tra azioni e risultati nella Command Palette' },
  { tasti: ['←', '→'], descrizione: 'Passa alla card precedente o successiva nel dettaglio' },
  { tasti: ['Spazio'], descrizione: 'Metti in pausa o riprendi il timer aula in modalità LIM', soloProf: true },
  { tasti: ['Invio'], descrizione: 'Apri la card o esegui il comando selezionato' },
  { tasti: ['Esc'], descrizione: 'Chiudi la finestra o il menu aperto' },
];

function ScorciatoieModal(props: any) {
  var isOpen = !!props.showScorciatoie;
  var close = function () {
    props.setShowScorciatoie && props.setShowScorciatoie(false);
  };
  var showProfTip = !!props.isProf && !props.simulaSt;

  return (
    <ModalShell
      open={isOpen}
      onClose={close}
      labelledBy="scorciatoie-modal-title"
      maxWidth={460}
      tone="primary"
    >
      <div className="sb-modal-header">
        <h3 id="scorciatoie-modal-title" className="sb-modal-title">
          ⌨️ Scorciatoie da tastiera
        </h3>
        <button
          type="button"
          className="sb-modal-close"
          aria-label="Chiudi scorciatoie"
          onClick={close}
        >
          ✕
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: showProfTip ? 14 : 18 }}>
        {SCORCIATOIE.filter(function (voce) {
          return !voce.soloProf || showProfTip;
        }).map(function (voce, idx) {
          return (
            <div key={idx} className="sb-shortcut-row">
              <span style={{ fontSize: 12.5, color: 'var(--sb-text-2)', lineHeight: 1.4 }}>{voce.descrizione}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                {voce.tasti.map(function (tasto, tIdx) {
                  return (
                    <kbd key={tIdx} className="sb-kbd">
                      {tasto}
                    </kbd>
                  );
                })}
              </span>
            </div>
          );
        })}
      </div>

      {showProfTip && (
        <div
          style={{
            marginBottom: 16,
            padding: '10px 12px',
            borderRadius: 8,
            background: 'var(--sb-primary-soft-bg)',
            border: '1px solid var(--sb-primary-soft-border)',
            color: 'var(--sb-text-2)',
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          💡 Suggerimento docente: con <kbd className="sb-kbd">Ctrl</kbd> <kbd className="sb-kbd">K</kbd> puoi creare
          subito una nuova card, filtrare per tipo (<kbd className="sb-kbd">#nota</kbd>,{' '}
          <kbd className="sb-kbd">#domanda</kbd>, <kbd className="sb-kbd">#sondaggio</kbd>,{' '}
          <kbd className="sb-kbd">#quiz</kbd>, <kbd className="sb-kbd">#scadenza</kbd>), cambiare vista (Bacheca,
          Analisi AI, Studenti), attivare la Modalità Aula o cambiare tema. In barra trovi anche il Timer da Aula
          (⏱️) con vista LIM fullscreen, l&apos;ordinamento rapido in Bacheca, il sorteggio in Studenti e
          l&apos;export CSV dei risultati quiz.
        </div>
      )}

      <div className="sb-modal-footer">
        <button
          type="button"
          onClick={close}
          style={{
            flex: 1,
            padding: '10px 16px',
            background: 'var(--sb-accent-grad)',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 13.5,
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

export default ScorciatoieModal;
