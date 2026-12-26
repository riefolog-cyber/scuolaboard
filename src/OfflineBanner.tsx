// OfflineBanner.tsx · ScuolaBoard · avviso discreto quando manca la connessione
import { useEffect, useState } from 'react';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';

function OfflineBanner() {
  var online = useOnlineStatus();
  var [nascosto, setNascosto] = useState(false);

  // Al ritorno della connessione ripristina il flag così una nuova caduta
  // torna ad avvisare l'utente.
  useEffect(
    function () {
      if (online) setNascosto(false);
    },
    [online]
  );

  if (online || nascosto) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        maxWidth: 1500,
        width: '100%',
        margin: '8px auto 0',
        padding: '0 18px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '9px 14px',
          borderRadius: 14,
          background: 'var(--sb-warn-soft-bg)',
          border: '1px solid var(--sb-warn-soft-border)',
          color: 'var(--sb-warn-fg)',
          fontSize: 12.5,
          fontWeight: 700,
          lineHeight: 1.4,
        }}
      >
        <span>
          📡 Sei offline — puoi consultare le card in cache locale; salvataggi, commenti e funzioni IA riprenderanno al
          ritorno della rete.
        </span>
        <button
          type="button"
          aria-label="Nascondi avviso offline"
          onClick={function () {
            setNascosto(true);
          }}
          style={{
            background: 'transparent',
            border: '1px solid var(--sb-warn-soft-border)',
            color: 'var(--sb-warn-fg)',
            borderRadius: 999,
            minWidth: 26,
            minHeight: 26,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 800,
            flexShrink: 0,
            padding: 0,
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export default OfflineBanner;
