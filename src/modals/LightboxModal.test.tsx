// LightboxModal.test.tsx — test accessibilità tastiera, navigazione e sicurezza URL
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import LightboxModal from './LightboxModal.tsx';

describe('LightboxModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('non renderizza nulla quando lightbox è null', () => {
    var { container } = render(<LightboxModal lightbox={null} setLightbox={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('chiude la modale premendo Escape', () => {
    var setLightbox = vi.fn();
    render(
      <LightboxModal
        lightbox={{ url: 'https://example.com/foto.jpg', didascalia: 'Lavagna', tutti: [], idx: 0 }}
        setLightbox={setLightbox}
      />
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(setLightbox).toHaveBeenCalledWith(null);
  });

  it('naviga avanti e indietro con ArrowRight e ArrowLeft (con wrap-around)', () => {
    var tutti = [
      { url: 'https://example.com/1.jpg', didascalia: 'Uno' },
      { url: 'https://example.com/2.jpg', didascalia: 'Due' },
      { url: 'https://example.com/3.jpg', didascalia: 'Tre' },
    ];
    var setLightbox = vi.fn();
    render(
      <LightboxModal
        lightbox={{ url: tutti[0].url, didascalia: 'Uno', tutti: tutti, idx: 0 }}
        setLightbox={setLightbox}
      />
    );

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(setLightbox).toHaveBeenLastCalledWith({ url: tutti[1].url, didascalia: 'Due', tutti: tutti, idx: 1 });

    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(setLightbox).toHaveBeenLastCalledWith({ url: tutti[2].url, didascalia: 'Tre', tutti: tutti, idx: 2 });
  });

  it('seleziona immagine cliccando sui pulsanti indicatori accessibili', () => {
    var tutti = [
      { url: 'https://example.com/1.jpg', didascalia: 'Uno' },
      { url: 'https://example.com/2.jpg', didascalia: 'Due' },
      { url: 'https://example.com/3.jpg', didascalia: 'Tre' },
    ];
    var setLightbox = vi.fn();
    var { getByRole } = render(
      <LightboxModal
        lightbox={{ url: tutti[0].url, didascalia: 'Uno', tutti: tutti, idx: 0 }}
        setLightbox={setLightbox}
      />
    );

    fireEvent.click(getByRole('button', { name: 'Immagine 2 di 3' }));
    expect(setLightbox).toHaveBeenCalledWith({ url: tutti[1].url, didascalia: 'Due', tutti: tutti, idx: 1 });
  });

  it('neutralizza URL pericolosi e consente https:// e data:image/', () => {
    var r1 = render(<LightboxModal lightbox={{ url: 'javascript:alert(1)', didascalia: '' }} setLightbox={vi.fn()} />);
    var img1 = r1.container.querySelector('img');
    expect(img1).not.toBeNull();
    // React 19 omette direttamente l'attributo src quando riceve stringa vuota
    // (evitando fetch spuri verso la pagina corrente): null o '' sono entrambi sicuri.
    expect(img1?.getAttribute('src') || '').toBe('');
    expect(r1.getByRole('status')).toHaveTextContent(/Immagine non disponibile/);
    cleanup();

    var r2 = render(
      <LightboxModal
        lightbox={{ url: 'data:image/png;base64,iVBORw0KGgo=', didascalia: 'Schema' }}
        setLightbox={vi.fn()}
      />
    );
    expect(r2.container.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,iVBORw0KGgo=');
  });

  it('blocca lo scroll del body quando aperta e lo ripristina alla chiusura', () => {
    document.body.style.overflow = 'auto';
    var { unmount } = render(
      <LightboxModal lightbox={{ url: 'https://example.com/foto.jpg', didascalia: 'Lavagna' }} setLightbox={vi.fn()} />
    );
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.overflow = '';
  });

  it('click sul pulsante × chiude esattamente una volta senza bubbling sul backdrop', () => {
    var setLightbox = vi.fn();
    var { getByRole } = render(
      <LightboxModal lightbox={{ url: 'https://example.com/foto.jpg', didascalia: 'Lavagna' }} setLightbox={setLightbox} />
    );
    fireEvent.click(getByRole('button', { name: 'Chiudi immagine' }));
    expect(setLightbox).toHaveBeenCalledTimes(1);
    expect(setLightbox).toHaveBeenCalledWith(null);
  });

  it('click sul backdrop chiude mentre click sull immagine non chiude', () => {
    var setLightbox = vi.fn();
    var { getByRole } = render(
      <LightboxModal lightbox={{ url: 'https://example.com/foto.jpg', didascalia: 'Lavagna' }} setLightbox={setLightbox} />
    );
    fireEvent.click(getByRole('img'));
    expect(setLightbox).not.toHaveBeenCalled();

    fireEvent.click(getByRole('dialog'));
    expect(setLightbox).toHaveBeenCalledTimes(1);
    expect(setLightbox).toHaveBeenCalledWith(null);
  });

  it('naviga con i pulsanti ‹ e › e mostra il contatore della galleria', () => {
    var tutti = [
      { url: 'https://example.com/1.jpg', didascalia: 'Uno' },
      { url: 'https://example.com/2.jpg', didascalia: 'Due' },
      { url: 'https://example.com/3.jpg', didascalia: 'Tre' },
    ];
    var setLightbox = vi.fn();
    var { getByRole, getByText } = render(
      <LightboxModal
        lightbox={{ url: tutti[0].url, didascalia: 'Uno', tutti: tutti, idx: 0 }}
        setLightbox={setLightbox}
      />
    );
    expect(getByText('1 / 3')).toBeInTheDocument();

    fireEvent.click(getByRole('button', { name: 'Immagine precedente' }));
    expect(setLightbox).toHaveBeenLastCalledWith({ url: tutti[2].url, didascalia: 'Tre', tutti: tutti, idx: 2 });

    fireEvent.click(getByRole('button', { name: 'Immagine successiva' }));
    expect(setLightbox).toHaveBeenLastCalledWith({ url: tutti[1].url, didascalia: 'Due', tutti: tutti, idx: 1 });
  });
});
