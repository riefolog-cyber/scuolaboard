// GuidaModal.tsx · "Cos'è la bacheca": spiegazione breve + diagramma Archify.
import ModalShell from './ModalShell.tsx';

function urlDiagramma() {
  var base = '/';
  try {
    base = (import.meta as any).env.BASE_URL || '/';
  } catch (e) {}
  return base + 'cose-la-bacheca.html';
}

var PUNTI = [
  {
    emoji: '📌',
    colore: 'var(--sb-primary-fg)',
    titolo: 'Una bacheca, tanti tipi di contenuto',
    testo:
      'Ogni avviso, lezione, quiz o sondaggio è una "card". Il docente le pubblica per una o più classi e tutti le vedono sulla stessa lavagna digitale.',
  },
  {
    emoji: '🧑‍🏫',
    colore: 'var(--sb-success-fg)',
    titolo: 'Il docente decide',
    testo:
      'Pubblica, modifica, fissa in cima le card importanti e assegna ciascuna alla classe giusta. Le card proposte dagli studenti arrivano solo dopo la sua approvazione.',
  },
  {
    emoji: '🎒',
    colore: 'var(--sb-info-fg)',
    titolo: 'Lo studente partecipa',
    testo:
      'Vede le card della sua classe, reagisce, commenta e risponde ai quiz. La campanella lo avvisa quando nasce una card nuova.',
  },
  {
    emoji: '🔒',
    colore: 'var(--sb-warn-fg)',
    titolo: 'Privacy e supporto IA',
    testo:
      "Si entra solo con l'email della scuola. L'assistente IA è riservato al docente, riceve i testi con i nomi anonimizzati e ogni contenuto generato viene riletto da una persona prima di essere pubblicato.",
  },
];

function GuidaModal(props: any) {
  if (!props.showGuida) return null;

  function chiudi() {
    props.setShowGuida(false);
  }

  return (
    <ModalShell
      open={true}
      onClose={chiudi}
      ariaLabel="Cos'è la bacheca"
      maxWidth={760}
      style={{ padding: '24px 22px', maxHeight: '90vh', overflowY: 'auto' }}
    >
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ fontSize: 38, marginBottom: 6 }}>🗺️</div>
          <div style={{ fontWeight: 900, color: 'var(--sb-text-1)', fontSize: 19, marginBottom: 4 }}>Cos&apos;è la bacheca</div>
          <div style={{ fontSize: 12, color: 'var(--sb-text-3)' }}>
            Una lavagna digitale di classe: come funziona, in quattro punti
          </div>
        </div>

        {PUNTI.map(function (p: any) {
          return (
            <div
              key={p.titolo}
              style={{
                background: 'var(--sb-surface)',
                border: '1px solid var(--sb-line)',
                borderRadius: 12,
                padding: '11px 14px',
                marginBottom: 9,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 15 }}>{p.emoji}</span>
                <span style={{ fontWeight: 800, color: p.colore, fontSize: 13 }}>{p.titolo}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--sb-text-2)', lineHeight: 1.6, margin: 0 }}>{p.testo}</p>
            </div>
          );
        })}

        <div style={{ marginTop: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontWeight: 800, color: 'var(--sb-text-1)', fontSize: 13 }}>🧩 La mappa: chi fa cosa</div>
            <a
              href={urlDiagramma()}
              target="_blank"
              rel="noreferrer noopener"
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--sb-primary-fg)',
                textDecoration: 'none',
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 999,
                padding: '5px 12px',
              }}
            >
              {'Apri a tutto schermo ↗'}
            </a>
          </div>
          <div
            style={{
              border: '1px solid var(--sb-line)',
              borderRadius: 14,
              overflow: 'hidden',
              background: 'var(--sb-surface-2)',
            }}
          >
            <iframe
              title="Mappa di ScuolaBoard"
              src={urlDiagramma()}
              sandbox="allow-scripts allow-same-origin"
              loading="lazy"
              style={{ width: '100%', height: '56vh', minHeight: 320, border: 'none', display: 'block' }}
            />
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--sb-text-3)', marginTop: 6, lineHeight: 1.5 }}>
            Diagramma interattivo generato con Archify: passa il mouse sui nodi per i dettagli, usa le &quot;viste&quot; per
            seguire il percorso dello studente o del docente.
          </div>
        </div>

        <button
          type="button"
          onClick={chiudi}
          style={{
            width: '100%',
            marginTop: 16,
            padding: 12,
            background: 'var(--sb-accent-grad)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          ✕ Chiudi
        </button>
    </ModalShell>
  );
}

export default GuidaModal;
