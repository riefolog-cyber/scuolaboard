// ModalShell.tsx  ·  contenitore condiviso per le modali (backdrop, Escape, ruoli ARIA)
import { useEffect } from 'react';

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

  useEffect(
    function () {
      if (!isOpen || typeof onClose !== 'function') return;
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose && onClose();
        }
      }
      document.addEventListener('keydown', onKeyDown);
      return function () {
        document.removeEventListener('keydown', onKeyDown);
      };
    },
    [isOpen, onClose]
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
      style={props.zIndex != null ? { zIndex: props.zIndex } : undefined}
      onClick={function () {
        onClose && onClose();
      }}
    >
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
    </div>
  );
}

export default ModalShell;
