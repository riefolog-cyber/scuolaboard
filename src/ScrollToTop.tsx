// ScrollToTop.tsx — pulsante "torna in cima" per bacheche lunghe.
import { useState, useEffect, useRef } from 'react';
import { scrollInCima } from './utils/scroll.ts';

export default function ScrollToTop() {
  var [visibile, setVisibile] = useState(false);
  var rafRef = useRef<number | null>(null);
  useEffect(function () {
    function aggiorna() {
      rafRef.current = null;
      var prossimo = window.scrollY > 600;
      setVisibile(function (prev) {
        return prev === prossimo ? prev : prossimo;
      });
    }
    function onScroll() {
      if (rafRef.current != null) return;
      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(aggiorna);
      } else {
        aggiorna();
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    aggiorna();
    return function () {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current != null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);
  if (!visibile) return null;
  return (
    <button
      type="button"
      className="scroll-top-btn"
      aria-label="Torna in cima"
      onClick={scrollInCima}
      style={{
        position: 'fixed',
        right: 29,
        bottom: 148,
        zIndex: 890,
        width: 44,
        height: 44,
        borderRadius: 999,
        border: '1px solid var(--sb-line-strong)',
        background: 'var(--sb-dialog-bg)',
        backdropFilter: 'blur(12px)',
        color: 'var(--sb-text-1)',
        fontSize: 17,
        fontWeight: 800,
        cursor: 'pointer',
        boxShadow: 'var(--sb-card-shadow)',
        transition: 'transform var(--t-fast), box-shadow var(--t-fast), background var(--t-fast)',
      }}
    >
      ↑
    </button>
  );
}
