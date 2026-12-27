// useBackupImport.ts · ScuolaBoard · Hook per importazione backup JSON GDPR-safe in PrintModal.
import { useCallback, useRef, useState } from 'react';
import { parseBackupJson, type BackupImportCard } from '../utils/backup-anno.ts';

export var MAX_BACKUP_JSON_BYTES = 5 * 1024 * 1024;

export interface BackupImportPreview {
  cards: BackupImportCard[];
  annoOrigine: string;
  nomeFile: string;
}

export function useBackupImport(
  importaBackupCards?: (_items: BackupImportCard[]) => Promise<{ importate: number; errori: number }>
) {
  var [importPreview, setImportPreview] = useState<BackupImportPreview | null>(null);
  var [importErr, setImportErr] = useState<string | null>(null);
  var [importing, setImporting] = useState(false);
  var fileInputRef = useRef<HTMLInputElement | null>(null);

  var resetImport = useCallback(function () {
    setImportPreview(null);
    setImportErr(null);
    setImporting(false);
  }, []);

  var annullaPreview = useCallback(function () {
    setImportPreview(null);
  }, []);

  var apriPicker = useCallback(function () {
    if (fileInputRef.current) fileInputRef.current.click();
  }, []);

  var gestisciFileBackup = useCallback(function (e: any) {
    var file = e && e.target && e.target.files ? e.target.files[0] : null;
    if (e && e.target) e.target.value = '';
    if (!file) return;
    setImportErr(null);
    setImportPreview(null);
    if (typeof file.size === 'number' && file.size > MAX_BACKUP_JSON_BYTES) {
      setImportErr('File troppo grande (max 5 MB).');
      return;
    }
    var leggi: Promise<string> =
      typeof file.text === 'function'
        ? file.text()
        : new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function () {
              resolve(String(reader.result || ''));
            };
            reader.onerror = function () {
              reject(new Error('Errore lettura file'));
            };
            reader.readAsText(file);
          });
    leggi
      .then(function (txt) {
        var res = parseBackupJson(txt);
        if (!res.ok) {
          setImportErr(res.errore);
          return;
        }
        setImportPreview({
          cards: res.cards,
          annoOrigine: res.annoOrigine,
          nomeFile: String(file.name || 'backup.json'),
        });
      })
      .catch(function () {
        setImportErr('Impossibile leggere il file selezionato.');
      });
  }, []);

  var confermaImportazione = useCallback(
    function () {
      if (!importPreview || typeof importaBackupCards !== 'function' || importing) return;
      setImporting(true);
      Promise.resolve(importaBackupCards(importPreview.cards))
        .then(function (res: any) {
          if (res && res.importate === 0 && res.errori > 0) {
            setImportErr('Importazione non riuscita: verifica connessione o permessi.');
            return;
          }
          setImportPreview(null);
        })
        .catch(function () {
          setImportErr('Importazione non riuscita.');
        })
        .finally(function () {
          setImporting(false);
        });
    },
    [importPreview, importaBackupCards, importing]
  );

  return {
    importPreview: importPreview,
    importErr: importErr,
    importing: importing,
    fileInputRef: fileInputRef,
    resetImport: resetImport,
    annullaPreview: annullaPreview,
    apriPicker: apriPicker,
    gestisciFileBackup: gestisciFileBackup,
    confermaImportazione: confermaImportazione,
  };
}
