// LightboxModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
import { useEffect } from 'react';
import { urlImmagineSicura } from '../utils/format.ts';
import FocusTrap from './focusTrap.tsx';

function LightboxModal(props: any) {
  var lb = props.lightbox;
  var setLb = props.setLightbox;

  useEffect(
    function () {
      if (!lb || typeof setLb !== 'function') return;
      var prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopImmediatePropagation();
          e.stopPropagation();
          setLb(null);
          return;
        }
        if (lb.tutti && lb.tutti.length > 1) {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            var prev = (lb.idx - 1 + lb.tutti.length) % lb.tutti.length;
            var imgPrev = lb.tutti[prev];
            setLb({ url: imgPrev.url, didascalia: imgPrev.didascalia || '', tutti: lb.tutti, idx: prev });
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            var next = (lb.idx + 1) % lb.tutti.length;
            var imgNext = lb.tutti[next];
            setLb({ url: imgNext.url, didascalia: imgNext.didascalia || '', tutti: lb.tutti, idx: next });
          }
        }
      }
      document.addEventListener('keydown', onKeyDown, true);
      return function () {
        document.body.style.overflow = prevOverflow;
        document.removeEventListener('keydown', onKeyDown, true);
      };
    },
    [lb, setLb]
  );

  if (!lb) return null;
  var imgSrc = urlImmagineSicura(lb.url);
  return (
    <FocusTrap>
      <div
        role="dialog"
      aria-modal="true"
      aria-label={lb.didascalia ? 'Immagine: ' + lb.didascalia : 'Visualizzatore immagini'}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.95)',
        zIndex: 900,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={function () {
        setLb(null);
      }}
    >
      {
        <button
          type="button"
          aria-label="Chiudi immagine"
          onClick={function (e: any) {
            e.stopPropagation();
            setLb(null);
          }}
          style={{
            position: 'absolute',
            top: 14,
            right: 16,
            background: 'rgba(244, 241, 232, .16)',
            border: 'none',
            borderRadius: '50%',
            width: 36,
            height: 36,
            cursor: 'pointer',
            fontSize: 18,
            color: '#fff',
            zIndex: 10,
          }}
        >
          ×
        </button>
      }
      {lb.tutti && lb.tutti.length > 1 && (
        <button
          type="button"
          aria-label="Immagine precedente"
          onClick={function (e: any) {
            e.stopPropagation();
            var ni = (lb.idx - 1 + lb.tutti.length) % lb.tutti.length;
            var img = lb.tutti[ni];
            setLb({ url: img.url, didascalia: img.didascalia || '', tutti: lb.tutti, idx: ni });
          }}
          style={{
            position: 'absolute',
            left: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'rgba(244, 241, 232, .16)',
            border: 'none',
            borderRadius: '50%',
            width: 40,
            height: 40,
            cursor: 'pointer',
            fontSize: 22,
            color: '#fff',
            zIndex: 10,
          }}
        >
          ‹
        </button>
      )}
      {
        <img
          src={imgSrc || undefined}
          alt={lb.didascalia || ''}
          onClick={function (e: any) {
            e.stopPropagation();
          }}
          style={{
            maxWidth: '95vw',
            maxHeight: '85vh',
            objectFit: 'contain',
            borderRadius: 8,
            boxShadow: '0 0 60px rgba(0,0,0,.8)',
          }}
        />
      }
      {!imgSrc && (
        <div
          role="status"
          style={{
            marginTop: 10,
            padding: '8px 14px',
            borderRadius: 6,
            background: 'rgba(15, 23, 42, .85)',
            border: '1px solid rgba(148, 163, 184, .4)',
            color: '#e5e7eb',
            fontSize: 13,
            textAlign: 'center',
          }}
        >
          Immagine non disponibile o URL non sicura.
        </div>
      )}
      {lb.didascalia && (
        <div
          style={{
            marginTop: 12,
            color: '#e5e7eb',
            fontSize: 13,
            textAlign: 'center',
            maxWidth: 500,
            padding: '0 16px',
          }}
        >
          {lb.didascalia}
        </div>
      )}
      {lb.tutti && lb.tutti.length > 1 && (
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          {lb.tutti.map(function (_: any, i: number) {
            return (
              <button
                key={i}
                type="button"
                aria-label={'Immagine ' + (i + 1) + ' di ' + lb.tutti.length}
                aria-current={i === lb.idx ? 'true' : undefined}
                onClick={function (e: any) {
                  e.stopPropagation();
                  var img = lb.tutti[i];
                  setLb({ url: img.url, didascalia: img.didascalia || '', tutti: lb.tutti, idx: i });
                }}
                style={{
                  width: 8,
                  height: 8,
                  padding: 0,
                  border: 'none',
                  borderRadius: '50%',
                  background: i === lb.idx ? '#fff' : 'rgba(244, 241, 232, .45)',
                  cursor: 'pointer',
                  transition: 'background .2s',
                }}
              />
            );
          })}
          <span
            style={{
              marginLeft: 6,
              fontSize: 12,
              fontWeight: 700,
              color: '#e5e7eb',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {(lb.idx + 1) + ' / ' + lb.tutti.length}
          </span>
        </div>
      )}
      {lb.tutti && lb.tutti.length > 1 && (
        <button
          type="button"
          aria-label="Immagine successiva"
          onClick={function (e: any) {
            e.stopPropagation();
            var ni = (lb.idx + 1) % lb.tutti.length;
            var img = lb.tutti[ni];
            setLb({ url: img.url, didascalia: img.didascalia || '', tutti: lb.tutti, idx: ni });
          }}
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'rgba(244, 241, 232, .16)',
            border: 'none',
            borderRadius: '50%',
            width: 40,
            height: 40,
            cursor: 'pointer',
            fontSize: 22,
            color: '#fff',
            zIndex: 10,
          }}
        >
          ›
        </button>
      )}
    </div>
    </FocusTrap>
  );
}

export default LightboxModal;
