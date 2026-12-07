// LoginScreen.tsx · ScuolaBoard
// Il pannello "Come accedere" riusa DOMINIO_SCUOLA da auth.ts (unica fonte
// di verità per il filtro d'accesso): evita che copia e filtro divergano.
import { DOMINIO_SCUOLA } from './auth.ts';

function LoginScreen__({ $ }: any) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--sb-app-grad)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Atmosfera radiale coerente con il tema e con l'accento attivo */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-18%',
          left: '-10%',
          width: 480,
          height: 480,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(var(--c-primary-rgb), .18) 0%, transparent 68%)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-18%',
          right: '-8%',
          width: 420,
          height: 420,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(var(--c-primary-rgb), .12) 0%, transparent 68%)',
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
          borderRadius: 26,
          padding: '40px 34px 32px',
          width: '100%',
          maxWidth: 432,
          textAlign: 'center',
          boxShadow: 'var(--sb-card-shadow-hover)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 36,
            right: 36,
            height: 3,
            borderRadius: '0 0 999px 999px',
            background: 'var(--sb-accent-grad)',
          }}
        />

        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              width: 68,
              height: 68,
              margin: '0 auto 14px',
              borderRadius: 20,
              background: 'var(--sb-primary-soft-bg)',
              border: '1px solid var(--sb-primary-soft-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 36,
              boxShadow: '0 10px 26px var(--sb-accent-glow)',
            }}
          >
            🎓
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, marginBottom: 6 }}>
            <span style={{ fontWeight: 900, fontSize: 27, color: 'var(--sb-text-1)', letterSpacing: 2 }}>SCUOLA</span>
            <span
              style={{
                fontWeight: 900,
                fontSize: 27,
                background: 'var(--sb-accent-grad)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                letterSpacing: 2,
              }}
            >
              BOARD
            </span>
          </div>
          <p style={{ margin: 0, color: 'var(--sb-text-3)', fontSize: 13.5, fontWeight: 500 }}>
            Bacheca digitale interattiva con AI
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 26, flexWrap: 'wrap' }}>
          {['🤖 AI integrata', '🗳️ Sondaggi', '🧩 Quiz', '💬 Commenti'].map(function (label, i) {
            return (
              <span
                key={i}
                style={{
                  background: 'var(--sb-primary-soft-bg)',
                  border: '1px solid var(--sb-primary-soft-border)',
                  borderRadius: 999,
                  padding: '4px 11px',
                  fontSize: 11,
                  color: 'var(--sb-primary-fg)',
                  fontWeight: 700,
                }}
              >
                {label}
              </span>
            );
          })}
        </div>

        <button
          className="login-google-btn"
          onClick={$.loginGoogle}
          style={{
            padding: '13px 20px',
            background: '#ffffff',
            border: '1px solid rgba(15, 23, 42, .14)',
            borderRadius: 14,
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
              marginTop: 16,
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
            marginTop: 18,
            background: 'var(--sb-bubble)',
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
            marginTop: 16,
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
  );
}

export default LoginScreen__;
