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
import ProposalsPanel from './ProposalsPanel.tsx';
import CardGrid from './CardGrid.tsx';
import FAB from './FAB.tsx';
import Toasts from './Toasts.tsx';
import ScrollToTop from './ScrollToTop.tsx';
import { etichettaSospesi } from './avvisi-classe.ts';
import FocusTrap from './modals/focusTrap.tsx';
import Modals from './Modals.tsx';

// Tavolozza accenti «Atelier Lavagna»: ogni voce ha un colore solido AA (≥4.5:1 con testo bianco).
var ACCENTI_TEMA: Record<string, { rgb: string; solid: string; grad: string }> = {
  terracotta: { rgb: '217, 119, 87', solid: '#b54728', grad: 'linear-gradient(135deg, #c24d2c 0%, #9a3412 100%)' },
  bosco: { rgb: '45, 138, 108', solid: '#1f6450', grad: 'linear-gradient(135deg, #236e58 0%, #174c3c 100%)' },
  prussia: { rgb: '59, 130, 182', solid: '#1e4e79', grad: 'linear-gradient(135deg, #256094 0%, #173d60 100%)' },
  ocra: { rgb: '217, 138, 43', solid: '#8c5311', grad: 'linear-gradient(135deg, #a66214 0%, #78440c 100%)' },
  bordeaux: { rgb: '205, 86, 106', solid: '#9f1239', grad: 'linear-gradient(135deg, #be123c 0%, #881337 100%)' },
  ardesia: { rgb: '120, 144, 156', solid: '#334155', grad: 'linear-gradient(135deg, #475569 0%, #1e293b 100%)' },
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
      return v && v in ACCENTI_TEMA ? v : 'terracotta';
    } catch (e) {
      return 'terracotta';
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
        if (typeof window !== 'undefined') window.localStorage.setItem('sb_accento', accento || 'terracotta');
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
        if (accento && accento !== 'terracotta' && ACCENTI_TEMA[accento]) {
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
          {/* Fascia stato ultra-compatta (1 riga): LIVE + contatori + sigilli informativi */}
          <div style={{ background: 'var(--sb-live-grad)', borderBottom: '1px solid var(--sb-line)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '5px 18px',
                flexWrap: 'wrap',
                maxWidth: 1536,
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
                {$.cards.filter(function (c: any) {
                  return !c.proposta;
                }).length + ' card'}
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
          <ProposalsPanel $={$} />

          {/* Area principale bacheca: 1 sola barra controlli + griglia subito in alto */}
          <div style={{ flex: 1, padding: '14px 18px 36px' }}>
            <div style={{ maxWidth: 1500, margin: '0 auto' }}>
              <div
                className="surface-card bacheca-tools-compact"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: '6px 0 10px',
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
                            {['terracotta', 'bosco', 'prussia', 'ocra', 'bordeaux', 'ardesia'].map(function (k) {
                              var colors: any = {
                                terracotta: '#b54728',
                                bosco: '#1f6450',
                                prussia: '#1e4e79',
                                ocra: '#8c5311',
                                bordeaux: '#9f1239',
                                ardesia: '#334155',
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
          <div style={{ maxWidth: 920, margin: '0 auto' }}>
            <div className="surface-card" style={{ borderRadius: 18, padding: '20px 22px', marginBottom: 18 }}>
              <h2
                style={{
                  fontSize: 21,
                  fontWeight: 900,
                  color: 'var(--sb-text-1)',
                  marginBottom: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                🤖 Analisi AI della bacheca
              </h2>
              <p style={{ fontSize: 13, color: 'var(--sb-text-3)', margin: '0 0 16px' }}>
                L'AI analizza le card della bacheca per fornire spunti didattici, riepiloghi e suggerimenti.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  aria-label="Tipo di analisi AI"
                  value={$.aiTarget}
                  onChange={function (e: any) {
                    $.setAiTarget(e.target.value);
                  }}
                  style={{
                    background: 'var(--sb-input-bg)',
                    border: '1px solid var(--sb-primary-soft-border)',
                    borderRadius: 11,
                    padding: '9px 14px',
                    fontSize: 13,
                    color: 'var(--sb-text-1)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  <option value="tutte">📊 Analisi unica (tutte le classi)</option>
                  <option value="suddivisa">📋 Analisi suddivisa per classe</option>
                  <option disabled value="">
                    ──────────────
                  </option>
                  {$.CLASSI_LIST.map(function (cl: any) {
                    return (
                      <option key={cl} value={cl}>
                        {'📌 ' + cl}
                      </option>
                    );
                  })}
                </select>
                <button
                  onClick={function () {
                    $.runAI();
                  }}
                  disabled={$.aiRunning}
                  className="btn btn-primary"
                  style={{
                    padding: '9px 22px',
                    fontWeight: 800,
                    cursor: $.aiRunning ? 'not-allowed' : 'pointer',
                    opacity: $.aiRunning ? 0.6 : 1,
                  }}
                >
                  {$.aiRunning ? '⏳ Analisi in corso…' : '🚀 Avvia analisi AI'}
                </button>
              </div>
            </div>

            {$.aiErr && (
              <div
                style={{
                  background: 'var(--sb-danger-soft-bg)',
                  border: '1px solid var(--sb-danger-soft-border)',
                  borderRadius: 14,
                  padding: '13px 16px',
                  marginBottom: 16,
                  color: 'var(--sb-danger-fg)',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {'⚠️ ' + $.aiErr}
              </div>
            )}

            {$.aiResult &&
              !$.aiRunning &&
              (function () {
                if ($.aiTarget !== 'suddivisa' || $.aiResult.riepilogo) {
                  var r = $.aiResult;
                  return (
                    <div
                      style={{
                        background: 'var(--sb-surface)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        borderRadius: 18,
                        padding: '22px 24px',
                        boxShadow: 'var(--sb-card-shadow)',
                      }}
                    >
                      <div style={{ marginBottom: 18 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--sb-primary-fg)', marginBottom: 6 }}>
                          📝 Riepilogo
                        </h3>
                        <p style={{ fontSize: 13.5, color: 'var(--sb-text-2)', lineHeight: 1.7, margin: 0 }}>
                          {r.riepilogo}
                        </p>
                      </div>
                      {r.dibattito && (
                        <div style={{ marginBottom: 18 }}>
                          <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--sb-success-fg)', marginBottom: 6 }}>
                            💬 Dibattito
                          </h3>
                          <p style={{ fontSize: 13.5, color: 'var(--sb-text-2)', lineHeight: 1.7, margin: 0 }}>
                            {r.dibattito}
                          </p>
                        </div>
                      )}
                      {r.punti_chiave && r.punti_chiave.length > 0 && (
                        <div style={{ marginBottom: 18 }}>
                          <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--sb-warn-fg)', marginBottom: 8 }}>
                            🔑 Punti chiave
                          </h3>
                          {r.punti_chiave.map(function (p: any, i: any) {
                            return (
                              <div
                                key={i}
                                style={{
                                  fontSize: 13.5,
                                  color: 'var(--sb-text-2)',
                                  padding: '5px 0',
                                  display: 'flex',
                                  gap: 8,
                                  alignItems: 'flex-start',
                                }}
                              >
                                <span style={{ color: 'var(--sb-warn-fg)', fontWeight: 800, flexShrink: 0 }}>
                                  {i + 1}.
                                </span>
                                {p}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {r.spunti_dibattito && r.spunti_dibattito.length > 0 && (
                        <div>
                          <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--sb-pin-fg)', marginBottom: 8 }}>
                            💡 Spunti didattici
                          </h3>
                          {r.spunti_dibattito.map(function (s: any, i: any) {
                            return (
                              <div
                                key={i}
                                style={{
                                  fontSize: 13.5,
                                  color: 'var(--sb-text-2)',
                                  padding: '5px 0',
                                  display: 'flex',
                                  gap: 8,
                                  alignItems: 'flex-start',
                                }}
                              >
                                <span style={{ color: 'var(--sb-pin-fg)', fontWeight: 800, flexShrink: 0 }}>▶</span>
                                {s}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <div
                        style={{
                          marginTop: 16,
                          paddingTop: 10,
                          borderTop: '1px solid var(--sb-line)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)' }}>🤖</span>
                        <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)', fontStyle: 'italic' }}>
                          Analisi generata con IA – revisionata dal docente
                        </span>
                      </div>
                    </div>
                  );
                }

                var classi = Object.keys($.aiResult).sort();
                return classi.map(function (cl) {
                  var r = $.aiResult[cl];
                  if (!r || !r.riepilogo) return null;
                  return (
                    <div
                      key={cl}
                      style={{
                        background: 'var(--sb-surface)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        borderRadius: 16,
                        padding: '18px 20px',
                        marginBottom: 14,
                        boxShadow: 'var(--sb-card-shadow)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          marginBottom: 12,
                          paddingBottom: 10,
                          borderBottom: '1px solid var(--sb-line)',
                        }}
                      >
                        <span
                          style={{
                            background: $.classeColor(cl, $.classiCustom),
                            color: '#fff',
                            borderRadius: 8,
                            padding: '4px 12px',
                            fontSize: 13,
                            fontWeight: 800,
                          }}
                        >
                          {cl}
                        </span>
                        <span style={{ fontSize: 13.5, color: 'var(--sb-text-1)', fontWeight: 700 }}>{r.riepilogo}</span>
                      </div>
                      {r.punti_chiave && r.punti_chiave.length > 0 && (
                        <div style={{ marginBottom: 8 }}>
                          {r.punti_chiave.map(function (p: any, i: any) {
                            return (
                              <div
                                key={i}
                                style={{
                                  fontSize: 13,
                                  color: 'var(--sb-text-2)',
                                  padding: '3px 0',
                                  display: 'flex',
                                  gap: 6,
                                }}
                              >
                                {'🔹 ' + p}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <div
                        style={{
                          marginTop: 10,
                          paddingTop: 8,
                          borderTop: '1px solid var(--sb-line)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)' }}>🤖</span>
                        <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)', fontStyle: 'italic' }}>
                          Analisi generata con IA – revisionata dal docente
                        </span>
                      </div>
                    </div>
                  );
                });
              })()}

            {!$.aiResult && !$.aiRunning && !$.aiErr && (
              <div
                className="empty-state surface-card"
                style={{ padding: '44px 24px', borderRadius: 18, borderStyle: 'dashed' }}
              >
                <div className="empty-state-icon" style={{ fontSize: 50 }}>
                  🤖
                </div>
                <div className="empty-state-title">Analisi AI disponibile</div>
                <div className="empty-state-sub">
                  Scegli l'ambito e clicca "Avvia analisi AI" per ottenere un riepilogo didattico, punti chiave e spunti
                  di dibattito basati sulle card della bacheca.
                </div>
              </div>
            )}
          </div>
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
