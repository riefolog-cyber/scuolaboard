// useCardMedia.test.tsx — verifica upload, filtro MIME/size, rimozione e didascalia
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useState } from 'react';
import { useCardMedia } from './useCardMedia.ts';

beforeEach(() => {
  (window as any).SB_CONFIG = { IMG_MAX_COUNT: 5, IMG_MAX_BYTES: 1024 * 1024, IMG_COVER_SIZE: 1200, IMG_QUALITY: 0.8 };
  (window as any).compressImage = vi.fn().mockResolvedValue('data:image/webp;base64,AAAA');
  (window as any).compressDataUrl = vi.fn().mockResolvedValue('data:image/webp;base64,AA');
});

describe('useCardMedia', () => {
  it('rimuove un immagine e aggiorna la didascalia', () => {
    const showToast = vi.fn();
    const { result } = renderHook(() => {
      const [form, setForm] = useState<any>({
        copertina: null,
        copertinaThumb: null,
        immagini: [
          { id: 'i1', url: 'data:image/png;base64,1', didascalia: '' },
          { id: 'i2', url: 'data:image/png;base64,2', didascalia: 'vecchia' },
        ],
      });
      const media = useCardMedia({ form, setForm, showToast, cardSizeLimit: 900 * 1024 });
      return { form, media };
    });

    act(() => {
      result.current.media.setDidascalia('i2', 'nuova didascalia');
    });
    expect(result.current.form.immagini[1].didascalia).toBe('nuova didascalia');

    act(() => {
      result.current.media.rimuoviImmagine('i1');
    });
    expect(result.current.form.immagini).toHaveLength(1);
    expect(result.current.form.immagini[0].id).toBe('i2');
  });

  it('rifiuta MIME non valido e file troppo grande con toast warn', async () => {
    const showToast = vi.fn();
    const { result } = renderHook(() => {
      const [form, setForm] = useState<any>({ copertina: null, copertinaThumb: null, immagini: [] });
      const media = useCardMedia({ form, setForm, showToast, cardSizeLimit: 900 * 1024 });
      return { form, media };
    });

    const badMime = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    const tooBig = new File([new Uint8Array(2 * 1024 * 1024)], 'big.png', { type: 'image/png' });
    const fakeEvent = { target: { files: [badMime, tooBig], value: 'fake' } };

    await act(async () => {
      await result.current.media.handleImgUpload(fakeEvent, false);
    });

    expect(showToast).toHaveBeenCalledWith('Tipo immagine non supportato: doc.pdf', 'warn');
    expect(showToast).toHaveBeenCalledWith('Immagine troppo grande (max 1MB)', 'warn');
    expect((window as any).compressImage).not.toHaveBeenCalled();
    expect(fakeEvent.target.value).toBe('');
  });

  it('carica copertina generando sia immagine compressa che miniatura', async () => {
    const showToast = vi.fn();
    const { result } = renderHook(() => {
      const [form, setForm] = useState<any>({ copertina: null, copertinaThumb: null, immagini: [] });
      const media = useCardMedia({ form, setForm, showToast, cardSizeLimit: 900 * 1024 });
      return { form, media };
    });

    const imgFile = new File(['imgdata'], 'cover.png', { type: 'image/png' });
    const fakeEvent = { target: { files: [imgFile], value: 'cover.png' } };

    await act(async () => {
      await result.current.media.handleImgUpload(fakeEvent, true);
    });

    expect(result.current.form.copertina).toBe('data:image/webp;base64,AAAA');
    expect(result.current.form.copertinaThumb).toBe('data:image/webp;base64,AA');
    expect(result.current.media.imgUploading).toBe(false);
    expect(fakeEvent.target.value).toBe('');
  });
});
