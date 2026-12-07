// BadgeAi.tsx · ScuolaBoard · badge "contenuto generato dall'IA".
//
// AGENTS.md (regola 3): OGNI contenuto generato dall'IA mostra il badge
// "🤖 Supporto IA – revisionato dal docente". Usa `var(--sb-text-3)` così resta
// leggibile (AA) in entrambi i temi senza colori bianchi fissi.
import React from 'react';

const STILE_WRAP = {
  marginTop: 10,
  paddingTop: 8,
  borderTop: '1px solid var(--sb-line)',
  display: 'flex',
  alignItems: 'center',
  gap: 5,
} as const;

function BadgeAi(props: { separatore?: boolean; testo?: string }) {
  const separatore = props.separatore !== false;
  return (
    <div style={separatore ? STILE_WRAP : { display: 'flex', alignItems: 'center', gap: 5 }}>
      <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)' }}>🤖</span>
      <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)', fontStyle: 'italic' }}>
        {props.testo || 'Supporto IA – revisionato dal docente'}
      </span>
    </div>
  );
}
export default BadgeAi;
