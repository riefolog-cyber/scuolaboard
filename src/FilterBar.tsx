// FilterBar.tsx · ScuolaBoard
import { useContext } from 'react';
import FormContext from './contexts/FormContext.tsx';
import filterBtn from './modals/filterBtn.ts';
import { citaClasse } from './card-classi.ts';

function FilterBar__({ $: props$ }: any) {
  var $ = Object.assign({}, props$, useContext(FormContext));
  if (!$.isProf || $.simulaSt || $.view !== 'bacheca') return null;
  return (
    <div style={{ padding: '10px 18px 0' }}>
      <div
        style={{
          maxWidth: 1500,
          margin: '0 auto',
          background: 'transparent',
          border: 'none',
          borderRadius: 18,
          boxShadow: 'none',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: '4px 0',
        }}
      >
        <div
          role="button"
          tabIndex={0}
          aria-expanded={!!$.filtroBarOpen}
          aria-label="Filtra bacheca per classe"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            borderRadius: 999,
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-line)',
            cursor: 'pointer',
            minHeight: 26,
          }}
          onClick={function () {
            $.setFiltroBarOpen(function (v: any) {
              return !v;
            });
          }}
          onKeyDown={function (e: any) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              $.setFiltroBarOpen(function (v: any) {
                return !v;
              });
            }
          }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--sb-text-3)', letterSpacing: 0.6 }}>
            {$.filterClasse === 'tutte' ? '🏫 FILTRA PER CLASSE' : '🏫 CLASSE: ' + $.filterClasse}
          </span>
          {$.filterClasse !== 'tutte' && (
            <span
              style={{
                background: 'var(--sb-accent-solid)',
                color: '#fff',
                borderRadius: 999,
                padding: '1px 8px',
                fontSize: 10,
                fontWeight: 800,
                lineHeight: '16px',
              }}
            >
              {$.filterClasse}
            </span>
          )}
          {$.filterClasse !== 'tutte' && (
            <button
              type="button"
              onClick={function (e: any) {
                e.stopPropagation();
                $.setFilterClasse('tutte');
              }}
              aria-label="Mostra tutte le classi"
              title="Mostra tutte"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--sb-text-3)',
                cursor: 'pointer',
                fontSize: 12,
                lineHeight: 1,
                padding: '0 2px',
                minWidth: 24,
                minHeight: 24,
              }}
            >
              ×
            </button>
          )}
          <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
            {$.filtroBarOpen ? '▴' : '▾'}
          </span>
        </div>
        {$.filtroBarOpen && (
          <div
            className="filter-panel-open"
            style={{
              display: 'inline-flex',
              gap: 4,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 10, color: 'var(--sb-text-3)', fontWeight: 800, letterSpacing: 0.6 }}>
              CLASSE:
            </span>
            {$.CLASSI_LIST.map(function (cl: any) {
              var sel = $.filterClasse === cl;
              var isCustom = $.CLASSI_DEFAULT.indexOf(cl) < 0;
              var cc = isCustom ? $.classeColor(cl, $.classiCustom) : '#4f46e5';
            return (
              <span
                key={cl}
                className={'filter-chip' + (sel ? ' selected' : '')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0,
                  borderRadius: 999,
                  border: '1px solid ' + (sel ? cc : 'var(--sb-line-strong)'),
                  background: sel ? cc + '24' : 'var(--sb-btn-soft-bg)',
                  maxWidth: '100%',
                }}
              >
                <button
                  type="button"
                  aria-pressed={sel}
                  onClick={function () {
                    $.setFilterClasse(cl);
                  }}
                  style={{
                    padding: '2px 8px',
                    background: 'none',
                    border: 'none',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    minHeight: 24,
                    lineHeight: 1.1,
                  }}
                >
                  {isCustom && (
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: cc,
                        display: 'inline-block',
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <span style={{ color: sel ? 'var(--sb-text-1)' : 'var(--sb-text-2)' }}>{cl}</span>
                </button>
                {$.rinominaClasse === cl ? (
                  <div
                    style={{ display: 'flex', gap: 2, alignItems: 'center', paddingRight: 3 }}
                    onClick={function (e: any) {
                      e.stopPropagation();
                    }}
                  >
                    <input
                      value={$.rinominaInput || ''}
                      onInput={function (e: any) {
                        $.setRinominaInput(e.target.value.toUpperCase());
                      }}
                      onKeyDown={function (e: any) {
                        if (e.key === 'Enter') $.eseguiRinomina();
                        if (e.key === 'Escape') $.setRinominaClasse(null);
                      }}
                      autoFocus={true}
                      maxLength={20}
                      style={{
                        width: 68,
                        padding: '1px 7px',
                        border: '1px solid var(--c-primary, #6366f1)',
                        borderRadius: 999,
                        fontSize: 11,
                        background: 'var(--sb-input-bg)',
                        color: 'var(--sb-text-1)',
                        height: 24,
                      }}
                    />
                    <button
                      type="button"
                      aria-label="Conferma rinomina"
                      title="Conferma rinomina"
                      onClick={function () {
                        $.eseguiRinomina();
                      }}
                      style={{
                        background: 'var(--sb-primary-soft-bg)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        borderRadius: 999,
                        color: 'var(--sb-primary-fg)',
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 700,
                        lineHeight: 1,
                        padding: '2px 7px',
                        minHeight: 24,
                      }}
                    >
                      {$.rinominaConferma ? '✓ Confermi?' : '✓'}
                    </button>
                    <button
                      type="button"
                      aria-label="Annulla rinomina classe"
                      title="Annulla"
                      onClick={function () {
                        $.setRinominaClasse(null);
                        if ($.setRinominaConferma) $.setRinominaConferma(false);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--sb-text-3)',
                        cursor: 'pointer',
                        fontSize: 11,
                        lineHeight: 1,
                        padding: '2px 3px',
                        minHeight: 24,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="chip-action"
                    aria-label={'Rinomina classe ' + cl}
                    title="Rinomina"
                    onClick={function (e: any) {
                      e.stopPropagation();
                      $.apriRinomina(cl);
                    }}
                    style={{
                      padding: '1px 3px',
                      minHeight: 24,
                      background: 'none',
                      border: 'none',
                      color: 'var(--sb-text-3)',
                      fontSize: 10.5,
                      cursor: 'pointer',
                      lineHeight: 1,
                    }}
                  >
                    ✎
                  </button>
                )}
                <button
                  type="button"
                  className="chip-action"
                  onClick={function (e: any) {
                    e.stopPropagation();
                    var cardsConClasse = ($.cards || []).filter(function (c: any) {
                      return citaClasse(c, cl);
                    }).length;
                    if (
                      confirm(
                        "Eliminare la classe '" +
                          cl +
                          "'?\n\n" +
                          (isCustom
                            ? "La classe verrà rimossa dall'elenco."
                            : 'La classe predefinita verrà nascosta. Puoi aggiungerla di nuovo come classe personalizzata.') +
                          (cardsConClasse > 0
                            ? '\n\n⚠️ ATTENZIONE: questa classe ha ' +
                              cardsConClasse +
                              ' card associate. Se la rimuovi, le card restano nel database ma non saranno più visibili nella bacheca (finché non ricrei la classe con lo stesso nome).'
                            : '')
                      )
                    ) {
                      $.removeClasseCustom(cl);
                      if ($.filterClasse === cl) $.setFilterClasse('tutte');
                    }
                  }}
                  style={{
                    padding: '1px 3px',
                    minHeight: 24,
                    background: 'none',
                    border: 'none',
                    color: 'var(--sb-text-3)',
                    fontSize: 11,
                    cursor: 'pointer',
                    lineHeight: 1,
                  }}
                  title="Rimuovi"
                >
                  ×
                </button>
              </span>
            );
          })}
          <button
            type="button"
            onClick={function () {
              $.setFilterClasse('_solo');
            }}
            style={Object.assign({}, filterBtn($.filterClasse === '_solo'), {
              padding: '2px 10px',
              fontSize: 11,
              minHeight: 24,
              borderRadius: 999,
            })}
          >
            Solo prof
          </button>
          {$.addingClasse ? (
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                value={$.newClasseInput}
                onInput={function (e: any) {
                  $.setNewClasseInput(e.target.value.toUpperCase());
                }}
                onKeyDown={function (e: any) {
                  if (e.key === 'Enter') $.addClasseCustom();
                  if (e.key === 'Escape') {
                    $.setAddingClasse(false);
                    $.setNewClasseInput('');
                  }
                }}
                placeholder="es. 1AX"
                autoFocus={true}
                maxLength={20}
                style={{
                  width: 92,
                  padding: '2px 9px',
                  border: '1px solid var(--c-primary, #6366f1)',
                  borderRadius: 999,
                  fontSize: 11,
                  background: 'var(--sb-input-bg)',
                  color: 'var(--sb-text-1)',
                  height: 24,
                }}
              />
              <button
                type="button"
                aria-label="Conferma nuova classe"
                onClick={$.addClasseCustom}
                style={{
                  background: 'var(--sb-accent-solid)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 999,
                  padding: '2px 9px',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 700,
                  minHeight: 24,
                }}
              >
                ✓
              </button>
              <button
                type="button"
                aria-label="Annulla aggiunta classe"
                onClick={function () {
                  $.setAddingClasse(false);
                  $.setNewClasseInput('');
                }}
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  color: 'var(--sb-text-3)',
                  border: '1px solid var(--sb-line)',
                  borderRadius: 999,
                  padding: '2px 9px',
                  cursor: 'pointer',
                  fontSize: 11,
                  minHeight: 24,
                }}
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label="Aggiungi classe"
              onClick={function () {
                $.setAddingClasse(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                padding: '1px 9px',
                minHeight: 24,
                borderRadius: 999,
                border: '1px dashed var(--sb-primary-soft-border)',
                background: 'var(--sb-primary-soft-bg)',
                color: 'var(--sb-primary-fg)',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              +
            </button>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

export default FilterBar__;
