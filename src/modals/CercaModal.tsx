// CercaModal.tsx  ·  Ricerca card & Command Palette (Ctrl+K)
// PROF: cerca tra TUTTE le card (tutte le classi, incluse le "Solo prof") in
// titolo, testo, commenti, domande quiz e opzioni sondaggio, + azioni rapide.
// STUDENTE (o prof in vista studente): cerca SOLO le card visibili alla sua
// classe (mai "Solo prof", proposte o card nascoste), nell'anno in bacheca.
import { useState, useEffect, useMemo, createElement } from 'react';
import { norm, hilite } from '../utils/search.ts';
import { classiDi, etichettaClassi, visibileAClasse } from '../card-classi.ts';
import { commentiVisibili } from '../commenti-classe.ts';
import { scaricaScadenzeIcs } from '../utils/ical.ts';
import { FORM0 } from '../app-utils.tsx';
import FocusTrap from './focusTrap.tsx';

var FILTRI_TIPO_PALETTE: Array<{ k: 'nota' | 'domanda' | 'sondaggio' | 'quiz' | 'scadenza'; label: string }> = [
  { k: 'nota', label: '#nota' },
  { k: 'domanda', label: '#domanda' },
  { k: 'sondaggio', label: '#sondaggio' },
  { k: 'quiz', label: '#quiz' },
  { k: 'scadenza', label: '#scadenza' },
];

interface AzioneRapida {
  id: string;
  icona: string;
  titolo: string;
  sottotitolo: string;
  chiavi: string;
  esegui: () => void;
}

function CercaModal(props: any) {
  if (!props.showCerca) return null;
  return <CercaModalInner {...props} />;
}

function CercaModalInner(props: any) {
  var setShowCerca = props.setShowCerca;
  var cards = props.cards || [];
  var allCards = props.allCards || cards;
  // Vista studente: studente reale oppure prof in simulazione (simulaSt). In
  // questa vista si cercano SOLO le card visibili alla classe corrente.
  var isStudentView = !props.isProf || !!props.simulaSt;
  var stClasse = props.simulaSt ? props.previewClasse : props.classeCorrente;
  var [q, setQ] = useState('');
  var [filtroTipo, setFiltroTipo] = useState<'' | 'nota' | 'domanda' | 'sondaggio' | 'quiz' | 'scadenza'>('');
  // Ricerca debounced: si batte Firestore/memoria solo dopo una pausa di
  // digitazione (300ms), non a ogni tasto. Il campo input resta istantaneo.
  // `debounceMs` è configurabile per i test (0 = immediato).
  var debounceMs = props.debounceMs == null ? 300 : props.debounceMs;
  var [debouncedQ, setDebouncedQ] = useState('');
  var [activeIdx, setActiveIdx] = useState(0);

  // Chiude eventuali menu a tendina dell'header (Notifiche / Anno) quando si
  // apre la Command Palette, evitando sovrapposizioni anche via Ctrl+K.
  useEffect(function () {
    if (props.setShowNotifiche) props.setShowNotifiche(false);
    if (props.setShowAnnoMenu) props.setShowAnnoMenu(false);
  }, []);

  useEffect(
    function () {
      if (debounceMs <= 0) {
        setDebouncedQ(q);
        return;
      }
      var t = setTimeout(function () {
        setDebouncedQ(q);
      }, debounceMs);
      return function () {
        clearTimeout(t);
      };
    },
    [q, debounceMs]
  );

  var [tuttiAnni, setTuttiAnni] = useState(false);
  var annoCorrente = props.annoScolastico || '';
  var [annoScelto, setAnnoScelto] = useState(annoCorrente);
  var [annoMenuOpen, setAnnoMenuOpen] = useState(false);
  var [allYears, setAllYears] = useState<any>(null);
  var [allYearsErr, setAllYearsErr] = useState(false);

  var needsAll = tuttiAnni || annoScelto !== annoCorrente;

  useEffect(
    function () {
      if (!needsAll || allYears !== null) return;
      setAllYearsErr(false);
      var db = (typeof window !== 'undefined' && window.db) || null;
      if (!db || !db.collection) {
        setAllYears([]);
        return;
      }
      var cancelled = false;
      db.collection('cards')
        .get()
        .then(function (snap: any) {
          if (cancelled) return;
          var a: any[] = [];
          snap.forEach(function (d: any) {
            a.push(d.data());
          });
          setAllYears(a);
        })
        .catch(function () {
          if (cancelled) return;
          setAllYearsErr(true);
          setAllYears([]);
        });
      return function () {
        cancelled = true;
      };
    },
    [needsAll, allYears]
  );

  var mergedAll = useMemo(
    function () {
      var map: any = {};
      [allYears, allCards].forEach(function (list: any) {
        (list || []).forEach(function (c: any) {
          if (!c || c.id == null) return;
          if (!(String(c.id) in map)) map[String(c.id)] = c;
        });
      });
      return Object.keys(map).map(function (k: string) {
        return map[k];
      });
    },
    [allYears, allCards]
  );

  var ANNI = useMemo(
    function () {
      var cfg = (typeof window !== 'undefined' && window.SB_CONFIG) || null;
      var baseList =
        props.ANNI_DISPONIBILI ||
        (cfg && cfg.ANNI_DISPONIBILI) ||
        (typeof window !== 'undefined' ? window.ANNI_DISPONIBILI : null) ||
        [];
      var list: string[] = [];
      var seen: any = {};
      function add(a: string) {
        if (a && !seen[a]) {
          seen[a] = true;
          list.push(a);
        }
      }
      (baseList || []).forEach(add);
      mergedAll.forEach(function (c: any) {
        add(c.annoScolastico);
      });
      return list;
    },
    [props.ANNI_DISPONIBILI, mergedAll]
  );

  useEffect(
    function () {
      if (!annoMenuOpen) return;
      function onDocClick(e: any) {
        var el = e.target;
        while (el && el !== document.body) {
          if (el.getAttribute && el.getAttribute('data-anno-picker')) return;
          el = el.parentNode;
        }
        setAnnoMenuOpen(false);
      }
      document.addEventListener('click', onDocClick, true);
      return function () {
        document.removeEventListener('click', onDocClick, true);
      };
    },
    [annoMenuOpen]
  );

  function studentVisible(c: any) {
    if (c.proposta || c.visibile === false) return false;
    return visibileAClasse(c, stClasse);
  }

  function commentiCercabili(c: any) {
    if (!isStudentView) return c.commenti || [];
    return commentiVisibili(c.commenti, stClasse || null, false);
  }

  var base = useMemo(
    function () {
      var list: any[];
      if (tuttiAnni) list = mergedAll;
      else if (annoScelto !== annoCorrente) {
        list = mergedAll.filter(function (c: any) {
          return (c.annoScolastico || '') === annoScelto;
        });
      } else list = cards;
      if (!isStudentView) return list;
      return list.filter(studentVisible);
    },
    [tuttiAnni, annoScelto, annoCorrente, mergedAll, cards, isStudentView, stClasse]
  );

  var parsedQuery = useMemo(
    function () {
      var tokens = String(debouncedQ || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      var tagAttivo: '' | 'nota' | 'domanda' | 'sondaggio' | 'quiz' | 'scadenza' = filtroTipo;
      var parole: string[] = [];
      tokens.forEach(function (tok) {
        var low = tok.toLowerCase();
        if (
          low === '#nota' ||
          low === '#domanda' ||
          low === '#sondaggio' ||
          low === '#quiz' ||
          low === '#scadenza'
        ) {
          tagAttivo = low.slice(1) as 'nota' | 'domanda' | 'sondaggio' | 'quiz' | 'scadenza';
        } else {
          parole.push(tok);
        }
      });
      return { tag: tagAttivo, parole: parole, testo: parole.join(' ') };
    },
    [debouncedQ, filtroTipo]
  );

  var rawTerms = parsedQuery.parole;

  var cardsConScadenza = useMemo(
    function () {
      return base.filter(function (c: any) {
        return c && c.scadenza && !isNaN(new Date(c.scadenza).getTime());
      });
    },
    [base]
  );

  var results = useMemo(
    function () {
      var query = norm(parsedQuery.testo).trim();
      var tag = parsedQuery.tag;
      if (!query && !tag) return [];
      var terms = query ? query.split(/\s+/) : [];
      return base
        .filter(function (c: any) {
          if (tag === 'scadenza') {
            if (!c || !c.scadenza || isNaN(new Date(c.scadenza).getTime())) return false;
          } else if (tag) {
            var tipoCard = String((c && c.tipo) || 'nota');
            if (tag === 'quiz') {
              if (tipoCard !== 'quiz' && !(c && c.quizDomande && c.quizDomande.length)) return false;
            } else if (tipoCard !== tag) {
              return false;
            }
          }
          if (!terms.length) return true;
          var hay = norm(c.titolo + ' ' + (c.testo || ''));
          commentiCercabili(c).forEach(function (cm: any) {
            hay += ' ' + norm(cm.testo || '');
          });
          (c.quizDomande || []).forEach(function (d: any) {
            hay += ' ' + norm(d.testo || '');
          });
          (c.opzioni || []).forEach(function (o: any) {
            hay += ' ' + norm(o.testo || '');
          });
          return terms.every(function (t: string) {
            return t && hay.indexOf(t) >= 0;
          });
        })
        .slice()
        .sort(function (a: any, b: any) {
          return (a.ordine || 0) - (b.ordine || 0);
        });
    },
    [base, parsedQuery]
  );

  // ── Azioni rapide della Command Palette (esposte solo se i relativi handler esistono) ──
  var azioniRapide = useMemo(
    function () {
      var list: AzioneRapida[] = [];
      if (!isStudentView && (props.apriNuovaCard || (props.setShowModal && props.setForm && props.setEditMode))) {
        list.push({
          id: 'cmd-nuova',
          icona: '➕',
          titolo: 'Nuova card',
          sottotitolo: 'Crea nota, domanda, sondaggio o quiz',
          chiavi: 'nuova crea aggiungi card nota quiz sondaggio',
          esegui: function () {
            setShowCerca(false);
            if (props.apriNuovaCard) {
              props.apriNuovaCard();
              return;
            }
            props.setEditMode(null);
            props.setForm(
              Object.assign({}, FORM0, {
                classi:
                  props.filterClasse && props.filterClasse !== 'tutte' && props.filterClasse !== '_solo'
                    ? [props.filterClasse]
                    : [],
              })
            );
            props.setShowModal(true);
          },
        });
      }
      if (!isStudentView && props.setView) {
        [
          { k: 'bacheca', icona: '📌', titolo: 'Vai a Bacheca', sub: 'Torna alla griglia delle card' },
          { k: 'analisi', icona: '🤖', titolo: 'Vai ad Analisi AI', sub: 'Report e sintesi dei commenti' },
          { k: '$.studenti', icona: '👥', titolo: 'Vai a Studenti', sub: 'Elenco classi e assegnazioni' },
        ].forEach(function (v) {
          var attiva = v.k === '$.studenti' ? !!props.viewStudenti || props.view === '$.studenti' : !props.viewStudenti && props.view === v.k;
          if (attiva) return;
          list.push({
            id: 'cmd-view-' + v.k,
            icona: v.icona,
            titolo: v.titolo,
            sottotitolo: v.sub,
            chiavi: 'vai vista ' + v.k + ' ' + v.titolo,
            esegui: function () {
              setShowCerca(false);
              props.setView(v.k);
              if (props.setViewStudenti) props.setViewStudenti(v.k === '$.studenti');
            },
          });
        });
      }
      if (typeof props.setBachecaVista === 'function') {
        [
          { k: 'timeline', icona: '⏱', titolo: 'Passa a vista Timeline', sub: 'Scadenze e ordine cronologico' },
          { k: 'elenco', icona: '☰', titolo: 'Passa a vista Elenco', sub: 'Lista compatta delle card' },
          { k: 'griglia', icona: '▦', titolo: 'Passa a vista Griglia', sub: 'Vista classica a schede' },
        ].forEach(function (bv) {
          if (props.bachecaVista === bv.k && (!props.view || props.view === 'bacheca')) return;
          list.push({
            id: 'cmd-vista-' + bv.k,
            icona: bv.icona,
            titolo: bv.titolo,
            sottotitolo: bv.sub,
            chiavi: 'vista bacheca ' + bv.k + ' layout',
            esegui: function () {
              setShowCerca(false);
              if (props.setView && props.view && props.view !== 'bacheca') props.setView('bacheca');
              if (props.setViewStudenti && props.viewStudenti) props.setViewStudenti(false);
              props.setBachecaVista(bv.k);
            },
          });
        });
      }
      if (cardsConScadenza.length > 0) {
        list.push({
          id: 'cmd-ics',
          icona: '📅',
          titolo: 'Esporta scadenze calendario (.ics)',
          sottotitolo:
            cardsConScadenza.length + (cardsConScadenza.length === 1 ? ' scadenza' : ' scadenze') + ' in formato iCalendar',
          chiavi: 'esporta scadenze calendario ics ical download',
          esegui: function () {
            setShowCerca(false);
            var baseUrl =
              typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
            var ok = scaricaScadenzeIcs(cardsConScadenza, 'scuolaboard_scadenze.ics', {
              calName: 'ScuolaBoard ' + (annoCorrente || ''),
              baseUrl: baseUrl,
            });
            if (props.showToast) {
              props.showToast(
                ok ? 'Calendario .ics esportato ✓' : 'Esportazione .ics non riuscita in questo browser',
                ok ? 'ok' : 'err'
              );
            }
          },
        });
      }
      if (props.setShowStampa) {
        list.push({
          id: 'cmd-stampa',
          icona: '🖨️',
          titolo: 'Stampa o esporta PDF',
          sottotitolo: 'Apri anteprima di stampa della bacheca',
          chiavi: 'stampa pdf esporta bacheca print',
          esegui: function () {
            setShowCerca(false);
            props.setShowStampa(true);
          },
        });
      }
      if (!isStudentView && props.setShowStampa) {
        list.push({
          id: 'cmd-backup-json',
          icona: '💾',
          titolo: 'Backup o importa anno (.json)',
          sottotitolo: 'Esporta o ripristina card GDPR-safe dal pannello stampa',
          chiavi: 'backup json importa esporta ripristina archivio',
          esegui: function () {
            setShowCerca(false);
            props.setShowStampa(true);
          },
        });
      }
      if ((props.nonLette || 0) > 0 && typeof props.segnaTutteLette === 'function') {
        list.push({
          id: 'cmd-notif-lette',
          icona: '✓',
          titolo: 'Segna tutte le notifiche lette',
          sottotitolo: props.nonLette + (props.nonLette === 1 ? ' notifica non letta' : ' notifiche non lette'),
          chiavi: 'notifiche lette segna tutte pulisci campana',
          esegui: function () {
            setShowCerca(false);
            props.segnaTutteLette();
          },
        });
      }
      if (!isStudentView && props.setShowWordCloud) {
        list.push({
          id: 'cmd-wordcloud',
          icona: '☁️',
          titolo: 'Word Cloud commenti',
          sottotitolo: 'Parole ricorrenti nelle discussioni',
          chiavi: 'word cloud parole commenti nuvola tag',
          esegui: function () {
            setShowCerca(false);
            props.setShowWordCloud(true);
          },
        });
      }
      if (!isStudentView && props.setAulaMode) {
        list.push({
          id: 'cmd-aula',
          icona: '🏫',
          titolo: props.aulaMode ? 'Disattiva Modalità Aula' : 'Attiva Modalità Aula',
          sottotitolo: 'Proiezione su LIM con testo ingrandito',
          chiavi: 'aula lim proiezione schermo intero',
          esegui: function () {
            setShowCerca(false);
            props.setAulaMode(function (v: any) {
              return !v;
            });
          },
        });
      }
      if (props.toggleTheme) {
        list.push({
          id: 'cmd-tema',
          icona: props.isLight ? '🌙' : '☀️',
          titolo: props.isLight ? 'Passa al tema scuro' : 'Passa al tema chiaro',
          sottotitolo: props.isLight ? 'Atelier Ossidiana & Blu Elettrico' : 'Manifesto Bauhaus & Blu Klein',
          chiavi: 'tema scuro chiaro dark light colore aspetto',
          esegui: function () {
            setShowCerca(false);
            props.toggleTheme();
          },
        });
      }
      if (!isStudentView && props.setFilterClasse && props.filterClasse && props.filterClasse !== 'tutte') {
        list.push({
          id: 'cmd-reset-classe',
          icona: '🏫',
          titolo: 'Mostra tutte le classi',
          sottotitolo: 'Rimuovi filtro attivo (' + props.filterClasse + ')',
          chiavi: 'tutte classi reset filtro rimuovi',
          esegui: function () {
            setShowCerca(false);
            props.setFilterClasse('tutte');
          },
        });
      }
      if (props.setShowScorciatoie) {
        list.push({
          id: 'cmd-scorciatoie',
          icona: '⌨️',
          titolo: 'Scorciatoie da tastiera',
          sottotitolo: 'Guida rapida ai tasti (premi ?)',
          chiavi: 'scorciatoie tastiera aiuto guida tasti rapidi ?',
          esegui: function () {
            setShowCerca(false);
            props.setShowScorciatoie(true);
          },
        });
      }
      return list;
    },
    [
      isStudentView,
      props.apriNuovaCard,
      props.setShowModal,
      props.setForm,
      props.setEditMode,
      props.EMPTY_FORM,
      props.filterClasse,
      props.setFilterClasse,
      props.setView,
      props.view,
      props.viewStudenti,
      props.setViewStudenti,
      props.setShowStampa,
      props.setShowWordCloud,
      props.setBachecaVista,
      props.bachecaVista,
      props.nonLette,
      props.segnaTutteLette,
      props.showToast,
      cardsConScadenza,
      annoCorrente,
      props.setAulaMode,
      props.aulaMode,
      props.toggleTheme,
      props.isLight,
      props.setShowScorciatoie,
      setShowCerca,
    ]
  );

  // Filtra le azioni rapide quando l'utente digita una query.
  var azioniFiltrate = useMemo(
    function () {
      var query = norm(parsedQuery.testo).trim();
      if (!query) return parsedQuery.tag ? [] : azioniRapide;
      var terms = query.split(/\s+/);
      return azioniRapide.filter(function (a) {
        var hay = norm(a.titolo + ' ' + a.sottotitolo + ' ' + a.chiavi);
        return terms.every(function (t) {
          return t && hay.indexOf(t) >= 0;
        });
      });
    },
    [azioniRapide, parsedQuery]
  );

  // Reset dell'indice attivo quando cambiano i risultati.
  useEffect(
    function () {
      setActiveIdx(0);
    },
    [debouncedQ, results.length, azioniFiltrate.length]
  );

  function open(c: any) {
    setShowCerca(false);
    if (props.openCard) props.openCard(c);
  }

  function matchedSnippet(c: any, terms: string[]) {
    var candidates: string[] = [];
    if (c.testo) candidates.push(c.testo);
    commentiCercabili(c).forEach(function (cm: any) {
      if (cm.testo) candidates.push('💬 ' + cm.testo);
    });
    (c.quizDomande || []).forEach(function (d: any) {
      if (d.testo) candidates.push('❓ ' + d.testo);
    });
    (c.opzioni || []).forEach(function (o: any) {
      if (o.testo) candidates.push('🗳️ ' + o.testo);
    });
    var found = candidates.find(function (txt: any) {
      var n = norm(txt);
      return terms.some(function (t: string) {
        return t && n.indexOf(t) >= 0;
      });
    });
    return found || candidates[0] || '';
  }

  var qn = norm(parsedQuery.testo).trim();
  var normTerms = qn ? qn.split(/\s+/) : [];

  // Elementi navigabili con ↑ / ↓ / Enter: prima le card trovate, poi le azioni rapide.
  var navigabili = useMemo(
    function () {
      var items: Array<{ tipo: 'card'; card: any } | { tipo: 'cmd'; cmd: AzioneRapida }> = [];
      results.forEach(function (c: any) {
        items.push({ tipo: 'card', card: c });
      });
      azioniFiltrate.forEach(function (cmd) {
        items.push({ tipo: 'cmd', cmd: cmd });
      });
      return items;
    },
    [results, azioniFiltrate]
  );

  // Escape chiude la ricerca; ↑ / ↓ / Enter navigano nella Command Palette.
  useEffect(
    function () {
      function onKey(e: any) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setShowCerca(false);
          return;
        }
        if (!navigabili.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIdx(function (i) {
            return (i + 1) % navigabili.length;
          });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIdx(function (i) {
            return (i - 1 + navigabili.length) % navigabili.length;
          });
        } else if (e.key === 'Enter' && document.activeElement && document.activeElement.tagName === 'INPUT') {
          var sel = navigabili[activeIdx];
          if (!sel) return;
          e.preventDefault();
          if (sel.tipo === 'card') open(sel.card);
          else sel.cmd.esegui();
        }
      }
      document.addEventListener('keydown', onKey, true);
      return function () {
        document.removeEventListener('keydown', onKey, true);
      };
    },
    [setShowCerca, navigabili, activeIdx]
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 520,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '9vh 16px 20px',
      }}
      onPointerDown={function (e: any) {
        if (e.target === e.currentTarget) e.currentTarget.dataset.sbDismiss = '1';
        else delete e.currentTarget.dataset.sbDismiss;
      }}
      onClick={function (e: any) {
        if (e.currentTarget.dataset.sbDismiss !== '1') return;
        delete e.currentTarget.dataset.sbDismiss;
        setShowCerca(false);
      }}
    >
      <FocusTrap>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cerca nelle card"
        style={{
          background: 'var(--sb-dialog-bg)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--sb-line-strong)',
          borderRadius: 22,
          width: '100%',
          maxWidth: 600,
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--sb-menu-shadow)',
        }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        <div
          style={{
            padding: '14px 16px 12px',
            borderBottom: '1px solid var(--sb-line)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span
              style={{
                fontSize: 14.5,
                fontWeight: 800,
                color: 'var(--sb-text-1)',
                letterSpacing: 0.2,
              }}
            >
              🔍 Cerca nelle card
            </span>
            {!isStudentView && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: 'var(--sb-primary-soft-bg)',
                  color: 'var(--sb-primary-fg)',
                  border: '1px solid var(--sb-primary-soft-border)',
                  borderRadius: 6,
                  padding: '2px 8px',
                  letterSpacing: 0.8,
                }}
              >
                SOLO PROF
              </span>
            )}
            <span style={{ flex: 1 }} />
            <button
              type="button"
              aria-label="Chiudi ricerca"
              className="sb-modal-close"
              onClick={function () {
                setShowCerca(false);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--sb-text-3)',
                fontSize: 16,
                cursor: 'pointer',
                padding: '2px 6px',
                lineHeight: 1,
                borderRadius: 6,
              }}
            >
              ✕
            </button>
          </div>
          {!isStudentView && (
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              <div data-anno-picker="1" style={{ position: 'relative' }}>
                <button
                  type="button"
                  aria-label="Scegli anno scolastico"
                  aria-haspopup="menu"
                  aria-expanded={annoMenuOpen}
                  onClick={function (e: any) {
                    e.stopPropagation();
                    setAnnoMenuOpen(function (v: any) {
                      return !v;
                    });
                  }}
                  style={{
                    background: !tuttiAnni ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                    border: '1px solid ' + (!tuttiAnni ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                    borderRadius: 6,
                    padding: '4px 12px',
                    fontSize: 11,
                    fontWeight: 700,
                    color: !tuttiAnni ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    whiteSpace: 'nowrap',
                  }}
                >
                  📅 {annoScelto || annoCorrente || 'Anno corrente'} ▾
                </button>
                {annoMenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: 0,
                      background: 'var(--sb-menu-bg)',
                      border: '1px solid var(--sb-menu-border)',
                      borderRadius: 8,
                      padding: '8px 6px',
                      zIndex: 600,
                      minWidth: 190,
                      boxShadow: 'var(--sb-menu-shadow)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: 'var(--sb-text-3)',
                        letterSpacing: 1.1,
                        padding: '2px 10px 8px',
                      }}
                    >
                      CERCA NELL&apos;ANNO
                    </div>
                    {ANNI.map(function (anno: string) {
                      var sel = !tuttiAnni && anno === annoScelto;
                      return (
                        <button
                          type="button"
                          key={anno}
                          onClick={function () {
                            setAnnoScelto(anno);
                            setTuttiAnni(false);
                            setAnnoMenuOpen(false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            width: '100%',
                            textAlign: 'left',
                            background: sel ? 'var(--sb-primary-soft-bg)' : 'transparent',
                            border: 'none',
                            borderRadius: 9,
                            padding: '7px 12px',
                            cursor: 'pointer',
                            fontSize: 13,
                            fontWeight: sel ? 800 : 500,
                            color: sel ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                            marginBottom: 1,
                          }}
                        >
                          <span style={{ width: 16, textAlign: 'center', fontSize: 12 }}>{sel ? '✓' : ''}</span>
                          {anno}
                        </button>
                      );
                    })}
                    <div
                      style={{
                        margin: '8px 10px 4px',
                        padding: '6px 0 0',
                        borderTop: '1px solid var(--sb-line)',
                        fontSize: 10,
                        color: 'var(--sb-text-3)',
                        lineHeight: 1.5,
                      }}
                    >
                      Scegli l&apos;anno in cui cercare.
                      <br />
                      Le card degli anni passati restano archiviate.
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={function () {
                  setTuttiAnni(true);
                  setAnnoMenuOpen(false);
                }}
                style={{
                  background: tuttiAnni ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                  border: '1px solid ' + (tuttiAnni ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                  borderRadius: 6,
                  padding: '4px 12px',
                  fontSize: 11,
                  fontWeight: 700,
                  color: tuttiAnni ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                  cursor: 'pointer',
                }}
              >
                🗂 Tutti gli anni
              </button>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--sb-input-bg)',
              border: '1px solid var(--sb-input-border)',
              borderRadius: 8,
              padding: '4px 12px',
            }}
          >
            <input
              aria-label="Cerca card"
              value={q}
              onChange={function (e: any) {
                setQ(e.target.value);
              }}
              placeholder="Cerca card, commenti o comandi rapidi…"
              autoFocus={true}
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                outline: 'none',
                color: 'var(--sb-text-1)',
                fontSize: 14,
                padding: '7px 4px',
              }}
            />
            {q && (
              <button
                type="button"
                aria-label="Svuota ricerca"
                onClick={function () {
                  setQ('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--sb-text-3)',
                  cursor: 'pointer',
                  fontSize: 14,
                  padding: '2px 4px',
                }}
              >
                ✕
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
            {FILTRI_TIPO_PALETTE.map(function (f) {
              var attivo = parsedQuery.tag === f.k;
              return (
                <button
                  key={f.k}
                  type="button"
                  aria-pressed={attivo}
                  onClick={function () {
                    setFiltroTipo(filtroTipo === f.k ? '' : f.k);
                  }}
                  style={{
                    background: attivo ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                    border: '1px solid ' + (attivo ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                    color: attivo ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                    borderRadius: 6,
                    padding: '2px 9px',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginTop: 8, lineHeight: 1.5 }}>
            {isStudentView
              ? 'Cerca tra le card visibili alla tua classe.'
              : 'Cerca tra tutte le classi, incluse le card «Solo prof», o lancia un comando rapido.'}
          </div>
          {needsAll && allYears === null && (
            <div style={{ fontSize: 11, color: 'var(--sb-primary-fg)', marginTop: 6, lineHeight: 1.5 }}>
              ⏳ Caricamento card di tutti gli anni…
            </div>
          )}
          {needsAll && allYearsErr && (
            <div role="alert" style={{ fontSize: 11, color: 'var(--sb-warn-fg)', marginTop: 6, lineHeight: 1.5 }}>
              ⚠️ Impossibile caricare gli anni passati: sto cercando solo nell&apos;anno corrente.
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '6px 0' }}>
          {!q.trim() && azioniFiltrate.length === 0 && (
            <div style={{ padding: '34px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: 34, marginBottom: 8, opacity: 0.7 }}>🔎</div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'var(--sb-text-2)',
                  marginBottom: 4,
                }}
              >
                Digita una parola chiave
              </div>
              <div style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                Es. «equazioni», «Roma», «quiz frazioni»
              </div>
            </div>
          )}
          {(debouncedQ.trim() || parsedQuery.tag) && results.length === 0 && azioniFiltrate.length === 0 && !(needsAll && allYears === null) && (
            <div style={{ padding: '34px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: 30, marginBottom: 8, opacity: 0.6 }}>🕳️</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sb-text-2)' }}>
                Nessuna card trovata per «{(debouncedQ.trim() || '#' + parsedQuery.tag)}»
              </div>
              <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginTop: 4 }}>
                Prova con parole diverse o controlla un altro anno scolastico.
              </div>
            </div>
          )}
          {results.length > 0 && (
            <div
              style={{
                padding: '8px 14px',
                fontSize: 10.5,
                fontWeight: 800,
                color: 'var(--sb-text-3)',
                letterSpacing: 1,
              }}
            >
              {results.length + (results.length === 1 ? ' RISULTATO' : ' RISULTATI')}
            </div>
          )}
          {results.map(function (c: any, idx: number) {
            var cc = classiDi(c);
            var destinazione = etichettaClassi(c);
            var nascosta = c.visibile === false;
            var snip = matchedSnippet(c, normTerms);
            var sel = idx === activeIdx;
            return (
              <div
                key={String(c.id)}
                role="button"
                tabIndex={0}
                onMouseEnter={function () {
                  setActiveIdx(idx);
                }}
                onClick={function () {
                  open(c);
                }}
                onKeyDown={function (e: any) {
                  if (e.key === 'Enter') open(c);
                }}
                style={{
                  margin: '2px 12px 8px',
                  padding: '10px 12px',
                  background: sel ? 'var(--sb-primary-soft-bg)' : 'var(--sb-surface)',
                  border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'background .15s, border-color .15s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span
                    className="badge-chip"
                    style={{
                      background: props.badgeBg ? props.badgeBg(c.tipo) : 'var(--c-primary, #60a5fa)',
                      color: '#fff',
                      padding: '2px 8px',
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: 0.5,
                    }}
                  >
                    {(props.tipoIcon ? props.tipoIcon(c.tipo) : '') + ' ' + (c.tipo || '').toUpperCase()}
                  </span>
                  <span
                    className="badge-chip"
                    title={destinazione}
                    style={{
                      background: cc.length === 0 ? 'var(--sb-danger-soft-bg)' : 'var(--sb-btn-soft-bg)',
                      color: cc.length === 0 ? 'var(--sb-danger-fg)' : 'var(--sb-text-2)',
                      padding: '2px 7px',
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    {destinazione}
                  </span>
                  {needsAll && c.annoScolastico && (
                    <span
                      className="badge-chip"
                      style={{
                        background: 'var(--sb-primary-soft-bg)',
                        color: 'var(--sb-primary-fg)',
                        padding: '2px 7px',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    >
                      📅 {c.annoScolastico}
                    </span>
                  )}
                  {nascosta && (
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--sb-danger-fg)' }}>🚫 nascosta</span>
                  )}
                  {c.proposta === true && (
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--sb-warn-fg)' }}>⏳ proposta</span>
                  )}
                  {commentiCercabili(c).length > 0 && (
                    <span style={{ fontSize: 10, color: 'var(--sb-text-3)' }}>
                      💬 {commentiCercabili(c).length}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 13,
                    color: 'var(--sb-text-1)',
                    marginBottom: 2,
                  }}
                >
                  {hilite(c.titolo, rawTerms, createElement)}
                </div>
                {snip && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--sb-text-2)',
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: 1.5,
                    }}
                  >
                    {hilite(snip, rawTerms, createElement)}
                  </div>
                )}
              </div>
            );
          })}

          {azioniFiltrate.length > 0 && (
            <div style={{ padding: '4px 0 8px' }}>
              <div
                style={{
                  padding: '6px 14px',
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: 'var(--sb-text-3)',
                  letterSpacing: 1,
                }}
              >
                AZIONI RAPIDE
              </div>
              {azioniFiltrate.map(function (cmd, idx) {
                var navIndex = results.length + idx;
                var sel = navIndex === activeIdx;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onMouseEnter={function () {
                      setActiveIdx(navIndex);
                    }}
                    onClick={cmd.esegui}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: 'calc(100% - 24px)',
                      margin: '2px 12px',
                      padding: '8px 12px',
                      textAlign: 'left',
                      background: sel ? 'var(--sb-primary-soft-bg)' : 'transparent',
                      border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'transparent'),
                      borderRadius: 10,
                      cursor: 'pointer',
                      color: 'var(--sb-text-1)',
                      transition: 'background .12s, border-color .12s',
                    }}
                  >
                    <span style={{ fontSize: 15, flexShrink: 0 }} aria-hidden="true">
                      {cmd.icona}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--sb-text-1)' }}>
                        {cmd.titolo}
                      </span>
                      <span style={{ display: 'block', fontSize: 11, color: 'var(--sb-text-3)' }}>
                        {cmd.sottotitolo}
                      </span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>↵</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div
          style={{
            padding: '7px 14px',
            borderTop: '1px solid var(--sb-line)',
            background: 'var(--sb-surface-2)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 10.5,
            color: 'var(--sb-text-3)',
          }}
        >
          <span>↑↓ naviga</span>
          <span>↵ apri</span>
          <span>Esc chiudi</span>
          {props.setShowScorciatoie ? (
            <button
              type="button"
              onClick={function () {
                setShowCerca(false);
                props.setShowScorciatoie(true);
              }}
              style={{
                marginLeft: 'auto',
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--sb-text-3)',
                fontSize: 10.5,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              ? scorciatoie
            </button>
          ) : (
            <span style={{ marginLeft: 'auto' }}>? scorciatoie</span>
          )}
        </div>
      </div>
      </FocusTrap>
    </div>
  );
}

export default CercaModal;
