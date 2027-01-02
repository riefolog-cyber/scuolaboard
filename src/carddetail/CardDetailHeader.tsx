// carddetail/CardDetailHeader.tsx · ScuolaBoard · header sticky e badge scadenza del dettaglio card.
// Estratto da CardDetail.tsx: `ScadenzaDetail` isola il tick da 1s del countdown
// così il genitore non si ri-renderizza ogni secondo.
import { useCountdown, countdownStr } from '../Countdown.tsx';
import { testoSecondario } from '../grafica-testi.ts';
import { scrollInCima } from '../utils/scroll.ts';

export function ScadenzaDetail({ scadenza, id, isProf, simulaSt, setCardTimer, isLight }: any) {
  var now = useCountdown(scadenza);
  var fmt = countdownStr(scadenza, now);
  var expired = fmt.expired;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        background: expired ? 'rgba(239,68,68,.15)' : 'rgba(245,158,11,.12)',
        border: '1px solid ' + (expired ? 'rgba(239,68,68,.3)' : 'rgba(245,158,11,.25)'),
        borderRadius: 20,
        padding: '3px 10px',
        fontSize: 11,
        color: expired ? 'var(--c-danger, #f87171)' : 'var(--c-warn, #fbbf24)',
        fontWeight: 700,
        marginBottom: 12,
      }}
    >
      <span>{'⏰ ' + fmt.str}</span>
      {isProf && !simulaSt && (
        <button
          type="button"
          onClick={function (e: any) {
            e.stopPropagation();
            setCardTimer(id, null);
          }}
          title="Rimuovi scadenza"
          aria-label="Rimuovi scadenza"
          style={{
            background: 'none',
            border: 'none',
            color: testoSecondario(isLight),
            fontSize: 14,
            cursor: 'pointer',
            padding: '0 2px',
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

interface CardDetailHeaderProps {
  readPct: number;
  prevCard: any;
  nextCard: any;
  idxCorrente: number;
  totaleNav: number;
  openCard?: (_c: any) => void;
  closeCard: () => void;
  scrollRef: { current: any };
}

export function CardDetailHeader({
  readPct,
  prevCard,
  nextCard,
  idxCorrente,
  totaleNav,
  openCard,
  closeCard,
  scrollRef,
}: CardDetailHeaderProps) {
  return (
    <div
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 6,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 52,
        padding: '8px 12px',
        background: 'var(--sb-dialog-bg)',
        borderBottom: '1px solid var(--sb-line)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      {readPct > 0 && (
        <div className="cd-read-progress" aria-hidden="true">
          <span style={{ width: readPct + '%' }} />
        </div>
      )}
      {(prevCard || nextCard) && typeof openCard === 'function' && (
        <div
          style={{
            position: 'absolute',
            left: 12,
            top: 10,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <button
            type="button"
            disabled={!prevCard}
            aria-label="Card precedente"
            title="Card precedente (←)"
            onClick={function (e: any) {
              e.stopPropagation();
              if (!prevCard) return;
              openCard(prevCard);
              if (scrollRef.current) scrollInCima(scrollRef.current);
            }}
            style={{
              height: 30,
              minWidth: 30,
              padding: '0 8px',
              borderRadius: 6,
              border: '1.5px solid var(--sb-line-strong)',
              background: 'var(--sb-surface)',
              color: 'var(--sb-text-1)',
              fontWeight: 800,
              fontSize: 13,
              cursor: prevCard ? 'pointer' : 'not-allowed',
            }}
          >
            ←
          </button>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--sb-text-3)',
              fontVariantNumeric: 'tabular-nums',
              padding: '0 4px',
            }}
          >
            {idxCorrente + 1 + '/' + totaleNav}
          </span>
          <button
            type="button"
            disabled={!nextCard}
            aria-label="Card successiva"
            title="Card successiva (→)"
            onClick={function (e: any) {
              e.stopPropagation();
              if (!nextCard) return;
              openCard(nextCard);
              if (scrollRef.current) scrollInCima(scrollRef.current);
            }}
            style={{
              height: 30,
              minWidth: 30,
              padding: '0 8px',
              borderRadius: 6,
              border: '1.5px solid var(--sb-line-strong)',
              background: 'var(--sb-surface)',
              color: 'var(--sb-text-1)',
              fontWeight: 800,
              fontSize: 13,
              cursor: nextCard ? 'pointer' : 'not-allowed',
            }}
          >
            →
          </button>
        </div>
      )}
      <div
        className="sb-mobile-handle"
        style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--sb-line-strong)', marginTop: 6 }}
      />
      <button
        type="button"
        onClick={function (e: any) {
          e.stopPropagation();
          closeCard();
        }}
        aria-label="Chiudi card"
        title="Chiudi"
        className="cd-close"
        style={{
          position: 'absolute',
          right: 12,
          top: 10,
          width: 38,
          height: 38,
          borderRadius: 6,
          border: '1px solid var(--sb-line-strong)',
          background: 'var(--sb-btn-bg)',
          color: 'var(--sb-text-1)',
          fontSize: 17,
          fontWeight: 700,
          lineHeight: 1,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'content-box',
          padding: 3,
        }}
      >
        ✕
      </button>
    </div>
  );
}
