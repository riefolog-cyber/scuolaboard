// useCopyFeedback.ts · ScuolaBoard · helper riusabile per copia clipboard con feedback e rollback
import { useCallback, useEffect, useRef, useState } from 'react';

export function useCopyFeedback(durataMs = 2000) {
  var [copiato, setCopiato] = useState(false);
  var timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  var clearTimer = useCallback(function () {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  var resetCopiato = useCallback(
    function () {
      clearTimer();
      setCopiato(false);
    },
    [clearTimer]
  );

  useEffect(
    function () {
      return clearTimer;
    },
    [clearTimer]
  );

  var copia = useCallback(
    function (testo: string): boolean {
      if (!testo) return false;
      var nav: any = typeof navigator !== 'undefined' ? navigator : null;
      if (!nav || !nav.clipboard || typeof nav.clipboard.writeText !== 'function') {
        return false;
      }
      setCopiato(true);
      clearTimer();
      timerRef.current = setTimeout(function () {
        timerRef.current = null;
        setCopiato(false);
      }, durataMs);
      Promise.resolve(nav.clipboard.writeText(testo)).catch(function () {
        clearTimer();
        setCopiato(false);
      });
      return true;
    },
    [clearTimer, durataMs]
  );

  return { copiato: copiato, copia: copia, resetCopiato: resetCopiato };
}

export default useCopyFeedback;
