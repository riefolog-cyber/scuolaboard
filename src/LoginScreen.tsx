// LoginScreen.tsx · ScuolaBoard · Split Hero «Nordic Studio»
// Il pannello "Come accedere" riusa DOMINIO_SCUOLA da auth.ts (unica fonte
// di verità per il filtro d'accesso): evita che copia e filtro divergano.
import { DOMINIO_SCUOLA } from './auth.ts';

var FEATURES: Array<{ titolo: string; desc: string; cls: string }> = [
  { titolo: '🤖 AI integrata', desc: 'Riassunti, quiz e analisi automatica per la classe', cls: 'tipo-quiz' },
  { titolo: '🗳️ Sondaggi', desc: 'Raccolta rapida di opinioni e scelte in tempo reale', cls: 'tipo-sondaggio' },
  { titolo: '🧩 Quiz', desc: 'Verifiche interattive con correzione istantanea', cls: 'tipo-nota' },
  { titolo: '💬 Commenti', desc: 'Discussioni ordinate con risposte e reazioni', cls: 'tipo-domanda' },
];

function LoginScreen__({ $ }: any) {
  var idxTema = Number(!!$.isLight);
  var iconaProssimoTema = ['☀️', '🌙'][idxTema];
  var labelProssimoTema = ['Tema chiaro', 'Tema scuro'][idxTema];
  return (
    <div
      className="sb-app-canvas"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 18px',
        paddingBottom: 24,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {typeof $.toggleTheme === 'function' && (
        <button
          type="button"
          onClick={$.toggleTheme}
          aria-label={'Passa a ' + labelProssimoTema.toLowerCase()}
          title={labelProssimoTema}
          className="btn btn-ghost btn-sm"
          style={{
            position: 'absolute',
            top: 18,
            right: 18,
            zIndex: 10,
            borderRadius: 999,
            backdropFilter: 'blur(12px)',
          }}
        >
          <span aria-hidden="true">{iconaProssimoTema}</span>
          <span>{labelProssimoTema}</span>
        </button>
      )}
      {/* Atmosfera radiale coerente con il tema e con l'accento attivo */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-18%',
          left: '-10%',
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(var(--c-primary-rgb), .20) 0%, transparent 68%)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-18%',
          right: '-8%',
          width: 460,
          height: 460,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(var(--c-primary-rgb), .14) 0%, transparent 68%)',
          pointerEvents: 'none',
        }}
      />

      <div
        className="login-card"
        style={{
          background: 'var(--sb-dialog-bg)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid var(--sb-line-strong)',
          borderRadius: 24,
          padding: '32px',
          width: '100%',
          maxWidth: 840,
          boxShadow: 'var(--sb-card-shadow-hover)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 32,
            right: 32,
            height: 3,
            borderRadius: '0 0 999px 999px',
            background: 'var(--sb-accent-grad)',
          }}
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
            gap: 28,
            alignItems: 'center',
            textAlign: 'left',
          }}
        >
          {/* Colonna sinistra: Brand & Showcase */}
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 11px',
                borderRadius: 999,
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                color: 'var(--sb-primary-fg)',
                fontSize: 10.5,
                fontWeight: 800,
                letterSpacing: 1.1,
                marginBottom: 14,
              }}
            >
              ✨ AMBIENTE DIDATTICO DIGITALE
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: 'var(--sb-accent-grad)',
                  border: '1px solid var(--sb-primary-soft-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 30,
                  flexShrink: 0,
                  boxShadow: '0 10px 26px var(--sb-accent-glow)',
                }}
              >
                🎓
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 0, lineHeight: 1.1 }}>
                  <span style={{ fontWeight: 900, fontSize: 25, color: 'var(--sb-text-1)', letterSpacing: 1.5 }}>
                    SCUOLA
                  </span>
                  <span
                    style={{
                      fontWeight: 900,
                      fontSize: 25,
                      background: 'var(--sb-accent-grad)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      letterSpacing: 1.5,
                    }}
                  >
                    BOARD
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', color: 'var(--sb-text-3)', fontSize: 13.5, fontWeight: 500 }}>
                  Bacheca digitale interattiva con AI
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
                marginTop: 20,
              }}
            >
              {FEATURES.map(function (f, i) {
                return (
                  <div
                    key={i}
                    className={'sb-login-feat ' + f.cls}
                    style={{
                      borderRadius: 16,
                      padding: '12px 13px',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--sb-primary-fg)', marginBottom: 4 }}>
                      {f.titolo}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--sb-text-3)', lineHeight: 1.45 }}>{f.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Colonna destra: Pannello di accesso */}
          <div
            style={{
              background: 'var(--sb-bubble)',
              border: '1px solid var(--sb-line)',
              borderRadius: 20,
              padding: 24,
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--sb-text-1)', marginBottom: 14 }}>
              Accedi alla tua bacheca
            </div>

            <button
              type="button"
              className="login-google-btn"
              onClick={$.loginGoogle}
              style={{
                padding: '13px 20px',
                background: '#ffffff',
                border: '1px solid rgba(15, 23, 42, .14)',
                borderRadius: 999,
                cursor: 'pointer',
                fontSize: 15,
                fontWeight: 800,
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                width: '100%',
                boxShadow: '0 8px 22px rgba(15, 23, 42, .16)',
                transition: 'transform var(--t-fast), box-shadow var(--t-fast)',
              }}
            >
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                width={20}
                height={20}
                alt=""
              />
              Accedi con Google
            </button>

            {$.authErr && (
              <div
                role="alert"
                style={{
                  marginTop: 14,
                  background: 'var(--sb-danger-soft-bg)',
                  border: '1px solid var(--sb-danger-soft-border)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  color: 'var(--sb-danger-fg)',
                  fontSize: 13,
                  fontWeight: 600,
                  lineHeight: 1.55,
                  textAlign: 'left',
                }}
              >
                {'⚠️ ' + $.authErr}
              </div>
            )}

            <div
              style={{
                marginTop: 16,
                background: 'var(--sb-surface)',
                border: '1px solid var(--sb-line)',
                borderRadius: 14,
                padding: '13px 15px',
                textAlign: 'left',
                fontSize: 12,
                color: 'var(--sb-text-2)',
                lineHeight: 1.6,
              }}
            >
              <div style={{ fontWeight: 800, color: 'var(--sb-text-1)', marginBottom: 4 }}>💡 Come accedere</div>
              <div>
                Accedi solo con il tuo account scuola {DOMINIO_SCUOLA} oppure con l'account autorizzato dal docente.
              </div>
              <div style={{ marginTop: 6, color: 'var(--sb-text-3)' }}>
                Il popup non si apre? Disattiva le estensioni che bloccano i popup e riprova, oppure cambia rete.
              </div>
            </div>

            <div
              style={{
                marginTop: 14,
                color: 'var(--sb-text-3)',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              🔒 Accesso sicuro tramite Google
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginScreen__;
