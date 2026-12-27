// OfflineBanner.tsx · ScuolaBoard · avvisi discreti per offline e aggiornamento PWA
import { useEffect, useState } from 'react';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import { getSwUpdateReady, subscribeSwUpdate } from './sw-update.ts';

function OfflineBanner() {
  var online = useOnlineStatus();
  var [nascosto, setNascosto] = useState(false);
  var [swReady, setSwReady] = useState(getSwUpdateReady);
  var [nascostoSw, setNascostoSw] = useState(false);

  // Al ritorno della connessione ripristina il flag così una nuova caduta
  // torna ad avvisare l'utente.
  useEffect(
    function () {
      if (online) setNascosto(false);
    },
    [online]
  );

  useEffect(function () {
    setSwReady(getSwUpdateReady());
    return subscribeSwUpdate(function () {
      setSwReady(true);
      setNascostoSw(false);
    });
  }, []);

  var mostraOffline = !online && !nascosto;
  var mostraUpdate = swReady && !nascostoSw;
  if (!mostraOffline && !mostraUpdate) return null;

  return (
    <div
      style={{
        maxWidth: 1500,
        width: '100%',
        margin: '8px auto 0',
        padding: '0 18px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {mostraUpdate && (
        <div
          role="status"
          aria-live="polite"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            padding: '9px 14px',
            borderRadius: 14,
            background: 'var(--sb-primary-soft-bg)',
            border: '1px solid var(--sb-primary-soft-border)',
            color: 'var(--sb-primary-fg)',
            fontSize: 12.5,
            fontWeight: 700,
            lineHeight: 1.4,
          }}
        >
          <span>✨ Nuova versione di ScuolaBoard disponibile</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={function () {
                if (typeof window !== 'undefined' && window.location) window.location.reload();
              }}
              style={{
                background: 'var(--sb-accent-grad)',
                border: 'none',
                color: '#fff',
                borderRadius: 999,
                padding: '4px 12px',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Aggiorna
            </button>
            <button
              type="button"
              aria-label="Nascondi avviso aggiornamento"
              onClick={function () {
                setNascostoSw(true);
              }}
              style={{
                background: 'transparent',
                border: '1px solid var(--sb-primary-soft-border)',
                color: 'var(--sb-primary-fg)',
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
      )}
      {mostraOffline && (
        <div
          role="status"
          aria-live="polite"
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
      )}
    </div>
  );
}

export default OfflineBanner;
