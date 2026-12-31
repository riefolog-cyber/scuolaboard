// CardLimOverlay.tsx — Modalità Proiezione LIM GDPR-safe per il docente.
// Mostra solo contenuto didattico della card (titolo, testo, immagine, link,
// scadenza e risultati aggregati dei sondaggi) e nasconde sempre commenti,
// nomi di studenti, ammonizioni e soluzioni quiz.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { etichettaTipo } from '../card-tipo-tema.ts';
import { sbSafeUrl, urlImmagineSicura } from '../utils/format.ts';
import { totaleVoti, votiDi } from '../sondaggi.ts';

var LS_LIM_SCALE = 'sb_lim_scale';
var SCALES = [0.9, 1.0, 1.2, 1.45];
var DEFAULT_SCALE_IDX = 1;

function leggiScalaIniziale(): number {
  try {
    var raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_LIM_SCALE) : null;
    var parsed = raw !== null ? parseInt(raw, 10) : NaN;
    if (!isNaN(parsed) && parsed >= 0 && parsed < SCALES.length) return parsed;
  } catch (e) {}
  return DEFAULT_SCALE_IDX;
}

function salvaScala(idx: number) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LS_LIM_SCALE, String(idx));
  } catch (e) {}
}

export interface CardLimOverlayProps {
  card: any;
  tema: { icon: string; chipBg: string; glow: string };
  cardLinks: Array<{ url: string; label?: string }>;
  scadenzaLabel?: string;
  isLight: boolean;
  onToggleTheme?: () => void;
  hasNav: boolean;
  idxCorrente: number;
  totNav: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

function CardLimOverlay(props: CardLimOverlayProps) {
  var card = props.card;
  var tema = props.tema;
  var [scaleIdx, setScaleIdx] = useState<number>(leggiScalaIniziale);
  var scale = SCALES[scaleIdx] || 1.0;

  // Lookup indicizzata (nessun ternario diretto su isLight, coerente con tema-token).
  var prossimoTemaLabel = ['Passa a tema chiaro', 'Passa a tema scuro'][Number(props.isLight === true)];
  var prossimoTemaIcon = ['☀️', '🌙'][Number(props.isLight === true)];

  function riduciTesto() {
    setScaleIdx(function (prev) {
      var next = Math.max(0, prev - 1);
      salvaScala(next);
      return next;
    });
  }

  function ingrandisciTesto() {
    setScaleIdx(function (prev) {
      var next = Math.min(SCALES.length - 1, prev + 1);
      salvaScala(next);
      return next;
    });
  }

  // Ref per evitare di smontare/rimontare il listener keydown a ogni render del padre.
  var callbacksRef = useRef({
    onClose: props.onClose,
    onPrev: props.onPrev,
    onNext: props.onNext,
    hasNav: props.hasNav,
    idxCorrente: props.idxCorrente,
    totNav: props.totNav,
  });
  callbacksRef.current = {
    onClose: props.onClose,
    onPrev: props.onPrev,
    onNext: props.onNext,
    hasNav: props.hasNav,
    idxCorrente: props.idxCorrente,
    totNav: props.totNav,
  };

  // Listener in fase capture: Escape chiude solo l'overlay LIM senza chiudere CardDetail.
  useEffect(function () {
    function onKey(e: KeyboardEvent) {
      var cb = callbacksRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cb.onClose();
        return;
      }
      var target = e.target as HTMLElement | null;
      var tag = target && target.tagName ? String(target.tagName).toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) {
        return;
      }
      if (e.key === 'ArrowLeft' && cb.hasNav && cb.idxCorrente > 0) {
        e.preventDefault();
        e.stopPropagation();
        cb.onPrev();
      } else if (e.key === 'ArrowRight' && cb.hasNav && cb.idxCorrente < cb.totNav - 1) {
        e.preventDefault();
        e.stopPropagation();
        cb.onNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        ingrandisciTesto();
      } else if (e.key === '-') {
        e.preventDefault();
        riduciTesto();
      }
    }
    document.addEventListener('keydown', onKey, true);
    return function () {
      document.removeEventListener('keydown', onKey, true);
    };
  }, []);

  if (!card) return null;

  var copertinaSafe = urlImmagineSicura(card.copertina || card.immagine);
  var linksSicuri = Array.isArray(props.cardLinks)
    ? props.cardLinks.filter(function (l) {
        return !!sbSafeUrl(l && l.url);
      })
    : [];
  var isSondaggio = card.tipo === 'sondaggio' && Array.isArray(card.opzioni) && card.opzioni.length > 0;
  var totV = isSondaggio ? totaleVoti(card) : 0;

  var overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={'Proiezione LIM: ' + (card.titolo || 'Card')}
      data-testid="lim-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 960,
        background: 'var(--c-bg)',
        color: 'var(--sb-text-1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Barra controlli superiore essenziale */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          padding: '12px 20px',
          background: 'var(--sb-surface)',
          borderBottom: '2px solid var(--sb-line-strong)',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 11px',
            borderRadius: 6,
            background: 'var(--sb-success-soft-bg)',
            border: '1.5px solid var(--sb-success-soft-border)',
            color: 'var(--sb-success-fg)',
            fontSize: 11.5,
            fontWeight: 800,
            letterSpacing: '0.06em',
          }}
        >
          📺 MODALITÀ LIM · PRIVACY ATTIVA
        </span>

        {props.hasNav && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Card precedente in LIM"
              disabled={props.idxCorrente <= 0}
              onClick={props.onPrev}
              style={{ borderRadius: 6, minWidth: 34 }}
            >
              ←
            </button>
            <span
              data-testid="lim-counter"
              style={{
                fontSize: 12.5,
                fontWeight: 800,
                color: 'var(--sb-text-2)',
                fontVariantNumeric: 'tabular-nums',
                minWidth: 36,
                textAlign: 'center',
              }}
            >
              {props.idxCorrente + 1}/{props.totNav}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Card successiva in LIM"
              disabled={props.idxCorrente >= props.totNav - 1}
              onClick={props.onNext}
              style={{ borderRadius: 6, minWidth: 34 }}
            >
              →
            </button>
          </div>
        )}

        <span style={{ flex: 1 }} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Riduci testo LIM"
            onClick={riduciTesto}
            disabled={scaleIdx <= 0}
            style={{ borderRadius: 6, minWidth: 38 }}
          >
            A-
          </button>
          <span
            data-testid="lim-scale-pct"
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: 'var(--sb-text-3)',
              fontVariantNumeric: 'tabular-nums',
              minWidth: 38,
              textAlign: 'center',
            }}
          >
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Ingrandisci testo LIM"
            onClick={ingrandisciTesto}
            disabled={scaleIdx >= SCALES.length - 1}
            style={{ borderRadius: 6, minWidth: 38 }}
          >
            A+
          </button>
        </div>

        {typeof props.onToggleTheme === 'function' && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label={prossimoTemaLabel}
            title={prossimoTemaLabel}
            onClick={props.onToggleTheme}
            style={{ borderRadius: 6, minWidth: 38 }}
          >
            {prossimoTemaIcon}
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary btn-sm"
          aria-label="Esci da modalità LIM"
          onClick={props.onClose}
          style={{ borderRadius: 6 }}
        >
          ✕ Esci (Esc)
        </button>
      </div>

      {/* Contenuto proiettato GDPR-safe */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '28px clamp(18px, 5vw, 64px) 48px',
        }}
      >
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <span
              style={{
                background: tema.chipBg,
                color: '#fff',
                borderRadius: 6,
                padding: '6px 14px',
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: '0.06em',
                boxShadow: '3px 3px 0 rgba(0,0,0,.35)',
              }}
            >
              {tema.icon + ' ' + etichettaTipo(card.tipo)}
            </span>
            {props.scadenzaLabel && (
              <span
                style={{
                  background: 'var(--sb-warn-soft-bg)',
                  border: '1.5px solid var(--sb-warn-soft-border)',
                  color: 'var(--sb-warn-fg)',
                  borderRadius: 6,
                  padding: '5px 12px',
                  fontSize: 12.5,
                  fontWeight: 800,
                }}
              >
                ⏰ {props.scadenzaLabel}
              </span>
            )}
            {card.data && (
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sb-text-3)' }}>
                {String(card.data).slice(0, 10)}
              </span>
            )}
          </div>

          <h1
            data-testid="lim-title"
            style={{
              margin: '0 0 20px',
              fontSize: 'calc(34px * ' + scale + ')',
              fontWeight: 900,
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: 'var(--sb-text-1)',
            }}
          >
            {card.titolo || '(Senza titolo)'}
          </h1>

          {copertinaSafe && (
            <div
              style={{
                marginBottom: 24,
                borderRadius: 10,
                border: '2px solid var(--sb-line-strong)',
                overflow: 'hidden',
                background: 'var(--sb-surface)',
              }}
            >
              <img
                src={copertinaSafe}
                alt={card.titolo || 'Immagine card'}
                style={{
                  width: '100%',
                  maxHeight: '52vh',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          )}

          {card.testo && (
            <div
              data-testid="lim-body"
              style={{
                fontSize: 'calc(20px * ' + scale + ')',
                lineHeight: 1.65,
                color: 'var(--sb-text-1)',
                whiteSpace: 'pre-wrap',
                marginBottom: 24,
              }}
            >
              {card.testo}
            </div>
          )}

          {linksSicuri.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
              {linksSicuri.map(function (l, i) {
                var href = String(l.url || '').trim();
                return (
                  <a
                    key={href + '_' + i}
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 16px',
                      borderRadius: 6,
                      background: 'var(--sb-primary-soft-bg)',
                      border: '1.5px solid var(--sb-primary-soft-border)',
                      color: 'var(--sb-primary-fg)',
                      fontSize: 'calc(15px * ' + scale + ')',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <span>🔗</span>
                    <span>{l.label || href}</span>
                  </a>
                );
              })}
            </div>
          )}

          {isSondaggio && (
            <div
              data-testid="lim-sondaggio"
              style={{
                padding: 20,
                borderRadius: 10,
                background: 'var(--sb-surface)',
                border: '2px solid var(--sb-line-strong)',
                marginBottom: 24,
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  color: 'var(--sb-text-2)',
                  marginBottom: 14,
                  textTransform: 'uppercase',
                }}
              >
                📊 Risultati aggregati ({totV} {totV === 1 ? 'voto' : 'voti'})
              </div>
              {card.opzioni.map(function (o: any, i: number) {
                var v = votiDi(o).length;
                var pct = totV > 0 ? Math.round((v / totV) * 100) : 0;
                return (
                  <div key={(o && o.id) || i} style={{ marginBottom: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                        fontSize: 'calc(17px * ' + scale + ')',
                        fontWeight: 700,
                        marginBottom: 6,
                      }}
                    >
                      <span>{(o && o.testo) || ''}</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--sb-text-2)' }}>
                        {v} ({pct}%)
                      </span>
                    </div>
                    <div
                      style={{
                        height: 12,
                        borderRadius: 6,
                        background: 'var(--sb-track-bg)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: pct + '%',
                          background: 'var(--sb-accent-grad)',
                          borderRadius: 6,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div
            style={{
              marginTop: 28,
              padding: '10px 14px',
              borderRadius: 6,
              background: 'var(--sb-surface)',
              border: '1px solid var(--sb-line)',
              color: 'var(--sb-text-3)',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            🔒 In modalità LIM commenti, nomi degli studenti, ammonizioni e soluzioni quiz sono nascosti per la privacy.
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined' || !document.body) return overlay;
  return createPortal(overlay, document.body);
}

export default CardLimOverlay;
