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
      <div
        className="login-card"
        style={{
          background: 'var(--sb-dialog-bg)',
          border: '2px solid var(--sb-line-strong)',
          borderRadius: 10,
          padding: '32px',
          width: '100%',
          maxWidth: 840,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 6,
            background: 'linear-gradient(90deg, #1d4ed8 0 25%, #facc15 25% 50%, #dc2626 50% 75%, #059669 75% 100%)',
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
                padding: '3px 10px',
                borderRadius: 4,
                background: 'var(--sb-primary-soft-bg)',
                border: '1.5px solid var(--sb-primary-soft-border)',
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
                  borderRadius: 8,
                  background: 'var(--sb-accent-solid)',
                  border: '2px solid var(--sb-line-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 30,
                  flexShrink: 0,
                  boxShadow: '4px 4px 0 rgba(0, 0, 0, .45)',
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
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    marginTop: 7,
                    padding: '2px 9px',
                    borderRadius: 4,
                    background: 'var(--sb-privacy-grad)',
                    border: '1.5px solid var(--sb-privacy-border)',
                    color: 'var(--sb-privacy-fg)',
                    fontSize: 10.5,
                    fontWeight: 700,
                  }}
                >
                  <span aria-hidden="true">🔒</span>
                  <span>Privacy GDPR · Dati in classe</span>
                </div>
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
                      borderRadius: 6,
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
              border: '2px solid var(--sb-line-strong)',
              borderRadius: 8,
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
                border: '2px solid #111111',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 15,
                fontWeight: 800,
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                width: '100%',
                boxShadow: '4px 4px 0 #111111',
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
