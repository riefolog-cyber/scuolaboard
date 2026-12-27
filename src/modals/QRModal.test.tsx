import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import QRModal from './QRModal.tsx';

describe('QRModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('non renderizza nulla quando showQR è false', () => {
    var { container } = render(<QRModal showQR={false} qrUrl="https://example.com/qr.png" setShowQR={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('mostra immagine QR per URL sicuro e la blocca per URL pericoloso', () => {
    var r1 = render(<QRModal showQR={true} qrUrl="https://api.qrserver.com/v1/create-qr-code/?data=x" setShowQR={vi.fn()} />);
    expect(r1.container.querySelector('img')?.getAttribute('src')).toBe(
      'https://api.qrserver.com/v1/create-qr-code/?data=x'
    );
    cleanup();

    var r2 = render(<QRModal showQR={true} qrUrl="javascript:alert(1)" setShowQR={vi.fn()} />);
    expect(r2.container.querySelector('img')).toBeNull();
  });

  it('copia il link della bacheca negli appunti al click su Copia link', () => {
    var writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    var { getByRole, getByTestId } = render(<QRModal showQR={true} qrUrl="https://example.com/qr.png" setShowQR={vi.fn()} />);
    expect(getByTestId('qr-board-url').textContent).toBe(window.location.origin + window.location.pathname);
    fireEvent.click(getByRole('button', { name: /Copia link/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(getByRole('button', { name: /Link copiato/i })).toBeTruthy();
  });

  it('non mostra Link copiato e avvisa con toast se navigator.clipboard non è disponibile', () => {
    var origClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    var showToast = vi.fn();
    try {
      var { getByRole, queryByRole } = render(
        <QRModal showQR={true} qrUrl="https://example.com/qr.png" setShowQR={vi.fn()} showToast={showToast} />
      );
      fireEvent.click(getByRole('button', { name: /Copia link/i }));
      expect(queryByRole('button', { name: /Link copiato/i })).toBeNull();
      expect(showToast).toHaveBeenCalledWith('Appunti non disponibili in questo browser', 'warn');
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        value: origClipboard,
        configurable: true,
      });
    }
  });
});
