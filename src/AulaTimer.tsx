// AulaTimer.tsx · ScuolaBoard · Timer da Aula (Pomodoro / attività in classe + modalità LIM)
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FocusTrap from './modals/focusTrap.tsx';

var PRESET_MINUTI = [5, 10, 15, 25];

export function formatTimerSec(sec: number): string {
  var safe = Math.max(0, Math.floor(sec || 0));
  var m = Math.floor(safe / 60);
  var s = safe % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

// Breve segnale acustico sintetico via Web Audio API (nessun file audio esterno).
function suonaCampanella() {
  try {
    var AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    var now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.45);
    });
    setTimeout(function () {
      try {
        ctx.close();
      } catch (e) {}
    }, 1200);
  } catch (e) {}
}

function AulaTimer(props?: { initialOpen?: boolean }) {
  var [aperto, setAperto] = useState(Boolean(props && props.initialOpen));
  var [totaleSec, setTotaleSec] = useState(10 * 60);
  var [rimanenti, setRimanenti] = useState(10 * 60);
  var [attivo, setAttivo] = useState(false);
  var [suono, setSuono] = useState(true);
  var [limMode, setLimMode] = useState(false);
  var [etichetta, setEtichetta] = useState('');
  var suonoRef = useRef(suono);
  suonoRef.current = suono;
  var rimanentiRef = useRef(rimanenti);
  rimanentiRef.current = rimanenti;
  var fineAtRef = useRef<number | null>(null);
  var titoloOriginaleRef = useRef<string | null>(null);

  // Mostra il countdown nella scheda del browser mentre il timer è in esecuzione.
  useEffect(
    function () {
      if (typeof document === 'undefined') return;
      if (titoloOriginaleRef.current === null) {
        titoloOriginaleRef.current = document.title;
      }
      if (attivo) {
        document.title = '(' + formatTimerSec(rimanenti) + ') ' + (titoloOriginaleRef.current || 'ScuolaBoard');
      } else if (titoloOriginaleRef.current !== null) {
        document.title = titoloOriginaleRef.current;
      }
      return function () {
        if (titoloOriginaleRef.current !== null) {
          document.title = titoloOriginaleRef.current;
        }
      };
    },
    [attivo, rimanenti]
  );

  useEffect(
    function () {
      if (!attivo) {
        fineAtRef.current = null;
        return;
      }
      if (fineAtRef.current === null) {
        fineAtRef.current = Date.now() + rimanentiRef.current * 1000;
      }
      function syncTempo() {
        if (fineAtRef.current === null) return;
        var next = Math.max(0, Math.ceil((fineAtRef.current - Date.now()) / 1000));
        if (next <= 0) {
          fineAtRef.current = null;
          setRimanenti(0);
          setAttivo(false);
          if (suonoRef.current) suonaCampanella();
          return;
        }
        setRimanenti(function (prev) {
          return prev === next ? prev : next;
        });
      }
      function onVis() {
        if (typeof document !== 'undefined' && !document.hidden) syncTempo();
      }
      var id = setInterval(syncTempo, 250);
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
      return function () {
        clearInterval(id);
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      };
    },
    [attivo]
  );

  // Chiudi popover o overlay LIM con click esterno / Escape; Spazio pausa/riprende in LIM.
  useEffect(
    function () {
      if (!aperto && !limMode) return;
      function onKey(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopImmediatePropagation();
          e.stopPropagation();
          if (limMode) setLimMode(false);
          else setAperto(false);
          return;
        }
        if (limMode && (e.key === ' ' || e.code === 'Space')) {
          var el = e.target as HTMLElement | null;
          var tag = el && el.tagName ? el.tagName.toUpperCase() : '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
          if (el && el.isContentEditable) return;
          e.preventDefault();
          if (rimanentiRef.current > 0) {
            setAttivo(function (a) {
              return !a;
            });
          }
        }
      }
      function onDocClick() {
        if (aperto) setAperto(false);
      }
      document.addEventListener('keydown', onKey, true);
      document.addEventListener('click', onDocClick);
      return function () {
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('click', onDocClick);
      };
    },
    [aperto, limMode]
  );

  function impostaMinuti(min: number) {
    var sec = Math.max(60, min * 60);
    fineAtRef.current = null;
    setAttivo(false);
    setTotaleSec(sec);
    setRimanenti(sec);
  }

  function aggiungiMinuto() {
    if (fineAtRef.current !== null) fineAtRef.current += 60 * 1000;
    setTotaleSec(function (t) {
      return t + 60;
    });
    setRimanenti(function (r) {
      return r + 60;
    });
  }

  function resetta() {
    fineAtRef.current = null;
    setAttivo(false);
    setRimanenti(totaleSec);
  }

  var finito = rimanenti === 0;
  var quasiFinito = attivo && rimanenti > 0 && rimanenti <= 60;
  var pct = totaleSec > 0 ? Math.max(0, Math.min(100, Math.round((rimanenti / totaleSec) * 100))) : 0;
  var mostraBadgeTempo = attivo || rimanenti !== totaleSec;

  return (
    <div
      style={{ position: 'relative' }}
      onClick={function (e: any) {
        e.stopPropagation();
      }}
    >
      <button
        type="button"
        className="sb-icon-btn"
        aria-label="Timer da aula"
        aria-expanded={aperto}
        title={mostraBadgeTempo ? 'Timer da aula: ' + formatTimerSec(rimanenti) : 'Timer da aula'}
        onClick={function (e: any) {
          e.stopPropagation();
          setAperto(function (v) {
            return !v;
          });
        }}
        style={{
          background: finito
            ? 'var(--sb-danger-soft-bg)'
            : quasiFinito
              ? 'var(--sb-warn-soft-bg)'
              : attivo
                ? 'var(--sb-primary-soft-bg)'
                : 'transparent',
          border: 'none',
          color: finito
            ? 'var(--sb-danger-fg)'
            : quasiFinito
              ? 'var(--sb-warn-fg)'
              : attivo
                ? 'var(--sb-primary-fg)'
                : 'var(--sb-text-2)',
          gap: 5,
          fontVariantNumeric: 'tabular-nums',
          fontWeight: mostraBadgeTempo ? 800 : 600,
          fontSize: mostraBadgeTempo ? 12 : 14,
          padding: mostraBadgeTempo ? '0 10px' : '0 8px',
        }}
      >
        <span>{finito ? '🔔' : '⏱️'}</span>
        {mostraBadgeTempo && <span>{formatTimerSec(rimanenti)}</span>}
      </button>

      {aperto && (
        <div
          className="sb-popover"
          role="region"
          aria-label="Controlli timer da aula"
          style={{ width: 276 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="sb-popover-title" style={{ marginBottom: 0 }}>
              ⏱️ TIMER DA AULA
            </span>
            <button
              type="button"
              onClick={function () {
                setSuono(function (v) {
                  return !v;
                });
              }}
              aria-label={suono ? 'Disattiva suono timer' : 'Attiva suono timer'}
              title={suono ? 'Suono attivo' : 'Suono disattivato'}
              style={{
                background: 'var(--sb-btn-soft-bg)',
                border: '1px solid var(--sb-btn-soft-border)',
                borderRadius: 6,
                padding: '3px 9px',
                minHeight: 24,
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--sb-text-2)',
                cursor: 'pointer',
              }}
            >
              {suono ? '🔊 Audio' : '🔇 Muto'}
            </button>
          </div>

          <div
            style={{
              textAlign: 'center',
              fontFamily: "ui-monospace, 'Cascadia Mono', Consolas, monospace",
              fontSize: 38,
              fontWeight: 900,
              letterSpacing: 1,
              fontVariantNumeric: 'tabular-nums',
              color: finito ? 'var(--sb-danger-fg)' : quasiFinito ? 'var(--sb-warn-fg)' : 'var(--sb-text-1)',
              lineHeight: 1.1,
              marginBottom: 8,
            }}
          >
            {formatTimerSec(rimanenti)}
          </div>

          <input
            type="text"
            value={etichetta}
            onChange={function (e: any) {
              setEtichetta(e.target.value);
            }}
            maxLength={48}
            aria-label="Etichetta attività timer"
            placeholder="Attività (es. Verifica, Discussione)"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              marginBottom: 10,
              padding: '6px 10px',
              borderRadius: 10,
              border: '1px solid var(--sb-line)',
              background: 'var(--sb-input-bg)',
              color: 'var(--sb-text-1)',
              fontSize: 12,
            }}
          />

          <div
            style={{
              height: 6,
              borderRadius: 6,
              background: 'var(--sb-track-bg)',
              overflow: 'hidden',
              marginBottom: 12,
            }}
          >
            <div
              style={{
                height: '100%',
                width: pct + '%',
                borderRadius: 6,
                background: finito
                  ? 'var(--c-danger, #f87171)'
                  : quasiFinito
                    ? 'var(--c-warn, #facc15)'
                    : 'var(--sb-accent-grad)',
                transition: 'width .4s linear',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 10 }}>
            {PRESET_MINUTI.map(function (min) {
              var sel = totaleSec === min * 60 && !attivo && rimanenti === min * 60;
              return (
                <button
                  key={min}
                  type="button"
                  onClick={function () {
                    impostaMinuti(min);
                  }}
                  style={{
                    flex: 1,
                    padding: '5px 6px',
                    minHeight: 26,
                    borderRadius: 6,
                    border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                    background: sel ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                    color: sel ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {min + 'm'}
                </button>
              );
            })}
            <button
              type="button"
              onClick={aggiungiMinuto}
              title="Aggiungi 1 minuto"
              style={{
                padding: '5px 9px',
                borderRadius: 6,
                border: '1px solid var(--sb-line)',
                background: 'var(--sb-btn-soft-bg)',
                color: 'var(--sb-text-2)',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              +1m
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={function () {
                if (rimanenti === 0) setRimanenti(totaleSec);
                setAttivo(function (v) {
                  return !v;
                });
              }}
              className="btn btn-primary btn-sm"
              style={{ flex: 2 }}
            >
              {attivo ? '⏸ Pausa' : finito ? '↻ Riavvia' : '▶ Avvia'}
            </button>
            <button type="button" onClick={resetta} className="btn btn-ghost btn-sm" aria-label="Resetta timer">
              ↺
            </button>
            <button
              type="button"
              onClick={function () {
                setAperto(false);
                setLimMode(true);
              }}
              className="btn btn-ghost btn-sm"
              aria-label="Proietta timer su LIM"
              title="Proietta a schermo intero su LIM"
            >
              ⛶ LIM
            </button>
          </div>
        </div>
      )}

      {limMode &&
        typeof document !== 'undefined' &&
        createPortal(
          <FocusTrap>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Timer da aula a schermo intero"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 2147483000,
              background: 'var(--c-bg)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 24,
              padding: 32,
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: 2,
                color: 'var(--sb-primary-fg)',
                textTransform: 'uppercase',
              }}
            >
              ⏱️ TIMER DA AULA · SCUOLABOARD
            </div>
            {etichetta.trim() && (
              <div
                style={{
                  fontSize: 'clamp(20px, 3vw, 34px)',
                  fontWeight: 800,
                  color: 'var(--sb-text-2)',
                  textAlign: 'center',
                  maxWidth: '80vw',
                }}
              >
                {etichetta.trim()}
              </div>
            )}
            <div
              style={{
                fontFamily: "ui-monospace, 'Cascadia Mono', Consolas, monospace",
                fontSize: 'clamp(76px, 18vw, 180px)',
                fontWeight: 900,
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
                color: finito ? 'var(--sb-danger-fg)' : quasiFinito ? 'var(--sb-warn-fg)' : 'var(--sb-text-1)',
              }}
            >
              {formatTimerSec(rimanenti)}
            </div>
            <div
              style={{
                width: 'min(560px, 86vw)',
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
                  borderRadius: 6,
                  background: finito
                    ? 'var(--c-danger, #f87171)'
                    : quasiFinito
                      ? 'var(--c-warn, #facc15)'
                      : 'var(--sb-accent-grad)',
                  transition: 'width .4s linear',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={function () {
                  if (rimanenti === 0) setRimanenti(totaleSec);
                  setAttivo(function (v) {
                    return !v;
                  });
                }}
              >
                {attivo ? '⏸ Pausa' : finito ? '↻ Riavvia' : '▶ Avvia'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={aggiungiMinuto}>
                +1 min
              </button>
              <button type="button" className="btn btn-ghost" onClick={resetta}>
                ↺ Reset
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={function () {
                  setLimMode(false);
                }}
              >
                ✕ Esci (Esc)
              </button>
            </div>
          </div>
          </FocusTrap>,
          document.body
        )}
    </div>
  );
}

export default AulaTimer;
