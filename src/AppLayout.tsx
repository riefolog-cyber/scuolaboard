// AppLayout.tsx — layout principale semplificato e riorganizzato ($ = fusione dei context)
import { lazy, Suspense, useContext, memo, useEffect, useMemo, useState } from 'react';
import AuthContext from './contexts/AuthContext.tsx';
import CardsContext from './contexts/CardsContext.tsx';
import ModalsContext from './contexts/ModalsContext.tsx';
import AIContext from './contexts/AIContext.tsx';
import UIContext from './contexts/UIContext.tsx';
import LoginScreen from './LoginScreen.tsx';
import Header from './Header.tsx';
import AIOverlay from './AIOverlay.tsx';
import FilterBar from './FilterBar.tsx';
var LazyProposalsPanel = lazy(function () {
  return import('./ProposalsPanel.tsx');
});
import CardGrid from './CardGrid.tsx';
import FAB from './FAB.tsx';
import Toasts from './Toasts.tsx';
import ScrollToTop from './ScrollToTop.tsx';
import { etichettaSospesi } from './avvisi-classe.ts';
import FocusTrap from './modals/focusTrap.tsx';
import Modals from './Modals.tsx';

// Tavolozza accenti «Nordic Studio»: ogni voce ha un colore solido AA (≥4.5:1 con testo bianco).
var ACCENTI_TEMA: Record<string, { rgb: string; solid: string; grad: string }> = {
  indaco: { rgb: '99, 102, 241', solid: '#4f46e5', grad: 'linear-gradient(135deg, #3b82f6 0%, #4f46e5 100%)' },
  cobalto: { rgb: '59, 130, 246', solid: '#1d4ed8', grad: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)' },
  smeraldo: { rgb: '20, 184, 166', solid: '#0f766e', grad: 'linear-gradient(135deg, #0d9488 0%, #115e59 100%)' },
  ametista: { rgb: '139, 92, 246', solid: '#6d28d9', grad: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)' },
  rubino: { rgb: '244, 63, 94', solid: '#be123c', grad: 'linear-gradient(135deg, #e11d48 0%, #9f1239 100%)' },
  ambra: { rgb: '245, 158, 11', solid: '#b45309', grad: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)' },
};

// Chip dei filtri rapidi a livello di modulo: evita perdita focus al click.
function Chip(props: any) {
  return (
    <button
      type="button"
      aria-label={props.a11yLabel || undefined}
      className={'view-toggle-btn' + (props.active ? ' active' : '')}
      onClick={props.onClick}
      aria-pressed={!!props.active}
      style={{
        padding: '4px 10px',
        fontSize: 11.5,
        borderRadius: 999,
        whiteSpace: 'nowrap',
        minHeight: 28,
        lineHeight: 1.2,
      }}
    >
      {props.label}
      {typeof props.n === 'number' ? (
        <span style={{ opacity: 0.72, marginLeft: 5, fontVariantNumeric: 'tabular-nums' }}>{props.n}</span>
      ) : null}
    </button>
  );
}

var LazyCardDetail = lazy(function () {
  return import('./CardDetail.tsx');
});
var LazySommarioModal = lazy(function () {
  return import('./SommarioModal.tsx');
});
var LazyDiagnostica = lazy(function () {
  return import('./Diagnostica.tsx');
});
var LazyStudentiPanel = lazy(function () {
  return import('./StudentiPanel.tsx');
});
var LazyAnalisiAIPanel = lazy(function () {
  return import('./AnalisiAIPanel.tsx');
});

function AppLayout(props: any) {
  var authCtx = useContext(AuthContext);
  var cardsCtx = useContext(CardsContext);
  var modalsCtx = useContext(ModalsContext);
  var aiCtx = useContext(AIContext);
  var uiCtx = useContext(UIContext);

  var $base = Object.assign({}, props, authCtx, cardsCtx, modalsCtx, aiCtx, uiCtx);
  var [bachecaVista, setBachecaVista] = useState(function () {
    try {
      var v = typeof window !== 'undefined' ? window.localStorage.getItem('sb_bacheca_vista') : null;
      return v === 'elenco' || v === 'timeline' ? v : 'griglia';
    } catch (e) {
      return 'griglia';
    }
  });
  var [bachecaRaggruppa, setBachecaRaggruppa] = useState(function () {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('sb_bacheca_raggruppa') === '1';
    } catch (e) {
      return false;
    }
  });
  var [proiezione, setProiezione] = useState(function () {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('sb_proiezione') === '1';
    } catch (e) {
      return false;
    }
  });
  var [altoContrasto, setAltoContrasto] = useState(function () {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('sb_contrasto') === '1';
    } catch (e) {
      return false;
    }
  });
  var [accento, setAccento] = useState(function () {
    try {
      var v = typeof window !== 'undefined' ? window.localStorage.getItem('sb_accento') : null;
      return v && v in ACCENTI_TEMA ? v : 'indaco';
    } catch (e) {
      return 'indaco';
    }
  });
  var [qfTipo, setQfTipo] = useState('tutti');
  var [qfStato, setQfStato] = useState('tutti');
  var [qfExtra, setQfExtra] = useState('tutti');
  // Filtri avanzati chiusi di default: la bacheca resta pulita su una riga sola.
  var [showFiltriToolbar, setShowFiltriToolbar] = useState(function () {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('sb_toolbar_filtri') === '1';
    } catch (e) {
      return false;
    }
  });
  // Popover "Aspetto" (Gruppi, Modalità Aula, Accenti) e guida scorciatoie (?).
  var [showAspetto, setShowAspetto] = useState(false);
  var [showScorciatoie, setShowScorciatoie] = useState(false);

  useEffect(
    function () {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_toolbar_filtri', showFiltriToolbar ? '1' : '0');
      } catch (e) {}
    },
    [showFiltriToolbar]
  );
  useEffect(
    function () {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_bacheca_vista', bachecaVista);
      } catch (e) {}
    },
    [bachecaVista]
  );
  useEffect(
    function () {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_bacheca_raggruppa', bachecaRaggruppa ? '1' : '0');
      } catch (e) {}
    },
    [bachecaRaggruppa]
  );
  useEffect(
    function () {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_proiezione', proiezione ? '1' : '0');
      } catch (e) {}
    },
    [proiezione]
  );
  useEffect(
    function () {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_contrasto', altoContrasto ? '1' : '0');
      } catch (e) {}
    },
    [altoContrasto]
  );
  useEffect(
    function () {
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_accento', accento || 'indaco');
      } catch (e) {}
    },
    [accento]
  );
  useEffect(
    function () {
      try {
        if (typeof document === 'undefined') return;
        document.documentElement.classList.toggle('projection', !!proiezione);
        document.documentElement.classList.toggle('high-contrast', !!altoContrasto);
        if (accento && accento !== 'indaco' && ACCENTI_TEMA[accento]) {
          var pal = ACCENTI_TEMA[accento];
          document.documentElement.style.setProperty('--c-primary-rgb', pal.rgb);
          document.documentElement.style.setProperty('--sb-accent-solid', pal.solid);
          document.documentElement.style.setProperty('--sb-accent-grad', pal.grad);
          document.documentElement.style.setProperty('--sb-primary-solid', pal.solid);
        } else {
          document.documentElement.style.removeProperty('--c-primary-rgb');
          document.documentElement.style.removeProperty('--sb-accent-solid');
          document.documentElement.style.removeProperty('--sb-accent-grad');
          document.documentElement.style.removeProperty('--sb-primary-solid');
        }
      } catch (e) {}
    },
    [proiezione, altoContrasto, accento]
  );

  // Chiudi popover Aspetto su click esterno o Escape
  useEffect(
    function () {
      if (!showAspetto) return;
      function close() {
        setShowAspetto(false);
      }
      function onKey(e: any) {
        if (e.key === 'Escape') setShowAspetto(false);
      }
      document.addEventListener('click', close);
      document.addEventListener('keydown', onKey);
      return function () {
        document.removeEventListener('click', close);
        document.removeEventListener('keydown', onKey);
      };
    },
    [showAspetto]
  );

  // Scorciatoia rapida da tastiera: Ctrl/Cmd+K o "/" apre la ricerca, "?" apre la guida tasti.
  useEffect(
    function () {
      if (!$base.user) return;
      function onShortcut(e: any) {
        if (typeof $base.setShowCerca === 'function' && (e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
          e.preventDefault();
          $base.setShowCerca(true);
          return;
        }
        if ((e.key === '/' || e.key === '?') && !e.ctrlKey && !e.metaKey && !e.altKey) {
          var tag = e.target && e.target.tagName ? String(e.target.tagName).toUpperCase() : '';
          var editabile =
            tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
          if (!editabile) {
            e.preventDefault();
            if (e.key === '?') {
              setShowScorciatoie(function (v) {
                return !v;
              });
            } else if (typeof $base.setShowCerca === 'function') {
              $base.setShowCerca(true);
            }
          }
        }
      }
      document.addEventListener('keydown', onShortcut);
      return function () {
        document.removeEventListener('keydown', onShortcut);
      };
    },
    [$base.user, $base.setShowCerca]
  );

  var nonProposteCount = useMemo(
    function () {
      return ($base.cards || []).filter(function (c: any) {
        return c && !c.proposta;
      }).length;
    },
    [$base.cards]
  );

  var quickFiltered = useMemo(
    function () {
      var cards = ($base.visibleSorted || []) as any[];
      var seen = $base.seenRef && $base.seenRef.current;
      var now = Date.now();
      return cards.filter(function (c) {
        if (qfTipo !== 'tutti' && String(c.tipo || 'nota') !== qfTipo) return false;
        if (qfStato === 'nuove' && !(seen && !seen.has(String(c.id)))) return false;
        if (qfStato === 'fissate' && !c.pinned) return false;
        if (qfStato === 'scadenza') {
          var t = c.scadenza ? new Date(c.scadenza).getTime() : NaN;
          if (isNaN(t) || t < now || t - now > 48 * 60 * 60 * 1000) return false;
        }
        if (
          qfStato === 'avviso' &&
          !(
            $base.isProf &&
            $base.annunciSospesi &&
            $base.annunciSospesi.some(function (x: any) {
              return String(x.id) === String(c.id);
            })
          )
        )
          return false;
        if (qfExtra === 'allegati' && !(c.allegati && c.allegati.length)) return false;
        if (qfExtra === 'quiz' && !(c.tipo === 'quiz' || (c.quizDomande && c.quizDomande.length))) return false;
        return true;
      });
    },
    [$base.visibleSorted, $base.seenRef && $base.seenRef.current, qfTipo, qfStato, qfExtra, $base.isProf, $base.annunciSospesi]
  );

  var overview = useMemo(
    function () {
      var cards = quickFiltered as any[];
      var all = ($base.cards || []) as any[];
      return {
        visibili: cards.length,
        totali: all.length,
        filtrati: quickFiltered.length !== (($base.visibleSorted || []) as any[]).length,
      };
    },
    [quickFiltered, $base.cards, $base.visibleSorted]
  );

  var counts = useMemo(
    function () {
      var base = ($base.visibleSorted || []) as any[];
      var seen = $base.seenRef && $base.seenRef.current;
      var now = Date.now();
      var out: any = {
        tipi: { nota: 0, domanda: 0, sondaggio: 0, quiz: 0 },
        nuove: 0,
        fissate: 0,
        scadenza: 0,
        avviso: 0,
        allegati: 0,
        quizc: 0,
      };
      for (var i = 0; i < base.length; i++) {
        var c = base[i];
        var t = String(c.tipo || 'nota');
        if (t === 'domanda' || t === 'sondaggio' || t === 'quiz') out.tipi[t]++;
        else out.tipi.nota++;
        if (seen && !seen.has(String(c.id))) out.nuove++;
        if (c.pinned) out.fissate++;
        if (c.scadenza) {
          var ts = new Date(c.scadenza).getTime();
          if (!isNaN(ts) && ts >= now && ts - now <= 48 * 60 * 60 * 1000) out.scadenza++;
        }
        if (
          $base.isProf &&
          $base.annunciSospesi &&
          $base.annunciSospesi.some(function (x: any) {
            return String(x.id) === String(c.id);
          })
        )
          out.avviso++;
        if (c.allegati && c.allegati.length) out.allegati++;
        if (c.tipo === 'quiz' || (c.quizDomande && c.quizDomande.length)) out.quizc++;
      }
      return out;
    },
    [$base.visibleSorted, $base.seenRef && $base.seenRef.current, $base.isProf, $base.annunciSospesi]
  );

  var quickFilterActive = qfTipo !== 'tutti' || qfStato !== 'tutti' || qfExtra !== 'tutti';
  var $ = Object.assign({}, $base, {
    bachecaVista: bachecaVista,
    setBachecaVista: setBachecaVista,
    bachecaRaggruppa: bachecaRaggruppa,
    setBachecaRaggruppa: setBachecaRaggruppa,
    bachecaOverview: overview,
    visibleSorted: quickFiltered,
    visibleSortedAll: $base.visibleSorted,
    quickFilterActive: quickFilterActive,
    showScorciatoie: showScorciatoie,
    setShowScorciatoie: setShowScorciatoie,
  });

  if (typeof $.authLoad === 'undefined') $.authLoad = true;
  if ($.authLoad)
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'var(--sb-app-grad)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            border: '3px solid var(--sb-primary-soft-bg)',
            borderTop: '3px solid var(--sb-accent-solid)',
            borderRight: '3px solid var(--sb-primary-fg)',
            borderRadius: '50%',
            animation: 'spin .9s linear infinite',
          }}
        />
        <div style={{ color: 'var(--sb-text-2)', fontWeight: 800, fontSize: 15, letterSpacing: 2.2 }}>
          SCUOLABOARD
        </div>
      </div>
    );

  if (!$.user) return <LoginScreen $={$} />;

  var aula = !!(proiezione && altoContrasto);
  var aspettoAttivo = bachecaRaggruppa || proiezione || altoContrasto || accento !== 'terracotta';

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--sb-app-grad)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <a href="#contenuto-principale" className="skip-link">
        Salta al contenuto principale
      </a>
      <Header $={$} />
      <AIOverlay $={$} />

      {($.view === 'bacheca' || $.simulaSt) && (
        <main
          id="contenuto-principale"
          tabIndex={-1}
          style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
        >
          {/* Eyebrow bar trasparente centrata sul canvas: LIVE + contatori + sigilli informativi */}
          <div style={{ padding: '8px 18px 0' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '2px 4px',
                flexWrap: 'wrap',
                maxWidth: 1500,
                margin: '0 auto',
              }}
            >
              <span
                className="pulse"
                style={{ width: 6, height: 6, background: '#22c55e', borderRadius: '50%', display: 'inline-block' }}
              />
              <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.6, color: 'var(--sb-live-fg)' }}>
                LIVE
              </span>
              <span style={{ fontSize: 10, color: 'var(--sb-live-sep)' }}>·</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--sb-live-meta)' }}>
                {nonProposteCount + ' card'}
              </span>
              <span style={{ fontSize: 10, color: 'var(--sb-live-sep)' }}>·</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--sb-live-meta)' }}>
                {$.totC + ' commenti'}
              </span>

              {$.isProf && !$.simulaSt && $.proposte.length > 0 && (
                <span
                  style={{
                    background: 'var(--sb-danger-soft-bg)',
                    color: 'var(--sb-danger-fg)',
                    borderRadius: 999,
                    padding: '1px 8px',
                    fontSize: 10.5,
                    fontWeight: 800,
                    border: '1px solid var(--sb-danger-soft-border)',
                  }}
                >
                  {'⏳ ' + $.proposte.length + ' in attesa'}
                </span>
              )}

              {$.isProf && !$.simulaSt && $.annunciSospesi.length > 0 && (
                <span
                  className="annunci-sospesi"
                  title="La classe non ha ricevuto l'annuncio di queste card"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'var(--sb-warn-soft-bg)',
                    color: 'var(--sb-warn-fg)',
                    borderRadius: 999,
                    padding: '1px 4px 1px 8px',
                    fontSize: 10.5,
                    fontWeight: 800,
                    border: '1px solid var(--sb-warn-soft-border)',
                  }}
                >
                  {etichettaSospesi($.annunciSospesi.length)}
                  <button
                    type="button"
                    aria-label="Riprova tutti gli avvisi"
                    title="Riprova ora tutti gli avvisi in sospeso"
                    onClick={function () {
                      $.riprovaTuttiAnnunci();
                    }}
                    style={{
                      border: 'none',
                      background: 'rgba(245,158,11,.32)',
                      color: 'var(--sb-warn-btn-fg)',
                      borderRadius: 999,
                      padding: '1px 7px',
                      fontSize: 10,
                      fontWeight: 800,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    {'↻ Riprova tutti'}
                  </button>
                </span>
              )}

              <button
                type="button"
                className="guida-badge"
                onClick={function () {
                  $.setShowGuida(true);
                }}
                aria-label="Cos'è la bacheca: spiegazione e mappa del sistema"
                title="Cos'è la bacheca: spiegazione e mappa del sistema"
                style={{
                  marginLeft: 'auto',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  background: 'var(--sb-guida-grad)',
                  border: '1px solid var(--sb-guida-border)',
                  borderRadius: 6,
                  padding: '2px 7px',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--sb-guida-fg)',
                  fontFamily: 'inherit',
                  lineHeight: 1.2,
                }}
              >
                <span aria-hidden="true">🗺️</span>
                <span>Cos'è la bacheca</span>
              </button>

              <button
                type="button"
                className="privacy-badge"
                onClick={function () {
                  $.setShowPrivacyInfo(true);
                }}
                aria-label="Privacy e trasparenza: nomi anonimi, IA trasparente, dati verificati dal docente"
                title="Privacy e trasparenza: nomi anonimi, IA trasparente, dati verificati dal docente"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  background: 'var(--sb-privacy-grad)',
                  border: '1px solid var(--sb-privacy-border)',
                  borderRadius: 6,
                  padding: '2px 7px',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--sb-privacy-fg)',
                  fontFamily: 'inherit',
                  lineHeight: 1.2,
                }}
              >
                <span aria-hidden="true">🛡️</span>
                <span>Privacy protetta</span>
              </button>
            </div>
          </div>

          <FilterBar $={$} />
          {(($.cards || []).some(function (c: any) {
            return c && c.proposta === true;
          }) ||
            ($.preferiti && $.preferiti.length > 0)) && (
            <Suspense fallback={null}>
              <LazyProposalsPanel $={$} />
            </Suspense>
          )}

          {/* Area principale bacheca: 1 sola barra controlli + griglia subito in alto */}
          <div style={{ flex: 1, padding: '10px 18px 36px' }}>
            <div style={{ maxWidth: 1500, margin: '0 auto' }}>
              <div
                className="surface-card bacheca-tools-compact"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: '10px 14px',
                  margin: '0 0 16px',
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="overview-kpi">
                    <strong>{$.bachecaOverview.visibili}</strong>
                    <span>{$.bachecaOverview.filtrati ? 'filtrate' : 'card'}</span>
                  </span>

                  {(counts.nuove > 0 || qfStato === 'nuove') && (
                    <Chip
                      label="Nuove"
                      n={counts.nuove}
                      active={qfStato === 'nuove'}
                      onClick={function () {
                        setQfStato(qfStato === 'nuove' ? 'tutti' : 'nuove');
                      }}
                    />
                  )}
                  {(counts.fissate > 0 || qfStato === 'fissate') && (
                    <Chip
                      label="Fissate"
                      n={counts.fissate}
                      active={qfStato === 'fissate'}
                      onClick={function () {
                        setQfStato(qfStato === 'fissate' ? 'tutti' : 'fissate');
                      }}
                    />
                  )}
                  {(counts.scadenza > 0 || qfStato === 'scadenza') && (
                    <Chip
                      label="Scadenza 48h"
                      n={counts.scadenza}
                      active={qfStato === 'scadenza'}
                      onClick={function () {
                        setQfStato(qfStato === 'scadenza' ? 'tutti' : 'scadenza');
                      }}
                    />
                  )}
                  {$.isProf && !$.simulaSt && counts.avviso > 0 ? (
                    <Chip
                      label="Con avviso"
                      n={counts.avviso}
                      active={qfStato === 'avviso'}
                      onClick={function () {
                        setQfStato(qfStato === 'avviso' ? 'tutti' : 'avviso');
                      }}
                    />
                  ) : null}

                  <button
                    type="button"
                    className={'view-toggle-btn' + (showFiltriToolbar || qfTipo !== 'tutti' || qfExtra !== 'tutti' ? ' active' : '')}
                    aria-pressed={showFiltriToolbar}
                    onClick={function () {
                      setShowFiltriToolbar(function (v: boolean) {
                        return !v;
                      });
                    }}
                    title="Mostra o nascondi filtri per tipo e contenuti"
                    style={{ padding: '4px 10px', fontSize: 11.5, borderRadius: 999, minHeight: 28 }}
                  >
                    Filtri {showFiltriToolbar ? '▴' : '▾'}
                  </button>

                  {quickFilterActive && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '3px 10px', minHeight: 28, borderRadius: 999 }}
                      onClick={function () {
                        setQfTipo('tutti');
                        setQfStato('tutti');
                        setQfExtra('tutti');
                      }}
                    >
                      ✕ Pulisci
                    </button>
                  )}

                  <div style={{ marginLeft: 'auto', display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    {/* Switcher vista (Griglia / Elenco / Timeline) */}
                    <div className="view-toggle" role="group" aria-label="Vista bacheca">
                      <button
                        type="button"
                        className={'view-toggle-btn' + (bachecaVista === 'griglia' ? ' active' : '')}
                        aria-pressed={bachecaVista === 'griglia'}
                        onClick={function () {
                          setBachecaVista('griglia');
                        }}
                        title="Griglia"
                        style={{ minHeight: 26, padding: '3px 9px' }}
                      >
                        ▦
                      </button>
                      <button
                        type="button"
                        className={'view-toggle-btn' + (bachecaVista === 'elenco' ? ' active' : '')}
                        aria-pressed={bachecaVista === 'elenco'}
                        onClick={function () {
                          setBachecaVista('elenco');
                        }}
                        title="Elenco"
                        style={{ minHeight: 26, padding: '3px 9px' }}
                      >
                        ☰
                      </button>
                      <button
                        type="button"
                        className={'view-toggle-btn' + (bachecaVista === 'timeline' ? ' active' : '')}
                        aria-pressed={bachecaVista === 'timeline'}
                        onClick={function () {
                          setBachecaVista('timeline');
                        }}
                        title="Timeline"
                        style={{ minHeight: 26, padding: '3px 9px' }}
                      >
                        ⏱
                      </button>
                    </div>

                    {/* Popover Aspetto: raggruppa, Modalità Aula e colore accento */}
                    <div
                      style={{ position: 'relative' }}
                      onClick={function (e: any) {
                        e.stopPropagation();
                      }}
                    >
                      <button
                        type="button"
                        className={'view-toggle-btn' + (showAspetto || aspettoAttivo ? ' active' : '')}
                        aria-expanded={showAspetto}
                        onClick={function () {
                          setShowAspetto(function (v: boolean) {
                            return !v;
                          });
                        }}
                        title="Personalizza vista, modalità Aula e colore accento"
                        style={{ padding: '4px 11px', fontSize: 11.5, borderRadius: 10, minHeight: 28 }}
                      >
                        ⚙ Aspetto
                      </button>
                      {showAspetto && (
                        <div className="sb-popover" role="region" aria-label="Opzioni aspetto">
                          <div className="sb-popover-title">VISUALIZZAZIONE</div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                            <button
                              type="button"
                              className={'view-toggle-btn' + (bachecaRaggruppa ? ' active' : '')}
                              aria-pressed={bachecaRaggruppa}
                              onClick={function () {
                                setBachecaRaggruppa(function (v: boolean) {
                                  return !v;
                                });
                              }}
                              style={{ minHeight: 28, border: '1px solid var(--sb-line)' }}
                            >
                              Raggruppa
                            </button>
                            <button
                              type="button"
                              className={'view-toggle-btn' + (aula ? ' active' : '')}
                              aria-pressed={aula}
                              onClick={function () {
                                var on = !(proiezione && altoContrasto);
                                setProiezione(on);
                                setAltoContrasto(on);
                              }}
                              title="Modalità Aula (proiezione + contrasto)"
                              style={{ minHeight: 28, border: '1px solid var(--sb-line)' }}
                            >
                              Modalità Aula
                            </button>
                            <button
                              type="button"
                              className={'view-toggle-btn' + (proiezione && !aula ? ' active' : '')}
                              aria-pressed={proiezione}
                              onClick={function () {
                                setProiezione(function (v: boolean) {
                                  return !v;
                                });
                              }}
                              style={{ minHeight: 28, border: '1px solid var(--sb-line)' }}
                            >
                              Testo grande
                            </button>
                            <button
                              type="button"
                              className={'view-toggle-btn' + (altoContrasto && !aula ? ' active' : '')}
                              aria-pressed={altoContrasto}
                              onClick={function () {
                                setAltoContrasto(function (v: boolean) {
                                  return !v;
                                });
                              }}
                              style={{ minHeight: 28, border: '1px solid var(--sb-line)' }}
                            >
                              Alto contrasto
                            </button>
                          </div>
                          <div className="sb-popover-title">COLORE ACCENTO</div>
                          <div className="accent-picker" aria-label="Colore accento">
                            {['indaco', 'cobalto', 'smeraldo', 'ametista', 'rubino', 'ambra'].map(function (k) {
                              var colors: any = {
                                indaco: '#4f46e5',
                                cobalto: '#1d4ed8',
                                smeraldo: '#0f766e',
                                ametista: '#6d28d9',
                                rubino: '#be123c',
                                ambra: '#b45309',
                              };
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  className={'accent-dot' + (accento === k ? ' active' : '')}
                                  aria-label={'Accento ' + k}
                                  title={k}
                                  onClick={function () {
                                    setAccento(k);
                                  }}
                                >
                                  <span aria-hidden="true" style={{ background: colors[k] }} />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cassetto filtri per tipo/contenuto (visibile solo su richiesta) */}
                {showFiltriToolbar && (
                  <div
                    className="filter-panel-open"
                    style={{
                      display: 'flex',
                      gap: 5,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTop: '1px solid var(--sb-line)',
                    }}
                  >
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--sb-text-3)', letterSpacing: 0.7, marginRight: 2 }}>
                      TIPO:
                    </span>
                    <Chip
                      label="Note"
                      n={counts.tipi.nota}
                      active={qfTipo === 'nota'}
                      onClick={function () {
                        setQfTipo(qfTipo === 'nota' ? 'tutti' : 'nota');
                      }}
                    />
                    <Chip
                      label="Domande"
                      n={counts.tipi.domanda}
                      active={qfTipo === 'domanda'}
                      onClick={function () {
                        setQfTipo(qfTipo === 'domanda' ? 'tutti' : 'domanda');
                      }}
                    />
                    <Chip
                      label="Sondaggi"
                      n={counts.tipi.sondaggio}
                      active={qfTipo === 'sondaggio'}
                      onClick={function () {
                        setQfTipo(qfTipo === 'sondaggio' ? 'tutti' : 'sondaggio');
                      }}
                    />
                    <Chip
                      label="QCM"
                      a11yLabel="Filtra tipo QCM"
                      n={counts.tipi.quiz}
                      active={qfTipo === 'quiz'}
                      onClick={function () {
                        setQfTipo(qfTipo === 'quiz' ? 'tutti' : 'quiz');
                      }}
                    />
                    <span style={{ width: 1, height: 18, background: 'var(--sb-line)', margin: '0 4px' }} />
                    <Chip
                      label="Allegati"
                      n={counts.allegati}
                      active={qfExtra === 'allegati'}
                      onClick={function () {
                        setQfExtra(qfExtra === 'allegati' ? 'tutti' : 'allegati');
                      }}
                    />
                    <Chip
                      label="Ha QCM"
                      a11yLabel="Con contenuti QCM"
                      n={counts.quizc}
                      active={qfExtra === 'quiz'}
                      onClick={function () {
                        setQfExtra(qfExtra === 'quiz' ? 'tutti' : 'quiz');
                      }}
                    />
                  </div>
                )}
              </div>

              <CardGrid $={$} />
            </div>
          </div>
        </main>
      )}

      {$.view === 'analisi' && !$.simulaSt && (
        <main id="contenuto-principale" tabIndex={-1} style={{ flex: 1, padding: '24px 20px 40px', overflow: 'auto' }}>
          <Suspense
            fallback={
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--sb-text-3)' }}>
                Caricamento Analisi AI…
              </div>
            }
          >
            <LazyAnalisiAIPanel $={$} />
          </Suspense>
        </main>
      )}

      {$.viewStudenti && !$.simulaSt && (
        <main id="contenuto-principale" tabIndex={-1} style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <Suspense
            fallback={
              <div style={{ padding: 32, width: '100%', textAlign: 'center', color: 'var(--sb-text-3)' }}>
                Caricamento elenco studenti…
              </div>
            }
          >
            <LazyStudentiPanel $={$} />
          </Suspense>
        </main>
      )}

      <Modals $={$} />

      {$.showCard && (
        <Suspense
          fallback={
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--sb-text-3)' }}>
              <div className="skeleton" style={{ height: 200, borderRadius: 16, margin: '0 auto', maxWidth: 400 }} />
            </div>
          }
        >
          <FocusTrap>
            <LazyCardDetail $={$} />
          </FocusTrap>
        </Suspense>
      )}

      <FAB $={$} />

      {$.showSommario && (
        <Suspense fallback={null}>
          <LazySommarioModal $={$} />
        </Suspense>
      )}

      <Toasts $={$} />
      <ScrollToTop />

      {window.SB_DEBUG && (
        <Suspense fallback={null}>
          <LazyDiagnostica isLight={$.isLight} />
        </Suspense>
      )}
    </div>
  );
}
export default memo(AppLayout);
