// ModalShell.tsx  ·  contenitore condiviso per le modali (backdrop, Escape, FocusTrap, ruoli ARIA)
import { useLayoutEffect, useRef } from 'react';
import FocusTrap from './focusTrap.tsx';

var TONE_BORDER: Record<string, string> = {
  danger: 'var(--sb-danger-soft-border)',
  warn: 'var(--sb-warn-soft-border)',
  primary: 'var(--sb-primary-soft-border)',
};

export interface ModalShellProps {
  open?: boolean;
  onClose?: () => void;
  labelledBy?: string;
  ariaLabel?: string;
  maxWidth?: number | string;
  zIndex?: number;
  tone?: 'default' | 'danger' | 'warn' | 'primary';
  className?: string;
  style?: any;
  children: any;
}

/**
 * Guscio unico per le modali: gestisce backdrop blur, chiusura su click esterno e tasto Escape,
 * attributi dialog accessibili e bordo semantico opzionale.
 */
function ModalShell(props: ModalShellProps) {
  var isOpen = props.open !== false;
  var onClose = props.onClose;
  var hasOnClose = typeof onClose === 'function';
  var onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useLayoutEffect(
    function () {
      if (!isOpen) return;
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          // Capture + stopImmediatePropagation: chiude SOLO la modale più in alto
          // e consuma Escape anche quando onClose manca (modali obbligatorie).
          e.stopImmediatePropagation();
          e.stopPropagation();
          if (hasOnClose && onCloseRef.current) onCloseRef.current();
        }
      }
      document.addEventListener('keydown', onKeyDown, true);
      return function () {
        document.removeEventListener('keydown', onKeyDown, true);
      };
    },
    [isOpen, hasOnClose]
  );

  if (!isOpen) return null;

  var borderTone = props.tone && TONE_BORDER[props.tone];
  var panelStyle: any = Object.assign(
    { maxWidth: props.maxWidth != null ? props.maxWidth : 420 },
    borderTone ? { borderColor: borderTone } : {},
    props.style || {}
  );

  return (
    <div
      className="sb-modal-backdrop"
      style={{ zIndex: props.zIndex != null ? props.zIndex : 500 }}
      onClick={function () {
        onClose && onClose();
      }}
    >
      <FocusTrap>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={props.labelledBy}
          aria-label={props.ariaLabel}
          className={'sb-modal-card' + (props.className ? ' ' + props.className : '')}
          style={panelStyle}
          onClick={function (e: any) {
            e.stopPropagation();
          }}
        >
          {props.children}
        </div>
      </FocusTrap>
    </div>
  );
}

export default ModalShell;
