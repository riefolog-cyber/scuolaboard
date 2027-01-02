// FilterBar.tsx · ScuolaBoard
import { memo, useContext, useEffect, useMemo, useState } from 'react';
import FormContext from './contexts/FormContext.tsx';
import filterBtn from './modals/filterBtn.ts';
import { citaClasse } from './card-classi.ts';

function FilterBar__({ $: props$ }: any) {
  var $ = Object.assign({}, props$, useContext(FormContext));
  var [confermaRimuovi, setConfermaRimuovi] = useState<string | null>(null);
  var defaultClassiSet = useMemo(
    function () {
      return new Set($.CLASSI_DEFAULT || []);
    },
    [$.CLASSI_DEFAULT]
  );

  useEffect(
    function () {
      if (!$.filtroBarOpen) setConfermaRimuovi(null);
    },
    [$.filtroBarOpen]
  );
  useEffect(
    function () {
      if (!confermaRimuovi) return;
      var t = setTimeout(function () {
        setConfermaRimuovi(null);
      }, 5000);
      return function () {
        clearTimeout(t);
      };
    },
    [confermaRimuovi]
  );

  if (!$.isProf || $.simulaSt || $.view !== 'bacheca') return null;
  return (
    <div style={{ padding: '10px 18px 0' }}>
      <div
        style={{
          maxWidth: 1500,
          margin: '0 auto',
          background: 'transparent',
          border: 'none',
          borderRadius: 8,
          boxShadow: 'none',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: '4px 0',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 6px 2px 10px',
            borderRadius: 6,
            background: 'var(--sb-bubble)',
            border: '1px solid var(--sb-line)',
            minHeight: 28,
          }}
        >
          <button
            type="button"
            aria-expanded={!!$.filtroBarOpen}
            aria-label="Filtra bacheca per classe"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '2px 4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              minHeight: 24,
              color: 'inherit',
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
                  borderRadius: 6,
                  padding: '1px 8px',
                  fontSize: 10,
                  fontWeight: 800,
                  lineHeight: '16px',
                }}
              >
                {$.filterClasse}
              </span>
            )}
            <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
              {$.filtroBarOpen ? '▴' : '▾'}
            </span>
          </button>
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
              var isCustom = !defaultClassiSet.has(cl);
              var cc = isCustom ? $.classeColor(cl, $.classiCustom) : '#4f46e5';
            return (
              <span
                key={cl}
                className={'filter-chip' + (sel ? ' selected' : '')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0,
                  borderRadius: 6,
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
                      aria-label="Nuovo nome classe"
                      value={$.rinominaInput || ''}
                      onChange={function (e: any) {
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
                        border: '1px solid var(--c-primary, #60a5fa)',
                        borderRadius: 6,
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
                        borderRadius: 6,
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
                {confermaRimuovi === cl ? (
                  <span
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 3, paddingRight: 3 }}
                    onClick={function (e: any) {
                      e.stopPropagation();
                    }}
                  >
                    <button
                      type="button"
                      aria-label={'Conferma rimozione classe ' + cl}
                      onClick={function () {
                        setConfermaRimuovi(null);
                        $.removeClasseCustom(cl);
                        if ($.filterClasse === cl) $.setFilterClasse('tutte');
                      }}
                      style={{
                        padding: '2px 7px',
                        minHeight: 24,
                        background: 'var(--sb-danger-soft-bg)',
                        border: '1px solid var(--sb-danger-soft-border)',
                        borderRadius: 6,
                        color: 'var(--sb-danger-fg)',
                        fontSize: 10.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                    >
                      {(function () {
                        var n = ($.cards || []).filter(function (c: any) {
                          return citaClasse(c, cl);
                        }).length;
                        return n > 0 ? 'Elimina (' + n + ' card)?' : 'Elimina?';
                      })()}
                    </button>
                    <button
                      type="button"
                      aria-label="Annulla rimozione classe"
                      onClick={function () {
                        setConfermaRimuovi(null);
                      }}
                      style={{
                        padding: '2px 6px',
                        minHeight: 24,
                        background: 'var(--sb-surface)',
                        border: '1px solid var(--sb-line)',
                        borderRadius: 6,
                        color: 'var(--sb-text-2)',
                        fontSize: 10.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                    >
                      Annulla
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="chip-action"
                    aria-label={'Rimuovi classe ' + cl}
                    onClick={function (e: any) {
                      e.stopPropagation();
                      setConfermaRimuovi(cl);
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
                )}
              </span>
            );
          })}
          <button
            type="button"
            aria-pressed={$.filterClasse === '_solo'}
            onClick={function () {
              $.setFilterClasse('_solo');
            }}
            style={Object.assign({}, filterBtn($.filterClasse === '_solo'), {
              padding: '2px 10px',
              fontSize: 11,
              minHeight: 24,
              borderRadius: 6,
            })}
          >
            Solo prof
          </button>
          {$.addingClasse ? (
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                aria-label="Nome nuova classe"
                value={$.newClasseInput}
                onChange={function (e: any) {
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
                  border: '1px solid var(--c-primary, #60a5fa)',
                  borderRadius: 6,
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
                  borderRadius: 6,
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
                  borderRadius: 6,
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
                borderRadius: 6,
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

function filterBarEqual(prev: any, next: any): boolean {
  var a = prev.$;
  var b = next.$;
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.isLight === b.isLight &&
    a.isProf === b.isProf &&
    a.simulaSt === b.simulaSt &&
    a.cards === b.cards &&
    a.visibleSorted === b.visibleSorted &&
    a.visibleSortedAll === b.visibleSortedAll &&
    a.filterClasse === b.filterClasse &&
    a.previewClasse === b.previewClasse &&
    a.CLASSI_LIST === b.CLASSI_LIST &&
    a.classiCustom === b.classiCustom &&
    a.classiNascoste === b.classiNascoste &&
    a.filtroBarOpen === b.filtroBarOpen &&
    a.addingClasse === b.addingClasse &&
    a.newClasseInput === b.newClasseInput &&
    a.rinominaClasse === b.rinominaClasse &&
    a.rinominaInput === b.rinominaInput &&
    a.rinominaConferma === b.rinominaConferma &&
    a.classeCorrente === b.classeCorrente
  );
}

var FilterBar = memo(FilterBar__, filterBarEqual);

export default FilterBar;
