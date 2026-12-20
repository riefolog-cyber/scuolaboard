// AIOverlay.tsx · ScuolaBoard

function AIOverlay__({ $ }: any) {
  if (!($.aiRunning || $.cardAiLoad || $.cardQLoad || $.sommarioLoading || $.sondaggioAiLoading)) return null;
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        role="status"
        aria-live="polite"
        className="glass-panel"
        style={{
          borderRadius: 24,
          padding: '26px 34px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          boxShadow: 'var(--sb-menu-shadow)',
          border: '1px solid var(--sb-primary-soft-border)',
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            border: '3px solid var(--sb-primary-soft-bg)',
            borderTop: '3px solid var(--c-primary, #6366f1)',
            borderRight: '3px solid var(--sb-primary-fg)',
            borderRadius: '50%',
            animation: 'spin .9s linear infinite',
          }}
        />
        <div style={{ color: 'var(--sb-text-1)', fontWeight: 800, fontSize: 15, letterSpacing: 0.2 }}>
          AI in azione…
        </div>
        <div style={{ color: 'var(--sb-text-3)', fontSize: 12, textAlign: 'center' }}>
          L'elaborazione può richiedere qualche secondo
        </div>
      </div>
    </div>
  );
}
export default AIOverlay__;
