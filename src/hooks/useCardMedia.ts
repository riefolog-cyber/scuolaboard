// useCardMedia.ts · ScuolaBoard · gestione upload/rimozione/didascalia immagini della card
import { useState, type Dispatch, type SetStateAction } from 'react';
import { usedKBPerUpload, computeImageTargetKB, urlKB } from '../app-provider-helpers.ts';
import type { ToastFn } from '../types.ts';

export interface UseCardMediaDeps {
  form: any;
  setForm: Dispatch<SetStateAction<any>>;
  showToast: ToastFn;
  cardSizeLimit: number;
}

export function useCardMedia(deps: UseCardMediaDeps) {
  var { form, setForm, showToast, cardSizeLimit } = deps;
  var [imgUploading, setImgUploading] = useState(false);

  async function handleImgUpload(e: any, isCover: any) {
    var files = Array.from(e.target.files) as File[];
    if (!files.length) return;
    setImgUploading(true);
    var CFG = window.SB_CONFIG || {};
    var maxSlots = (CFG.IMG_MAX_COUNT != null ? CFG.IMG_MAX_COUNT : 5) + 1;
    var usedKB = usedKBPerUpload(form, isCover);
    var thumbTargetKB = 18;
    var currentSlots = (isCover ? 0 : form.copertina ? 1 : 0) + (form.immagini || []).length;
    var imgMimeOk = function (t: any) {
      return t === 'image/jpeg' || t === 'image/png' || t === 'image/gif' || t === 'image/webp';
    };
    try {
      for (var fi = 0; fi < files.length; fi++) {
        var file = files[fi];
        if (!imgMimeOk(file['type'])) {
          showToast('Tipo immagine non supportato: ' + file['name'], 'warn');
          continue;
        }
        var maxSrc = CFG.IMG_MAX_BYTES != null ? CFG.IMG_MAX_BYTES : 12 * 1024 * 1024;
        if (file['size'] > maxSrc) {
          showToast('Immagine troppo grande (max ' + Math.round(maxSrc / 1024 / 1024) + 'MB)', 'warn');
          continue;
        }
        var maxPx = CFG.IMG_COVER_SIZE != null ? CFG.IMG_COVER_SIZE : 1920;
        var imgQ = CFG.IMG_QUALITY != null ? CFG.IMG_QUALITY : 0.85;
        var targetKB = computeImageTargetKB({
          usedKB: usedKB,
          currentSlots: currentSlots,
          maxSlots: maxSlots,
          cardLimitKB: cardSizeLimit / 1024,
        });
        var b64 = await window.compressImage(file, maxPx, maxPx, imgQ, targetKB);
        usedKB += urlKB(b64);
        currentSlots++;
        if (isCover) {
          var thumbPx = 320;
          var thumbQ = 0.72;
          var thumb: string | null = null;
          try {
            var compressDataUrl = (window as any).compressDataUrl;
            if (typeof compressDataUrl === 'function') {
              thumb = await compressDataUrl(b64, thumbPx, thumbPx, thumbQ, thumbTargetKB);
            }
          } catch (_errThumb) {
            thumb = null;
          }
          if (thumb) usedKB += urlKB(thumb);
          setForm(function (p: any) {
            return Object.assign({}, p, { copertina: b64, copertinaThumb: thumb });
          });
        } else {
          setForm(function (p: any) {
            if ((p.immagini || []).length >= 5) return p;
            return Object.assign({}, p, {
              immagini: (p.immagini || []).concat([
                { id: Date.now() + '_' + Math.random().toString(36).slice(2, 6), url: b64, didascalia: '' },
              ]),
            });
          });
        }
      }
    } catch (_err) {
      showToast('Errore caricamento immagine', 'err');
    }
    setImgUploading(false);
    e.target.value = '';
  }

  function rimuoviImmagine(id: any) {
    setForm(function (p: any) {
      return Object.assign({}, p, {
        immagini: (p.immagini || []).filter(function (x: any) {
          return x.id !== id;
        }),
      });
    });
  }

  function setDidascalia(id: any, val: any) {
    setForm(function (p: any) {
      return Object.assign({}, p, {
        immagini: (p.immagini || []).map(function (x: any) {
          return x.id === id ? Object.assign({}, x, { didascalia: val }) : x;
        }),
      });
    });
  }

  return {
    imgUploading: imgUploading,
    setImgUploading: setImgUploading,
    handleImgUpload: handleImgUpload,
    rimuoviImmagine: rimuoviImmagine,
    setDidascalia: setDidascalia,
  };
}

export default useCardMedia;
