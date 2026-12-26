// AnalisiAIPanel.tsx · vista dedicata all'Analisi AI della bacheca (caricata lazy)
import { useState, useRef, useEffect } from 'react';
import BadgeAi from './BadgeAi.tsx';

function estraiPuntiChiave(obj: any): string[] {
  if (!obj) return [];
  if (Array.isArray(obj.punti_chiave)) return obj.punti_chiave;
  if (Array.isArray(obj.puntiChiave)) return obj.puntiChiave;
  return [];
}

function estraiSpunti(obj: any): string[] {
  if (!obj) return [];
  if (Array.isArray(obj.spunti_dibattito)) return obj.spunti_dibattito;
  if (Array.isArray(obj.spunti)) return obj.spunti;
  if (obj.spunti) return [String(obj.spunti)];
  return [];
}

export function formatAnalisiTesto(res: any): string {
  if (!res || typeof res !== 'object') return '';
  var righe: string[] = [];
  if (res.riepilogo) {
    righe.push('RIEPILOGO\n' + res.riepilogo);
    if (res.dibattito) righe.push('DIBATTITO\n' + res.dibattito);
    var punti = estraiPuntiChiave(res);
    if (punti.length) righe.push('PUNTI CHIAVE\n- ' + punti.join('\n- '));
    var spunti = estraiSpunti(res);
    if (spunti.length) righe.push('SPUNTI DIDATTICI\n- ' + spunti.join('\n- '));
    return righe.join('\n\n');
  }
  Object.keys(res)
    .sort()
    .forEach(function (k) {
      var sec = res[k];
      if (!sec || typeof sec !== 'object') return;
      righe.push('=== ' + k + ' ===');
      if (sec.riepilogo) righe.push(String(sec.riepilogo));
      if (sec.dibattito) righe.push(String(sec.dibattito));
      var puntiSec = estraiPuntiChiave(sec);
      if (puntiSec.length) righe.push('Punti chiave:\n- ' + puntiSec.join('\n- '));
      var spuntiSec = estraiSpunti(sec);
      if (spuntiSec.length) righe.push('Spunti didattici:\n- ' + spuntiSec.join('\n- '));
    });
  return righe.join('\n\n');
}

export function formatAnalisiMarkdown(res: any, target?: string): string {
  if (!res || typeof res !== 'object') return '';
  var ambito =
    !target || target === 'tutte'
      ? 'Tutte le classi'
      : target === 'suddivisa'
        ? 'Suddivisa per classe'
        : 'Classe ' + target;
  var righe: string[] = ['# Analisi AI della bacheca', '_' + ambito + '_'];
  if (res.riepilogo) {
    righe.push('## Riepilogo\n\n' + String(res.riepilogo));
    if (res.dibattito) righe.push('## Dibattito\n\n' + String(res.dibattito));
    var punti = estraiPuntiChiave(res);
    if (punti.length) {
      righe.push(
        '## Punti chiave\n\n' +
          punti
            .map(function (p, i) {
              return i + 1 + '. ' + p;
            })
            .join('\n')
      );
    }
    var spunti = estraiSpunti(res);
    if (spunti.length) {
      righe.push(
        '## Spunti didattici\n\n' +
          spunti
            .map(function (s) {
              return '- ' + s;
            })
            .join('\n')
      );
    }
  } else {
    Object.keys(res)
      .sort()
      .forEach(function (k) {
        var sec = res[k];
        if (!sec || typeof sec !== 'object') return;
        var parti: string[] = ['## Classe ' + k];
        if (sec.riepilogo) parti.push(String(sec.riepilogo));
        if (sec.dibattito) parti.push('**Dibattito:** ' + String(sec.dibattito));
        var puntiSec = estraiPuntiChiave(sec);
        if (puntiSec.length) {
          parti.push(
            '### Punti chiave\n\n' +
              puntiSec
                .map(function (p, i) {
                  return i + 1 + '. ' + p;
                })
                .join('\n')
          );
        }
        var spuntiSec = estraiSpunti(sec);
        if (spuntiSec.length) {
          parti.push(
            '### Spunti didattici\n\n' +
              spuntiSec
                .map(function (s) {
                  return '- ' + s;
                })
                .join('\n')
          );
        }
        righe.push(parti.join('\n\n'));
      });
  }
  righe.push('---\n_🤖 Supporto IA – revisionato dal docente_');
  return righe.join('\n\n');
}

function AnalisiAIPanel({ $ }: any) {
  var [copiato, setCopiato] = useState(false);
  var copiaTimerRef = useRef<any>(null);

  useEffect(function () {
    return function () {
      if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
    };
  }, []);

  function copiaAnalisi() {
    var testo = formatAnalisiTesto($.aiResult);
    if (!testo) return;
    var nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      // evita unhandled rejection se la clipboard API non è permessa
      Promise.resolve(nav.clipboard.writeText(testo)).catch(function () {});
    }
    setCopiato(true);
    if (copiaTimerRef.current) clearTimeout(copiaTimerRef.current);
    copiaTimerRef.current = setTimeout(function () {
      setCopiato(false);
    }, 2000);
  }

  function scaricaAnalisiMd() {
    var md = formatAnalisiMarkdown($.aiResult, $.aiTarget);
    if (!md) return;
    var slug = String($.aiTarget || 'tutte')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    try {
      var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'analisi-ai-' + (slug || 'bacheca') + '.md';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (e) {
      if ($.showToast) $.showToast('Esportazione non riuscita in questo browser', 'err');
    }
  }

  return (
    <div style={{ maxWidth: 920, margin: '0 auto' }}>
      <div className="surface-card" style={{ borderRadius: 22, padding: '20px 22px', marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <div
            aria-hidden="true"
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'var(--sb-accent-grad)',
              boxShadow: '0 6px 18px var(--sb-accent-glow)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
              flexShrink: 0,
            }}
          >
            🤖
          </div>
          <div>
            <h2 style={{ fontSize: 21, fontWeight: 900, color: 'var(--sb-text-1)', marginBottom: 4 }}>
              Analisi AI della bacheca
            </h2>
            <p style={{ fontSize: 13, color: 'var(--sb-text-3)', margin: 0 }}>
              L'AI analizza le card della bacheca per fornire spunti didattici, riepiloghi e suggerimenti.
            </p>
          </div>
        </div>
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
              borderRadius: 12,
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
            type="button"
            onClick={function () {
              $.runAI();
            }}
            disabled={$.aiRunning}
            className="btn btn-primary"
            style={{
              padding: '9px 22px',
              borderRadius: 999,
              fontWeight: 800,
              cursor: $.aiRunning ? 'not-allowed' : 'pointer',
              opacity: $.aiRunning ? 0.6 : 1,
            }}
          >
            {$.aiRunning ? '⏳ Analisi in corso…' : '🚀 Avvia analisi AI'}
          </button>
          {$.aiResult && !$.aiRunning && (
            <>
              <button
                type="button"
                aria-label="Copia analisi AI"
                onClick={copiaAnalisi}
                className="btn btn-ghost btn-sm"
                style={{ padding: '9px 18px', fontSize: 13 }}
              >
                {copiato ? '✓ Copiato' : '📋 Copia analisi'}
              </button>
              <button
                type="button"
                aria-label="Scarica report AI in Markdown"
                onClick={scaricaAnalisiMd}
                className="btn btn-ghost btn-sm"
                style={{ padding: '9px 18px', fontSize: 13 }}
              >
                {'📄 Scarica .md'}
              </button>
            </>
          )}
        </div>
      </div>

      {$.aiErr && (
        <div
          role="alert"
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
                  borderRadius: 22,
                  padding: '22px 24px',
                  boxShadow: 'var(--sb-card-shadow)',
                }}
              >
                <div className="cd-section" style={{ marginBottom: 12 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--sb-primary-fg)', marginBottom: 6 }}>
                    📝 Riepilogo
                  </h3>
                  <p style={{ fontSize: 13.5, color: 'var(--sb-text-2)', lineHeight: 1.7, margin: 0 }}>{r.riepilogo}</p>
                </div>
                {r.dibattito && (
                  <div className="cd-section" style={{ marginBottom: 12 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--sb-success-fg)', marginBottom: 6 }}>
                      💬 Dibattito
                    </h3>
                    <p style={{ fontSize: 13.5, color: 'var(--sb-text-2)', lineHeight: 1.7, margin: 0 }}>{r.dibattito}</p>
                  </div>
                )}
                {r.punti_chiave && r.punti_chiave.length > 0 && (
                  <div className="cd-section" style={{ marginBottom: 12 }}>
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
                          <span style={{ color: 'var(--sb-warn-fg)', fontWeight: 800, flexShrink: 0 }}>{i + 1}.</span>
                          {p}
                        </div>
                      );
                    })}
                  </div>
                )}
                {r.spunti_dibattito && r.spunti_dibattito.length > 0 && (
                  <div className="cd-section">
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
                <BadgeAi />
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
                <BadgeAi />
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
            Scegli l'ambito e clicca "Avvia analisi AI" per ottenere un riepilogo didattico, punti chiave e spunti di
            dibattito basati sulle card della bacheca.
          </div>
        </div>
      )}
    </div>
  );
}

export default AnalisiAIPanel;
