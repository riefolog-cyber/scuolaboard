// CardDetail.jsx · ScuolaBoard
import { lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { normalizeLinks } from './app-utils.tsx';
import { scrollInVista, scrollInCima } from './utils/scroll.ts';
import { scaricaScadenzeIcs } from './utils/ical.ts';
import { testoSecondario } from './grafica-testi.ts';
import { segnaCardPronta } from './utils/apertura-card.ts';
import { urlImmagineSicura, cssUrlSicura } from './utils/format.ts';
import { caricaAllegati } from './allegati-card-servizio.ts';
import BadgeAi from './BadgeAi.tsx';
import FormContext from './contexts/FormContext.tsx';
import { useCountdown, countdownStr } from './Countdown.tsx';
import { temaTipo, etichettaTipo } from './card-tipo-tema.ts';
import { classiDi, etichettaEsclusioni } from './card-classi.ts';
import {
  classeContestoCommenti,
  commentiVisibili,
  mostraTuttiCommenti,
} from './commenti-classe.ts';
import { haVotato, totaleVoti, votiDi } from './sondaggi.ts';

// Import STATICI di proposito: il `lazy` è stato provato e scartato. Questi
// quattro pannelli sono sempre nell'albero (la condizione quiz/prof è DENTRO il
// componente), quindi con `lazy` il chunk si scaricherebbe comunque all'apertura
// di ogni card: quattro richieste in più e un pop-in, senza risparmio. Per
// renderlo utile servirebbe spostare la condizione fuori, duplicandola.
var LazyQuizPanel = lazy(function () {
  return import('./carddetail/QuizPanel.tsx');
});
var LazyCardLimOverlay = lazy(function () {
  return import('./carddetail/CardLimOverlay.tsx');
});
import AIPanel from './carddetail/AIPanel.tsx';
import AttachmentsSection from './carddetail/AttachmentsSection.tsx';
import PartecipazionePanel from './carddetail/PartecipazionePanel.tsx';
import DomandeLiberePanel from './carddetail/DomandeLiberePanel.tsx';
import CommentsSection from './carddetail/CommentsSection.tsx';
import { leggiConsegne } from './allegato-consegna-servizio.ts';

// Il tick del countdown sta in una FOGLIA, non in CardDetail__: qui lo stato
// `now` cambia ogni secondo e, se stesse nel genitore, ri-renderizzerebbe l'intera
// modale (quiz, AI, partecipazione, commenti…), nessuno dei quali è memoizzato.
// La guardia carddetail-hook-order.test.ts resta valida: il hook è incondizionato
// dentro questa foglia, che viene montata solo quando c'è una scadenza.
function ScadenzaDetail({ scadenza, id, isProf, simulaSt, setCardTimer, isLight }: any) {
  var now = useCountdown(scadenza);
  var fmt = countdownStr(scadenza, now);
  var expired = fmt.expired;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        background: expired ? 'rgba(239,68,68,.15)' : 'rgba(245,158,11,.12)',
        border: '1px solid ' + (expired ? 'rgba(239,68,68,.3)' : 'rgba(245,158,11,.25)'),
        borderRadius: 20,
        padding: '3px 10px',
        fontSize: 11,
        // --c-danger/--c-warn sono già theme-aware (chiari nello scuro, scuri
        // nel chiaro): il colore fisso di prima era invisibile in un tema solo.
        color: expired ? 'var(--c-danger, #f87171)' : 'var(--c-warn, #fbbf24)',
        fontWeight: 700,
        marginBottom: 12,
      }}
    >
      <span>{'⏰ ' + fmt.str}</span>
      {isProf && !simulaSt && (
        <button
          type="button"
          onClick={function (e: any) {
            e.stopPropagation();
            setCardTimer(id, null);
          }}
          title="Rimuovi scadenza"
          aria-label="Rimuovi scadenza"
          style={{
            background: 'none',
            border: 'none',
            color: testoSecondario(isLight),
            fontSize: 14,
            cursor: 'pointer',
            padding: '0 2px',
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

var DETAIL_TIPO_CLASS: Record<string, string> = {
  nota: 'card-detail-nota',
  domanda: 'card-detail-domanda',
  quiz: 'card-detail-quiz',
  sondaggio: 'card-detail-sondaggio',
};

function CardDetail__({ $: props$ }: any) {
  // Merge del FormContext (split di UIContext): memoizzato così i pannelli
  // figli in memo (CommentsSection, PartecipazionePanel) non si ri-renderizzano
  // a ogni cambio di `activeSection` durante lo scroll.
  var formCtx = useContext(FormContext);
  var $ = useMemo(
    function () {
      return Object.assign({}, props$, formCtx);
    },
    [props$, formCtx]
  );
  var c = $.showCard;
  var [activeSection, setActiveSection] = useState('cd-testo');
  var [limOpen, setLimOpen] = useState(false);
  var [readPct, setReadPct] = useState(0);
  var scrollRef = useRef<any>(null);
  var scrollRafRef = useRef<number | null>(null);
  useEffect(function () {
    return function () {
      if (scrollRafRef.current != null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);
  // Le consegne di questo studente sugli allegati già finiti. Servono solo per
  // decidere che cosa è ancora riapribile, quindi si leggono una volta sola
  // all'apertura della card e non seguono i cambi di card.
  var [consegne, setConsegne] = useState<Record<string, string>>({});
  // Contenuto degli allegati: la card porta solo i metadati ({id, name, type,
  // size}), i file stanno in `cards/{id}/allegati`. Si leggono TUTTI all'apertura
  // (una sola query): nomi e anteprime sono pronti subito e non serve gestire un
  // caricamento per ogni riga. Le card vecchie hanno ancora `url` inline e non
  // passano di qui.
  // `cardId` sta DENTRO lo stato: senza, il contenuto letto per la card
  // precedente resterebbe nella mappa e una riga della card nuova potrebbe
  // mostrare il file sbagliato (le dupliche conservano gli stessi id dei file).
  var [allegatiFile, setAllegatiFile] = useState<any>({ cardId: null, mappa: {} });
  // Blur-up leggero della copertina nel dettaglio (immagine piena).
  var [copertinaLoadedSrc, setCopertinaLoadedSrc] = useState<string | null>(null);
  var allegatiCard = (c && c.allegati) || [];
  // Mappa dei contenuti SOLO se è stata letta per la card aperta adesso: `null`
  // significa "non lo so ancora", che è diverso da "il file non c'è".
  var contenutiAllegati = c && String(allegatiFile.cardId) === String(c.id) ? allegatiFile.mappa : null;
  // Firma stabile degli id: `allegati` è un array nuovo a ogni render, quindi non
  // può stare nelle dipendenze dell'effetto (rileggerebbe Firestore a ogni render).
  var firmaAllegati = allegatiCard
    .map(function (al: any) {
      return String(al && al.id);
    })
    .join('|');

  // Carica il contenuto SOLO se qualche allegato non ha già l'url inline.
  useEffect(
    function () {
      var cardId = c && c.id;
      var senzaUrl = allegatiCard.filter(function (al: any) {
        return al && !al.url;
      });
      if (!cardId || !senzaUrl.length) return;
      var vivo = true;
      caricaAllegati(cardId)
        .then(function (docs) {
          if (!vivo) return;
          var mappa: Record<string, any> = {};
          docs.forEach(function (d: any) {
            mappa[String(d.id)] = d.url;
          });
          setAllegatiFile(function (precedente: any) {
            // Un errore di lettura non deve cancellare un contenuto già mostrato
            // (stessa regola dello snapshot in firestore-sync): `caricaAllegati`
            // degrada a lista vuota e NON dice se è "nessun file" o "lettura
            // fallita", quindi se per QUESTA card avevamo già dei contenuti e ora
            // arriva una mappa vuota, si tiene quella vecchia. Le righe tolte
            // davvero dalla card spariscono comunque, perché è `allegati` a
            // cambiarle (e quindi `firmaAllegati`).
            if (
              !docs.length &&
              precedente &&
              String(precedente.cardId) === String(cardId) &&
              Object.keys(precedente.mappa || {}).length
            ) {
              return precedente;
            }
            return { cardId: cardId, mappa: mappa };
          });
        })
        // caricaAllegati non lancia (ha il try/catch dentro): il catch serve a
        // marcare la catena come gestita, non a gestire un errore previsto.
        .catch(function () {});
      return function () {
        vivo = false;
      };
    },
    [c && c.id, firmaAllegati]
  );

  // Carica le consegne ALL'APERTURA della card. Non si rilegge a ogni render:
  // dentro la card si registrano solo allegati di questa stessa card, quindi
  // rileggere non cambierebbe niente e farebbe una lettura per ogni render.
  useEffect(function () {
    var u = $.user && $.user.uid;
    if (!u) return;
    var visto = false;
    //  + "leggiConsegne" + @ non rigetta mai (ha un try/catch dentro e restituisce
    //  + "{}" + @ in ogni caso di errore). Il  + ".catch" + @ qui sotto non serve per
    // sicurezza: serve perché se quella funzione cambiasse, questa catena
    // resterebbe scoperta. Il presidio promise-catch.test.ts la segnala come
    // tale, e ha ragione: finora non lo sapeva nessuno.
    leggiConsegne(u)
      .then(function (r) {
        if (visto) return;
        setConsegne(r);
      })
      .catch(function () {
        // Senza consegne lette l'allegato resta riapribile: e' il default
        // sensato (nel dubbio si lascia fare, non si blocca lo studente).
      });
    return function () {
      visto = true;
    };
  }, [$.user && $.user.uid]);

  // Chiude la misura aperta da `openCard`: la durata (click → dettaglio pronto)
  // la mostra il pannello Diagnostica, solo con SB_DEBUG. Sta PRIMA dell'early
  // return: un hook dichiarato dopo un return condizionale cambia il numero di
  // hook fra un render e l'altro e React lancia «Rendered more hooks than during
  // the previous render». La dipendenza su `c.id` fa ripartire la misura se il
  // componente resta montato mentre la card cambia.
  useEffect(
    function () {
      if (c) segnaCardPronta();
      setReadPct(0);
    },
    [c && c.id]
  );

  useEffect(
    function () {
      if (!c || !$.isProf || $.simulaSt) setLimOpen(false);
    },
    [c && c.id, $.isProf, $.simulaSt]
  );

  var cardLinks = useMemo(
    function () {
      if (!c) return [];
      return normalizeLinks ? normalizeLinks(c) : [];
    },
    [c]
  );

  // Navigazione rapida ← / → tra le card: fotografa l'ordine all'apertura così
  // markAperto() nella griglia non rimbalza il contatore sempre su 1/N mentre
  // si scorrono le card dal dettaglio.
  var navOrderRef = useRef<string[] | null>(null);
  var rawNav = Array.isArray($.visibleSorted) ? $.visibleSorted : [];
  if (!c) {
    navOrderRef.current = null;
  } else if (navOrderRef.current === null) {
    navOrderRef.current = rawNav.map(function (x: any) {
      return String(x.id);
    });
  }
  var listaNav = rawNav;
  if (c && navOrderRef.current && navOrderRef.current.length > 0) {
    var byId = new Map<string, any>();
    rawNav.forEach(function (x: any) {
      if (x) byId.set(String(x.id), x);
    });
    var snap: any[] = [];
    var visti = new Set<string>();
    navOrderRef.current.forEach(function (id: string) {
      var found = byId.get(id);
      if (found) {
        snap.push(found);
        visti.add(id);
      }
    });
    rawNav.forEach(function (x: any) {
      if (x && !visti.has(String(x.id))) snap.push(x);
    });
    if (snap.length > 0) listaNav = snap;
  }
  var idxCorrente = c
    ? listaNav.findIndex(function (x: any) {
        return x && String(x.id) === String(c.id);
      })
    : -1;
  var prevCard = idxCorrente > 0 ? listaNav[idxCorrente - 1] : null;
  var nextCard = idxCorrente >= 0 && idxCorrente < listaNav.length - 1 ? listaNav[idxCorrente + 1] : null;

  useEffect(
    function () {
      if (!c || typeof $.openCard !== 'function' || (!prevCard && !nextCard)) return;
      function onKeyNav(e: KeyboardEvent) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var el = e.target as HTMLElement | null;
        var tag = el && el.tagName ? el.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return;
        if (e.key === 'ArrowLeft' && prevCard) {
          e.preventDefault();
          $.openCard(prevCard);
          if (scrollRef.current) scrollInCima(scrollRef.current);
        } else if (e.key === 'ArrowRight' && nextCard) {
          e.preventDefault();
          $.openCard(nextCard);
          if (scrollRef.current) scrollInCima(scrollRef.current);
        }
      }
      document.addEventListener('keydown', onKeyNav);
      return function () {
        document.removeEventListener('keydown', onKeyNav);
      };
    },
    [c && c.id, prevCard, nextCard, $.openCard]
  );

  if (!c) return null;
  var isLight = !!$.isLight;
  var tema = temaTipo(c.tipo);
  var totV = totaleVoti(c);
  var liked = $.myLikes.current.has(String(c.id));
  // Cfr. la nota in CardItem: nessun "isOwner" per lo studente, perché le Rules non
  // gli permettono di riscrivere una card e il salvataggio falliva in silenzio.
  var nascosta = c.visibile === false;
  // Stessa lettura della bacheca: il dettaglio è il posto dove il docente
  // decide, e deve VEDERE che la card è tolta a una classe (card-classi.ts).
  var chipEsclusioni = etichettaEsclusioni(c);
  var cc = classiDi(c); // cfr. CardItem: un accessore solo, non due default

  return (
    <div
      className="sb-sheet-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onPointerDown={function (e: any) {
        // Chiude SOLO se il click PARTE dal backdrop: una selezione testo / drag
        // che inizia dentro la card e finisce sul backdrop non deve chiuderla
        // (il click si risolve sull'antenato comune, il backdrop).
        if (e.target === e.currentTarget) e.currentTarget.dataset.sbDismiss = '1';
        else delete e.currentTarget.dataset.sbDismiss;
      }}
      onClick={function (e: any) {
        if (e.currentTarget.dataset.sbDismiss !== '1') return;
        delete e.currentTarget.dataset.sbDismiss;
        $.closeCard();
      }}
    >
      <div
        ref={scrollRef}
        className={'modal-inner ' + (DETAIL_TIPO_CLASS[c.tipo] || 'card-detail-nota')}
        role="dialog"
        aria-modal="true"
        aria-label={'Dettaglio card: ' + (c.titolo || '')}
        style={{
          background: 'var(--sb-panel-grad)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid var(--sb-line-strong)',
          borderRadius: 24,
          boxShadow: 'var(--sb-panel-shadow)',
          width: '100%',
          maxWidth: 760,
          maxHeight: '90vh',
          overflow: 'auto',
        }}
        onScroll={function () {
          if (scrollRafRef.current != null) return;
          var sched =
            typeof requestAnimationFrame === 'function'
              ? requestAnimationFrame
              : function (fn: () => void) {
                  return window.setTimeout(fn, 16);
                };
          scrollRafRef.current = sched(function () {
            scrollRafRef.current = null;
            var root = scrollRef.current;
            if (!root) return;
            var ids = ['cd-testo', 'cd-allegati', 'cd-interattivo', 'cd-ai', 'cd-commenti'];
            var current = activeSection;
            var top = root.scrollTop + 120;
            for (var i = 0; i < ids.length; i++) {
              var el = root.querySelector('#' + ids[i]);
              if (el && (el as any).offsetTop <= top) current = ids[i];
            }
            if (current !== activeSection) setActiveSection(current);
            var maxScroll = root.scrollHeight - root.clientHeight;
            var pct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((root.scrollTop / maxScroll) * 100))) : 0;
            setReadPct(pct);
          });
        }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        {/* Header sticky: handle trascinamento + navigazione ←/→ + X per chiudere */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 6,
            display: 'flex',
            justifyContent: 'center',
            padding: '10px 12px 6px',
            background: 'var(--sb-handle-grad)',
          }}
        >
          {readPct > 0 && (
            <div className="cd-read-progress" aria-hidden="true">
              <span style={{ width: readPct + '%' }} />
            </div>
          )}
          {(prevCard || nextCard) && typeof $.openCard === 'function' && (
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: 10,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <button
                type="button"
                disabled={!prevCard}
                aria-label="Card precedente"
                title="Card precedente (←)"
                onClick={function (e: any) {
                  e.stopPropagation();
                  if (!prevCard) return;
                  $.openCard(prevCard);
                  if (scrollRef.current) scrollInCima(scrollRef.current);
                }}
                style={{
                  height: 30,
                  minWidth: 30,
                  padding: '0 8px',
                  borderRadius: 6,
                  border: '1.5px solid var(--sb-line-strong)',
                  background: 'var(--sb-surface)',
                  color: 'var(--sb-text-1)',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: prevCard ? 'pointer' : 'not-allowed',
                }}
              >
                ←
              </button>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: 'var(--sb-text-3)',
                  fontVariantNumeric: 'tabular-nums',
                  padding: '0 4px',
                }}
              >
                {idxCorrente + 1 + '/' + listaNav.length}
              </span>
              <button
                type="button"
                disabled={!nextCard}
                aria-label="Card successiva"
                title="Card successiva (→)"
                onClick={function (e: any) {
                  e.stopPropagation();
                  if (!nextCard) return;
                  $.openCard(nextCard);
                  if (scrollRef.current) scrollInCima(scrollRef.current);
                }}
                style={{
                  height: 30,
                  minWidth: 30,
                  padding: '0 8px',
                  borderRadius: 6,
                  border: '1.5px solid var(--sb-line-strong)',
                  background: 'var(--sb-surface)',
                  color: 'var(--sb-text-1)',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: nextCard ? 'pointer' : 'not-allowed',
                }}
              >
                →
              </button>
            </div>
          )}
          <div
            className="sb-mobile-handle"
            style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--sb-line-strong)', marginTop: 6 }}
          />
          <button
            type="button"
            onClick={function (e: any) {
              e.stopPropagation();
              $.closeCard();
            }}
            aria-label="Chiudi card"
            title="Chiudi"
            className="cd-close"
            style={{
              position: 'absolute',
              right: 12,
              top: 10,
              width: 38,
              height: 38,
              borderRadius: 6,
              border: '1px solid var(--sb-line-strong)',
              background: 'var(--sb-btn-bg)',
              color: 'var(--sb-text-1)',
              fontSize: 17,
              fontWeight: 700,
              lineHeight: 1,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              // Target touch minimo consigliato (44px) per il cellulare
              boxSizing: 'content-box',
              padding: 3,
            }}
          >
            ✕
          </button>
        </div>

        {/* Cover image */}
        {c.copertina && urlImmagineSicura(c.copertina) && (function () {
          var copertinaSafe = urlImmagineSicura(c.copertina);
          var copertinaCaricata = copertinaLoadedSrc === copertinaSafe;
          return (
            <div
              className="card-detail-hero"
              style={{ width: '100%', background: 'var(--sb-hero-bg)', cursor: 'pointer', overflow: 'hidden', position: 'relative', maxHeight: 340 }}
              onClick={function (e: any) {
                e.stopPropagation();
                $.setLightbox({ url: copertinaSafe, didascalia: c.titolo });
              }}
            >
              {/* Riempie le bande del letterbox con l'immagine stessa sfocata:
                  una locandina verticale resta intera, senza il ritaglio alto/basso
                  che faceva objectFit 'cover'. */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: cssUrlSicura(copertinaSafe),
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  filter: 'blur(20px) saturate(.8)',
                  transform: 'scale(1.1)',
                  opacity: 0.55,
                }}
              />
              <img
                src={copertinaSafe}
                alt=""
                loading="lazy"
                decoding="async"
                onLoad={function () {
                  setCopertinaLoadedSrc(copertinaSafe);
                }}
                onError={function () {
                  setCopertinaLoadedSrc(copertinaSafe);
                }}
                style={{
                  position: 'relative',
                  zIndex: 1, // sopra il riempimento sfocato, qualunque sia l'ordine del DOM
                  width: '100%',
                  aspectRatio: '16 / 9',
                  maxHeight: 340,
                  objectFit: 'contain',
                  display: 'block',
                  filter: copertinaCaricata ? 'saturate(1.03)' : 'blur(14px) saturate(.9)',
                  transform: copertinaCaricata ? 'scale(1)' : 'scale(1.05)',
                  opacity: copertinaCaricata ? 1 : 0.86,
                  transition: 'filter .4s ease, transform .4s ease, opacity .4s ease',
                }}
              />
            </div>
          );
        })()}

        {/* Body */}
        <div className="card-detail-reading" style={{ padding: '22px 24px 18px' }}>
          {/* Type badge + classi */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
            <span
              style={{
                // chipBg, non color: il fondo pieno con etichetta bianca va
                // sotto AA per «nota» (#94a3b8 ≈2,5:1). chipBg è la variante
                // scura del tema, già usata da CardItem per lo stesso chip.
                background: tema.chipBg,
                color: '#fff',
                borderRadius: 6,
                padding: '5px 12px',
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 0.6,
                boxShadow: '0 4px 14px ' + tema.glow,
              }}
            >
              {tema.icon + ' ' + etichettaTipo(c.tipo)}
            </span>
            {$.isProf && cc.indexOf('TUTTE') < 0 && cc.length > 0 && (
              <span
                className="badge-chip"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-line)',
                  color: 'var(--sb-text-2)',
                }}
              >
                {cc.slice(0, 3).map(function (cl: any, i: any) {
                  var isCustom = $.CLASSI_DEFAULT.indexOf(cl) < 0;
                  var ccc = isCustom ? $.classeColor(cl, $.classiCustom) : '#4f46e5';
                  return (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <span
                        style={{ width: 6, height: 6, borderRadius: '50%', background: ccc, display: 'inline-block' }}
                      />
                      {cl}
                      {i < Math.min(cc.length, 3) - 1 ? ', ' : ''}
                    </span>
                  );
                })}
                {cc.length > 3 && '…'}
              </span>
            )}
            {$.isProf && chipEsclusioni !== '' && (
              <span
                className="badge-chip"
                style={{
                  background: 'var(--sb-warn-soft-bg)',
                  color: 'var(--sb-warn-fg)',
                  padding: '2px 6px',
                }}
              >
                {chipEsclusioni}
              </span>
            )}
            {nascosta && $.isProf && (
              <span
                className="badge-chip"
                style={{
                  background: 'rgba(239,68,68,.2)',
                  color: 'var(--c-danger, #f87171)',
                  padding: '2px 6px',
                }}
              >
                NASCOSTA
              </span>
            )}
          </div>

          {/* Title */}
          <h2
            className="card-detail-title"
            style={{
              margin: '0 0 10px',
              fontWeight: 900,
              fontSize: 28,
              color: 'var(--sb-text-1)',
              lineHeight: 1.18,
              letterSpacing: 0.02,
            }}
          >
            {c.titolo}
          </h2>

          {/* Autor */}
          <div style={{ fontSize: 12, color: testoSecondario(isLight), marginBottom: 14 }}>
            di <strong style={{ color: 'var(--sb-text-1)', fontWeight: 700 }}>{c.autore || 'Prof'}</strong> ·{' '}
            {$.timeAgo(c.data)}
          </div>
          <nav className="detail-nav" aria-label="Sezioni card">
            {c.testo ? <button type="button" className={activeSection === 'cd-testo' ? 'active' : ''} onClick={function(){ var r=scrollRef.current; var el=r && r.querySelector('#cd-testo'); if(el) scrollInVista(el); }}>Contenuto</button> : null}
            {c.allegati && c.allegati.length ? <button type="button" className={activeSection === 'cd-allegati' ? 'active' : ''} onClick={function(){ var r=scrollRef.current; var el=r && r.querySelector('#cd-allegati'); if(el) scrollInVista(el); }}>{'Allegati (' + c.allegati.length + ')'}</button> : null}
            {(c.tipo === 'sondaggio' || c.tipo === 'quiz' || (c.quizDomande && c.quizDomande.length)) ? <button type="button" className={activeSection === 'cd-interattivo' ? 'active' : ''} onClick={function(){ var r=scrollRef.current; var el=r && r.querySelector('#cd-interattivo'); if(el) scrollInVista(el); }}>{c.tipo === 'sondaggio' ? 'Sondaggio' : 'Quiz'}</button> : null}
            {$.isProf && !$.simulaSt ? <button type="button" className={activeSection === 'cd-ai' ? 'active' : ''} onClick={function(){ var r=scrollRef.current; var el=r && r.querySelector('#cd-ai'); if(el) scrollInVista(el); }}>Strumenti AI</button> : null}
            <button type="button" className={activeSection === 'cd-commenti' ? 'active' : ''} onClick={function(){ var r=scrollRef.current; var el=r && r.querySelector('#cd-commenti'); if(el) scrollInVista(el); }}>{(function(){ var nComm = commentiVisibili(c.commenti, classeContestoCommenti($), mostraTuttiCommenti($)).length; return 'Commenti' + (nComm > 0 ? ' (' + nComm + ')' : ''); })()}</button>
          </nav>

          {/* Testo */}
          {c.testo && (
            <div
              id="cd-testo"
              className="card-detail-bodytext cd-section"
              style={{
                color: 'var(--sb-text-2)',
                marginBottom: 20,
                whiteSpace: 'pre-wrap',
              }}
            >
              {c.testo}
            </div>
          )}

          {/* Images gallery */}
          {c.immagini && c.immagini.length > 0 && (function () {
            var tutteValide: Array<{ url: string; didascalia: string }> = [];
            (c.immagini || []).forEach(function (x: any) {
              var u = urlImmagineSicura(x && x.url ? x.url : x);
              if (u) tutteValide.push({ url: u, didascalia: (x && x.didascalia) || '' });
            });
            if (!tutteValide.length) return null;
            return (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                {tutteValide.map(function (img, i) {
                  var url = img.url;
                  var dida = img.didascalia;
                  return (
                    <div key={i} style={{ width: 80, flexShrink: 0 }}>
                      <img
                        src={url}
                        alt={dida}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: 80,
                          height: 80,
                          objectFit: 'cover',
                          borderRadius: 10,
                          border: '1px solid var(--sb-line)',
                          cursor: 'pointer',
                          display: 'block',
                        }}
                        onClick={function () {
                          $.setLightbox({ url: url, didascalia: dida, tutti: tutteValide, idx: i });
                        }}
                      />
                      {dida && (
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--sb-text-3)',
                            marginTop: 3,
                            textAlign: 'center',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {dida}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* File attachments & links */}
          <AttachmentsSection
            c={c}
            userUid={$.user && $.user.uid}
            contenutiAllegati={contenutiAllegati}
            cardLinks={cardLinks}
            consegne={consegne}
            setConsegne={setConsegne}
          />

          {/* Scadenza: il tick vive nella foglia, non qui (vedi ScadenzaDetail) */}
          {c.scadenza && (
            <ScadenzaDetail
              scadenza={c.scadenza}
              id={c.id}
              isProf={$.isProf}
              simulaSt={$.simulaSt}
              setCardTimer={$.setCardTimer}
              isLight={isLight}
            />
          )}

          <div id="cd-interattivo">
          {/* Sondaggio */}
          {c.tipo === 'sondaggio' && c.opzioni && (
            <div className="cd-section" style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: 'var(--sb-text-3)',
                  letterSpacing: 1.2,
                  marginBottom: 10,
                }}
              >
                🗳️ SONDAGGIO · {totV} voti
              </div>
              {c.opzioni.map(function (o: any) {
                var pct = totV > 0 ? Math.round((votiDi(o).length / totV) * 100) : 0;
                var hasVoted = haVotato(o, $.myName($.user));
                return (
                  <div key={o.id} style={{ marginBottom: 8 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12.5,
                        color: 'var(--sb-text-2)',
                        marginBottom: 4,
                      }}
                    >
                      <span>{o.testo}</span>
                      <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{pct + '%'}</span>
                    </div>
                    <div
                      style={{ height: 8, background: 'var(--sb-track-bg)', borderRadius: 6, overflow: 'hidden' }}
                    >
                      <div
                        style={{
                          height: 8,
                          background: hasVoted ? 'var(--sb-accent-grad)' : 'var(--sb-accent-solid)',
                          borderRadius: 6,
                          width: pct + '%',
                          transition: 'width .3s ease',
                        }}
                      />
                    </div>
                    {!$.isProf && !hasVoted && (
                      <button
                        type="button"
                        onClick={function () {
                          $.vote(c.id, o.id);
                        }}
                        style={{
                          marginTop: 5,
                          background: 'var(--sb-primary-soft-bg)',
                          border: '1px solid var(--sb-primary-soft-border)',
                          borderRadius: 6,
                          padding: '4px 12px',
                          cursor: 'pointer',
                          fontSize: 11.5,
                          color: 'var(--sb-primary-fg)',
                          fontWeight: 700,
                        }}
                      >
                        Vota {o.testo}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Quiz */}
          {c.quizDomande && c.quizDomande.length > 0 && (
            <Suspense fallback={null}>
              <LazyQuizPanel $={$} c={c} />
            </Suspense>
          )}
          </div>

          {/* AI Analysis Panel */}
          <AIPanel $={$} c={c} />

          {/* Like + Reactions row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            <button
              type="button"
              onClick={function (e: any) {
                e.stopPropagation();
                $.toggleLike(c.id);
              }}
              className="cd-pill"
              style={{
                background: liked ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                border: '1px solid ' + (liked ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                padding: '5px 11px',
                fontSize: 12,
                color: liked ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                gap: 4,
              }}
            >
              👍 <span style={{ fontSize: 11, fontWeight: 700 }}>{c.likes || 0}</span>
            </button>
            {c.scadenza && !isNaN(new Date(c.scadenza).getTime()) && (
              <button
                type="button"
                aria-label="Esporta scadenza in calendario (.ics)"
                title="Aggiungi scadenza al calendario (.ics)"
                onClick={function (e: any) {
                  e.stopPropagation();
                  var baseUrl =
                    typeof window !== 'undefined' && window.location
                      ? window.location.origin + window.location.pathname
                      : '';
                  var slug = String(c.id || 'card').replace(/[^a-zA-Z0-9_-]/g, '');
                  var ok = scaricaScadenzeIcs([c], 'scuolaboard-' + slug + '.ics', { baseUrl: baseUrl });
                  if (ok && typeof $.showToast === 'function') $.showToast('📅 Scadenza esportata (.ics)');
                }}
                className="cd-pill"
                style={{
                  background: 'var(--sb-btn-soft-bg)',
                  border: '1px solid var(--sb-btn-soft-border)',
                  color: 'var(--sb-text-2)',
                }}
              >
                📅 .ics
              </button>
            )}
            {$.isProf && !$.simulaSt && (
              <button
                type="button"
                onClick={function (e: any) {
                  e.stopPropagation();
                  $.setShowTimerModal(true);
                  $.setTimerInput(c.scadenza ? String(c.scadenza).slice(0, 16) : '');
                }}
                className="cd-pill"
                style={{
                  background: 'var(--sb-warn-soft-bg)',
                  border: '1px solid var(--sb-warn-soft-border)',
                  color: 'var(--sb-warn-fg)',
                }}
              >
                ⏰ Timer
              </button>
            )}
            {['🤔', '💡', '🔥'].map(function (emoji) {
              var lista = (c.reazioni && c.reazioni[emoji]) || [];
              var hasMe = lista.indexOf($.myName($.user)) >= 0;
              return (
                <button
                  type="button"
                  key={emoji}
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.toggleReazione(c.id, emoji);
                  }}
                  title={lista.length > 0 ? lista.join(', ') : emoji}
                  aria-label={'Reagisci ' + emoji}
                  className="cd-pill"
                  style={{
                    background: hasMe ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                    border: '1px solid ' + (hasMe ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                    padding: '5px 9px',
                    fontSize: 12,
                    color: hasMe ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                    gap: 3,
                  }}
                >
                  {emoji}
                  {lista.length > 0 && <span style={{ fontSize: 11, fontWeight: 700 }}>{lista.length}</span>}
                </button>
              );
            })}
            <span style={{ flex: 1 }} />
            {(function () {
              var isSalvata = !!($.salvateSet && typeof $.salvateSet.has === 'function' && $.salvateSet.has(String(c.id)));
              return (
                <button
                  type="button"
                  aria-pressed={isSalvata}
                  aria-label={isSalvata ? 'Rimuovi da rileggere' : 'Segna da rileggere'}
                  title={isSalvata ? 'Rimuovi dai segnalibri personali' : 'Salva tra le card da rileggere'}
                  onClick={function (e: any) {
                    e.stopPropagation();
                    if (typeof $.toggleSalvataCard === 'function') $.toggleSalvataCard(c.id);
                    else if (typeof $.togglePreferito === 'function') $.togglePreferito(c.id);
                  }}
                  className="cd-pill"
                  style={{
                    background: isSalvata ? 'var(--sb-warn-soft-bg)' : 'var(--sb-btn-soft-bg)',
                    border: '1px solid ' + (isSalvata ? 'var(--sb-warn-soft-border)' : 'var(--sb-btn-soft-border)'),
                    color: isSalvata ? 'var(--sb-warn-fg)' : 'var(--sb-text-2)',
                  }}
                >
                  {isSalvata ? '🔖 Salvata' : '🔖 Da rileggere'}
                </button>
              );
            })()}
            {$.isProf && !$.simulaSt && (
              <button
                type="button"
                aria-label="Proietta card su LIM"
                title="Proietta in aula (nasconde commenti, nomi e soluzioni)"
                onClick={function (e: any) {
                  e.stopPropagation();
                  setLimOpen(true);
                }}
                className="cd-pill"
                style={{
                  background: 'var(--sb-success-soft-bg)',
                  border: '1px solid var(--sb-success-soft-border)',
                  color: 'var(--sb-success-fg)',
                }}
              >
                📺 Proietta LIM
              </button>
            )}
            {$.isProf && !$.simulaSt && (
              <button
                type="button"
                onClick={function (e: any) {
                  e.stopPropagation();
                  $.editCard(c);
                }}
                className="cd-pill"
                style={{
                  background: 'var(--sb-info-soft-bg)',
                  border: '1px solid var(--sb-info-soft-border)',
                  color: 'var(--sb-info-fg)',
                }}
              >
                ✏️ Modifica
              </button>
            )}
            {$.isProf && !$.simulaSt && (
              <button
                type="button"
                onClick={function (e: any) {
                  e.stopPropagation();
                  $.chiediEliminazione(c.id);
                }}
                className="cd-pill"
                style={{
                  background: 'var(--sb-danger-soft-bg)',
                  border: '1px solid var(--sb-danger-soft-border)',
                  color: 'var(--sb-danger-fg)',
                }}
              >
                🗑️ Elimina
              </button>
            )}
          </div>

          {/* Partecipazione + ammonizioni (prof) */}
          <PartecipazionePanel $={$} c={c} />

          {/* Sondaggio AI analisi (prof) */}
          {$.isProf && !$.simulaSt && c.tipo === 'sondaggio' && (
            <button
              type="button"
              onClick={function (e: any) {
                e.stopPropagation();
                $.aiAnalisiSondaggio(c);
              }}
              className="cd-pill"
              style={{
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                color: 'var(--sb-primary-fg)',
                marginBottom: 8,
              }}
            >
              🤖 Analizza sondaggio
            </button>
          )}
          {$.isProf && !$.simulaSt && c.tipo === 'sondaggio' && $.sondaggioAiResult && $.sondaggioAiResult[c.id] && (
            <div
              style={{
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 10,
                padding: '10px 13px',
                marginBottom: 12,
                fontSize: 12.5,
                color: 'var(--sb-text-2)',
              }}
            >
              {$.sondaggioAiResult[c.id]}
              <BadgeAi separatore={false} />
            </div>
          )}

          {/* Sezione domande libere AI — SOLO PROF */}
          <div id="cd-ai">
            <DomandeLiberePanel $={$} c={c} />
          </div>
        </div>

        {/* Comments section */}
        <div id="cd-commenti">
          <CommentsSection $={$} c={c} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 18px 18px' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={function () {
              scrollInCima(scrollRef.current);
            }}
          >
            ↑ Torna su
          </button>
        </div>
      </div>
      {limOpen && $.isProf && !$.simulaSt && (
        <Suspense fallback={null}>
          <LazyCardLimOverlay
            card={c}
            tema={tema}
            cardLinks={cardLinks}
            scadenzaLabel={c.scadenza ? countdownStr(c.scadenza, Date.now()).str : undefined}
            isLight={isLight}
            onToggleTheme={$.toggleTheme}
            hasNav={Boolean(listaNav.length > 1 && idxCorrente >= 0)}
            idxCorrente={idxCorrente}
            totNav={listaNav.length}
            onPrev={function () {
              if (prevCard && typeof $.openCard === 'function') $.openCard(prevCard);
            }}
            onNext={function () {
              if (nextCard && typeof $.openCard === 'function') $.openCard(nextCard);
            }}
            onClose={function () {
              setLimOpen(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
export default CardDetail__;
