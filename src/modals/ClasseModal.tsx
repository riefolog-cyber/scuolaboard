// ClasseModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)

import { S as SGlobal } from '../app-utils.tsx';
function ClasseModal(props: any) {
  if (!props.showClasseModal) return null;
  var S = props.S || SGlobal;
  var CLASSI_LIST = props.CLASSI_LIST || [];
  var CLASSI_DEFAULT = props.CLASSI_DEFAULT || [];
  var classeColor = props.classeColor;
  var classiCustom = props.classiCustom;
  var classeCorrente = props.classeCorrente; // Valore di display (per-anno + fallback legacy)

  // Disabilita SOLO se la classe per l'ANNO CORRENTE è già stata scelta
  // (fonte di verità per-anno). Uno studente legacy con solo il campo piatto
  // `classe` deve poter scegliere per l'anno attuale: con isDisabled basato su
  // classeCorrente (fallback-inclusivo) resterebbe bloccato con una modale
  // disabilitata ogni volta che il popup si apre.
  var isDisabled = !!(props.user && props.user.classiPerAnno && props.user.classiPerAnno[props.annoScolastico]);
  // Scelta obbligatoria (= non chiudibile) SOLO per l'anno ufficiale dell'app
  // (props.annoCorrente): per gli altri anni la modale è facoltativa e si può
  // chiudere. Prima era obbligatoria per QUALSIASI anno senza classe, e non
  // c'era via d'uscita: chi cambiava anno dal menu in header (accessibile anche
  // agli studenti) restava intrappolato a scegliere la classe per quell'anno,
  // scelta che le rules rendono irreversibile per lo studente. Se il prop non
  // arriva (render isolati nei test) si mantiene il comportamento storico:
  // obbligatoria per qualsiasi anno senza classe.
  var annoCorrente = props.annoCorrente || props.annoScolastico;
  var isObbligatoria =
    !!props.user &&
    props.user.role === 'studente' &&
    !(props.user.classiPerAnno || {})[props.annoScolastico] &&
    props.annoScolastico === annoCorrente;
  var listaVuota = CLASSI_LIST.length === 0 && !isDisabled;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={function () {
        if (!isObbligatoria) props.setShowClasseModal(false);
      }}
    >
      {
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="classe-modal-title"
          style={{
            background: 'var(--sb-dialog-bg)',
            border: '1px solid var(--sb-line-strong)',
            borderRadius: 20,
            padding: 28,
            maxWidth: 440,
            width: '100%',
            boxShadow: 'var(--sb-menu-shadow)',
          }}
          onClick={function (e: any) {
            e.stopPropagation();
          }}
        >
          {
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              {<div style={{ fontSize: 44, marginBottom: 8 }}>🏫</div>}
              {
                <div id="classe-modal-title" style={{ fontWeight: 900, color: 'var(--sb-text-1)', fontSize: 18, marginBottom: 4 }}>
                  Scegli la tua classe
                </div>
              }
              {
                <div style={{ fontSize: 12, color: 'var(--sb-text-3)', lineHeight: 1.6 }}>
                  {isDisabled
                    ? "Hai già scelto la tua classe per quest'anno scolastico."
                    : 'Seleziona la classe a cui appartieni per visualizzare i contenuti dedicati.'}
                </div>
              }
            </div>
          }
          {
            <div style={{ marginBottom: 16 }}>
              {
                <label className="u-label" style={{ display: 'block', marginBottom: 6 }}>
                  LA MIA CLASSE
                </label>
              }
              {isDisabled ? (
                <div
                  style={Object.assign({}, S.input, {
                    fontSize: 14,
                    color: 'var(--sb-text-1)',
                    background: 'var(--sb-surface)',
                    border: '1px solid var(--sb-line)',
                  })}
                >
                  {classeCorrente}
                </div>
              ) : (
                <select
                  aria-label="Scegli la tua classe"
                  value={props.classeInput}
                  // onChange (non onInput): il <select> non emette l'evento
                  // `input` su tutti i browser/WebView (es. Safari). Con onInput
                  // classeInput restava '', il bottone "Salva classe" era
                  // disabilitato e l'utente rimaneva bloccato sulla scelta.
                  onChange={function (e: any) {
                    props.setClasseInput(e.target.value);
                  }}
                  style={Object.assign({}, S.input, { fontSize: 14, color: 'var(--sb-text-1)', background: 'var(--sb-input-bg)' })}
                >
                  {<option value="">— Seleziona —</option>}
                  {/* Fix per-anno: mostro SOLO le classi attive dell'anno corrente
                      (CLASSI_LIST = default meno nascoste + custom, già filtrata per
                      anno da AppProvider). Le classi nascoste dal prof non compaiono. */}
                  {CLASSI_LIST.length === 0 && (
                    <option value="__vuoto__" disabled>
                      Nessuna classe attiva per quest'anno
                    </option>
                  )}
                  {CLASSI_LIST.map(function (cl: any) {
                    var isCustom = CLASSI_DEFAULT.indexOf(cl) < 0;
                    var cc = isCustom ? classeColor(cl, classiCustom) : null;
                    return (
                      <option key={cl} value={cl} style={isCustom ? { color: cc } : undefined}>
                        {isCustom ? '★ ' + cl : cl}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
          }
          {
            <button
              onClick={function () {
                props.saveClasse();
              }}
              disabled={isDisabled || !props.classeInput || listaVuota}
              style={{
                width: '100%',
                padding: 13,
                background:
                  isDisabled || !props.classeInput || listaVuota
                    ? 'var(--sb-btn-soft-bg)'
                    : 'var(--sb-accent-grad)',
                color: isDisabled || !props.classeInput || listaVuota ? 'var(--sb-text-3)' : '#fff',
                border: 'none',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 800,
                cursor: isDisabled || !props.classeInput || listaVuota ? 'not-allowed' : 'pointer',
              }}
            >
              {isDisabled ? '✓ Classe confermata' : '✓ Salva classe'}
            </button>
          }
          {/* Anni non correnti: la scelta è facoltativa, quindi serve un'uscita
              ESPLICITA (prima l'unica via d'uscita era scegliere, perché
              backdrop/Esc non chiudevano e l'effect la riapriva). */}
          {!isObbligatoria && !isDisabled && (
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--sb-text-3)', lineHeight: 1.5, marginBottom: 8 }}>
                Stai scegliendo la classe per l'anno {props.annoScolastico}: per cambiarla dopo servirà il docente.
              </div>
              <button
                onClick={function () {
                  props.setShowClasseModal(false);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--sb-primary-fg)',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                Non ora
              </button>
            </div>
          )}
          {/* Salvataggio fallito (rete/permessi): via d'uscita esplicita.
              Serve soprattutto per l'ANNO CORRENTE, dove la modale è
              obbligatoria e non chiudibile: senza questo, dopo un errore lo
              studente restava murato e poteva solo ricaricare la pagina. */}
          {props.classeSaveErr && !isDisabled && props.logout && (
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--sb-text-2)', lineHeight: 1.5, marginBottom: 8 }}>
                Il salvataggio non è andato a buon fine. Puoi riprovare (controlla la connessione) oppure uscire e
                rientrare più tardi.
              </div>
              <button
                onClick={function () {
                  try {
                    props.logout();
                  } catch (e) {}
                }}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  borderRadius: 8,
                  color: 'var(--sb-text-2)',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '6px 14px',
                }}
              >
                Esci
              </button>
            </div>
          )}
          {listaVuota && (
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--sb-text-2)', lineHeight: 1.6, textAlign: 'center' }}>
              Nessuna classe attiva per quest'anno scolastico. Contatta il docente per farla attivare, poi{' '}
              <button
                onClick={function () {
                  try {
                    window.location.reload();
                  } catch (e) {}
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--sb-primary-fg)',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                ricarica la pagina
              </button>
              . Se il problema persiste, premi Esci e rientra.
              {props.logout && (
                <div style={{ marginTop: 8 }}>
                  <button
                    onClick={function () {
                      try {
                        props.logout();
                      } catch (e) {}
                    }}
                    style={{
                      background: 'var(--sb-btn-soft-bg)',
                      border: '1px solid var(--sb-btn-soft-border)',
                      borderRadius: 8,
                      color: 'var(--sb-text-2)',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '6px 14px',
                    }}
                  >
                    Esci
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      }
    </div>
  );
}

export default ClasseModal;
