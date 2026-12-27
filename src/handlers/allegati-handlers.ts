// handlers/allegati-handlers.ts · ScuolaBoard · Upload e rimozione allegati nel form card.
import {
  MAX_ALLEGATO_KB,
  eContenutoPericoloso,
  estensioneConsentita,
  estensioneDi,
  haEstensioneDoppia,
  mimeConsentito,
} from '../allegati.ts';

export function createAllegatiHandlers() {
  return {
    handleAllegatiUpload: function (e: any, _currentForm: any, setForm: any, setAllegatiUploading: any, showToast: any) {
      var files = Array.from((e && e.target && e.target.files) || []) as File[];
      if (!files.length) return;
      setAllegatiUploading(true);
      var maxSize = MAX_ALLEGATO_KB * 1024;
      var promises = files.map(function (file) {
        var ext = estensioneDi(file.name);
        if (haEstensioneDoppia(file.name)) {
          showToast('Nome file non valido (estensione doppia): ' + file.name, 'warn');
          return Promise.resolve(null);
        }
        if (!mimeConsentito(file.type) && !estensioneConsentita(ext)) {
          showToast('Tipo file non supportato: ' + file.name + ' (' + file.type + ')', 'warn');
          return Promise.resolve(null);
        }
        if (file.size > maxSize) {
          showToast('File ' + file.name + ' troppo grande (max ' + MAX_ALLEGATO_KB + 'KB per Firestore)', 'warn');
          return Promise.resolve(null);
        }
        if (eContenutoPericoloso(file.name, file.type)) {
          showToast('File non consentito per motivi di sicurezza: ' + file.name, 'warn');
          return Promise.resolve(null);
        }
        return new Promise(function (resolve) {
          var reader = new FileReader();
          reader.onloadend = function () {
            resolve({
              id: Date.now() + '_' + Math.random().toString(36).slice(2, 8),
              name: file.name,
              type: file.type,
              size: file.size,
              url: reader.result,
            });
          };
          reader.onerror = function () {
            resolve(null);
          };
          reader.readAsDataURL(file);
        });
      });
      Promise.all(promises)
        .then(function (results: any) {
          var valid = results.filter(function (r: any) {
            return r !== null;
          });
          if (valid.length) {
            setForm(function (p: any) {
              return Object.assign({}, p, { allegati: (p.allegati || []).concat(valid) });
            });
          }
          setAllegatiUploading(false);
          e.target.value = '';
        })
        .catch(function (err: any) {
          console.error('[ScuolaBoard] handleAllegatiUpload fallito:', (err && err.message) || err);
          setAllegatiUploading(false);
          showToast('Caricamento allegati fallito', 'err');
        });
    },

    handleRimuoviAllegato: function (allegatoId: any, setForm: any) {
      setForm(function (p: any) {
        var allegati = p.allegati || [];
        return Object.assign({}, p, {
          allegati: allegati.filter(function (a: any) {
            return a.id !== allegatoId;
          }),
        });
      });
    },
  };
}
