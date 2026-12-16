// ScrollToTop.tsx — pulsante "torna in cima" per bacheche lunghe.
import { useState, useEffect, useRef } from 'react';
import { scrollInCima } from './utils/scroll.ts';

export default function ScrollToTop() {
  var [visibile, setVisibile] = useState(false);
  var visRef = useRef(false);
  useEffect(function () {
    function onScroll() {
      var prossimo = window.scrollY > 600;
      if (prossimo !== visRef.current) {
        visRef.current = prossimo;
        setVisibile(prossimo);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return function () {
      window.removeEventListener('scroll', onScroll);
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
